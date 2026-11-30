import { dateKey } from '@/lib/dates';
import type { Meal, Recipe } from '@/types';

export interface PlannedReminder {
  id: string;
  date: Date;
  title: string;
  body: string;
}

export const REMINDER_PREFIX = 'pkd-';
const EVENING_HOUR = 19;
const KITCHEN_HOUR = 18;

function localDate(iso: string, dayOffset: number, hour: number): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day + dayOffset, hour, 0, 0);
}

/** One reminder the evening before each planned day, with that day's meals. */
export function mealReminders(meals: Meal[], recipes: Recipe[], now: Date): PlannedReminder[] {
  const recipeById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const byDay = new Map<string, Meal[]>();
  for (const meal of meals) {
    if (meal.isCooked) continue;
    const day = dateKey(meal.date);
    byDay.set(day, [...(byDay.get(day) ?? []), meal]);
  }
  return [...byDay.entries()]
    .map(([day, dayMeals]) => {
      const recipeNote = dayMeals
        .map((meal) => (meal.recipeId ? recipeById.get(meal.recipeId)?.notes?.trim() : null))
        .find(Boolean);
      const list = dayMeals
        .map((meal) => {
          const name = meal.recipeId ? recipeById.get(meal.recipeId)?.name : meal.notes;
          return name ? `${meal.mealType}: ${name}` : null;
        })
        .filter((text): text is string => !!text)
        .join(', ');
      return {
        id: `${REMINDER_PREFIX}meal-${day}`,
        date: localDate(day, -1, EVENING_HOUR),
        title: 'Sutra se kuva',
        body: recipeNote ? `${list}. ${recipeNote}` : list,
      };
    })
    .filter((reminder) => reminder.body && reminder.date.getTime() > now.getTime())
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 14);
}

/** Sunday evening: a minute to check the kitchen. */
export function kitchenReminder(now: Date): PlannedReminder {
  const toSunday = (7 - now.getDay()) % 7;
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + toSunday, KITCHEN_HOUR);
  if (date.getTime() <= now.getTime()) date.setDate(date.getDate() + 7);
  return {
    id: `${REMINDER_PREFIX}kitchen`,
    date,
    title: 'Brza provera kuhinje',
    body: 'Deset namirnica, manje od minuta, pa je „fali“ opet tačno.',
  };
}
