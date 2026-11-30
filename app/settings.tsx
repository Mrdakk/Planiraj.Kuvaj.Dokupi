import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import appConfig from '../app.json';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { colors, hit, radii, spacing, typography } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stepper } from '@/components/ui/Stepper';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { useToast } from '@/components/ui/Toast';
import { mealTypes } from '@/constants/categories';
import { allowReminders } from '@/features/reminders/schedule';
import { usePreferences } from '@/store/preferences';
import { useAppStore, type AppState } from '@/store/appStore';
import { autoSync } from '@/sync/runtime';
import { getHouseholdState } from '@/features/household/state';
import { buildJoinUrl, recoveryText } from '@/features/household/membership';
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

  const saveCode = () => {
    if (!household) return;
    Share.share({ message: recoveryText(household.displayName, household.joinToken) }).catch(() =>
      showToast({ message: 'Deljenje nije uspelo. Prepiši kod iznad.' })
    );
  };

  const statusLabel = syncStatusLabel(syncStatus, isOnline);

  const joinUrl = household ? buildJoinUrl(household.joinToken) : null;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={screenOptions} />
      <ScrollView contentContainerStyle={styles.content}>
        {household ? (
          <Card style={styles.card}>
            <Text style={styles.label}>Porodica</Text>
            <Text style={styles.value}>{household.displayName}</Text>
            <Text style={styles.hint}>
              Pokaži ovaj QR samo ukućanima. Ko ga skenira i upiše tvoje ime, ulazi u kuhinju
              kao ti.
            </Text>
            {joinUrl ? (
              <View style={styles.qrWrap}>
                <QRCode value={joinUrl} size={196} />
              </View>
            ) : null}
            <Text style={styles.label}>Kod</Text>
            <Text style={styles.token} selectable>
              {household.joinToken}
            </Text>
            <Text style={[styles.hint, styles.gap]}>
              Menjaš telefon? Sačuvaj kod van njega. Uz isto ime vraća te na tvoje mesto u porodici.
            </Text>
            <Button title="Sačuvaj kod" variant="secondary" onPress={saveCode} style={styles.saveCode} />
          </Card>
        ) : null}

        <Card style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.value}>Koliko vas je za stolom</Text>
            <Stepper
              label="Porcije"
              value={String(preferences.servings)}
              onMinus={() => preferences.setServings(preferences.servings - 1)}
              onPlus={() => preferences.setServings(preferences.servings + 1)}
              minusDisabled={preferences.servings <= 1}
            />
          </View>
          <Text style={styles.hint}>Sa toliko porcija počinje svaki novi obrok.</Text>
          <Text style={[styles.value, styles.gap]}>Šta planiramo</Text>
          <View style={styles.chips}>
            {mealTypes.map((type) => {
              const on = preferences.plannedTypes.includes(type);
              return (
                <Pressable
                  key={type}
                  onPress={() => preferences.togglePlannedType(type)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[styles.chip, on && styles.chipOn]}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{type}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.hint}>Plan nudi prazna polja za izabrane obroke.</Text>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.label}>Podsetnici</Text>
          <ToggleRow
            label="Sutrašnji obroci"
            subtitle="Svako veče u 19 h, uz napomenu iz recepta."
            value={preferences.remindMeals}
            onValueChange={(value) => void changeReminder(preferences.setRemindMeals, value)}
          />
          <ToggleRow
            label="Provera kuhinje"
            subtitle="Nedeljom u 18 h."
            value={preferences.remindKitchen}
            onValueChange={(value) => void changeReminder(preferences.setRemindKitchen, value)}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.label}>Sinhronizacija porodice</Text>
          <Text style={styles.value}>{statusLabel}</Text>
          <Text style={styles.hint}>{networkLabel(isOnline)}</Text>
          <Text style={styles.hint}>
            Izmene se same šalju i preuzimaju. Drugi član porodice ih vidi bez ručnog osvežavanja.
          </Text>
        </Card>

        <Button
          title="Sinhronizuj sada"
          variant="secondary"
          onPress={() => void syncNow()}
          loading={syncing}
          style={styles.card}
        />

        <Card style={styles.card}>
          <Text style={styles.label}>Verzija</Text>
          <Text style={styles.value}>{appConfig.expo.version}</Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  saveCode: {
    marginTop: spacing.sm,
  },
  gap: {
    marginTop: spacing.lg,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  chip: {
    minHeight: hit.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.bodySmall,
    color: colors.text,
  },
  chipTextOn: {
    color: colors.onPrimary,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
  },
  card: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  value: {
    ...typography.h3,
    color: colors.text,
    marginTop: spacing.xs,
  },
  hint: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  qrWrap: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  token: {
    ...typography.bodySmall,
    color: colors.text,
    marginTop: spacing.xs,
  },
});
