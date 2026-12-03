import type { CaptionReader } from './CaptionReader';

/** No WebView in the browser build: links go to the server as before. */
export function useCaptionReader(): CaptionReader {
  return { available: false, read: async () => null, element: null };
}
