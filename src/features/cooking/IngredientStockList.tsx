import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { ListRow } from '@/components/ui/ListRow';
import { StatusPill } from '@/components/ui/StockPill';
import { getIngredientEmoji } from '@/constants/emojis';
import { colors, radii, spacing, typography } from '@/constants/theme';
import { buildConsumptionPreview } from '@/features/cooking/service';
import { queryKeys } from '@/hooks/queryKeys';
import { formatAmount } from '@/lib/formatQuantity';
import { displayIngredientName } from '@/lib/ingredientNames';
import type { Ingredient, Meal } from '@/types';

export interface StockLine {
  id: string;
  ingredientId: string;
  name: string;
  quantity: number;
  unit: string;
  notes?: string | null;
  optional?: boolean;
}

/**
 * Kitchen stock for each ingredient of a recipe at the given servings. Refreshes when
 * the kitchen changes.
 */
export function useIngredientStock(recipeId: string | null | undefined, baseServings: number, servings: number) {
  return useQuery({
    queryKey: [...queryKeys.pantryItems, 'ingredient-stock', recipeId, baseServings, servings],
    enabled: !!recipeId,
    queryFn: async () => {
      const probe: Meal = {
        id: `stock-${recipeId}`,
        mealPlanId: 'stock',
        date: '2099-01-01',
        mealType: 'Ručak',
        recipeId: recipeId ?? null,
        servings,
        notes: null,
        isCooked: false,
        createdAt: '',
        updatedAt: '',
      };
      const preview = await buildConsumptionPreview(probe, baseServings, new Map());
      return new Map(preview.items.map((item) => [item.ingredientId, item]));
    },
  });
}

/**
 * Ingredients as one compact list: what is missing goes first and says how much,
 * the rest has a green tick.
 */
export function IngredientStockList({
  lines,
  stock,
  ingredients,
  hideStatus = false,
}: {
  lines: StockLine[];
  stock: Map<string, { available: number; quantity: number; trackPresence: boolean }> | undefined;
  ingredients: Ingredient[];
  /** For cooked meals the kitchen was already reduced, so status means nothing. */
  hideStatus?: boolean;
}) {
  const ingredientById = new Map(ingredients.map((item) => [item.id, item]));
  const shortOf = (line: StockLine) => {
    const entry = stock?.get(line.ingredientId);
    if (!entry || hideStatus || line.optional) return 0;
    if (entry.trackPresence) return entry.available > 0 ? 0 : 1;
    return Math.max(0, line.quantity - entry.available);
  };
  const sorted = [...lines].sort((a, b) => Number(shortOf(b) > 0) - Number(shortOf(a) > 0));
  const missingCount = sorted.filter((line) => shortOf(line) > 0).length;

  return (
    <View>
      <Text style={styles.title}>
        Sastojci
        {!hideStatus && stock ? (missingCount > 0 ? ` · fali ${missingCount}` : ' · sve imaš') : ''}
      </Text>
      <View style={styles.group}>
        {sorted.map((line) => {
          const ingredient = ingredientById.get(line.ingredientId);
          const name = displayIngredientName(line.name || ingredient?.name || 'Sastojak');
          const missing = shortOf(line);
          const presence = stock?.get(line.ingredientId)?.trackPresence;
          return (
            <ListRow
              key={line.id}
              emoji={getIngredientEmoji(name, ingredient?.category, ingredient?.emoji, ingredient?.emojiSource)}
              title={name}
              subtitle={[formatAmount(line.quantity, line.unit), line.notes].filter(Boolean).join(' · ')}
              trailing={missing > 0 ? (presence ? 'nema' : `fali ${formatAmount(missing, line.unit)}`) : undefined}
              trailingColor={colors.danger}
              badge={
                line.optional ? (
                  <StatusPill label="Po želji" tone="neutral" />
                ) : missing === 0 && stock && !hideStatus ? (
                  <Ionicons name="checkmark" size={20} color={colors.success} accessibilityLabel="imaš" />
                ) : null
              }
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.overline,
    color: colors.success,
    marginBottom: spacing.sm,
  },
  group: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
});
