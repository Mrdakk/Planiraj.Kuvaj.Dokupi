import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, hit, iconSize, layout, radii, spacing, typography } from '@/constants/theme';
import { CheckMark } from '@/components/ui/CheckMark';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { NewBadge } from '@/components/ui/NewBadge';
import { sentenceCase } from '@/lib/sentenceCase';
import type { ReactNode } from 'react';

interface ListRowProps {
  emoji: string;
  /** Background of the emoji tile. */
  tint?: string;
  title: string;
  subtitle?: string;
  /** "warning" for what needs attention soon, e.g. an expiry date. */
  subtitleTone?: 'muted' | 'warning';
  trailing?: string;
  trailingColor?: string;
  trailingNode?: ReactNode;
  /** Non-interactive label at the end of the row, e.g. "Fali 2". */
  badge?: ReactNode;
  /** Makes the trailing amount its own tap target (e.g. open a quantity sheet). */
  onTrailingPress?: () => void;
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
  favorite?: boolean;
  /** The current choice in a picker. */
  selected?: boolean;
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
  tint,
  title,
  subtitle,
  subtitleTone = 'muted',
  trailing,
  trailingColor = colors.textSecondary,
  trailingNode,
  badge,
  onTrailingPress,
  checked,
  showCheck,
  onPress,
  onLongPress,
  onToggleCheck,
  showNew = false,
  favorite = false,
  selected = false,
  muted = false,
  plain = false,
  accessibilityHint,
}: ListRowProps) {
  const rowPress = showCheck ? onToggleCheck : onPress;
  const rowLongPress = showCheck ? (onLongPress ?? onPress) : onLongPress;
  const pressable = !!rowPress || !!rowLongPress;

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
      style={({ pressed }) => [styles.amount, pressed && styles.amountPressed]}
    >
      <Text style={[styles.amountText, { color: trailingColor }]}>{trailing}</Text>
    </Pressable>
  ) : null;

  return (
    <View style={[styles.row, plain && styles.plain, selected && styles.selected]}>
      <Pressable
        onPress={rowPress}
        onLongPress={rowLongPress}
        disabled={!pressable}
        accessibilityRole={showCheck ? 'checkbox' : rowPress ? 'button' : undefined}
        accessibilityState={showCheck ? { checked: !!checked } : selected ? { selected } : undefined}
        accessibilityLabel={showCheck ? title : undefined}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [styles.main, pressed && pressable ? styles.pressed : null]}
      >
        {showCheck ? <CheckMark checked={!!checked} /> : null}

        <View style={muted || checked ? styles.faded : null}>
          <EmojiBadge emoji={emoji} name={title} tint={tint} />
        </View>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.title, muted && styles.mutedTitle, checked && styles.checked]}
              numberOfLines={1}
            >
              {sentenceCase(title)}
            </Text>
            {favorite ? (
              <Ionicons name="heart" size={14} color={colors.primary} accessibilityLabel="Omiljeni" />
            ) : null}
            {showNew ? <NewBadge /> : null}
          </View>
          {subtitle ? (
            <Text style={[styles.subtitle, subtitleTone === 'warning' && styles.warning]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {badge}

        {!control && trailing ? (
          <Text style={[styles.trailing, { color: trailingColor }]}>{trailing}</Text>
        ) : null}
        {selected ? <Ionicons name="checkmark" size={iconSize.md} color={colors.primary} /> : null}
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
  plain: {
    backgroundColor: 'transparent',
  },
  selected: {
    backgroundColor: colors.primarySoft,
  },
  control: {
    paddingRight: spacing.md,
  },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.rowHeight,
    paddingVertical: spacing.sm + spacing.xxs,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  faded: {
    opacity: 0.5,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + spacing.xxs,
  },
  title: {
    ...typography.bodyStrong,
    color: colors.text,
    flexShrink: 1,
    minWidth: 0,
  },
  mutedTitle: {
    color: colors.textMuted,
  },
  checked: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textMuted,
  },
  warning: {
    color: colors.warningStrong,
  },
  amount: {
    minHeight: hit.min - spacing.sm,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
  },
  amountPressed: {
    backgroundColor: colors.track,
  },
  amountText: {
    ...typography.bodySmallStrong,
  },
  trailing: {
    ...typography.bodySmallStrong,
  },
});
