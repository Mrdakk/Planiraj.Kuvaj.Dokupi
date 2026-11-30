import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { IconButton } from '@/components/ui/IconButton';
import { colors, hit, spacing, typography } from '@/constants/theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  rightLabel?: string;
  onRightPress?: () => void;
  /** Small status next to the title, e.g. the sync badge. */
  accessory?: ReactNode;
  /** Extra content under the title row, e.g. week navigation. */
  children?: ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  rightIcon,
  rightLabel,
  onRightPress,
  accessory,
  children,
}: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <View style={styles.titles}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {accessory}
        {onRightPress && rightIcon ? (
          <IconButton icon={rightIcon} label={rightLabel ?? title} variant="outline" onPress={onRightPress} />
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: hit.min,
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
