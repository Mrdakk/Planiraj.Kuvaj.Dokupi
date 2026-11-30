import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, iconSize, layout, radii, spacing, typography } from '@/constants/theme';

/**
 * Label above, control, error or hint below. Fields carry no outer margin: the form or
 * sheet around them sets the gap.
 */
export function Field({
  label,
  error,
  hint,
  style,
  children,
}: {
  label?: string;
  error?: string;
  hint?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <View style={style}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

/** Two fields side by side. */
export function FieldRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

/** A field that opens a sheet: looks like an input, ends with a chevron. */
export function PickerButton({
  label,
  value,
  placeholder,
  leading,
  trailing = 'chevron-down',
  onPress,
  disabled = false,
  style,
}: {
  /** Spoken name; the visible label is in `Field`. */
  label: string;
  value: string | null;
  placeholder: string;
  leading?: ReactNode;
  trailing?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? placeholder}`}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.control, pressed && styles.pressed, disabled && styles.disabled, style]}
    >
      {leading}
      <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>
        {value ?? placeholder}
      </Text>
      {disabled ? null : <Ionicons name={trailing} size={iconSize.sm} color={colors.textMuted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.xs + spacing.xxs,
  },
  error: {
    ...typography.caption,
    color: colors.danger,
    marginTop: spacing.xs,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.controlHeight,
    paddingHorizontal: spacing.md + spacing.xxs,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  disabled: {
    opacity: 0.6,
  },
  value: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    minWidth: 0,
  },
  placeholder: {
    color: colors.textMuted,
  },
});
