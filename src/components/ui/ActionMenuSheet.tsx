import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppSheet } from '@/components/ui/AppSheet';
import { colors, hit, spacing, typography } from '@/constants/theme';

export interface MenuAction {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
}

/** The ⋯ menu: secondary actions live here so each screen keeps one main button. */
export function ActionMenuSheet({
  visible,
  title,
  actions,
  onClose,
}: {
  visible: boolean;
  title: string;
  actions: MenuAction[];
  onClose: () => void;
}) {
  return (
    <AppSheet visible={visible} onClose={onClose} title={title}>
      <View>
        {actions.map((action, index) => (
          <Pressable
            key={action.label}
            onPress={() => {
              onClose();
              action.onPress();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.row,
              index > 0 && styles.divider,
              action.destructive && index > 0 && styles.destructiveDivider,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={action.icon}
              size={22}
              color={action.destructive ? colors.danger : colors.textSecondary}
            />
            <Text style={[styles.label, action.destructive && styles.destructive]}>{action.label}</Text>
          </Pressable>
        ))}
      </View>
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: hit.min + spacing.sm,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
  },
  destructiveDivider: {
    borderTopColor: colors.border,
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    ...typography.body,
    color: colors.text,
  },
  destructive: {
    color: colors.danger,
    fontWeight: '600',
  },
});
