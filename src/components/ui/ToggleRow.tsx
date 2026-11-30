import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Toggle } from '@/components/ui/Toggle';
import { colors, layout, radii, spacing, typography } from '@/constants/theme';

interface ToggleRowProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  subtitle?: string;
  /** Inside a `ListGroup` or `Card` the row has no frame of its own. */
  framed?: boolean;
}

export function ToggleRow({ label, value, onValueChange, subtitle, framed = true }: ToggleRowProps) {
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={subtitle}
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [styles.row, framed && styles.framed, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <Toggle value={value} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.controlHeight,
    paddingHorizontal: spacing.md + spacing.xxs,
    paddingVertical: spacing.sm + spacing.xxs,
    backgroundColor: colors.surface,
  },
  framed: {
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
