import { isPresenceInStock, tracksPresence } from '@/features/pantry/presence';
import type { Ingredient, PantryItem } from '@/types';

/** The stock most likely out of date: what is in the kitchen and was not touched longest. */
export function pickKitchenCheck(
  items: PantryItem[],
  ingredients: Map<string, Ingredient>,
  count = 10
): PantryItem[] {
  return items
    .filter((item) => {
      const ingredient = ingredients.get(item.ingredientId);
      if (!ingredient) return false;
      return tracksPresence(ingredient) ? isPresenceInStock(item.quantity) : item.quantity > 0;
    })
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
    .slice(0, count);
}
