import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppSheet } from '@/components/ui/AppSheet';
import { Field, PickerButton } from '@/components/ui/Field';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { SearchField } from '@/components/ui/SearchField';
import { colors, iconSize, spacing, typography } from '@/constants/theme';
import { getRecipeEmoji } from '@/constants/emojis';
import { recipeTint } from '@/constants/tints';
import { recipeListSubtitle } from '@/features/recipes/classification';
import { filterRecipes } from '@/features/recipes/search';
import type { Recipe } from '@/types';

export function RecipePickerField({
  label = 'Recept',
  value,
  recipes,
  onChange,
  placeholder = 'Izaberi recept',
  disabled = false,
}: {
  label?: string;
  value: string;
  recipes: Recipe[];
  onChange: (recipeId: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = recipes.find((recipe) => recipe.id === value);
  const filtered = useMemo(() => filterRecipes(recipes, query), [recipes, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <Field label={label}>
      <PickerButton
        label={label}
        value={selected?.name ?? null}
        placeholder={placeholder}
        disabled={disabled}
        leading={
          selected ? (
            <Text style={styles.emoji}>{getRecipeEmoji(selected.name, selected.emoji)}</Text>
          ) : (
            <Ionicons name="restaurant-outline" size={iconSize.md - 2} color={colors.primary} />
          )
        }
        onPress={() => setOpen(true)}
      />

      <AppSheet
        visible={open}
        onClose={close}
        title="Izaberi recept"
        icon="restaurant-outline"
        header={<SearchField value={query} onChangeText={setQuery} placeholder="Traži recept" />}
      >
        {filtered.length === 0 ? (
          <Text style={styles.empty}>Nema recepta za ovu pretragu.</Text>
        ) : (
          <ListGroup>
            {filtered.map((recipe) => (
              <ListRow
                key={recipe.id}
                emoji={getRecipeEmoji(recipe.name, recipe.emoji)}
                tint={recipeTint(recipe.mealTypes)}
                title={recipe.name}
                subtitle={recipeListSubtitle(recipe)}
                selected={recipe.id === value}
                onPress={() => {
                  onChange(recipe.id);
                  close();
                }}
              />
            ))}
          </ListGroup>
        )}
      </AppSheet>
    </Field>
  );
}

const styles = StyleSheet.create({
  emoji: {
    ...typography.emojiSmall,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
});
