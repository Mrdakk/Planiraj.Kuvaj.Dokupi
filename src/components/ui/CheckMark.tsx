import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radii } from '@/constants/theme';

/** Round check, the same for "in the cart", "cooked" and "chosen". Not tappable by itself. */
export function CheckMark({ checked, size = 28 }: { checked: boolean; size?: number }) {
  return (
    <View style={[styles.circle, { width: size, height: size }, checked && styles.checked]}>
      {checked ? <Ionicons name="checkmark" size={Math.round(size * 0.62)} color={colors.onPrimary} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
});
