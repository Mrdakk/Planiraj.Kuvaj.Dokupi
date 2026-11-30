import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography } from '@/constants/theme';

/** Olive label above a group, with an optional quiet detail at the end. */
export function SectionTitle({
  children,
  detail,
  inset = false,
  style,
}: {
  children: ReactNode;
  detail?: string;
  /** On a screen where groups are inset from the page edge. */
  inset?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.row, inset && styles.inset, style]}>
      <Text style={styles.title} accessibilityRole="header">
        {children}
      </Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  inset: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  title: {
    ...typography.overline,
    color: colors.success,
  },
  detail: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
