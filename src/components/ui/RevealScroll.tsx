import { useEffect, useRef, type ReactNode } from 'react';
import { ScrollView, TextInput, View, type ScrollViewInstance, type ScrollViewProps, type StyleProp, type ViewInstance, type ViewStyle } from 'react-native';
import { useKeyboardInset } from '@/components/ui/KeyboardInset';
import { scrollToReveal } from '@/components/ui/keyboardMath';
import { spacing } from '@/constants/theme';

/** Room for the label above a focused field. */
const LABEL_SPACE = 32;

interface RevealScrollProps extends Omit<ScrollViewProps, 'contentContainerStyle' | 'onScroll' | 'onLayout'> {
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Space kept under the focused field, e.g. for a button that belongs to it. */
  revealBelow?: number;
  children: ReactNode;
}

/** A ScrollView that brings the focused field into view when the keyboard takes space from it. */
export function RevealScroll({
  contentContainerStyle,
  revealBelow = spacing.xl,
  children,
  ...rest
}: RevealScrollProps) {
  const keyboard = useKeyboardInset();
  const scroll = useRef<ScrollViewInstance>(null);
  const content = useRef<ViewInstance>(null);
  const view = useRef({ offset: 0, height: 0 });

  const reveal = () => {
    const input = TextInput.State?.currentlyFocusedInput?.();
    if (!input || !content.current || view.current.height === 0) return;
    input.measureLayout(
      content.current,
      (_x, y, _width, height) => {
        const next = scrollToReveal({ y, height }, view.current, { top: LABEL_SPACE, bottom: revealBelow });
        if (next !== null) scroll.current?.scrollTo({ y: next, animated: true });
      },
      // The focused field is somewhere else, e.g. in a sheet above this screen.
      () => {}
    );
  };

  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealSoon = () => {
    if (pending.current) clearTimeout(pending.current);
    // After the layout that made room for the keyboard.
    pending.current = setTimeout(reveal, 60);
  };

  useEffect(() => {
    if (keyboard > 0) revealSoon();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyboard]);
  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    []
  );

  return (
    <ScrollView
      ref={scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      {...rest}
      contentContainerStyle={GROW}
      onScroll={(event) => {
        view.current.offset = event.nativeEvent.contentOffset.y;
      }}
      onLayout={(event) => {
        view.current.height = event.nativeEvent.layout.height;
        if (keyboard > 0) revealSoon();
      }}
    >
      <View
        ref={content}
        collapsable={false}
        style={[GROW, contentContainerStyle]}
        onFocus={() => {
          if (keyboard > 0) revealSoon();
        }}
      >
        {children}
      </View>
    </ScrollView>
  );
}

const GROW: ViewStyle = { flexGrow: 1 };
