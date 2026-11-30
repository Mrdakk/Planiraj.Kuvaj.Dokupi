import { ingredientStems, matchIngredientEmoji } from '@/constants/ingredientEmojis';
import type { Ingredient, PantryItem } from '@/types';

/** Words that make a different product: kiselo mleko is not mleko. */
const DISTINCT = new Set(
  [
    'kiselo', 'slatko', 'krem', 'suvo', 'dimljeno', 'mleveno', 'prah', 'sok', 'sos', 'pire',
    'instant', 'konzerva', 'smrznuto', 'ulje', 'brašno', 'list', 'koren', 'seme',
  ].flatMap((word) => ingredientStems(word))
);

export interface DuplicatePair {
  key: string;
  /** Stays after merging. */
  keep: Ingredient;
  /** Disappears; recipes move to `keep`. */
  absorb: Ingredient;
}

export function pairKey(a: string, b: string): string {
  return [a, b].sort().join(':');
}

/**
 * Likely the same ingredient under two names ("Luk" and "Crni luk"): same icon, and every
 * word of the shorter name is in the longer one. Only a suggestion; the user decides.
 */
export function findLikelyDuplicates(
  ingredients: Ingredient[],
  pantryItems: PantryItem[],
  differentPairs: readonly string[]
): DuplicatePair[] {
  const inKitchen = new Set(
    pantryItems.filter((item) => item.quantity > 0).map((item) => item.ingredientId)
  );
  const dismissed = new Set(differentPairs);
  const rows = ingredients
    .map((ingredient) => ({
      ingredient,
      emoji: matchIngredientEmoji(ingredient.name),
      stems: ingredientStems(ingredient.name),
    }))
    .filter((row) => row.emoji && row.stems.length > 0);

  const pairs: DuplicatePair[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    for (let j = i + 1; j < rows.length; j += 1) {
      const [short, long] =
        rows[i].stems.length <= rows[j].stems.length ? [rows[i], rows[j]] : [rows[j], rows[i]];
      if (short.emoji !== long.emoji) continue;
      if (!short.stems.every((stem) => long.stems.includes(stem))) continue;
      const extra = long.stems.filter((stem) => !short.stems.includes(stem));
      if (extra.some((stem) => DISTINCT.has(stem))) continue;
      const key = pairKey(short.ingredient.id, long.ingredient.id);
      if (dismissed.has(key)) continue;
      const keepLong = inKitchen.has(long.ingredient.id) && !inKitchen.has(short.ingredient.id);
      pairs.push({
        key,
        keep: keepLong ? long.ingredient : short.ingredient,
        absorb: keepLong ? short.ingredient : long.ingredient,
      });
    }
  }
  return pairs;
}
