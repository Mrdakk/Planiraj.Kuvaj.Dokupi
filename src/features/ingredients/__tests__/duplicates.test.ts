import { describe, expect, it } from '@jest/globals';
import type { Ingredient, PantryItem } from '@/types';
import { findLikelyDuplicates, pairKey } from '../duplicates';

const ing = (id: string, name: string) => ({ id, name }) as Ingredient;
const stock = (ingredientId: string) => ({ ingredientId, quantity: 1 }) as PantryItem;

describe('findLikelyDuplicates', () => {
  it('pairs a name with its longer form and keeps the one in the kitchen', () => {
    const [pair] = findLikelyDuplicates([ing('a', 'Luk'), ing('b', 'Crni luk')], [stock('b')], []);
    expect(pair.keep.id).toBe('b');
    expect(pair.absorb.id).toBe('a');
  });

  it('does not pair different products', () => {
    const rows = [ing('a', 'Mleko'), ing('b', 'Kiselo mleko'), ing('c', 'Beli luk'), ing('d', 'Luk'), ing('e', 'Meso'), ing('f', 'Mleveno meso')];
    expect(findLikelyDuplicates(rows, [], [])).toEqual([]);
  });

  it('does not ask again about a dismissed pair', () => {
    expect(findLikelyDuplicates([ing('a', 'Luk'), ing('b', 'Crni luk')], [], [pairKey('b', 'a')])).toEqual([]);
  });
});
