import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, hit, iconSize, radii, spacing, typography } from '@/constants/theme';

/**
 * Small tappable pill. A chip that picks one of several is a button with `selected`; a chip
 * that turns on and off is a checkbox; without either it is a shortcut.
 */
export function Chip({
  label,
  onPress,
  selected,
  role = 'button',
  icon,
  emoji,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  role?: 'button' | 'checkbox';
  icon?: keyof typeof Ionicons.glyphMap;
  emoji?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={{ top: spacing.xs, bottom: spacing.xs }}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={role === 'checkbox' ? { checked: !!selected } : selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [
        styles.chip,
        pressed && styles.pressed,
        selected && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      {icon ? (
        <Ionicons name={icon} size={iconSize.xs} color={selected ? colors.onPrimary : colors.primary} />
      ) : null}
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + spacing.xxs,
    minHeight: hit.min - spacing.sm,
    minWidth: hit.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  disabled: {
    opacity: 0.4,
  },
  emoji: {
    fontSize: 15,
    lineHeight: 20,
  },
  text: {
    ...typography.bodySmallStrong,
    color: colors.textSecondary,
  },
  textSelected: {
    color: colors.onPrimary,
  },
});
