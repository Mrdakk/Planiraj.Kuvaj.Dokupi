import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import {
  CAPTION_PROBE_SCRIPT,
  CAPTION_READ_TIMEOUT_MS,
  captionIsUsable,
  pickCaption,
  type CaptionCandidates,
  type SocialPlatform,
} from '@/features/recipes/socialCaption';

interface Pending {
  id: number;
  platform: SocialPlatform;
  best: string | null;
  last: string | null;
  resolve: (caption: string | null) => void;
  timer: ReturnType<typeof setTimeout>;
}

export interface CaptionReader {
  /** False where there is no WebView; the server is asked instead. */
  available: boolean;
  /** Opens the post out of sight and resolves with its caption, or null. */
  read: (url: string, platform: SocialPlatform) => Promise<string | null>;
  /** Must be rendered for `read` to work. */
  element: ReactNode;
}

export function useCaptionReader(): CaptionReader {
  const [active, setActive] = useState<{ id: number; url: string } | null>(null);
  const pending = useRef<Pending | null>(null);
  const nextId = useRef(1);

  /** Closes the page and answers with the best caption seen, if it is long enough. */
  const finish = useCallback(() => {
    const current = pending.current;
    if (!current) return;
    pending.current = null;
    clearTimeout(current.timer);
    setActive(null);
    current.resolve(captionIsUsable(current.best) ? current.best : null);
  }, []);

  const read = useCallback(
    (url: string, platform: SocialPlatform) =>
      new Promise<string | null>((resolve) => {
        // A newer read replaces an older one.
        finish();
        const id = nextId.current++;
        const timer = setTimeout(finish, CAPTION_READ_TIMEOUT_MS);
        pending.current = { id, platform, best: null, last: null, resolve, timer };
        setActive({ id, url });
      }),
    [finish]
  );

  useEffect(() => finish, [finish]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      const current = pending.current;
      if (!current) return;
      let found: CaptionCandidates;
      try {
        found = JSON.parse(event.nativeEvent.data) as CaptionCandidates;
      } catch {
        return;
      }
      const caption = pickCaption(current.platform, found);
      if (caption && caption.length > (current.best?.length ?? 0)) current.best = caption;
      // TikTok's caption field is final as soon as it is there. Other pages may still be
      // rendering, so their caption counts once two looks in a row agree.
      const settled = Boolean(found.tiktokDesc?.trim()) || caption === current.last;
      current.last = caption;
      if (captionIsUsable(caption) && settled) finish();
    },
    [finish]
  );

  const element = active ? (
    <View style={styles.hidden} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <WebView
        key={active.id}
        source={{ uri: active.url }}
        injectedJavaScript={CAPTION_PROBE_SCRIPT}
        onMessage={onMessage}
        onError={finish}
        // Pages try to hand over to their own app (snssdk://, intent://); stay on the web.
        onShouldStartLoadWithRequest={(request) => /^https?:\/\//i.test(request.url)}
        mediaPlaybackRequiresUserAction
        allowsInlineMediaPlayback={false}
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically={false}
      />
    </View>
  ) : null;

  return { available: true, read, element };
}

const styles = StyleSheet.create({
  /** Laid out like a phone screen so the page renders, but invisible and untouchable. */
  hidden: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 360,
    height: 640,
    opacity: 0,
    zIndex: -1,
  },
});
