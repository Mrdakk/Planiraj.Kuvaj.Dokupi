import { StyleSheet, View, type ViewProps } from 'react-native';
import { colors, radii, spacing } from '@/constants/theme';

/** White padded block. Lists of rows use `ListGroup` instead. */
export function Card({ children, style, ...rest }: ViewProps) {
  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
});
