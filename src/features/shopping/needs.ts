import type { CalculationResult } from '@/calculations/engine';
import {
  categoryToStoreSection,
  groceryStoreSections,
  isIngredientCategory,
  type GroceryStoreSection,
} from '@/constants/categories';
import { convertAmount, gramsPerUnit, packFor, roundUpToPacks } from '@/constants/ingredientKnowledge';
import type { Unit } from '@/constants/units';
import { formatAmount } from '@/lib/formatQuantity';
import { parseISODate } from '@/lib/dates';
import type { Ingredient, Meal, Recipe, ShoppingItem } from '@/types';
import type { ShoppingAddLine } from './types';

const SHORT_DAYS = ['ned', 'pon', 'uto', 'sre', 'čet', 'pet', 'sub'];

export interface ShoppingNeed {
  key: string;
  ingredientId: string;
  name: string;
  category: string;
  quantity: number;
  unit: Unit;
  /** Presence-tracked item ("so", "biber"): no amount, just "nema u kuhinji". */
  presence: boolean;
  /** "Musaka · uto, Riblja čorba · pet" */
  sources: string;
  line: ShoppingAddLine;
}

function storeSection(category: string): GroceryStoreSection {
  if (isIngredientCategory(category)) return categoryToStoreSection(category);
  return (groceryStoreSections as readonly string[]).includes(category)
    ? (category as GroceryStoreSection)
    : 'Ostalo';
}

function shortDay(date: string): string {
  const parsed = parseISODate(date);
  return parsed ? SHORT_DAYS[parsed.getDay()] : '';
}

function describeSources(item: CalculationResult, mealById: Map<string, Meal>, recipeById: Map<string, Recipe>) {
  const parts: string[] = [];
  const seen = new Set<string>();
  const sorted = item.meals
    .map((entry) => mealById.get(entry.mealId))
    .filter((meal): meal is Meal => !!meal)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const meal of sorted) {
    const name = (meal.recipeId ? recipeById.get(meal.recipeId)?.name : null)?.trim();
    if (!name) continue;
    const label = `${name} · ${shortDay(meal.date)}`;
    if (seen.has(label)) continue;
    seen.add(label);
    parts.push(label);
  }
  return parts.join(', ');
}

/**
 * What to put on the list for a needed amount: whole packs when the ingredient has a
 * known pack, otherwise the amount itself. The note keeps the amount the plan asked for.
 */
export function buyAmount(
  ingredient: Pick<Ingredient, 'name' | 'packageSize' | 'packageUnit'>,
  quantity: number,
  unit: Unit
): { quantity: number; unit: Unit; note?: string } {
  const pack = packFor(ingredient.name, ingredient);
  const rounded = pack ? roundUpToPacks(quantity, unit, pack) : null;
  if (!rounded) return { quantity, unit };
  const same = rounded.unit === unit && Math.abs(rounded.quantity - quantity) < 1e-6;
  return {
    quantity: rounded.quantity,
    unit: rounded.unit,
    note: same ? undefined : `treba ${formatAmount(quantity, unit)}`,
  };
}

/**
 * What the coming days still need beyond what the kitchen holds and the list already
 * covers. Amounts are summed over all meals; buying rounds up to whole packs.
 */
export function buildShoppingNeeds(
  missing: CalculationResult[],
  meals: Meal[],
  recipes: Recipe[],
  shoppingItems: ShoppingItem[],
  ingredients: Ingredient[] = []
): ShoppingNeed[] {
  const mealById = new Map(meals.map((meal) => [meal.id, meal]));
  const recipeById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const ingredientById = new Map(ingredients.map((item) => [item.id, item]));

  return missing
    .flatMap((item) => {
      const ingredient = ingredientById.get(item.ingredientId);
      const pieces = (unit: Unit) => gramsPerUnit(item.ingredientName, unit, ingredient?.pieceGrams);
      const listed = shoppingItems.filter((row) => row.ingredientId === item.ingredientId);
      const presence = item.trackPresence;
      if (presence && listed.length > 0) return [];

      const onList = listed.reduce(
        (sum, row) => sum + (convertAmount(row.quantity, row.unit, item.missingUnit, pieces) ?? 0),
        0
      );
      const quantity = presence ? Math.max(item.missingQuantity, 1) : item.missingQuantity - onList;
      if (quantity <= 1e-6) return [];
      const unit = item.missingUnit;
      const buy = presence
        ? { quantity, unit }
        : buyAmount(ingredient ?? { name: item.ingredientName }, quantity, unit);
      return [
        {
          key: item.key,
          ingredientId: item.ingredientId,
          name: item.ingredientName,
          category: item.category,
          quantity,
          unit,
          presence,
          sources: describeSources(item, mealById, recipeById),
          line: {
            ingredientId: item.ingredientId,
            name: item.ingredientName,
            quantity: buy.quantity,
            unit: buy.unit,
            category: storeSection(item.category),
            sourceMealIds: item.meals.map((entry) => entry.mealId),
            note: 'note' in buy ? buy.note : undefined,
          },
        },
      ];
    })
    .sort((a, b) => storeOrder(a.line.category) - storeOrder(b.line.category) || a.name.localeCompare(b.name));
}

/** Plain text of the list for Viber, WhatsApp or SMS: unchecked items by store section. */
export function shoppingListText(items: ShoppingItem[]): string {
  const { sections } = groupShoppingForStore(items);
  return [
    'Za kupovinu:',
    ...sections.map(
      (section) =>
        `${section.section}: ${section.items
          .map((item) => `${item.name} ${formatAmount(item.quantity, item.unit)}`)
          .join(', ')}`
    ),
  ].join('\n');
}

/** Position of a section on a walk through a typical store. */
export function storeOrder(section: string): number {
  const index = STORE_WALK.indexOf(section as GroceryStoreSection);
  return index === -1 ? STORE_WALK.length : index;
}

const STORE_WALK: GroceryStoreSection[] = [
  'Povrće',
  'Voće',
  'Pekara',
  'Meso',
  'Mlečni proizvodi',
  'Testenine i žitarice',
  'Konzervirano',
  'Začini',
  'Smrznuto',
  'Hemija i kućna hemija',
  'Ostalo',
];

export interface ShoppingSection {
  section: string;
  items: ShoppingItem[];
}

/** Unchecked items grouped by store section, in walking order; checked items apart. */
export function groupShoppingForStore(items: ShoppingItem[]): {
  sections: ShoppingSection[];
  inCart: ShoppingItem[];
} {
  const map = new Map<string, ShoppingItem[]>();
  const inCart: ShoppingItem[] = [];
  for (const item of items) {
    if (item.isChecked) {
      inCart.push(item);
      continue;
    }
    const list = map.get(item.category) ?? [];
    list.push(item);
    map.set(item.category, list);
  }
  const sections = Array.from(map.entries())
    .sort((a, b) => storeOrder(a[0]) - storeOrder(b[0]) || a[0].localeCompare(b[0]))
    .map(([section, sectionItems]) => ({
      section,
      items: [...sectionItems].sort((a, b) => a.name.localeCompare(b.name)),
    }));
  return { sections, inCart };
}
