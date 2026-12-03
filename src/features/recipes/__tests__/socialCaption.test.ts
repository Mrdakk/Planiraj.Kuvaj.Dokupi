import { describe, expect, it } from '@jest/globals';
import {
  CAPTION_PROBE_SCRIPT,
  captionIsUsable,
  captionMaterial,
  instagramCaptionFromDescription,
  pickCaption,
  socialPlatform,
} from '../socialCaption';

describe('socialPlatform', () => {
  it('recognizes TikTok, including short links', () => {
    expect(socialPlatform('https://www.tiktok.com/@cook/video/123')).toBe('tiktok');
    expect(socialPlatform('https://vm.tiktok.com/ZMabc/')).toBe('tiktok');
    expect(socialPlatform('https://vt.tiktok.com/ZSabc/')).toBe('tiktok');
    expect(socialPlatform('https://m.tiktok.com/v/123.html')).toBe('tiktok');
  });

  it('recognizes Instagram posts and reels, not profiles', () => {
    expect(socialPlatform('https://www.instagram.com/reel/AbC123/')).toBe('instagram');
    expect(socialPlatform('https://instagram.com/p/AbC123/?igsh=x')).toBe('instagram');
    expect(socialPlatform('https://www.instagram.com/reels/AbC123/')).toBe('instagram');
    expect(socialPlatform('https://www.instagram.com/laki.recepti/')).toBeNull();
  });

  it('recognizes Facebook posts, videos and fb.watch', () => {
    expect(socialPlatform('https://www.facebook.com/page/videos/123/')).toBe('facebook');
    expect(socialPlatform('https://m.facebook.com/story.php?story_fbid=1&id=2')).toBe('facebook');
    expect(socialPlatform('https://www.facebook.com/share/r/AbC/')).toBe('facebook');
    expect(socialPlatform('https://fb.watch/abc123/')).toBe('facebook');
    expect(socialPlatform('https://www.facebook.com/')).toBeNull();
  });

  it('leaves ordinary sites and bad input to the server', () => {
    expect(socialPlatform('https://www.coolinarika.com/recept/sarma')).toBeNull();
    expect(socialPlatform('https://www.youtube.com/shorts/abc')).toBeNull();
    expect(socialPlatform('notaurl')).toBeNull();
    expect(socialPlatform('ftp://tiktok.com/x')).toBeNull();
  });
});

describe('instagramCaptionFromDescription', () => {
  it('keeps only the quoted caption', () => {
    expect(
      instagramCaptionFromDescription(
        '1,234 likes, 56 comments - laki.recepti on May 1, 2026: "Sarma\n500 g mesa\n1 glavica kupusa".'
      )
    ).toBe('Sarma\n500 g mesa\n1 glavica kupusa');
  });

  it('returns other text as it is', () => {
    expect(instagramCaptionFromDescription('Palačinke: 2 jajeta, 300 ml mleka')).toBe(
      'Palačinke: 2 jajeta, 300 ml mleka'
    );
  });
});

describe('pickCaption', () => {
  const recipe = 'Tartar sos\n180 ml kisele pavlake\n180 ml majoneza\n3 kisela krastavca';

  it('prefers the TikTok caption field', () => {
    expect(
      pickCaption('tiktok', {
        tiktokDesc: recipe,
        ogDescription: 'TikTok - Make Your Day',
        texts: ['Tartar sos'],
      })
    ).toBe(recipe);
  });

  it('falls back to the longest page text when the field is empty', () => {
    expect(pickCaption('tiktok', { tiktokDesc: '', texts: ['kratko', recipe] })).toBe(recipe);
  });

  it('reads the Instagram caption out of its description', () => {
    expect(
      pickCaption('instagram', {
        ogDescription: `10 likes, 2 comments - kuvar on June 3, 2026: "${recipe}".`,
        texts: [],
      })
    ).toBe(recipe);
  });

  it('takes the Facebook post text over a shorter description', () => {
    expect(
      pickCaption('facebook', { ogDescription: 'Brz ručak', texts: [recipe] })
    ).toBe(recipe);
  });

  it('ignores login walls and site slogans', () => {
    expect(
      pickCaption('instagram', { ogDescription: 'Log in to see photos and videos', texts: ['Instagram'] })
    ).toBeNull();
    expect(pickCaption('tiktok', { tiktokDesc: '', ogDescription: 'TikTok - Make Your Day' })).toBeNull();
  });

  it('collapses spaces but keeps line breaks', () => {
    expect(pickCaption('tiktok', { tiktokDesc: '  Supa \u00a0 \n\n\n\n2  krompira ' })).toBe('Supa \n\n2 krompira');
  });
});

describe('captionIsUsable', () => {
  it('needs the same minimum length as the server', () => {
    expect(captionIsUsable('kratko')).toBe(false);
    expect(captionIsUsable(null)).toBe(false);
    expect(captionIsUsable('x'.repeat(40))).toBe(true);
  });
});

describe('captionMaterial', () => {
  it('names the source before the caption', () => {
    expect(captionMaterial(' https://vm.tiktok.com/x ', ' Supa ')).toBe(
      'Opis objave sa https://vm.tiktok.com/x:\nSupa'
    );
  });
});

describe('CAPTION_PROBE_SCRIPT', () => {
  it('is valid JavaScript that ends in true, as the WebView requires', () => {
    expect(() => new Function(CAPTION_PROBE_SCRIPT)).not.toThrow();
    expect(CAPTION_PROBE_SCRIPT.trim().endsWith('true;')).toBe(true);
  });
});
