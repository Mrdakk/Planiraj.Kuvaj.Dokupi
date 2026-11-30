import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppSheet, SheetFooter } from '@/components/ui/AppSheet';
import { amountStep, Stepper } from '@/components/ui/Stepper';
import { colors, hit, radii, spacing, typography } from '@/constants/theme';
import { useUpdatePantryItem } from '@/hooks/usePantryItems';
import { formatAmount } from '@/lib/formatQuantity';
import type { PantryItem } from '@/types';

function round(value: number): number {
  return Math.round(Math.max(0, value) * 1000) / 1000;
}

/** Quick change of a kitchen amount: − / + and "used half", "used all", "+ a pack". */
export function PantryQuantitySheet({
  item,
  name,
  onClose,
}: {
  item: PantryItem | null;
  name: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const update = useUpdatePantryItem();
  const [quantity, setQuantity] = useState(0);

  useEffect(() => {
    if (item) setQuantity(item.quantity);
  }, [item]);

  if (!item) return <AppSheet visible={false} onClose={onClose} title="" />;

  const step = amountStep(item.unit, Math.max(item.quantity, 1));
  const pack = item.unit === 'g' || item.unit === 'ml' ? 500 : 1;
  const quick: { label: string; value: number }[] = [
    { label: 'Potrošeno pola', value: round(quantity / 2) },
    { label: 'Sve potrošeno', value: 0 },
    { label: `+ ${formatAmount(pack, item.unit)}`, value: round(quantity + pack) },
  ];

  const save = () => {
    update.mutate({ ...item, quantity: round(quantity), updatedAt: new Date().toISOString() }, { onSuccess: onClose });
  };

  return (
    <AppSheet
      visible
      onClose={onClose}
      title={name}
      subtitle={`Sad imaš ${formatAmount(item.quantity, item.unit)}`}
      icon="basket-outline"
      footer={<SheetFooter confirmLabel="Sačuvaj" onConfirm={save} onCancel={onClose} loading={update.isPending} />}
    >
      <View style={styles.row}>
        <Text style={styles.label}>Količina</Text>
        <Stepper
          label="Količina"
          value={formatAmount(quantity, item.unit)}
          onMinus={() => setQuantity((value) => round(value - step))}
          onPlus={() => setQuantity((value) => round(value + step))}
          minusDisabled={quantity <= 0}
        />
      </View>
      <View style={styles.chips}>
        {quick.map((option) => (
          <Pressable
            key={option.label}
            onPress={() => setQuantity(option.value)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <Text style={styles.chipText}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        onPress={() => {
          onClose();
          router.push(`/pantry/${item.id}`);
        }}
        accessibilityRole="button"
        style={styles.link}
      >
        <Text style={styles.linkText}>Rok, napomena i ostalo ›</Text>
      </Pressable>
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    ...typography.h3,
    color: colors.text,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  chip: {
    minHeight: hit.min - spacing.sm,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: {
    ...typography.bodySmall,
    color: colors.text,
  },
  pressed: {
    opacity: 0.7,
  },
  link: {
    minHeight: hit.min,
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  linkText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primary,
  },
});
