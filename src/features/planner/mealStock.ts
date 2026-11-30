import type { CalculationResult } from '@/calculations/engine';
import { groupMissingByDay } from '@/features/missing/groupByDay';
import { partitionMissing } from '@/features/missing/partition';
import type { Meal, Recipe } from '@/types';

/**
 * mealId -> how many ingredients the kitchen can't cover for that meal. Stock covers
 * the earliest meals first, so a later meal shows what is really left to buy.
 */
export function missingCountByMeal(
  missing: CalculationResult[],
  meals: Meal[],
  recipes: Recipe[]
): Map<string, number> {
  const counts = new Map<string, number>();
  const bump = (mealId: string, by: number) => counts.set(mealId, (counts.get(mealId) ?? 0) + by);
  const { presence, counted } = partitionMissing(missing);
  for (const day of groupMissingByDay(counted, meals, recipes)) {
    for (const group of day.recipes) {
      for (const mealId of group.mealIds) bump(mealId, group.items.length);
    }
  }
  for (const item of presence) {
    for (const entry of item.meals) bump(entry.mealId, 1);
  }
  return counts;
}
