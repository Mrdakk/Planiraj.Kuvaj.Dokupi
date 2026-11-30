import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, hit, radii, shadows, spacing, typography } from '@/constants/theme';

interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.track,
    borderRadius: radii.field,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  segment: {
    flex: 1,
    minHeight: hit.min - spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.tag,
  },
  segmentActive: {
    backgroundColor: colors.surface,
    ...shadows.md,
  },
  label: {
    ...typography.bodySmallStrong,
    color: colors.textSecondary,
  },
  labelActive: {
    color: colors.primary,
  },
});
