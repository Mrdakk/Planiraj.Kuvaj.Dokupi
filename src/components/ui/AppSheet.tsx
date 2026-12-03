import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Keyboard,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { borderRadius, colors, iconSize, layout, radii, shadows, spacing, typography } from '@/constants/theme';
import { Button, type ButtonVariant } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useKeyboardInset } from '@/components/ui/KeyboardInset';
import { RevealScroll } from '@/components/ui/RevealScroll';
import { SheetPortal } from '@/components/ui/SheetHost';

const NATIVE = Platform.OS !== 'web';
/** Dragging the header this far down, or flicking it, closes the sheet. */
const CLOSE_DISTANCE = 90;
const CLOSE_VELOCITY = 0.8;

export type SheetTone = 'primary' | 'danger' | 'success';

const TONES: Record<SheetTone, { bg: string; fg: string }> = {
  primary: { bg: colors.primarySoft, fg: colors.primary },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
  success: { bg: colors.successSoft, fg: colors.success },
};

interface SheetContent {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  emoji?: string;
  tone?: SheetTone;
  /** Stays put above the scrolling part, e.g. a search field. */
  header?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}

interface AppSheetProps extends SheetContent {
  visible: boolean;
  onClose: () => void;
  /** Runs after the closing animation, when another sheet can safely open. */
  onExited?: () => void;
}

/**
 * The one popup of the app. The dim fades in place while the sheet slides, the header can
 * be dragged down to close, and content stays as it was while the sheet slides away. It
 * stands on the keyboard while one is open and above the system buttons otherwise.
 */
export function AppSheet({ visible, onClose, onExited, ...content }: AppSheetProps) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();
  const window = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const height = useRef(new Animated.Value(window.height)).current;

  // Parents clear their data (title, item) the moment they close, so keep the last content.
  const last = useRef<SheetContent>(content);
  if (visible) last.current = content;
  const { title, subtitle, icon, emoji, tone = 'primary', header, children, footer } = last.current;

  const live = useRef({ visible, onClose, onExited });
  live.current = { visible, onClose, onExited };

  useEffect(() => {
    if (!visible) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      live.current.onClose();
      return true;
    });
    return () => back.remove();
  }, [visible]);

  // A keyboard left over from the screen below would cover the sheet, and the other way round.
  const wasVisible = useRef(false);
  useEffect(() => {
    if (wasVisible.current !== visible) Keyboard.dismiss();
    wasVisible.current = visible;
  }, [visible]);

  useEffect(() => {
    if (visible && !mounted) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    if (visible) {
      drag.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE,
      }).start();
      return;
    }
    Animated.timing(progress, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.quad),
      useNativeDriver: NATIVE,
    }).start(({ finished }) => {
      if (!finished) return;
      setMounted(false);
      live.current.onExited?.();
    });
  }, [visible, mounted, progress, drag]);

  const pan = useMemo(() => {
    const settle = () =>
      Animated.spring(drag, { toValue: 0, bounciness: 4, useNativeDriver: NATIVE }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) =>
        gesture.dy > 6 && gesture.dy > Math.abs(gesture.dx) * 1.5,
      onPanResponderMove: (_event, gesture) => drag.setValue(Math.max(0, gesture.dy)),
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dy < CLOSE_DISTANCE && gesture.vy < CLOSE_VELOCITY) {
          settle();
          return;
        }
        live.current.onClose();
        // The parent may refuse to close, e.g. while it is saving.
        setTimeout(() => live.current.visible && settle(), 80);
      },
      onPanResponderTerminate: settle,
    });
  }, [drag]);

  if (!mounted) return null;

  const translateY = Animated.add(
    Animated.multiply(Animated.subtract(1, progress), height),
    drag
  );
  const palette = TONES[tone];
  const hasHeadingText = title.length > 0;

  return (
    <SheetPortal>
      <View
        style={[styles.root, { paddingTop: insets.top + spacing.xxl, paddingBottom: keyboard }]}
        pointerEvents={visible ? 'auto' : 'none'}
      >
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <Pressable
            style={styles.flex}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Zatvori"
          />
        </Animated.View>
        <Animated.View
          onLayout={(event) => height.setValue(event.nativeEvent.layout.height)}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              paddingBottom: keyboard > 0 ? spacing.md : Math.max(insets.bottom, spacing.sm) + spacing.sm,
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...pan.panHandlers} style={styles.grip}>
            <View style={styles.handle} />
            <View style={styles.heading}>
              {emoji || icon ? (
                <View style={[styles.icon, { backgroundColor: palette.bg }]}>
                  {emoji ? (
                    <Text style={styles.emoji}>{emoji}</Text>
                  ) : (
                    <Ionicons name={icon} size={iconSize.md} color={palette.fg} />
                  )}
                </View>
              ) : null}
              <View style={styles.headingText}>
                {hasHeadingText ? (
                  <Text style={styles.title} accessibilityRole="header">
                    {title}
                  </Text>
                ) : null}
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              </View>
              <IconButton icon="close" label="Zatvori prozor" variant="soft" size="sm" onPress={onClose} />
            </View>
          </View>
          {header ? <View style={styles.header}>{header}</View> : null}
          {children ? (
            <RevealScroll style={styles.body} contentContainerStyle={styles.bodyContent} bounces={false}>
              {children}
            </RevealScroll>
          ) : null}
          {footer ? <View style={styles.footerWrap}>{footer}</View> : null}
        </Animated.View>
      </View>
    </SheetPortal>
  );
}

export function SheetFooter({
  cancelLabel = 'Otkaži',
  confirmLabel,
  onCancel,
  onConfirm,
  confirmVariant = 'primary',
  loading = false,
  confirmDisabled = false,
}: {
  cancelLabel?: string;
  confirmLabel: string;
  onCancel?: () => void;
  onConfirm: () => void;
  confirmVariant?: ButtonVariant;
  loading?: boolean;
  confirmDisabled?: boolean;
}) {
  return (
    <View style={styles.footer}>
      {onCancel ? (
        <Button title={cancelLabel} onPress={onCancel} variant="outline" style={styles.footerCancel} />
      ) : null}
      <Button
        title={confirmLabel}
        onPress={onConfirm}
        variant={confirmVariant}
        loading={loading}
        disabled={confirmDisabled}
        style={styles.footerConfirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay,
  },
  sheet: {
    width: '100%',
    flexShrink: 1,
    maxWidth: layout.maxSheetWidth,
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    ...shadows.sheet,
  },
  grip: {
    // In a browser, selecting the title would cancel the drag.
    userSelect: 'none',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  handle: {
    alignSelf: 'center',
    width: layout.sheetHandle.width,
    height: layout.sheetHandle.height,
    borderRadius: borderRadius.full,
    backgroundColor: colors.sheetHandle,
    marginBottom: spacing.md,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: layout.listEmoji,
    height: layout.listEmoji,
    borderRadius: radii.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    ...typography.emojiSmall,
  },
  headingText: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  title: {
    ...typography.h2,
    color: colors.text,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  body: {
    flexGrow: 0,
    flexShrink: 1,
  },
  bodyContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  footerWrap: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  footerCancel: {
    flex: 1,
  },
  footerConfirm: {
    flex: 1.4,
  },
});
