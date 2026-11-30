import { StyleSheet, Text, View } from 'react-native';
import { ListGroup } from '@/components/ui/ListGroup';
import { colors, radii, spacing, typography } from '@/constants/theme';

/** Numbered recipe steps. */
export function StepList({ steps }: { steps: readonly string[] }) {
  return (
    <ListGroup>
      {steps.map((step, index) => (
        <View key={index} style={styles.row}>
          <View style={styles.number}>
            <Text style={styles.numberText}>{index + 1}</Text>
          </View>
          <Text style={styles.text}>{step}</Text>
        </View>
      ))}
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  number: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    ...typography.label,
    color: colors.primaryStrong,
  },
  text: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
});
