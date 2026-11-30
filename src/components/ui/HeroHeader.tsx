import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { colors, iconSize, layout, radii, spacing, typography } from '@/constants/theme';
import { sentenceCase } from '@/lib/sentenceCase';

export interface HeroFact {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}

/** Top of a recipe, meal or ingredient: emoji on its color, title, quiet facts. */
export function HeroHeader({
  emoji,
  tint,
  title,
  subtitle,
  facts = [],
  onEmojiPress,
  emojiLabel,
  children,
}: {
  emoji: string;
  tint: string;
  title: string;
  subtitle?: string;
  facts?: HeroFact[];
  onEmojiPress?: () => void;
  emojiLabel?: string;
  children?: ReactNode;
}) {
  const badge = <EmojiBadge emoji={emoji} name={title} size={layout.heroEmoji} tint={colors.surface} />;
  return (
    <View style={[styles.hero, { backgroundColor: tint }]}>
      {onEmojiPress ? (
        <Pressable
          onPress={onEmojiPress}
          accessibilityRole="button"
          accessibilityLabel={emojiLabel}
          style={({ pressed }) => pressed && styles.pressed}
        >
          {badge}
          <View style={styles.edit}>
            <Ionicons name="pencil" size={14} color={colors.onPrimary} />
          </View>
        </Pressable>
      ) : (
        badge
      )}
      <Text style={styles.title} accessibilityRole="header">
        {sentenceCase(title)}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {facts.length > 0 ? (
        <View style={styles.facts}>
          {facts.map((fact) => (
            <View key={fact.label} style={styles.fact}>
              <Ionicons name={fact.icon} size={iconSize.xs} color={colors.textSecondary} />
              <Text style={styles.factText}>{fact.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.hero,
  },
  pressed: {
    opacity: 0.8,
  },
  edit: {
    position: 'absolute',
    right: -spacing.xs,
    bottom: -spacing.xs,
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.lg,
    rowGap: spacing.xs,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  factText: {
    ...typography.bodySmallStrong,
    color: colors.textSecondary,
  },
});
