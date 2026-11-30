import { describe, expect, it } from '@jest/globals';
import {
  convertAmount,
  gramsPerUnit,
  guessIngredientCategory,
  packFor,
  roundUpToPacks,
} from '@/constants/ingredientKnowledge';

describe('guessIngredientCategory', () => {
  it('sorts known names into store categories', () => {
    expect(guessIngredientCategory('Crni luk')).toBe('Povrće');
    expect(guessIngredientCategory('Mleveno meso')).toBe('Meso');
    expect(guessIngredientCategory('Feta')).toBe('Mlečni proizvodi');
    expect(guessIngredientCategory('Brašno')).toBe('Testenine i žitarice');
    expect(guessIngredientCategory('Kruške')).toBe('Voće');
    expect(guessIngredientCategory('Biber')).toBe('Začini');
  });

  it('returns null for unknown names', () => {
    expect(guessIngredientCategory('Nešto retko')).toBeNull();
  });
});

describe('pieces and weight', () => {
  const onion = (unit: Parameters<typeof gramsPerUnit>[1]) => gramsPerUnit('Crni luk', unit);

  it('knows average piece weights', () => {
    expect(gramsPerUnit('Jaja', 'kom')).toBe(60);
    expect(gramsPerUnit('Beli luk', 'čen')).toBe(5);
    expect(gramsPerUnit('Nešto', 'kom')).toBeNull();
    expect(gramsPerUnit('Crni luk', 'kom', 120)).toBe(120);
  });

  it('converts a kilogram of onions into pieces and back', () => {
    expect(convertAmount(1, 'kg', 'kom', onion)).toBeCloseTo(6.667, 2);
    expect(convertAmount(2, 'kom', 'g', onion)).toBe(300);
    expect(convertAmount(500, 'g', 'kg', onion)).toBe(0.5);
  });

  it('gives up when the piece weight is unknown', () => {
    expect(convertAmount(1, 'kg', 'kom', () => null)).toBeNull();
  });
});

describe('packs', () => {
  it('rounds up to whole packs in the pack unit', () => {
    expect(roundUpToPacks(600, 'ml', { size: 1, unit: 'l' })).toEqual({ quantity: 1, unit: 'l', packs: 1 });
    expect(roundUpToPacks(1.2, 'kg', { size: 1, unit: 'kg' })).toEqual({ quantity: 2, unit: 'kg', packs: 2 });
    expect(roundUpToPacks(4, 'kom', { size: 10, unit: 'kom' })).toEqual({ quantity: 10, unit: 'kom', packs: 1 });
  });

  it('knows common packs and prefers the ingredient own pack', () => {
    expect(packFor('Mleko')).toEqual({ size: 1, unit: 'l' });
    expect(packFor('Mleko', { packageSize: 2, packageUnit: 'l' })).toEqual({ size: 2, unit: 'l' });
    expect(packFor('Krompir')).toBeNull();
  });

  it('does not round across unit families', () => {
    expect(roundUpToPacks(3, 'kom', { size: 1, unit: 'kg' })).toBeNull();
  });
});
