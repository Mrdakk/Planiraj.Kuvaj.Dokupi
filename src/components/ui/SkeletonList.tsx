import { StyleSheet, View } from 'react-native';
import { colors, layout, radii, spacing } from '@/constants/theme';

/** Grey outlines of rows shown while a list loads, instead of "Učitavanje...". */
export function SkeletonList({ rows = 5 }: { rows?: number }) {
  return (
    <View style={styles.wrap} accessibilityLabel="Učitavanje" accessibilityRole="progressbar">
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.row}>
          <View style={styles.badge} />
          <View style={styles.lines}>
            <View style={[styles.line, { width: `${70 - (index % 3) * 12}%` }]} />
            <View style={[styles.line, styles.short]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    minHeight: 60,
  },
  badge: {
    width: layout.listEmoji,
    height: layout.listEmoji,
    borderRadius: layout.listEmoji / 2,
    backgroundColor: colors.surfaceRaised,
  },
  lines: {
    flex: 1,
    gap: spacing.sm,
  },
  line: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.surfaceRaised,
  },
  short: {
    width: '35%',
  },
});
