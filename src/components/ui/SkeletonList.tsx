import { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { ListGroup } from '@/components/ui/ListGroup';
import { colors, layout, radii, spacing } from '@/constants/theme';

/** Breathing outlines of rows shown while a list loads, instead of "Učitavanje...". */
export function SkeletonList({ rows = 5 }: { rows?: number }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.wrap} accessibilityLabel="Učitavanje" accessibilityRole="progressbar">
      <ListGroup>
        {Array.from({ length: rows }, (_, index) => (
          <Animated.View key={index} style={[styles.row, { opacity: pulse }]}>
            <View style={styles.badge} />
            <View style={styles.lines}>
              <View style={[styles.line, { width: `${70 - (index % 3) * 12}%` }]} />
              <View style={[styles.line, styles.short]} />
            </View>
          </Animated.View>
        ))}
      </ListGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    minHeight: layout.rowHeight,
  },
  badge: {
    width: layout.listEmoji,
    height: layout.listEmoji,
    borderRadius: radii.field,
    backgroundColor: colors.track,
  },
  lines: {
    flex: 1,
    gap: spacing.sm,
  },
  line: {
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.track,
  },
  short: {
    width: '35%',
  },
});
