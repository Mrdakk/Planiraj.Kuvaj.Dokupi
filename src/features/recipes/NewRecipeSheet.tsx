import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppSheet } from '@/components/ui/AppSheet';
import { colors, hit, radii, spacing, typography } from '@/constants/theme';

type IconName = keyof typeof Ionicons.glyphMap;

const OPTIONS: { icon: IconName; title: string; subtitle: string; href: string }[] = [
  { icon: 'link-outline', title: 'Nalepi link', subtitle: 'Sajt, TikTok, Reels, Shorts', href: '/recipes/import?mode=link' },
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
      icon="add-circle-outline"
    >
      <View style={styles.options}>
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
              <Ionicons name={option.icon} size={22} color={colors.primary} />
            </View>
            <View style={styles.text}>
              <Text style={styles.title}>{option.title}</Text>
              <Text style={styles.subtitle}>{option.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: hit.min + spacing.xl,
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.7,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radii.button,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
  title: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
});
