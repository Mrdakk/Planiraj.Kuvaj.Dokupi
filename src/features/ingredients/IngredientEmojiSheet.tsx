import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppSheet } from '@/components/ui/AppSheet';
import { Button } from '@/components/ui/Button';
import { INGREDIENT_EMOJI_OPTIONS } from '@/constants/ingredientEmojis';
import { colors, layout, radii, spacing, typography } from '@/constants/theme';
import { displayIngredientName } from '@/lib/ingredientNames';
import { sentenceCase } from '@/lib/sentenceCase';
import { useUpdateIngredient } from '@/hooks/useIngredients';
import type { Ingredient } from '@/types';

export function IngredientEmojiSheet({
  ingredient,
  onClose,
}: {
  ingredient: Ingredient | null;
  onClose: () => void;
}) {
  const update = useUpdateIngredient();
  const [saving, setSaving] = useState(false);
  const name = ingredient ? displayIngredientName(ingredient.name) : '';

  const choose = (emoji: string | null) => {
    if (!ingredient || saving) return;
    setSaving(true);
    update.mutate(
      {
        ...ingredient,
        emoji,
        emojiSource: emoji ? 'user' : null,
        updatedAt: new Date().toISOString(),
      },
      {
        onSettled: () => {
          setSaving(false);
          onClose();
        },
      }
    );
  };

  return (
    <AppSheet
      visible={ingredient !== null}
      onClose={onClose}
      title="Ikonica namirnice"
      subtitle={name ? sentenceCase(name) : undefined}
      icon="happy-outline"
      footer={
        <Button
          title="Vrati automatsku"
          icon="refresh"
          variant="outline"
          onPress={() => choose(null)}
          disabled={saving}
        />
      }
    >
      <View style={styles.grid}>
        {INGREDIENT_EMOJI_OPTIONS.map((option) => {
          const selected = ingredient?.emojiSource === 'user' && ingredient.emoji === option.emoji;
          return (
            <Pressable
              key={option.emoji}
              onPress={() => choose(option.emoji)}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.cell, pressed && styles.cellPressed, selected && styles.cellSelected]}
            >
              <Text style={styles.emoji}>{option.emoji}</Text>
            </Pressable>
          );
        })}
      </View>
    </AppSheet>
  );
}

export function useIngredientEmojiEditor() {
  const [ingredient, setIngredient] = useState<Ingredient | null>(null);
  return {
    editIngredientEmoji: setIngredient,
    ingredientEmojiSheet: (
      <IngredientEmojiSheet ingredient={ingredient} onClose={() => setIngredient(null)} />
    ),
  };
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  cell: {
    width: layout.emojiCell,
    height: layout.emojiCell,
    borderRadius: radii.field,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellPressed: {
    backgroundColor: colors.track,
  },
  cellSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  emoji: {
    ...typography.emoji,
  },
});
