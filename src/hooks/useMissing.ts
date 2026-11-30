import { useQuery } from '@tanstack/react-query';
import { mealPlanRepository, mealRepository, recipeRepository, recipeIngredientRepository, pantryItemRepository, ingredientRepository } from '@/services/repositories';
import { calculate } from '@/calculations/engine';
import type { CalculationOutput } from '@/calculations/engine';
import { addDays } from '@/features/planner/service';
import { todayISO } from '@/lib/dates';
import type { Meal } from '@/types';

export function useMissingCalculation(weekStart: string) {
  return useQuery<CalculationOutput>({
    queryKey: ['missing', weekStart],
    queryFn: async () => {
      const plans = await mealPlanRepository.findManyWhere('week_start = ?', [weekStart]);
      const plan = plans[0] ?? null;

      const [meals, recipes, recipeIngredients, pantryItems, ingredients] = await Promise.all([
        plan ? mealRepository.findManyWhere('meal_plan_id = ?', [plan.id]) : [],
        recipeRepository.findAll(),
        recipeIngredientRepository.findAll(),
        pantryItemRepository.findAll(),
        ingredientRepository.findAll(),
      ]);

      return calculate({
        ingredients,
        recipes,
        recipeIngredients,
        meals,
        pantryItems,
      });
    },
  });
}

/** What the next seven days need, across the week boundary. Drives the shopping list. */
export function useUpcomingMissing() {
  const today = todayISO();
  return useQuery<{ meals: Meal[]; calculation: CalculationOutput }>({
    queryKey: ['missing', 'upcoming', today],
    queryFn: async () => {
      const [meals, recipes, recipeIngredients, pantryItems, ingredients] = await Promise.all([
        mealRepository.findManyWhere('substr(date, 1, 10) BETWEEN ? AND ?', [today, addDays(today, 6)]),
        recipeRepository.findAll(),
        recipeIngredientRepository.findAll(),
        pantryItemRepository.findAll(),
        ingredientRepository.findAll(),
      ]);
      return { meals, calculation: calculate({ ingredients, recipes, recipeIngredients, meals, pantryItems }) };
    },
  });
}
