import type { MealType } from '@/constants/categories';
import { recipeHasMealType } from '@/features/recipes/classification';
import { dateKey } from '@/lib/dates';
import type { Meal, Recipe } from '@/types';

/** Meal types that get an empty "+ Ručak" slot on every coming day. */
export const DEFAULT_SLOT_TYPES: readonly MealType[] = ['Ručak', 'Večera'];

export interface PlanSlot {
  date: string;
  mealType: MealType;
}

/** Empty default slots (lunch, dinner) for today and later days of the week. */
export function emptySlots(
  weekDates: string[],
  meals: Meal[],
  today: string,
  types: readonly MealType[] = DEFAULT_SLOT_TYPES
): PlanSlot[] {
  const taken = new Set(meals.map((meal) => `${dateKey(meal.date)}:${meal.mealType}`));
  return weekDates.flatMap((date) =>
    date < today
      ? []
      : types.filter((type) => !taken.has(`${date}:${type}`)).map((mealType) => ({
          date,
          mealType,
        }))
  );
}

/**
 * Last week's meals moved onto the same weekday of this week, skipping past days
 * and slots that already hold that meal type. Note meals come along too.
 */
export function planRepeatOfWeek(previousMeals: Meal[], currentMeals: Meal[], today: string): {
  meal: Meal;
  date: string;
}[] {
  const taken = new Set(currentMeals.map((meal) => `${dateKey(meal.date)}:${meal.mealType}:${meal.recipeId ?? meal.notes}`));
  return previousMeals
    .map((meal) => ({ meal, date: shiftISODate(dateKey(meal.date), 7) }))
    .filter(({ meal, date }) => date >= today && !taken.has(`${date}:${meal.mealType}:${meal.recipeId ?? meal.notes}`))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Picks recipes for empty slots: those the kitchen covers best first, never one
 * already planned this week, never the same twice.
 */
export function pickSuggestionsForSlots(
  slots: PlanSlot[],
  recipes: Recipe[],
  missingCountById: Map<string, number>,
  plannedRecipeIds: Set<string>
): { slot: PlanSlot; recipe: Recipe }[] {
  const used = new Set(plannedRecipeIds);
  const picks: { slot: PlanSlot; recipe: Recipe }[] = [];
  const ranked = [...recipes].sort(
    (a, b) =>
      (missingCountById.get(a.id) ?? 99) - (missingCountById.get(b.id) ?? 99) ||
      Number(b.isFavorite) - Number(a.isFavorite) ||
      a.name.localeCompare(b.name)
  );
  for (const slot of slots) {
    const typed = ranked.filter((recipe) => !used.has(recipe.id) && recipeHasMealType(recipe, slot.mealType));
    const choice = typed[0] ?? ranked.find((recipe) => !used.has(recipe.id) && recipe.mealTypes.length === 0);
    if (!choice) continue;
    used.add(choice.id);
    picks.push({ slot, recipe: choice });
  }
  return picks;
}

function shiftISODate(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}
