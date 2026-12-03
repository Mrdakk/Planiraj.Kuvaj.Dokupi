/**
 * Covered height from the bottom of the window. Android reports the keyboard without the
 * system bar under it (the three buttons or the gesture line), so that is added back.
 */
export function keyboardInset(height: number, systemBar: number, isAndroid: boolean): number {
  if (height <= 0) return 0;
  return isAndroid ? height + systemBar : height;
}

/**
 * Where to scroll so a focused field is fully visible, or `null` when it already is. A field
 * taller than the space left shows its top.
 */
export function scrollToReveal(
  field: { y: number; height: number },
  view: { offset: number; height: number },
  margin: { top: number; bottom: number }
): number | null {
  const top = field.y - margin.top;
  const bottom = field.y + field.height + margin.bottom;
  if (top < view.offset || bottom - top > view.height) return top === view.offset ? null : Math.max(0, top);
  if (bottom > view.offset + view.height) return bottom - view.height;
  return null;
}
