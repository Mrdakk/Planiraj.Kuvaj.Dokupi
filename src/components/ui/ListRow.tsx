import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, hit, layout, spacing, typography } from '@/constants/theme';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { NewBadge } from '@/components/ui/NewBadge';
import type { ReactNode } from 'react';

interface ListRowProps {
  emoji: string;
  title: string;
  subtitle?: string;
  trailing?: string;
  trailingColor?: string;
  trailingNode?: ReactNode;
  /** Non-interactive label at the end of the row, e.g. "Fali 2". */
  badge?: ReactNode;
  /** Makes the trailing amount its own tap target (e.g. open a quantity sheet). */
  onTrailingPress?: () => void;
  dayLabel?: string;
  dateLabel?: string | number;
  checked?: boolean;
  /**
   * Shows a checkbox. With a checkbox the whole row toggles it, so a shopper can't miss;
   * `onPress` then becomes the long press.
   */
  showCheck?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  onToggleCheck?: () => void;
  showNew?: boolean;
  highlighted?: boolean;
  /** Greyed out: the item is out of stock. Red is reserved for real problems. */
  muted?: boolean;
  plain?: boolean;
  accessibilityHint?: string;
}

/**
 * One list row. The emoji is decoration only: it never takes taps, so a tap meant
 * for the checkbox can't open the emoji picker. Emojis are changed on the item's own screen.
 */
export function ListRow({
  emoji,
  title,
  subtitle,
  trailing,
  trailingColor = colors.textSecondary,
  trailingNode,
  badge,
  onTrailingPress,
  dayLabel,
  dateLabel,
  checked,
  showCheck,
  onPress,
  onLongPress,
  onToggleCheck,
  showNew = false,
  highlighted = false,
  muted = false,
  plain = false,
  accessibilityHint,
}: ListRowProps) {
  const rowPress = showCheck ? onToggleCheck : onPress;
  const rowLongPress = showCheck ? (onLongPress ?? onPress) : onLongPress;

  // Controls at the end sit beside the row's own touch area, never inside it, so screen
  // readers reach both.
  const control = trailingNode ? (
    trailingNode
  ) : trailing && onTrailingPress ? (
    <Pressable
      onPress={onTrailingPress}
      hitSlop={hit.slop}
      accessibilityRole="button"
      accessibilityLabel={`Promeni količinu: ${title}, ${trailing}`}
      style={({ pressed }) => [styles.trailingButton, pressed && styles.pressed]}
    >
      <Text style={[styles.trailing, { color: trailingColor }]}>{trailing}</Text>
    </Pressable>
  ) : null;

  return (
    <View style={[styles.row, plain ? styles.plain : null, highlighted ? styles.highlighted : null]}>
    <Pressable
      onPress={rowPress}
      onLongPress={rowLongPress}
      disabled={!rowPress && !rowLongPress}
      accessibilityRole={showCheck ? 'checkbox' : rowPress ? 'button' : undefined}
      accessibilityState={showCheck ? { checked: !!checked } : undefined}
      accessibilityLabel={showCheck ? title : undefined}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.main,
        pressed && (rowPress || rowLongPress) ? styles.pressed : null,
      ]}
    >
      {dayLabel != null ? (
        <View style={styles.dayCol}>
          <Text style={styles.dayText}>{dayLabel}</Text>
          {dateLabel != null ? <Text style={styles.dateText}>{dateLabel}</Text> : null}
        </View>
      ) : null}

      {showCheck ? (
        <View style={styles.check}>
          <Ionicons
            name={checked ? 'checkbox' : 'square-outline'}
            size={26}
            color={checked ? colors.primary : colors.textMuted}
          />
        </View>
      ) : null}

      <View style={muted ? styles.mutedBadge : null}>
        <EmojiBadge emoji={emoji} size={layout.listEmoji} name={title} />
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, muted && styles.mutedTitle, checked && styles.checked]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {showNew ? <NewBadge /> : null}
        </View>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {badge}

      {!control && trailing ? (
        <Text style={[styles.trailing, { color: trailingColor }]}>{trailing}</Text>
      ) : null}
    </Pressable>
    {control ? <View style={styles.control}>{control}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  control: {
    paddingRight: spacing.md,
  },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.7,
  },
  highlighted: {
    backgroundColor: colors.primarySoft,
  },
  plain: {
    backgroundColor: 'transparent',
  },
  mutedBadge: {
    opacity: 0.5,
  },
  dayCol: {
    width: layout.dayColumnWidth,
    alignItems: 'flex-start',
  },
  dayText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  dateText: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '700',
    marginTop: spacing.xxs,
  },
  check: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
  },
  mutedTitle: {
    color: colors.textMuted,
    fontWeight: '500',
  },
  checked: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
    fontWeight: '400',
  },
  subtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xxs,
  },
  trailingButton: {
    minHeight: hit.min - spacing.sm,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: spacing.sm,
    backgroundColor: colors.surfaceAlt,
  },
  trailing: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
});
