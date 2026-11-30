import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/constants/theme';

type Tone = 'ok' | 'missing' | 'neutral' | 'primary';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  ok: { bg: colors.successSoft, fg: colors.successStrong },
  missing: { bg: colors.dangerSoft, fg: colors.dangerStrong },
  neutral: { bg: colors.surfaceAlt, fg: colors.textSecondary },
  primary: { bg: colors.primarySoft, fg: colors.primaryStrong },
};

/** Small status label: "Sve imaš", "Fali 2", "Beleška". */
export function StatusPill({ label, tone }: { label: string; tone: Tone }) {
  const palette = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** "Sve imaš" when the kitchen covers everything, otherwise "Fali N". */
export function StockPill({ missingCount }: { missingCount: number }) {
  return missingCount === 0 ? (
    <StatusPill label="Sve imaš" tone="ok" />
  ) : (
    <StatusPill label={`Fali ${missingCount}`} tone="missing" />
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + spacing.xxs,
    paddingVertical: spacing.xxs + 1,
    flexShrink: 0,
  },
  text: {
    ...typography.label,
  },
});
