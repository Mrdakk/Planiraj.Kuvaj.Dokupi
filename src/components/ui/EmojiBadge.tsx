import { StyleSheet, Text, View } from 'react-native';
import { colors, layout } from '@/constants/theme';
import { getSaltShakerContents } from '@/constants/emojis';
import { SaltShakerIcon } from '@/components/ui/SaltShakerIcon';

/** Emoji on a soft rounded tile. The tint says what it is: category or meal of the day. */
export function EmojiBadge({
  emoji,
  size = layout.listEmoji,
  name,
  tint = colors.surfaceAlt,
}: {
  emoji: string;
  size?: number;
  name?: string;
  tint?: string;
}) {
  const shaker = emoji === '🧂' && name ? getSaltShakerContents(name) : null;

  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: Math.round(size * 0.3), backgroundColor: tint },
      ]}
    >
      {shaker ? (
        <SaltShakerIcon size={size} contents={shaker} />
      ) : (
        <Text style={{ fontSize: Math.round(size * 0.52), lineHeight: Math.round(size * 0.68) }}>{emoji}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
