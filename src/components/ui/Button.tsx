import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, iconSize, layout, radii, spacing, typography } from '@/constants/theme';

/**
 * primary: the one main action. secondary: another good choice, tinted. outline: neutral,
 * e.g. "Otkaži". danger: deletes something. ghost: text only, for the least important one.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const PALETTE: Record<ButtonVariant, { bg: string; pressed: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, pressed: colors.primaryPressed, fg: colors.onPrimary, border: 'transparent' },
  secondary: {
    bg: colors.primarySoft,
    pressed: colors.primarySoftPressed,
    fg: colors.primaryStrong,
    border: 'transparent',
  },
  outline: { bg: colors.surface, pressed: colors.surfacePressed, fg: colors.text, border: colors.border },
  danger: { bg: colors.danger, pressed: colors.dangerPressed, fg: colors.onPrimary, border: 'transparent' },
  ghost: { bg: 'transparent', pressed: colors.track, fg: colors.textSecondary, border: 'transparent' },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const inactive = disabled || loading;
  const palette = PALETTE[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? palette.pressed : palette.bg, borderColor: palette.border },
        disabled && !loading && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={iconSize.sm} color={palette.fg} /> : null}
          <Text style={[styles.text, { color: palette.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: layout.controlHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.button,
    borderWidth: 1,
  },
  disabled: {
    opacity: 0.4,
  },
  text: {
    ...typography.button,
    textAlign: 'center',
    flexShrink: 1,
  },
});
