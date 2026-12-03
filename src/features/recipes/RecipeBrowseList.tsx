import { useMemo, useState } from 'react';
import { SectionList, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListCell } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { SearchField } from '@/components/ui/SearchField';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { StockPill } from '@/components/ui/StockPill';
import { colors, layout, mealColors, spacing } from '@/constants/theme';
import { recipeTint } from '@/constants/tints';
import { getRecipeEmoji } from '@/constants/emojis';
import { mealTypes, type MealType } from '@/constants/categories';
import { recipeListSubtitle } from '@/features/recipes/classification';
import { browseRecipes, groupRecipesByMealType } from '@/features/recipes/search';
import { formatShortDay, isCreatedToday } from '@/lib/dates';
import { useRecipeStock } from '@/hooks/useRecipes';
import { useLastCooked } from '@/hooks/useHistory';
import type { Recipe } from '@/types';

const FAVORITES = 'Omiljeni';
const COOKED = 'Skuvano';
const FILTERS = [FAVORITES, COOKED, ...mealTypes] as const;

/**
 * All recipes with search and one row of filters: favorites, recently cooked
 * (replaces the old History screen) and meal types.
 */
export function RecipeBrowseList({
  recipes,
  emptyTitle,
  emptyMessage,
}: {
  recipes: Recipe[];
  emptyTitle: string;
  emptyMessage: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const stock = useRecipeStock();
  const { data: lastCooked } = useLastCooked();

  const sections = useMemo((): { title: string; mealType: MealType | null; data: Recipe[] }[] => {
    const mealType = filter && (mealTypes as readonly string[]).includes(filter) ? (filter as MealType) : null;
    let visible = browseRecipes(recipes, search, mealType);
    if (filter === FAVORITES) {
      visible = visible.filter((recipe) => recipe.isFavorite);
    }
    if (filter === COOKED) {
      const cooked = visible
        .filter((recipe) => lastCooked?.has(recipe.id))
        .sort((a, b) => (lastCooked?.get(b.id) ?? '').localeCompare(lastCooked?.get(a.id) ?? ''));
      return cooked.length > 0 ? [{ title: 'Poslednje skuvano prvo', mealType: null, data: cooked }] : [];
    }
    const groups = mealType ? [{ type: mealType, recipes: visible }] : groupRecipesByMealType(visible);
    return groups
      .filter((group) => group.recipes.length > 0)
      .map((group) => ({
        title: group.type as string,
        mealType: (mealTypes as readonly string[]).includes(group.type) ? (group.type as MealType) : null,
        data: group.recipes,
      }));
  }, [filter, lastCooked, recipes, search]);

  if (recipes.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        message={emptyMessage}
        icon="book-outline"
      />
    );
  }

  const subtitleFor = (recipe: Recipe) => {
    if (filter === COOKED) {
      const date = lastCooked?.get(recipe.id);
      return date ? `Skuvano ${formatShortDay(date)}` : recipeListSubtitle(recipe);
    }
    return recipeListSubtitle(recipe);
  };

  return (
    <>
      <SearchField value={search} onChangeText={setSearch} placeholder="Traži recept" style={styles.search} />
      <ChipRow items={FILTERS} selected={filter} onSelect={setFilter} allLabel="Sve" />
      {sections.length === 0 ? (
        <EmptyState
          icon={filter === FAVORITES ? 'heart-outline' : filter === COOKED ? 'restaurant-outline' : 'search-outline'}
          title={filter === FAVORITES ? 'Nema omiljenih' : filter === COOKED ? 'Još ništa nije skuvano' : 'Nema rezultata'}
          message={
            filter === COOKED
              ? 'Označi obrok kao skuvan u planu.'
              : filter === FAVORITES
                ? 'Dodaj srce na receptu.'
                : 'Nema recepta za ovu pretragu.'
          }
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          renderSectionHeader={({ section }) => (
            <SectionTitle inset style={styles.sectionTitle}>
              {section.title}
            </SectionTitle>
          )}
          renderItem={({ item, index, section }) => {
            const recipeStock = stock.get(item.id);
            return (
              <ListCell first={index === 0} last={index === section.data.length - 1}>
                <ListRow
                  emoji={getRecipeEmoji(item.name, item.emoji)}
                  tint={section.mealType ? mealColors[section.mealType].soft : recipeTint(item.mealTypes)}
                  title={item.name}
                  favorite={item.isFavorite}
                  subtitle={subtitleFor(item)}
                  showNew={isCreatedToday(item.createdAt)}
                  badge={recipeStock && recipeStock.total > 0 ? <StockPill missingCount={recipeStock.missingCount} /> : null}
                  onPress={() => router.push(`/recipes/${item.id}`)}
                />
              </ListCell>
            );
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  search: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  list: {
    paddingBottom: layout.fabClearance,
  },
  sectionTitle: {
    backgroundColor: colors.background,
  },
});
