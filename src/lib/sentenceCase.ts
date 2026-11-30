/** Ingredient names are stored as typed ("mleveno meso"); titles start with a capital. */
export function sentenceCase(text: string): string {
  return text.charAt(0).toLocaleUpperCase('sr-Latn') + text.slice(1);
}
