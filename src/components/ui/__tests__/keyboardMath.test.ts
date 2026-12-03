import { describe, expect, it } from '@jest/globals';
import { keyboardInset, scrollToReveal } from '../keyboardMath';

describe('keyboardInset', () => {
  it('adds the system bar on Android', () => {
    expect(keyboardInset(280, 48, true)).toBe(328);
    expect(keyboardInset(280, 24, true)).toBe(304);
  });

  it('is already complete on iOS', () => {
    expect(keyboardInset(336, 34, false)).toBe(336);
  });

  it('is zero while the keyboard is hidden', () => {
    expect(keyboardInset(0, 48, true)).toBe(0);
  });
});

describe('scrollToReveal', () => {
  const margin = { top: 30, bottom: 20 };

  it('leaves a visible field alone', () => {
    expect(scrollToReveal({ y: 100, height: 50 }, { offset: 0, height: 400 }, margin)).toBeNull();
  });

  it('scrolls down just enough for a field under the keyboard', () => {
    expect(scrollToReveal({ y: 500, height: 50 }, { offset: 0, height: 400 }, margin)).toBe(170);
  });

  it('scrolls up to a field above, with its label', () => {
    expect(scrollToReveal({ y: 100, height: 50 }, { offset: 300, height: 400 }, margin)).toBe(70);
  });

  it('shows the top of a field that does not fit', () => {
    expect(scrollToReveal({ y: 200, height: 600 }, { offset: 0, height: 400 }, margin)).toBe(170);
  });

  it('does not keep scrolling once the top of a tall field is in place', () => {
    expect(scrollToReveal({ y: 200, height: 600 }, { offset: 170, height: 400 }, margin)).toBeNull();
  });

  it('never scrolls above the start', () => {
    expect(scrollToReveal({ y: 10, height: 50 }, { offset: 40, height: 400 }, margin)).toBe(0);
  });
});
