import { describe, expect, it } from '@jest/globals';
import type { Meal, Recipe } from '@/types';
import { kitchenReminder, mealReminders } from '../plan';

const meal = (overrides: Partial<Meal>) =>
  ({ id: 'm', date: '2026-12-02', mealType: 'Ručak', recipeId: 'r', notes: null, isCooked: false, ...overrides }) as Meal;
const recipes = [{ id: 'r', name: 'Sarma', notes: 'Izvadi meso iz zamrzivača.' }] as Recipe[];

describe('mealReminders', () => {
  it('reminds at 19h the evening before, with the recipe note', () => {
    const [reminder] = mealReminders([meal({})], recipes, new Date(2026, 11, 1, 10));
    expect(reminder.date).toEqual(new Date(2026, 11, 1, 19));
    expect(reminder.body).toBe('Ručak: Sarma. Izvadi meso iz zamrzivača.');
  });

  it('joins the meals of a day and includes notes without a recipe', () => {
    const list = mealReminders(
      [meal({}), meal({ id: 'n', recipeId: null, notes: 'Pica napolju', mealType: 'Večera' })],
      [{ id: 'r', name: 'Sarma', notes: null }] as Recipe[],
      new Date(2026, 11, 1, 10)
    );
    expect(list).toHaveLength(1);
    expect(list[0].body).toBe('Ručak: Sarma, Večera: Pica napolju');
  });

  it('skips cooked meals and times that passed', () => {
    expect(mealReminders([meal({ isCooked: true })], recipes, new Date(2026, 11, 1, 10))).toEqual([]);
    expect(mealReminders([meal({})], recipes, new Date(2026, 11, 1, 20))).toEqual([]);
  });
});

describe('kitchenReminder', () => {
  it('lands on the coming Sunday at 18h', () => {
    expect(kitchenReminder(new Date(2026, 11, 2, 10)).date).toEqual(new Date(2026, 11, 6, 18));
    expect(kitchenReminder(new Date(2026, 11, 6, 19)).date).toEqual(new Date(2026, 11, 13, 18));
  });
});
