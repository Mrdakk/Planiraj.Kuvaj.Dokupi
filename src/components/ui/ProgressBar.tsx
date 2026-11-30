import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radii } from '@/constants/theme';

/** `value` from 0 to 1. */
export function ProgressBar({
  value,
  tone = 'primary',
  style,
}: {
  value: number;
  tone?: 'primary' | 'success';
  style?: StyleProp<ViewStyle>;
}) {
  const share = Math.min(Math.max(value, 0), 1);
  return (
    <View
      style={[styles.track, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
    >
      <View
        style={[
          styles.fill,
          { width: `${share * 100}%`, backgroundColor: tone === 'success' ? colors.success : colors.primary },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.track,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});
