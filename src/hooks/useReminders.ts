import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { addDays } from '@/features/planner/service';
import { kitchenReminder, mealReminders } from '@/features/reminders/plan';
import { replaceReminders } from '@/features/reminders/schedule';
import { useRecipes } from '@/hooks/useRecipes';
import { todayISO } from '@/lib/dates';
import { mealRepository } from '@/services/repositories';
import { usePreferences } from '@/store/preferences';
import { queryKeys } from './queryKeys';

/** Keeps the phone's reminders in step with the plan and the chosen settings. */
export function useReminders() {
  const remindMeals = usePreferences((state) => state.remindMeals);
  const remindKitchen = usePreferences((state) => state.remindKitchen);
  const today = todayISO();
  const { data: recipes } = useRecipes();
  const { data: meals } = useQuery({
    queryKey: [...queryKeys.mealPlans, 'upcoming', today],
    queryFn: () =>
      mealRepository.findManyWhere('substr(date, 1, 10) BETWEEN ? AND ?', [today, addDays(today, 14)]),
  });

  // One replacement at a time: two overlapping runs could leave duplicates or gaps.
  const running = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    if (!meals || !recipes) return;
    const now = new Date();
    const reminders = [
      ...(remindMeals ? mealReminders(meals, recipes, now) : []),
      ...(remindKitchen ? [kitchenReminder(now)] : []),
    ];
    running.current = running.current
      .then(() => replaceReminders(reminders))
      .catch((error) => console.warn('Podsetnici nisu zakazani', error));
  }, [meals, recipes, remindMeals, remindKitchen]);
}
