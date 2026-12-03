import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppSheet } from '@/components/ui/AppSheet';
import { ListGroup } from '@/components/ui/ListGroup';
import { colors, iconSize, layout, radii, spacing, typography } from '@/constants/theme';

type IconName = keyof typeof Ionicons.glyphMap;

const OPTIONS: { icon: IconName; title: string; subtitle: string; href: string }[] = [
  { icon: 'link-outline', title: 'Nalepi link', subtitle: 'Sajt, TikTok, Instagram, Facebook, YouTube', href: '/recipes/import?mode=link' },
  { icon: 'document-text-outline', title: 'Nalepi tekst', subtitle: 'Sastojci i koraci, kako god stoje', href: '/recipes/import?mode=text' },
  { icon: 'create-outline', title: 'Upiši ručno', subtitle: 'Polje po polje', href: '/recipes/create' },
];

/** "+ Novi" on Recepti: import from a link comes first because it is the fastest. */
export function NewRecipeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      title="Novi recept"
      subtitle="Najbrže je nalepiti link. Pre čuvanja vidiš pregled."
      icon="book-outline"
    >
      <ListGroup>
        {OPTIONS.map((option) => (
          <Pressable
            key={option.title}
            onPress={() => {
              onClose();
              router.push(option.href as never);
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}
          >
            <View style={styles.icon}>
              <Ionicons name={option.icon} size={iconSize.md} color={colors.primary} />
            </View>
            <View style={styles.text}>
              <Text style={styles.title}>{option.title}</Text>
              <Text style={styles.subtitle}>{option.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={iconSize.sm} color={colors.textMuted} />
          </Pressable>
        ))}
      </ListGroup>
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.rowHeight + spacing.sm,
    padding: spacing.md,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  icon: {
    width: layout.listEmoji,
    height: layout.listEmoji,
    borderRadius: radii.field,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
  title: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
