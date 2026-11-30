import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { spacing } from '@/constants/theme';

export function IngredientEditActions({
  onRename,
  onLink,
}: {
  onRename: () => void;
  onLink: () => void;
}) {
  return (
    <View style={styles.row}>
      <Button title="Preimenuj" icon="create-outline" onPress={onRename} variant="secondary" style={styles.button} />
      <Button title="Poveži" icon="git-merge-outline" onPress={onLink} variant="secondary" style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
});
