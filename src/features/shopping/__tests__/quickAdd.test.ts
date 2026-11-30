import { describe, expect, it } from '@jest/globals';
import { parseQuickAdd } from '../quickAdd';

describe('parseQuickAdd', () => {
  it('reads amount and unit before the name', () => {
    expect(parseQuickAdd('2 kg brašno')).toEqual({ name: 'Brašno', quantity: 2, unit: 'kg' });
    expect(parseQuickAdd('1,5 l mleko')).toEqual({ name: 'Mleko', quantity: 1.5, unit: 'l' });
  });

  it('reads amount and unit after the name', () => {
    expect(parseQuickAdd('brašno 2 kg')).toEqual({ name: 'Brašno', quantity: 2, unit: 'kg' });
  });

  it('accepts glued units and spoken words', () => {
    expect(parseQuickAdd('500g sira')).toEqual({ name: 'Sira', quantity: 500, unit: 'g' });
    expect(parseQuickAdd('pola kila mesa')).toEqual({ name: 'Mesa', quantity: 0.5, unit: 'kg' });
  });

  it('counts pieces when there is no unit', () => {
    expect(parseQuickAdd('3 jaja')).toEqual({ name: 'Jaja', quantity: 3, unit: 'kom' });
    expect(parseQuickAdd('hleb')).toEqual({ name: 'Hleb', quantity: 1, unit: 'kom' });
  });

  it('keeps numbers that are part of the name', () => {
    expect(parseQuickAdd('Mleko 2,8%')).toEqual({ name: 'Mleko 2,8%', quantity: 1, unit: 'kom' });
  });

  it('returns null for empty input or an amount alone', () => {
    expect(parseQuickAdd('   ')).toBeNull();
    expect(parseQuickAdd('2 kg')).toBeNull();
  });
});
