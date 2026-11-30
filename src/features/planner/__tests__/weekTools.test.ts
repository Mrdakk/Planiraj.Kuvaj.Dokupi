import { describe, expect, it } from '@jest/globals';
import type { Meal, Recipe } from '@/types';
import { emptySlots, pickSuggestionsForSlots, planRepeatOfWeek } from '../weekTools';

const meal = (overrides: Partial<Meal>): Meal => ({
  id: 'm',
  mealPlanId: 'p',
  date: '2026-11-30',
  mealType: 'Ručak',
  recipeId: 'r1',
  servings: 4,
  notes: null,
  isCooked: false,
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

const recipe = (id: string, mealTypes: Recipe['mealTypes'] = ['Ručak'], isFavorite = false) =>
  ({ id, name: id, mealTypes, isFavorite }) as Recipe;

describe('emptySlots', () => {
  it('offers lunch and dinner on coming days that lack them', () => {
    const slots = emptySlots(['2026-11-29', '2026-11-30'], [meal({ date: '2026-11-30' })], '2026-11-30');
    expect(slots).toEqual([{ date: '2026-11-30', mealType: 'Večera' }]);
  });
});

describe('planRepeatOfWeek', () => {
  it('moves last week onto the same weekdays and skips the past', () => {
    const plan = planRepeatOfWeek(
      [meal({ id: 'a', date: '2026-11-23' }), meal({ id: 'b', date: '2026-11-25', recipeId: 'r2' })],
      [],
      '2026-12-01'
    );
    expect(plan.map((entry) => [entry.meal.id, entry.date])).toEqual([['b', '2026-12-02']]);
  });

  it('does not copy a meal that is already there', () => {
    const plan = planRepeatOfWeek(
      [meal({ date: '2026-11-23' })],
      [meal({ id: 'now', date: '2026-11-30' })],
      '2026-11-30'
    );
    expect(plan).toEqual([]);
  });
});

describe('pickSuggestionsForSlots', () => {
  it('prefers what the kitchen covers and never repeats a recipe', () => {
    const picks = pickSuggestionsForSlots(
      [
        { date: '2026-11-30', mealType: 'Ručak' },
        { date: '2026-12-01', mealType: 'Ručak' },
      ],
      [recipe('a'), recipe('b'), recipe('c')],
      new Map([
        ['a', 3],
        ['b', 0],
        ['c', 1],
      ]),
      new Set(['b'])
    );
    expect(picks.map((pick) => pick.recipe.id)).toEqual(['c', 'a']);
  });

  it('keeps breakfast recipes out of lunch slots', () => {
    const picks = pickSuggestionsForSlots(
      [{ date: '2026-11-30', mealType: 'Ručak' }],
      [recipe('kasa', ['Doručak'])],
      new Map(),
      new Set()
    );
    expect(picks).toEqual([]);
  });
});
