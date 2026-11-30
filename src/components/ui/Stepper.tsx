import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, hit, radii, spacing, typography } from '@/constants/theme';

/** − value + control for servings and amounts. */
export function Stepper({
  value,
  onMinus,
  onPlus,
  minusDisabled = false,
  plusDisabled = false,
  label,
}: {
  value: string;
  onMinus: () => void;
  onPlus: () => void;
  minusDisabled?: boolean;
  plusDisabled?: boolean;
  /** Spoken name, e.g. "Porcije". */
  label?: string;
}) {
  return (
    <View style={styles.wrap} accessibilityLabel={label ? `${label}: ${value}` : value}>
      <Pressable
        onPress={onMinus}
        disabled={minusDisabled}
        accessibilityRole="button"
        accessibilityLabel={label ? `Smanji ${label.toLowerCase()}` : 'Smanji'}
        style={({ pressed }) => [styles.button, pressed && styles.pressed, minusDisabled && styles.disabled]}
      >
        <Ionicons name="remove" size={20} color={colors.text} />
      </Pressable>
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
      <Pressable
        onPress={onPlus}
        disabled={plusDisabled}
        accessibilityRole="button"
        accessibilityLabel={label ? `Povećaj ${label.toLowerCase()}` : 'Povećaj'}
        style={({ pressed }) => [styles.button, pressed && styles.pressed, plusDisabled && styles.disabled]}
      >
        <Ionicons name="add" size={20} color={colors.text} />
      </Pressable>
    </View>
  );
}

/** Sensible step for an amount: 50 g, 0.1 kg, one piece. */
export function amountStep(unit: string, quantity: number): number {
  if (unit === 'g' || unit === 'ml') return quantity >= 200 ? 50 : 10;
  if (unit === 'kg' || unit === 'l') return 0.1;
  return quantity > 0 && quantity < 1 ? 0.25 : 1;
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  button: {
    width: hit.min,
    height: hit.min - spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.3,
  },
  value: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
    minWidth: 56,
    textAlign: 'center',
  },
});
