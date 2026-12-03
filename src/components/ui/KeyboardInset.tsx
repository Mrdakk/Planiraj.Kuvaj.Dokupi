import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { keyboardInset } from '@/components/ui/keyboardMath';

const KeyboardHeightContext = createContext(0);

/**
 * Android is edge-to-edge, so the window no longer shrinks for the keyboard and every screen
 * has to make room itself. One listener here, `useKeyboardInset` everywhere else.
 */
export function KeyboardInsetProvider({ children }: { children: ReactNode }) {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
      setHeight(event.endCoordinates.height)
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return <KeyboardHeightContext.Provider value={height}>{children}</KeyboardHeightContext.Provider>;
}

/** How much of the window the keyboard covers, measured from its bottom edge. 0 when hidden. */
export function useKeyboardInset(): number {
  const height = useContext(KeyboardHeightContext);
  const { bottom } = useSafeAreaInsets();
  return keyboardInset(height, bottom, Platform.OS === 'android');
}
