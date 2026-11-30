import { useQuery } from '@tanstack/react-query';
import { mealRepository, recipeRepository } from '@/services/repositories';
import { buildCookedMealHistory } from '@/features/cooking/history';
import { queryKeys } from './queryKeys';

export function useCookedMealHistory() {
  return useQuery({
    queryKey: queryKeys.history,
    queryFn: async () => {
      const [meals, recipes] = await Promise.all([
        mealRepository.findAll(),
        recipeRepository.findAll(),
      ]);
      return buildCookedMealHistory(meals, recipes);
    },
  });
}

/** recipeId -> date it was last cooked (ISO), for the "Skuvano" filter. */
export function useLastCooked() {
  return useQuery({
    queryKey: [...queryKeys.history, 'last-cooked'],
    queryFn: async () => {
      const meals = await mealRepository.findAll();
      const last = new Map<string, string>();
      for (const meal of meals) {
        if (!meal.isCooked || !meal.recipeId) continue;
        const previous = last.get(meal.recipeId);
        if (!previous || meal.date > previous) last.set(meal.recipeId, meal.date);
      }
      return last;
    },
  });
}
