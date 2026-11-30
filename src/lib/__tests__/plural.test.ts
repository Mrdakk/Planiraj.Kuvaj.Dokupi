import { describe, expect, it } from '@jest/globals';
import { plural } from '../plural';

describe('plural', () => {
  const forms: [string, string, string] = ['stavka', 'stavke', 'stavki'];
  it('picks the Serbian form by count', () => {
    expect(plural(1, forms)).toBe('1 stavka');
    expect(plural(3, forms)).toBe('3 stavke');
    expect(plural(5, forms)).toBe('5 stavki');
    expect(plural(12, forms)).toBe('12 stavki');
    expect(plural(21, forms)).toBe('21 stavka');
    expect(plural(22, forms)).toBe('22 stavke');
  });
});
