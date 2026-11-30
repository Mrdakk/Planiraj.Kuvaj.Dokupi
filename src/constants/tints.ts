import type { MealType } from '@/constants/categories';
import { categoryTints, colors, mealColors } from '@/constants/theme';

/** Tile color of a recipe: its first meal of the day. */
export function recipeTint(mealTypes: readonly MealType[] | undefined): string {
  const first = mealTypes?.[0];
  return first ? mealColors[first].soft : colors.surfaceAlt;
}

/** Tile color of an ingredient: its kitchen category or store section. */
export function categoryTint(category: string | null | undefined): string {
  return (category && categoryTints[category]) || colors.surfaceAlt;
}
