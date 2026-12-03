import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardInset } from '@/components/ui/KeyboardInset';
import { RevealScroll } from '@/components/ui/RevealScroll';

/**
 * Scrolling part of any screen with text fields: it ends where the keyboard begins, and the
 * field being typed in is always visible.
 */
export function FormScroll({
  spaceBelow,
  ...scroll
}: ComponentProps<typeof RevealScroll> & {
  /** What already lies between this view and the bottom of the window; the system bar by default. */
  spaceBelow?: number;
}) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();
  const covered = Math.max(0, keyboard - (spaceBelow ?? insets.bottom));
  return (
    <View style={{ flex: 1, paddingBottom: covered }}>
      <RevealScroll {...scroll} />
    </View>
  );
}
