import { shoppingListRepository, shoppingItemRepository } from '@/services/repositories';
import { shoppingMatchKey } from './matchKey';
import { generateUUID } from '@/lib/uuid';
import { nowISO } from '@/database/repository';
import type { ShoppingItem, ShoppingList } from '@/types';
import { convertQuantity, type Unit } from '@/constants/units';
import type { GroceryStoreSection } from '@/constants/categories';
import type { ShoppingAddLine } from './types';

export type { ShoppingAddLine };

export { shoppingMatchKey };

const itemMatchKey = shoppingMatchKey;

function mergeSourceMealIds(current: string[], incoming: string[]): string[] {
  return Array.from(new Set([...current, ...incoming]));
}

/**
 * The family's one list. It belongs to no week, so unbought items never get left behind.
 * Two phones may each create one while offline; the oldest wins and the screen shows
 * items of every list.
 */
export async function ensureMainShoppingList(): Promise<ShoppingList> {
  const existing = await shoppingListRepository.findManyWhere('week_start IS NULL', []);
  if (existing.length > 0) {
    return [...existing].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))[0];
  }
  const list: ShoppingList = {
    id: generateUUID(),
    weekStart: null,
    name: 'Lista',
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  await shoppingListRepository.insert(list);
  return list;
}

export async function addManualShoppingItem(
  listId: string,
  name: string,
  quantity: number,
  unit: Unit,
  category: GroceryStoreSection
): Promise<ShoppingItem> {
  const item: ShoppingItem = {
    id: generateUUID(),
    shoppingListId: listId,
    ingredientId: null,
    name: name.trim(),
    quantity,
    unit,
    category,
    isChecked: false,
    isManual: true,
    sourceMealIds: [],
    notes: null,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  await shoppingItemRepository.insert(item);
  return item;
}

/** Adds lines to the list; the same ingredient in convertible units is summed, never repeated. */
export async function applyAddToShopping(
  listId: string,
  lines: ShoppingAddLine[]
): Promise<void> {
  // Any list: items left from older weekly lists are still on the one list people see.
  // Not the cart: raising an amount someone already picked up would go unnoticed.
  const existingItems = await shoppingItemRepository.findManyWhere('is_checked = ?', [0]);
  const existingByKey = new Map<string, ShoppingItem>();
  for (const item of existingItems) {
    if (!item.ingredientId) continue;
    const key = itemMatchKey(item.ingredientId, item.unit);
    if (!existingByKey.has(key)) existingByKey.set(key, item);
  }

  const now = nowISO();
  for (const line of lines) {
    const key = itemMatchKey(line.ingredientId, line.unit);
    const existing = existingByKey.get(key);
    if (existing) {
      const updated: ShoppingItem = {
        ...existing,
        quantity:
          existing.quantity + (convertQuantity(line.quantity, line.unit, existing.unit) ?? line.quantity),
        sourceMealIds: mergeSourceMealIds(existing.sourceMealIds, line.sourceMealIds),
        notes: null,
        updatedAt: now,
      };
      await shoppingItemRepository.update(updated);
      existingByKey.set(key, updated);
      continue;
    }

    const shoppingItem: ShoppingItem = {
      id: generateUUID(),
      shoppingListId: listId,
      ingredientId: line.ingredientId,
      name: line.name,
      quantity: line.quantity,
      unit: line.unit,
      category: line.category,
      isChecked: false,
      isManual: false,
      sourceMealIds: line.sourceMealIds,
      notes: line.note ?? null,
      createdAt: now,
      updatedAt: now,
    };
    await shoppingItemRepository.insert(shoppingItem);
    existingByKey.set(key, shoppingItem);
  }
}

export function checkedShoppingItems(items: ShoppingItem[]): ShoppingItem[] {
  return items.filter((item) => item.isChecked);
}

export async function updateShoppingItemDetails(
  item: ShoppingItem,
  quantity: number,
  unit: Unit
): Promise<ShoppingItem> {
  const updated: ShoppingItem = {
    ...item,
    quantity,
    unit,
    notes: null,
    updatedAt: nowISO(),
  };
  await shoppingItemRepository.update(updated);
  return updated;
}
