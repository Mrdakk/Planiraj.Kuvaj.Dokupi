import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, hit, iconSize, radii, spacing, typography } from '@/constants/theme';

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
      <StepButton
        icon="remove"
        label={label ? `Smanji ${label.toLowerCase()}` : 'Smanji'}
        onPress={onMinus}
        disabled={minusDisabled}
      />
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
      <StepButton
        icon="add"
        label={label ? `Povećaj ${label.toLowerCase()}` : 'Povećaj'}
        onPress={onPlus}
        disabled={plusDisabled}
      />
    </View>
  );
}

function StepButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: 'add' | 'remove';
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={spacing.xs}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Ionicons name={icon} size={iconSize.sm} color={colors.primaryStrong} />
    </Pressable>
  );
}

/** A stepper with its name in front: "Porcije  − 4 +". */
export function StepperRow({ label, ...stepper }: React.ComponentProps<typeof Stepper> & { label: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Stepper label={label} {...stepper} />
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
    padding: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  button: {
    width: hit.min - spacing.sm,
    height: hit.min - spacing.sm,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  pressed: {
    backgroundColor: colors.primarySoftPressed,
  },
  disabled: {
    opacity: 0.4,
  },
  value: {
    ...typography.bodySmallStrong,
    color: colors.text,
    minWidth: 60,
    paddingHorizontal: spacing.xs,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowLabel: {
    ...typography.h3,
    color: colors.text,
    flex: 1,
  },
});
