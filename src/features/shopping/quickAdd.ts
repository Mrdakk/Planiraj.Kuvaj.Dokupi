import { allUnits, type Unit } from '@/constants/units';
import { parseQuantity } from '@/lib/formatQuantity';

export interface QuickAddItem {
  name: string;
  quantity: number;
  unit: Unit;
}

/** Spoken forms people type, mapped onto the app's units. */
const UNIT_ALIASES: Record<string, Unit> = {
  g: 'g',
  gr: 'g',
  grama: 'g',
  kg: 'kg',
  kila: 'kg',
  kilo: 'kg',
  kilograma: 'kg',
  ml: 'ml',
  l: 'l',
  lit: 'l',
  litar: 'l',
  litra: 'l',
  litara: 'l',
  kom: 'kom',
  komad: 'kom',
  komada: 'kom',
  glavica: 'glavica',
  glavice: 'glavica',
  čen: 'čen',
  čena: 'čen',
  pakovanje: 'pakovanje',
  pakovanja: 'pakovanje',
  pak: 'pakovanje',
  konzerva: 'konzerva',
  konzerve: 'konzerva',
  flaša: 'flaša',
  flaše: 'flaša',
  kašika: 'kašika',
  kašike: 'kašika',
  kašičica: 'kašičica',
  kašičice: 'kašičica',
};

const WORD_NUMBERS: Record<string, number> = {
  pola: 0.5,
  jedan: 1,
  jedna: 1,
  jedno: 1,
  dva: 2,
  dve: 2,
  tri: 3,
  četiri: 4,
  pet: 5,
};

function readNumber(token: string): number | null {
  const word = WORD_NUMBERS[token.toLowerCase()];
  if (word !== undefined) return word;
  if (!/^[\d.,/½⅓⅔¼¾]+$/.test(token)) return null;
  const value = parseQuantity(token);
  return value > 0 ? value : null;
}

function readUnit(token: string | undefined): Unit | null {
  if (!token) return null;
  const lower = token.toLowerCase().replace(/\.$/, '');
  if (UNIT_ALIASES[lower]) return UNIT_ALIASES[lower];
  return (allUnits as readonly string[]).includes(lower) ? (lower as Unit) : null;
}

/** Splits "2kg" into "2" and "kg". */
function splitGlued(tokens: string[]): string[] {
  return tokens.flatMap((token) => {
    const match = token.match(/^([\d.,/½⅓⅔¼¾]+)([a-zA-Zčćžšđ]+)$/);
    return match && readUnit(match[2]) ? [match[1], match[2]] : [token];
  });
}

/**
 * Reads one line such as "2 kg brašno", "brašno 2 kg", "3 jaja" or "mleko".
 * Amount and unit may come first or last; without an amount it is one piece.
 */
export function parseQuickAdd(text: string): QuickAddItem | null {
  const tokens = splitGlued(text.trim().split(/\s+/).filter(Boolean));
  if (tokens.length === 0) return null;

  let quantity: number | null = null;
  let unit: Unit | null = null;
  let rest = tokens;

  const leading = readNumber(tokens[0]);
  if (leading !== null) {
    quantity = leading;
    unit = readUnit(tokens[1]);
    rest = tokens.slice(unit ? 2 : 1);
  } else if (tokens.length >= 2) {
    const lastUnit = readUnit(tokens[tokens.length - 1]);
    const beforeLast = readNumber(tokens[tokens.length - 2] ?? '');
    if (lastUnit && beforeLast !== null) {
      quantity = beforeLast;
      unit = lastUnit;
      rest = tokens.slice(0, -2);
    } else {
      const trailing = readNumber(tokens[tokens.length - 1]);
      if (trailing !== null) {
        quantity = trailing;
        rest = tokens.slice(0, -1);
      }
    }
  }

  const name = rest.join(' ').trim();
  if (!name) return null;
  return { name: name.charAt(0).toUpperCase() + name.slice(1), quantity: quantity ?? 1, unit: unit ?? 'kom' };
}
