/**
 * TikTok, Instagram and Facebook no longer give a server the text of a post: TikTok answers
 * with a browser check, Instagram with an empty page, and TikTok's oEmbed lost the caption.
 * The phone is a real browser, so it opens the post out of sight and reads the caption there.
 */

export type SocialPlatform = 'tiktok' | 'instagram' | 'facebook';

/** The shortest caption worth sending on; the server asks for the same minimum. */
export const MIN_CAPTION_LENGTH = 40;

/** How long the phone keeps the post open before giving up. */
export const CAPTION_READ_TIMEOUT_MS = 15_000;

export function socialPlatform(url: string): SocialPlatform | null {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const path = parsed.pathname.toLowerCase();

  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) return 'tiktok';
  if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
    return /\/(reel|reels|p|tv)\//.test(path) ? 'instagram' : null;
  }
  if (host === 'fb.watch') return 'facebook';
  if (host === 'facebook.com' || host.endsWith('.facebook.com')) {
    return path.replace(/\/+$/, '').length > 0 ? 'facebook' : null;
  }
  return null;
}

/** What the page script finds; every field may be empty. */
export interface CaptionCandidates {
  tiktokDesc?: string;
  ogDescription?: string;
  description?: string;
  texts?: string[];
}

/** Text the sites show everyone instead of a caption. */
const BOILERPLATE = [
  /^tiktok\b.*make your day/i,
  /^(log in|sign up|prijavi se|registruj se)\b/i,
  /^see (instagram|facebook) (photos|posts|videos)/i,
  /^(instagram|facebook|tiktok)$/i,
  /^watch .* on tiktok/i,
];

function clean(value: string | undefined): string {
  return (value ?? '')
    .replace(/\r/g, '')
    .replace(/[ \t ]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isBoilerplate(value: string): boolean {
  return BOILERPLATE.some((pattern) => pattern.test(value));
}

/**
 * Instagram's description reads `12 likes, 3 comments - name on May 1, 2026: "caption".`;
 * only the quoted caption is kept.
 */
export function instagramCaptionFromDescription(value: string): string {
  const text = clean(value);
  const match = text.match(/^[^"“]*?:\s*["“]([\s\S]+)["”]\.?$/);
  return match ? match[1].trim() : text;
}

/** The longest real caption among what the page offered, or null. */
export function pickCaption(platform: SocialPlatform, found: CaptionCandidates): string | null {
  const usable = (value: string) => value.length > 0 && !isBoilerplate(value);

  // TikTok's own field is the caption itself.
  const tiktokDesc = clean(found.tiktokDesc);
  if (usable(tiktokDesc)) return tiktokDesc;

  const description =
    platform === 'instagram'
      ? instagramCaptionFromDescription(found.ogDescription || found.description || '')
      : clean(found.ogDescription || found.description);

  const candidates = [...(found.texts ?? []).map(clean), description].filter(usable);
  if (candidates.length === 0) return null;
  return candidates.reduce((best, value) => (value.length > best.length ? value : best));
}

export function captionIsUsable(caption: string | null | undefined): caption is string {
  return Boolean(caption && caption.trim().length >= MIN_CAPTION_LENGTH);
}

/** The text sent to the recipe parser: where it came from, then the caption. */
export function captionMaterial(url: string, caption: string): string {
  return `Opis objave sa ${url.trim()}:\n${caption.trim()}`;
}

/**
 * Runs inside the post's page. It only collects candidates and posts them back; choosing is
 * done by `pickCaption`, which is tested. The pages load their data late, so it looks again
 * every 700 ms until the app has what it needs or closes the page.
 */
export const CAPTION_PROBE_SCRIPT = `(function () {
  var MAX = 8000;
  function cut(value) { return (value || '').slice(0, MAX); }
  function meta(name) {
    var el = document.querySelector('meta[property="' + name + '"], meta[name="' + name + '"]');
    return el ? cut(el.getAttribute('content')) : '';
  }
  function tiktokDesc() {
    try {
      var el = document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__');
      if (el) {
        var scope = JSON.parse(el.textContent || '{}').__DEFAULT_SCOPE__ || {};
        var detail = scope['webapp.video-detail'] || scope['webapp.reflow.video.detail'];
        var item = detail && detail.itemInfo && detail.itemInfo.itemStruct;
        if (item && item.desc) return cut(item.desc);
      }
    } catch (e) {}
    try {
      var sigi = document.getElementById('SIGI_STATE');
      if (sigi) {
        var items = JSON.parse(sigi.textContent || '{}').ItemModule || {};
        for (var key in items) { if (items[key] && items[key].desc) return cut(items[key].desc); }
      }
    } catch (e) {}
    return '';
  }
  function texts() {
    var selectors = [
      '[data-e2e="browse-video-desc"]', '[data-e2e="video-desc"]', '[data-e2e="new-desc-span"]',
      'article h1', 'h1',
      '[data-ad-preview="message"]', '[data-ad-comet-preview="message"]'
    ];
    var out = [];
    for (var i = 0; i < selectors.length; i++) {
      var nodes = document.querySelectorAll(selectors[i]);
      for (var j = 0; j < nodes.length && out.length < 12; j++) {
        var text = nodes[j].innerText || nodes[j].textContent || '';
        if (text.trim()) out.push(cut(text));
      }
    }
    return out;
  }
  function send() {
    if (!window.ReactNativeWebView) return;
    window.ReactNativeWebView.postMessage(JSON.stringify({
      tiktokDesc: tiktokDesc(),
      ogDescription: meta('og:description'),
      description: meta('description'),
      texts: texts()
    }));
  }
  send();
  var rounds = 0;
  var timer = setInterval(function () {
    rounds += 1;
    send();
    if (rounds >= 20) clearInterval(timer);
  }, 700);
})();
true;`;
