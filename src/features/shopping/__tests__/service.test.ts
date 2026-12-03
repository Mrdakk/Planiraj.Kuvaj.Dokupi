import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { GroceryStoreSection } from '@/constants/categories';
import type { Unit } from '@/constants/units';
import type { ShoppingItem, ShoppingList } from '@/types';

type ShoppingAddLine = {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: Unit;
  category: GroceryStoreSection;
  sourceMealIds: string[];
};

jest.mock('@/services/repositories', () => ({
  shoppingListRepository: {
    findManyWhere: jest.fn(),
    insert: jest.fn(),
  },
  shoppingItemRepository: {
    findManyWhere: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  mealPlanRepository: {},
  mealRepository: {},
  recipeRepository: {},
  recipeIngredientRepository: {},
  pantryItemRepository: {},
  ingredientRepository: {},
}));

jest.mock('@/database/repository', () => ({
  nowISO: () => '2026-09-10T12:00:00.000Z',
}));

import { shoppingItemRepository, shoppingListRepository } from '@/services/repositories';
import {
  applyAddToShopping,
  checkedShoppingItems,
  ensureMainShoppingList,
  updateShoppingItemDetails,
} from '../service';

const lists = shoppingListRepository as unknown as {
  findManyWhere: jest.Mock<(...args: unknown[]) => Promise<ShoppingList[]>>;
  insert: jest.Mock<(list: ShoppingList) => Promise<ShoppingList>>;
};

const items = shoppingItemRepository as unknown as {
  findManyWhere: jest.Mock<(...args: unknown[]) => Promise<ShoppingItem[]>>;
  insert: jest.Mock<(item: ShoppingItem) => Promise<ShoppingItem>>;
  update: jest.Mock<(item: ShoppingItem) => Promise<ShoppingItem>>;
};

const WEEK_START = '2026-09-08';

function createList(overrides: Partial<ShoppingList> = {}): ShoppingList {
  return {
    id: 'list-1',
    weekStart: WEEK_START,
    name: 'Lista za 08-09-2026',
    createdAt: '2026-09-10T12:00:00.000Z',
    updatedAt: '2026-09-10T12:00:00.000Z',
    ...overrides,
  };
}

function createItem(overrides: Partial<ShoppingItem> = {}): ShoppingItem {
  return {
    id: 'item-1',
    shoppingListId: 'list-1',
    ingredientId: 'ing-tomato',
    name: 'Paradajz',
    quantity: 2,
    unit: 'kom',
    category: 'Povrće',
    isChecked: false,
    isManual: false,
    sourceMealIds: ['meal-a'],
    notes: null,
    createdAt: '2026-09-10T12:00:00.000Z',
    updatedAt: '2026-09-10T12:00:00.000Z',
    ...overrides,
  };
}

function createLine(overrides: Partial<ShoppingAddLine> = {}): ShoppingAddLine {
  return {
    ingredientId: 'ing-tomato',
    name: 'Paradajz',
    quantity: 3,
    unit: 'kom',
    category: 'Povrće',
    sourceMealIds: ['meal-b'],
    ...overrides,
  };
}

describe('ensureMainShoppingList', () => {
  beforeEach(() => {
    lists.findManyWhere.mockReset();
    lists.insert.mockReset();
  });

  it('creates one list that belongs to no week', async () => {
    const stored: ShoppingList[] = [];
    lists.findManyWhere.mockImplementation(async () => stored);
    lists.insert.mockImplementation(async (list) => {
      stored.push(list);
      return list;
    });

    const first = await ensureMainShoppingList();
    const second = await ensureMainShoppingList();

    expect(first.weekStart).toBeNull();
    expect(lists.insert).toHaveBeenCalledTimes(1);
    expect(second.id).toBe(first.id);
  });

  it('picks the oldest when two phones created one offline', async () => {
    lists.findManyWhere.mockResolvedValue([
      createList({ id: 'b', createdAt: '2026-11-02T00:00:00.000Z' }),
      createList({ id: 'a', createdAt: '2026-11-01T00:00:00.000Z' }),
    ]);

    expect((await ensureMainShoppingList()).id).toBe('a');
  });
});

describe('applyAddToShopping', () => {
  beforeEach(() => {
    items.findManyWhere.mockReset();
    items.insert.mockReset();
    items.update.mockReset();
    items.findManyWhere.mockResolvedValue([]);
    items.insert.mockImplementation(async (item) => item);
    items.update.mockImplementation(async (item) => item);
  });

  it('inserts a new item when nothing matches', async () => {
    await applyAddToShopping('list-1', [createLine()]);

    expect(items.insert).toHaveBeenCalledTimes(1);
    expect(items.update).not.toHaveBeenCalled();
    const inserted = items.insert.mock.calls[0]?.[0];
    expect(inserted).toMatchObject({
      shoppingListId: 'list-1',
      ingredientId: 'ing-tomato',
      quantity: 3,
      unit: 'kom',
      isManual: false,
      isChecked: false,
      sourceMealIds: ['meal-b'],
    });
  });

  it('merges quantity and source meals onto the existing row', async () => {
    items.findManyWhere.mockResolvedValue([createItem()]);

    await applyAddToShopping('list-1', [createLine()]);

    expect(items.insert).not.toHaveBeenCalled();
    expect(items.update).toHaveBeenCalledTimes(1);
    expect(items.update.mock.calls[0]?.[0]).toMatchObject({
      id: 'item-1',
      quantity: 5,
      sourceMealIds: ['meal-a', 'meal-b'],
    });
  });

  it('converts into the existing row unit when merging', async () => {
    items.findManyWhere.mockResolvedValue([createItem({ unit: 'g', quantity: 500 })]);

    await applyAddToShopping('list-1', [createLine({ unit: 'kg', quantity: 0.5 })]);

    expect(items.update.mock.calls[0]?.[0]).toMatchObject({ id: 'item-1', quantity: 1000, unit: 'g' });
  });

  it('looks at unchecked items of every list, not only the target one', async () => {
    items.findManyWhere.mockResolvedValue([createItem({ shoppingListId: 'old-week' })]);

    await applyAddToShopping('list-1', [createLine()]);

    expect(items.findManyWhere).toHaveBeenCalledWith('is_checked = ?', [0]);
    expect(items.insert).not.toHaveBeenCalled();
    expect(items.update.mock.calls[0]?.[0]).toMatchObject({ id: 'item-1', quantity: 5 });
  });
});

describe('checkedShoppingItems', () => {
  it('returns only checked rows in list order', () => {
    const listed = [
      createItem({ id: 'a', isChecked: false, name: 'Luk' }),
      createItem({ id: 'b', isChecked: true, name: 'Paradajz' }),
      createItem({ id: 'c', isChecked: true, name: 'So' }),
    ];

    expect(checkedShoppingItems(listed).map((item) => item.id)).toEqual(['b', 'c']);
  });
});

describe('updateShoppingItemDetails', () => {
  beforeEach(() => {
    items.update.mockReset();
    items.update.mockImplementation(async (item) => item);
  });

  it('saves a new quantity and unit on the existing row', async () => {
    const updated = await updateShoppingItemDetails(createItem(), 4, 'kg');

    expect(items.update).toHaveBeenCalledTimes(1);
    expect(updated).toMatchObject({
      id: 'item-1',
      quantity: 4,
      unit: 'kg',
      updatedAt: '2026-09-10T12:00:00.000Z',
    });
  });
});
