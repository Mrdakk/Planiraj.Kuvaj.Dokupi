import { unitBucket } from '@/calculations/engine';
import type { Unit } from '@/constants/units';

/** Same ingredient in convertible units (g/kg) is one shopping item. */
export function shoppingMatchKey(ingredientId: string, unit: Unit): string {
  return `${ingredientId}:${unitBucket(unit)}`;
}
