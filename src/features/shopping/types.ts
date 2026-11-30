import type { GroceryStoreSection } from '@/constants/categories';
import type { Unit } from '@/constants/units';

export interface ShoppingAddLine {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: Unit;
  category: GroceryStoreSection;
  sourceMealIds: string[];
  /** Shown under the item, e.g. "treba 600 ml" when the list rounds up to a pack. */
  note?: string;
}
