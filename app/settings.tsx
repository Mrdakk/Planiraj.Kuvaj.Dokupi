import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Stack } from 'expo-router';
import appConfig from '../app.json';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { colors, radii, spacing, typography } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ChipToggleRow } from '@/components/ui/ChipRow';
import { ListGroup } from '@/components/ui/ListGroup';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { StepperRow } from '@/components/ui/Stepper';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { useToast } from '@/components/ui/Toast';
import { mealTypes, type MealType } from '@/constants/categories';
import { allowReminders } from '@/features/reminders/schedule';
import { usePreferences } from '@/store/preferences';
import { useAppStore, type AppState } from '@/store/appStore';
import { autoSync } from '@/sync/runtime';
import { getHouseholdState } from '@/features/household/state';
import { buildJoinUrl } from '@/features/household/membership';
import { networkLabel, syncStatusLabel } from '@/lib/networkCopy';
import type { HouseholdState } from '@/types';

const screenOptions = { title: 'Podešavanja' };

const SYNC_RESULT_COPY: Record<AppState['syncStatus'], { title: string; message: string }> = {
  synced: { title: 'Sinhronizovano', message: 'Sve izmene su poslate i preuzete.' },
  pending: {
    title: 'Još se šalje',
    message: 'Neke izmene čekaju red. Aplikacija nastavlja sama.',
  },
  syncing: { title: 'U toku', message: 'Sinhronizacija je već pokrenuta.' },
  error: {
    title: 'Nije sve poslato',
    message: 'Server nije prihvatio neke izmene. Ostaju na telefonu i aplikacija pokušava ponovo.',
  },
  offline: {
    title: 'Van mreže',
    message: 'Nema veze sa serverom. Izmene ostaju na telefonu dok se veza ne vrati.',
  },
};

const STATUS_COLOR: Record<AppState['syncStatus'], string> = {
  synced: colors.success,
  pending: colors.warningStrong,
  syncing: colors.warningStrong,
  error: colors.danger,
  offline: colors.danger,
};

export default function SettingsScreen() {
  const { syncStatus, isOnline } = useAppStore();
  const [household, setHousehold] = useState<HouseholdState | null>(null);
  const [syncing, setSyncing] = useState(false);
  const showToast = useToast();
  const report = (result: { title: string; message: string }) =>
    showToast({ message: `${result.title}. ${result.message}` });

  const syncNow = async () => {
    if (syncing) return;
    if (!isOnline) {
      report(SYNC_RESULT_COPY.offline);
      return;
    }
    setSyncing(true);
    try {
      await autoSync.runNow();
      report(SYNC_RESULT_COPY[useAppStore.getState().syncStatus]);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    void getHouseholdState().then(setHousehold);
  }, []);

  const preferences = usePreferences();
  const changeReminder = async (apply: (value: boolean) => void, value: boolean) => {
    if (value && !(await allowReminders())) {
      showToast({ message: 'Dozvoli obaveštenja za ovu aplikaciju u podešavanjima telefona.' });
      return;
    }
    apply(value);
  };

  /** Only the code, so it can be pasted straight into the field on the other phone. */
  const copyCode = async () => {
    if (!household) return;
    try {
      await Clipboard.setStringAsync(household.joinToken);
      showToast({ message: 'Kod je kopiran' });
    } catch {
      showToast({ message: 'Kopiranje nije uspelo. Prepiši kod iznad.' });
    }
  };

  const statusLabel = syncStatusLabel(syncStatus, isOnline);

  const joinUrl = household ? buildJoinUrl(household.joinToken) : null;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={screenOptions} />
      <ScrollView contentContainerStyle={styles.content}>
        {household ? (
          <View>
            <SectionTitle>Porodica</SectionTitle>
            <Card>
              <View>
                <Text style={styles.name}>{household.displayName}</Text>
                <Text style={styles.hint}>
                  Pokaži ovaj QR samo ukućanima. Ko ga skenira i upiše tvoje ime, ulazi u kuhinju kao ti.
                </Text>
              </View>
              {joinUrl ? (
                <View style={styles.qrWrap}>
                  <QRCode value={joinUrl} size={180} color={colors.text} backgroundColor={colors.surface} />
                </View>
              ) : null}
              <View style={styles.tokenBox}>
                <Text style={styles.tokenLabel}>Kod</Text>
                <Text style={styles.token} selectable>
                  {household.joinToken}
                </Text>
              </View>
              <Text style={styles.hint}>
                Menjaš telefon? Sačuvaj kod van njega. Uz isto ime vraća te na tvoje mesto u porodici.
              </Text>
              <Button title="Kopiraj kod" icon="copy-outline" variant="secondary" onPress={() => void copyCode()} />
            </Card>
          </View>
        ) : null}

        <View>
          <SectionTitle>Planiranje</SectionTitle>
          <Card>
            <View>
              <StepperRow
                label="Koliko vas je za stolom"
                value={String(preferences.servings)}
                onMinus={() => preferences.setServings(preferences.servings - 1)}
                onPlus={() => preferences.setServings(preferences.servings + 1)}
                minusDisabled={preferences.servings <= 1}
              />
              <Text style={styles.hint}>Sa toliko porcija počinje svaki novi obrok.</Text>
            </View>
            <View style={styles.divider} />
            <Text style={styles.value}>Šta planiramo</Text>
            <ChipToggleRow
              items={mealTypes}
              selected={preferences.plannedTypes}
              onToggle={(type) => preferences.togglePlannedType(type as MealType)}
            />
            <Text style={styles.hint}>Plan nudi prazna polja za izabrane obroke.</Text>
          </Card>
        </View>

        <View>
          <SectionTitle>Podsetnici</SectionTitle>
          <ListGroup>
            <ToggleRow
              framed={false}
              label="Sutrašnji obroci"
              subtitle="Svako veče u 19 h, uz napomenu iz recepta."
              value={preferences.remindMeals}
              onValueChange={(value) => void changeReminder(preferences.setRemindMeals, value)}
            />
            <ToggleRow
              framed={false}
              label="Provera kuhinje"
              subtitle="Nedeljom u 18 h."
              value={preferences.remindKitchen}
              onValueChange={(value) => void changeReminder(preferences.setRemindKitchen, value)}
            />
          </ListGroup>
        </View>

        <View>
          <SectionTitle>Sinhronizacija</SectionTitle>
          <Card>
            <View>
              <View style={styles.status}>
                <View style={[styles.dot, { backgroundColor: STATUS_COLOR[syncStatus] }]} />
                <Text style={styles.value}>{statusLabel}</Text>
              </View>
              {syncStatus === 'offline' ? null : <Text style={styles.hint}>{networkLabel(isOnline)}</Text>}
              <Text style={styles.hint}>
                Izmene se same šalju i preuzimaju. Drugi član porodice ih vidi bez ručnog osvežavanja.
              </Text>
            </View>
            <Button
              title="Sinhronizuj sada"
              icon="sync"
              variant="secondary"
              onPress={() => void syncNow()}
              loading={syncing}
            />
          </Card>
        </View>

        <Text style={styles.version}>Verzija {appConfig.expo.version}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  name: {
    ...typography.h2,
    color: colors.text,
  },
  value: {
    ...typography.h3,
    color: colors.text,
  },
  hint: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  qrWrap: {
    alignSelf: 'center',
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tokenBox: {
    padding: spacing.md,
    borderRadius: radii.field,
    backgroundColor: colors.surfaceAlt,
  },
  tokenLabel: {
    ...typography.label,
    color: colors.textMuted,
  },
  token: {
    ...typography.bodySmallStrong,
    color: colors.text,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
  },
  version: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
