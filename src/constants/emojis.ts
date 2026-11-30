import type { IngredientCategory } from '@/constants/categories';
import {
  canonicalIngredientEmoji,
  matchIngredientEmoji,
  matchPreparedKeyword,
  prepareKeywords,
} from '@/constants/ingredientEmojis';

export { isAllowedIngredientEmoji } from '@/constants/ingredientEmojis';

export type IngredientEmojiSource = 'user' | 'ai';

/** Dish names to emoji. Matched by stemmed whole words, longest phrase first. */
const RECIPE_KEYWORDS: [string, string][] = [
  // Pasta and rice
  ['bolonjeze', '🍝'],
  ['špageti', '🍝'],
  ['pasta', '🍝'],
  ['makarone', '🍝'],
  ['lazanje', '🍝'],
  ['karbonara', '🍝'],
  ['taljatele', '🍝'],
  ['njoke', '🥟'],
  ['njoki', '🥟'],
  ['knedle', '🥟'],
  ['ravioli', '🥟'],
  ['rižoto', '🍚'],
  ['pirinač', '🍚'],
  ['paela', '🥘'],
  ['ramen', '🍜'],
  ['rezanci', '🍜'],
  // Stews and soups
  ['musaka', '🥘'],
  ['gulaš', '🥘'],
  ['paprikaš', '🥘'],
  ['đuveč', '🥘'],
  ['podvarak', '🥘'],
  ['sataraš', '🥘'],
  ['punjene paprike', '🫑'],
  ['sarma', '🥬'],
  ['čorba', '🍲'],
  ['supa', '🍲'],
  ['krem supa', '🥣'],
  ['potaž', '🥣'],
  ['pasulj', '🍲'],
  ['prebranac', '🫘'],
  ['grah', '🍲'],
  ['varivo', '🍲'],
  ['riblja čorba', '🐟'],
  // Meat and fish
  ['piletina', '🍗'],
  ['pile', '🍗'],
  ['pileći', '🍗'],
  ['batak', '🍗'],
  ['krilca', '🍗'],
  ['ćuretina', '🍗'],
  ['ćevapi', '🍖'],
  ['ćevapčići', '🍖'],
  ['pljeskavica', '🍔'],
  ['burger', '🍔'],
  ['hamburger', '🍔'],
  ['rebarca', '🍖'],
  ['roštilj', '🍖'],
  ['karađorđeva', '🥩'],
  ['šnicla', '🥩'],
  ['bečka', '🥩'],
  ['odrezak', '🥩'],
  ['biftek', '🥩'],
  ['stek', '🥩'],
  ['pečenje', '🍖'],
  ['ćufte', '🍝'],
  ['mućkalica', '🥘'],
  ['riba', '🐟'],
  ['losos', '🐟'],
  ['pastrmka', '🐟'],
  ['oslić', '🐟'],
  ['tuna', '🐟'],
  ['lignje', '🦑'],
  ['škampi', '🍤'],
  ['sushi', '🍣'],
  // Bread, pies and street food
  ['pica', '🍕'],
  ['pizza', '🍕'],
  ['burek', '🥧'],
  ['pita', '🥧'],
  ['gibanica', '🥧'],
  ['zeljanica', '🥧'],
  ['krompiruša', '🥧'],
  ['proja', '🌽'],
  ['pogača', '🍞'],
  ['hleb', '🍞'],
  ['lepinja', '🫓'],
  ['sendvič', '🥪'],
  ['tost', '🥪'],
  ['fajita', '🌮'],
  ['tortilja', '🌮'],
  ['tako', '🌮'],
  ['burito', '🌯'],
  ['kroasan', '🥐'],
  // Eggs and breakfast
  ['omlet', '🍳'],
  ['kajgana', '🍳'],
  ['jaja', '🍳'],
  ['ovsena kaša', '🥣'],
  ['kaša', '🥣'],
  ['musli', '🥣'],
  ['palačinke', '🥞'],
  ['američke palačinke', '🥞'],
  ['vafl', '🧇'],
  ['uštipci', '🍩'],
  ['mekike', '🍩'],
  // Vegetables and sides
  ['salata', '🥗'],
  ['šopska', '🥗'],
  ['pomfrit', '🍟'],
  ['pire', '🥔'],
  ['krompir', '🥔'],
  ['pečurke', '🍄'],
  ['tikvice', '🥒'],
  ['ajvar', '🫑'],
  // Sweets and drinks
  ['torta', '🎂'],
  ['kolač', '🍰'],
  ['kolači', '🍰'],
  ['tiramisu', '🍰'],
  ['čizkejk', '🍰'],
  ['štrudla', '🥐'],
  ['krofne', '🍩'],
  ['mafini', '🧁'],
  ['kapkejk', '🧁'],
  ['keks', '🍪'],
  ['kolačići', '🍪'],
  ['puding', '🍮'],
  ['sladoled', '🍦'],
  ['smuti', '🥤'],
  ['limunada', '🍋'],
];

const PREPARED_RECIPE_KEYWORDS = prepareKeywords(RECIPE_KEYWORDS);

const CATEGORY_EMOJI: Record<IngredientCategory, string> = {
  Povrće: '🥬',
  Voće: '🍎',
  Meso: '🥩',
  'Mlečni proizvodi': '🧀',
  'Testenine i žitarice': '🍝',
  Konzervirano: '🥫',
  Začini: '🧂',
  Ostalo: '🧺',
};

export function normalizeRecipeEmoji(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 8) return null;
  const match = trimmed.match(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/u);
  if (!match) return null;
  return match[0] === trimmed ? trimmed : null;
}

export type SaltShakerContents = 'salt' | 'pepper' | 'vegeta';

function ingredientWords(name: string): string[] {
  return name
    .trim()
    .toLowerCase()
    .split(/[^a-zčćžšđ]+/i)
    .filter(Boolean);
}

export function getSaltShakerContents(name: string): SaltShakerContents | null {
  const normalized = name.trim().toLowerCase();
  if (!normalized || normalized.includes('soja')) return null;
  const words = ingredientWords(normalized);
  if (words.includes('vegeta')) {
    return 'vegeta';
  }
  if (words.includes('biber') || words.some((word) => word.includes('pepper'))) {
    return 'pepper';
  }
  if (words.includes('so') || words.includes('sol')) {
    return 'salt';
  }
  return null;
}

export function getRecipeEmoji(name: string, stored?: string | null): string {
  return normalizeRecipeEmoji(stored) ?? matchPreparedKeyword(name, PREPARED_RECIPE_KEYWORDS) ?? '🍽️';
}

export function getIngredientEmoji(
  name: string,
  category?: string | null,
  stored?: string | null,
  source?: IngredientEmojiSource | null
): string {
  const saved = canonicalIngredientEmoji(normalizeRecipeEmoji(stored));
  if (source === 'user' && saved) return saved;

  const fromName = matchIngredientEmoji(name);
  if (fromName) return fromName;

  if (saved) return saved;

  if (category && category in CATEGORY_EMOJI) {
    return CATEGORY_EMOJI[category as IngredientCategory];
  }
  return '🧺';
}

export function needsIngredientEmojiSuggestion(input: {
  name: string;
  emoji?: string | null;
  emojiSource?: IngredientEmojiSource | null;
}): boolean {
  const saved = canonicalIngredientEmoji(normalizeRecipeEmoji(input.emoji));
  if (input.emojiSource === 'user' && saved) return false;
  if (matchIngredientEmoji(input.name)) return false;
  if (saved) return false;
  return true;
}
