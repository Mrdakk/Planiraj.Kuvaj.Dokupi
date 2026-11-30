import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, hit, iconSize, radii } from '@/constants/theme';

/** Round icon-only button. `plain` for screen headers, `outline` on the page, `soft` in sheets. */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'plain',
  size = 'md',
  color = colors.text,
  disabled = false,
  style,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  variant?: 'plain' | 'outline' | 'soft';
  size?: 'sm' | 'md';
  color?: string;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={hit.slop}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.small,
        variant === 'outline' && styles.outline,
        variant === 'soft' && styles.soft,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Ionicons name={icon} size={size === 'sm' ? iconSize.sm : iconSize.md} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: hit.min,
    height: hit.min,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: {
    width: 36,
    height: 36,
  },
  outline: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  soft: {
    backgroundColor: colors.surfaceAlt,
  },
  pressed: {
    backgroundColor: colors.track,
  },
  disabled: {
    opacity: 0.35,
  },
});
