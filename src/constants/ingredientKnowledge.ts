import type { IngredientCategory } from '@/constants/categories';
import { convertQuantity, type Unit } from '@/constants/units';
import { matchIngredientEmoji, matchPreparedKeyword, prepareKeywords } from '@/constants/ingredientEmojis';

/** Category per catalog emoji, so a new ingredient lands in the right store section. */
const CATEGORY_BY_EMOJI: Record<string, IngredientCategory> = {};
const assign = (category: IngredientCategory, emojis: string) => {
  for (const emoji of Array.from(emojis.matchAll(/\p{Extended_Pictographic}️?/gu), (m) => m[0])) {
    CATEGORY_BY_EMOJI[emoji.replace(/️/g, '')] = category;
  }
};
assign('Povrće', '🧄🧅🥔🥕🍅🫑🌶️🥬🥦🌽🍄🍆🥒🎃🍠🌱');
assign('Voće', '🥑🍋🍊🍎🍌🍇🍓🍒🍑🫐🍐🍉🍈🍍🥭🥝🥥');
assign('Meso', '🥩🍗🥓🌭🐟🦐🍖🦑🐙🦪🦀');
assign('Mlečni proizvodi', '🧀🥚🥛🧈');
assign('Testenine i žitarice', '🫘🫛🍚🍝🌮🌾🍞🥐🥖🥨🥧🥟🍜🥣🥞🧇');
assign('Konzervirano', '🥫🫒🫙');
assign('Začini', '🧂🌿🍃🟤🟡🫚🧊');

/** Best guess of a category from the name; null when the name is unknown. */
export function guessIngredientCategory(name: string): IngredientCategory | null {
  const emoji = matchIngredientEmoji(name);
  if (!emoji) return null;
  return CATEGORY_BY_EMOJI[emoji.replace(/️/g, '')] ?? 'Ostalo';
}

/** Average grams in one piece ("kom") of common produce and eggs. */
const PIECE_GRAMS = prepareKeywords(
  (
    [
      ['crni luk', 150],
      ['crveni luk', 150],
      ['luk', 150],
      ['beli luk', 50],
      ['krompir', 200],
      ['batat', 250],
      ['paradajz', 120],
      ['paprika', 150],
      ['babura', 150],
      ['šargarepa', 80],
      ['krastavac', 300],
      ['tikvica', 250],
      ['patlidžan', 300],
      ['limun', 100],
      ['limeta', 70],
      ['narandža', 200],
      ['jabuka', 180],
      ['kruška', 180],
      ['banana', 120],
      ['avokado', 200],
      ['jaje', 60],
      ['kupus', 1500],
      ['karfiol', 800],
      ['brokoli', 400],
      ['praziluk', 200],
      ['celer', 300],
      ['zelena salata', 400],
    ] as [string, number][]
  ).map(([name, grams]) => [name, String(grams)])
);

/** Grams in one unit of a counted amount, or null when unknown. */
export function gramsPerUnit(name: string, unit: Unit, override?: number | null): number | null {
  if (unit === 'čen') return 5;
  if (unit !== 'kom' && unit !== 'glavica') return null;
  if (override && override > 0) return override;
  const grams = matchPreparedKeyword(name, PIECE_GRAMS);
  return grams ? Number(grams) : null;
}

/**
 * Converts between units, also between pieces and weight when the ingredient has a
 * known piece weight: 1 kg of onions is about 6.7 pieces.
 */
export function convertAmount(
  quantity: number,
  from: Unit,
  to: Unit,
  pieceGrams: (unit: Unit) => number | null
): number | null {
  if (from === to) return quantity;
  const direct = convertQuantity(quantity, from, to);
  if (direct !== null) return direct;
  const grams = convertQuantity(quantity, from, 'g') ?? (pieceGrams(from) ? quantity * (pieceGrams(from) as number) : null);
  if (grams === null) return null;
  const inWeight = convertQuantity(grams, 'g', to);
  if (inWeight !== null) return inWeight;
  const perPiece = pieceGrams(to);
  return perPiece ? grams / perPiece : null;
}

export interface PackSize {
  size: number;
  unit: Unit;
}

/** Usual store packs for staples. */
const PACKS = prepareKeywords(
  (
    [
      ['mleko', '1 l'],
      ['kiselo mleko', '1 l'],
      ['jogurt', '1 l'],
      ['brašno', '1 kg'],
      ['šećer', '1 kg'],
      ['so', '1 kg'],
      ['pirinač', '1 kg'],
      ['griz', '500 g'],
      ['testenina', '500 g'],
      ['špageti', '500 g'],
      ['makarone', '500 g'],
      ['ulje', '1 l'],
      ['maslinovo ulje', '1 l'],
      ['sirće', '1 l'],
      ['puter', '250 g'],
      ['maslac', '250 g'],
      ['margarin', '250 g'],
      ['kisela pavlaka', '400 g'],
      ['slatka pavlaka', '200 ml'],
      ['mleveno meso', '500 g'],
      ['jaja', '10 kom'],
      ['jaje', '10 kom'],
      ['pasulj', '500 g'],
      ['prezle', '500 g'],
      ['kakao', '100 g'],
    ] as [string, string][]
  )
);

/** The ingredient's own pack, or the usual pack for its name. */
export function packFor(name: string, own?: { packageSize?: number | null; packageUnit?: Unit | null }): PackSize | null {
  if (own?.packageSize && own.packageSize > 0 && own.packageUnit) return { size: own.packageSize, unit: own.packageUnit };
  const raw = matchPreparedKeyword(name, PACKS);
  if (!raw) return null;
  const [size, unit] = raw.split(' ');
  return { size: Number(size), unit: unit as Unit };
}

/** Rounds a needed amount up to whole packs, in the pack's unit. */
export function roundUpToPacks(
  quantity: number,
  unit: Unit,
  pack: PackSize
): { quantity: number; unit: Unit; packs: number } | null {
  const inPackUnit = convertQuantity(quantity, unit, pack.unit) ?? (unit === pack.unit ? quantity : null);
  if (inPackUnit === null || inPackUnit <= 0) return null;
  const packs = Math.max(1, Math.ceil(inPackUnit / pack.size - 1e-9));
  return { quantity: packs * pack.size, unit: pack.unit, packs };
}
