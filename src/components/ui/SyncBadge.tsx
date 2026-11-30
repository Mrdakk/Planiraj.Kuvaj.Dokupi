import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppSheet } from '@/components/ui/AppSheet';
import { Button } from '@/components/ui/Button';
import { colors, hit, radii, spacing, typography } from '@/constants/theme';
import { useAppStore } from '@/store/appStore';
import { autoSync } from '@/sync/runtime';

/** Shown only when family members may be looking at different data. */
export function SyncBadge() {
  const isOnline = useAppStore((state) => state.isOnline);
  const syncStatus = useAppStore((state) => state.syncStatus);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const offline = !isOnline || syncStatus === 'offline';
  if (!offline && syncStatus !== 'error') return null;

  const retry = async () => {
    setBusy(true);
    try {
      await autoSync.runNow();
    } finally {
      setBusy(false);
      setOpen(false);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={hit.slop}
        accessibilityRole="button"
        accessibilityLabel={offline ? 'Van mreže' : 'Izmene se ne šalju'}
        style={({ pressed }) => [styles.badge, pressed && styles.pressed]}
      >
        <Ionicons name="cloud-offline-outline" size={16} color={colors.danger} />
        <Text style={styles.text}>{offline ? 'Van mreže' : 'Ne šalje se'}</Text>
      </Pressable>
      <AppSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={offline ? 'Nema veze sa serverom' : 'Neke izmene nisu poslate'}
        subtitle="Sve što uradiš ostaje na ovom telefonu i šalje se čim bude moguće. Ukućani do tada ne vide te izmene."
        icon="cloud-offline-outline"
      >
        <Button title="Sinhronizuj sada" onPress={() => void retry()} loading={busy} />
      </AppSheet>
    </>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: hit.min - spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerSoft,
  },
  text: {
    ...typography.label,
    color: colors.danger,
  },
  pressed: {
    opacity: 0.7,
  },
});
