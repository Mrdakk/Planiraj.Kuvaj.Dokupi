import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, iconSize, layout, radii, shadows, spacing, typography } from '@/constants/theme';

/** The main "add" of a tab, in thumb reach. */
export function FabButton({
  title,
  icon = 'add',
  onPress,
}: {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={iconSize.md} color={colors.onPrimary} />
      <Text style={styles.text}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: layout.fabHeight,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    ...shadows.lg,
  },
  pressed: {
    backgroundColor: colors.primaryPressed,
  },
  text: {
    ...typography.button,
    color: colors.onPrimary,
  },
});
