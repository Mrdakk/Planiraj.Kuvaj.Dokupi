/** Calendar date helpers. Storage is always ISO `yyyy-MM-dd`; display is `dd-mm-yyyy`. */

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(iso: string | null | undefined): Date | null {
  if (!iso?.trim()) return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const display = iso.trim().match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (display) {
    const date = new Date(Number(display[3]), Number(display[2]) - 1, Number(display[1]), 12, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export function formatDisplayDateFromDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}-${month}-${date.getFullYear()}`;
}

export function formatDisplayDate(iso: string | null | undefined): string {
  const date = parseISODate(iso);
  if (!date) return '';
  return formatDisplayDateFromDate(date);
}

export function isCreatedToday(createdAt: string | null | undefined): boolean {
  if (!createdAt) return false;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return false;
  return toISODate(date) === todayISO();
}

export function dateKey(value: string | null | undefined): string {
  const match = value?.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

const SHORT_DAYS = ['ned', 'pon', 'uto', 'sre', 'čet', 'pet', 'sub'];
const SHORT_MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];

const MONTHS = [
  'Januar',
  'Februar',
  'Mart',
  'April',
  'Maj',
  'Jun',
  'Jul',
  'Avgust',
  'Septembar',
  'Oktobar',
  'Novembar',
  'Decembar',
];

/** "Decembar 2026" for a 0-based month. */
export function formatMonth(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

/** Days of a 0-based month in rows of seven, Monday first; `null` pads the edges. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const lead = (new Date(year, month, 1, 12).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0, 12).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, index) => toISODate(new Date(year, month, index + 1, 12))),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, row) => cells.slice(row * 7, row * 7 + 7));
}

/** "sre 2. dec 2026": a picked date, with the year because it can be far away. */
export function formatPickedDay(iso: string | null | undefined): string {
  const date = parseISODate(iso ? dateKey(iso) : null);
  return date ? `${formatShortDay(iso)} ${date.getFullYear()}` : '';
}

/** "sre 2. dec": how people say a day in the near future. */
export function formatShortDay(iso: string | null | undefined): string {
  const date = parseISODate(iso ? dateKey(iso) : null);
  return date ? SHORT_DAYS[date.getDay()] + ' ' + date.getDate() + '. ' + SHORT_MONTHS[date.getMonth()] : '';
}
