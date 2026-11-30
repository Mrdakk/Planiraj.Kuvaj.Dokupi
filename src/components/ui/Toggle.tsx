import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet } from 'react-native';
import { colors, hit, radii, shadows } from '@/constants/theme';

const TRACK = { width: 48, height: 28 };
const THUMB = 22;
const INSET = 3;

/** On/off switch that looks the same on every phone, unlike the system one. */
export function Toggle({
  value,
  onValueChange,
  label,
}: {
  value: boolean;
  /** Left out when the whole row around it is the switch. */
  onValueChange?: (value: boolean) => void;
  label?: string;
}) {
  const position = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(position, {
      toValue: value ? 1 : 0,
      duration: 160,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [value, position]);

  const translateX = position.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TRACK.width - THUMB - INSET * 2],
  });
  const track = (
    <Animated.View style={[styles.track, value && styles.on]}>
      <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]} />
    </Animated.View>
  );

  if (!onValueChange) return track;
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      hitSlop={hit.slop}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
    >
      {track}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    ...TRACK,
    padding: INSET,
    borderRadius: radii.pill,
    backgroundColor: colors.borderStrong,
  },
  on: {
    backgroundColor: colors.success,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radii.pill,
    backgroundColor: colors.switchThumb,
    ...shadows.md,
  },
});
