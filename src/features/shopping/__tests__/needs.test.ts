import { describe, expect, it } from '@jest/globals';
import type { CalculationResult } from '@/calculations/engine';
import type { Meal, Recipe, ShoppingItem } from '@/types';
import { buildShoppingNeeds, buyAmount, groupShoppingForStore, shoppingListText } from '../needs';

const meal = (id: string, date: string, recipeId: string): Meal => ({
  id,
  mealPlanId: 'plan',
  date,
  mealType: 'Ručak',
  recipeId,
  servings: 4,
  notes: null,
  isCooked: false,
  createdAt: '',
  updatedAt: '',
});

const recipe = (id: string, name: string) => ({ id, name }) as Recipe;

const missing = (overrides: Partial<CalculationResult>): CalculationResult => ({
  key: 'k',
  ingredientId: 'i',
  ingredientName: 'Krompir',
  category: 'Povrće',
  requiredQuantity: 1,
  requiredUnit: 'kg',
  availableQuantity: 0,
  availableUnit: 'kg',
  missingQuantity: 1,
  missingUnit: 'kg',
  isMissing: true,
  trackPresence: false,
  meals: [],
  ...overrides,
});

const item = (overrides: Partial<ShoppingItem>): ShoppingItem => ({
  id: 'x',
  shoppingListId: 'l',
  ingredientId: null,
  name: 'Hleb',
  quantity: 1,
  unit: 'kom',
  category: 'Ostalo',
  isChecked: false,
  isManual: true,
  sourceMealIds: [],
  notes: null,
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

describe('buildShoppingNeeds', () => {
  const meals = [meal('m1', '2026-12-01', 'r1'), meal('m2', '2026-12-04', 'r2')];
  const recipes = [recipe('r1', 'Musaka'), recipe('r2', 'Riblja čorba')];

  it('names the meals that need an item, earliest first', () => {
    const needs = buildShoppingNeeds(
      [missing({ meals: [{ mealId: 'm2', quantity: 1, unit: 'kg' }, { mealId: 'm1', quantity: 1, unit: 'kg' }] })],
      meals,
      recipes,
      []
    );
    expect(needs[0].sources).toBe('Musaka · uto, Riblja čorba · pet');
  });

  it('leaves out what is already on the list', () => {
    const needs = buildShoppingNeeds(
      [missing({ ingredientId: 'i1' }), missing({ key: 'k2', ingredientId: 'i2', ingredientName: 'Luk' })],
      meals,
      recipes,
      [item({ ingredientId: 'i1', unit: 'kg' })]
    );
    expect(needs.map((need) => need.name)).toEqual(['Luk']);
  });

  it('asks only for what the list does not cover yet', () => {
    const needs = buildShoppingNeeds(
      [missing({ ingredientId: 'i1', missingQuantity: 2 })],
      meals,
      recipes,
      [item({ ingredientId: 'i1', quantity: 500, unit: 'g' })]
    );
    expect(needs[0].quantity).toBeCloseTo(1.5);
  });

  it('counts pieces on the list against grams that are missing', () => {
    const needs = buildShoppingNeeds(
      [missing({ ingredientId: 'i1', ingredientName: 'Crni luk', missingQuantity: 300, missingUnit: 'g' })],
      meals,
      recipes,
      [item({ ingredientId: 'i1', quantity: 2, unit: 'kom' })]
    );
    expect(needs).toEqual([]);
  });

  it('orders needs as a walk through the store', () => {
    const needs = buildShoppingNeeds(
      [
        missing({ key: 'a', ingredientId: 'a', ingredientName: 'Mleko', category: 'Mlečni proizvodi' }),
        missing({ key: 'b', ingredientId: 'b', ingredientName: 'Luk', category: 'Povrće' }),
      ],
      meals,
      recipes,
      []
    );
    expect(needs.map((need) => need.name)).toEqual(['Luk', 'Mleko']);
  });
});

describe('groupShoppingForStore', () => {
  it('puts checked items in the cart and sections in store order', () => {
    const { sections, inCart } = groupShoppingForStore([
      item({ id: '1', name: 'Mleko', category: 'Mlečni proizvodi' }),
      item({ id: '2', name: 'Hleb', category: 'Pekara' }),
      item({ id: '3', name: 'Luk', category: 'Povrće', isChecked: true }),
      item({ id: '4', name: 'Krompir', category: 'Povrće' }),
    ]);
    expect(sections.map((section) => section.section)).toEqual(['Povrće', 'Pekara', 'Mlečni proizvodi']);
    expect(inCart.map((entry) => entry.name)).toEqual(['Luk']);
  });
});

describe('buyAmount', () => {
  it('rounds up to a pack and remembers what was needed', () => {
    expect(buyAmount({ name: 'Mleko' }, 600, 'ml')).toEqual({ quantity: 1, unit: 'l', note: 'treba 600 ml' });
  });

  it('keeps the amount when there is no pack', () => {
    expect(buyAmount({ name: 'Krompir' }, 1.5, 'kg')).toEqual({ quantity: 1.5, unit: 'kg' });
  });
});

describe('shoppingListText', () => {
  it('lists unchecked items by section', () => {
    expect(
      shoppingListText([
        item({ id: '1', name: 'Mleko', quantity: 1, unit: 'l', category: 'Mlečni proizvodi' }),
        item({ id: '2', name: 'Luk', quantity: 2, unit: 'kom', category: 'Povrće' }),
        item({ id: '3', name: 'Hleb', category: 'Pekara', isChecked: true }),
      ])
    ).toBe('Za kupovinu:\nPovrće: Luk 2 kom\nMlečni proizvodi: Mleko 1 l');
  });
});
