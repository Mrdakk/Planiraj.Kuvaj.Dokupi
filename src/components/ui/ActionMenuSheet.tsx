import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppSheet } from '@/components/ui/AppSheet';
import { colors, iconSize, layout, radii, spacing, typography } from '@/constants/theme';

export interface MenuAction {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
  /** Marks the current choice when the menu is a picker. */
  selected?: boolean;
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
  // The action may open another sheet, so it waits until this one is gone.
  const pending = useRef<MenuAction | null>(null);

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      onExited={() => {
        const action = pending.current;
        pending.current = null;
        action?.onPress();
      }}
      title={title}
    >
      <View>
        {actions.map((action) => {
          const color = action.destructive ? colors.danger : colors.primary;
          return (
            <Pressable
              key={action.label}
              onPress={() => {
                pending.current = action;
                onClose();
              }}
              accessibilityRole="button"
              accessibilityState={action.selected === undefined ? undefined : { selected: action.selected }}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={[styles.icon, action.destructive && styles.destructiveIcon]}>
                <Ionicons name={action.icon} size={iconSize.md - 2} color={color} />
              </View>
              <Text style={[styles.label, action.destructive && styles.destructive]}>{action.label}</Text>
              {action.selected ? <Ionicons name="checkmark" size={iconSize.md} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.rowHeight - spacing.xs,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.card,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  icon: {
    width: layout.listEmoji,
    height: layout.listEmoji,
    borderRadius: radii.field,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destructiveIcon: {
    backgroundColor: colors.dangerSoft,
  },
  label: {
    ...typography.bodyStrong,
    color: colors.text,
    flex: 1,
  },
  destructive: {
    color: colors.danger,
  },
});
