import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRow } from '@/components/ui/ListRow';
import { StockPill } from '@/components/ui/StockPill';
import { colors, layout, radii, spacing, typography } from '@/constants/theme';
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
  emptyActionTitle,
  onEmptyAction,
}: {
  recipes: Recipe[];
  emptyTitle: string;
  emptyMessage: string;
  emptyActionTitle?: string;
  onEmptyAction?: () => void;
}) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const stock = useRecipeStock();
  const { data: lastCooked } = useLastCooked();

  const sections = useMemo(() => {
    const mealType = filter && (mealTypes as readonly string[]).includes(filter) ? (filter as MealType) : null;
    let visible = browseRecipes(recipes, search, mealType);
    if (filter === FAVORITES) {
      visible = visible.filter((recipe) => recipe.isFavorite);
    }
    if (filter === COOKED) {
      const cooked = visible
        .filter((recipe) => lastCooked?.has(recipe.id))
        .sort((a, b) => (lastCooked?.get(b.id) ?? '').localeCompare(lastCooked?.get(a.id) ?? ''));
      return cooked.length > 0 ? [{ title: 'Poslednje skuvano prvo', data: cooked }] : [];
    }
    const groups = mealType ? [{ type: mealType, recipes: visible }] : groupRecipesByMealType(visible);
    return groups
      .filter((group) => group.recipes.length > 0)
      .map((group) => ({ title: group.type as string, data: group.recipes }));
  }, [filter, lastCooked, recipes, search]);

  if (recipes.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        message={emptyMessage}
        actionTitle={emptyActionTitle}
        onAction={onEmptyAction}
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
      <View style={styles.search}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Traži recept"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      </View>
      <ChipRow items={FILTERS} selected={filter} onSelect={setFilter} allLabel="Sve" />
      {sections.length === 0 ? (
        <Text style={styles.empty}>
          {filter === COOKED
            ? 'Još ništa nije skuvano. Označi obrok kao skuvan u planu.'
            : filter === FAVORITES
              ? 'Nema omiljenih recepata. Dodaj srce na receptu.'
              : 'Nema recepta za ovu pretragu.'}
        </Text>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled
          renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
          renderItem={({ item, index, section }) => {
            const recipeStock = stock.get(item.id);
            return (
              <View
                style={[
                  styles.cell,
                  index === 0 && styles.cellFirst,
                  index === section.data.length - 1 && styles.cellLast,
                ]}
              >
                <ListRow
                  emoji={getRecipeEmoji(item.name, item.emoji)}
                  title={item.isFavorite ? `${item.name} ♥` : item.name}
                  subtitle={subtitleFor(item)}
                  showNew={isCreatedToday(item.createdAt)}
                  badge={recipeStock && recipeStock.total > 0 ? <StockPill missingCount={recipeStock.missingCount} /> : null}
                  onPress={() => router.push(`/recipes/${item.id}`)}
                />
              </View>
            );
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: layout.controlHeight,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    paddingVertical: spacing.sm,
  },
  list: {
    paddingBottom: layout.fabClearance,
  },
  sectionTitle: {
    ...typography.overline,
    color: colors.success,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  cell: {
    marginHorizontal: spacing.lg,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  cellFirst: {
    borderTopColor: colors.border,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
  },
  cellLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: radii.card,
    borderBottomRightRadius: radii.card,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
});
