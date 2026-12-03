import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardInset } from '@/components/ui/KeyboardInset';
import { colors, hit, layout, radii, shadows, spacing, typography } from '@/constants/theme';

interface ToastOptions {
  message: string;
  /** e.g. "Poništi". The toast stays a little longer when it offers an action. */
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
}

interface ToastState extends ToastOptions {
  id: number;
}

const NATIVE = Platform.OS !== 'web';

const ToastContext = createContext<(options: ToastOptions) => void>(() => {});

/** Short message at the bottom that disappears by itself. Use for success and undo. */
export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const shown = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();

  const hide = useCallback(() => {
    Animated.timing(shown, { toValue: 0, duration: 160, useNativeDriver: NATIVE }).start(() => setToast(null));
  }, [shown]);

  const show = useCallback(
    (options: ToastOptions) => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ ...options, id: Date.now() });
      shown.setValue(0);
      Animated.spring(shown, { toValue: 1, bounciness: 6, speed: 16, useNativeDriver: NATIVE }).start();
      timer.current = setTimeout(hide, options.actionLabel ? 5000 : 2800);
    },
    [hide, shown]
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const translateY = shown.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrap,
            {
              bottom: Math.max(insets.bottom + layout.tabBarHeight, keyboard) + spacing.md,
              opacity: shown,
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.toast} accessibilityLiveRegion="polite">
            <Text style={styles.message}>{toast.message}</Text>
            {toast.actionLabel ? (
              <Pressable
                onPress={() => {
                  if (timer.current) clearTimeout(timer.current);
                  const action = toast.onAction;
                  hide();
                  void action?.();
                }}
                hitSlop={hit.slop}
                accessibilityRole="button"
                style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              >
                <Text style={styles.actionText}>{toast.actionLabel}</Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: '100%',
    maxWidth: layout.maxSheetWidth,
    minHeight: 54,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    borderRadius: radii.card,
    backgroundColor: colors.toast,
    ...shadows.lg,
  },
  message: {
    ...typography.body,
    color: colors.onPrimary,
    flex: 1,
    paddingVertical: spacing.md,
  },
  action: {
    minHeight: hit.min - spacing.xs,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.field,
  },
  actionText: {
    ...typography.button,
    color: colors.toastAction,
  },
  pressed: {
    opacity: 0.7,
  },
});
