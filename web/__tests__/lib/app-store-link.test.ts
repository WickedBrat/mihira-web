import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import {
  APP_STORE_BASE_URL,
  UTM_STORAGE_KEY,
  captureUtm,
  getAppStoreUrl,
  getCampaignToken,
  sanitizeCampaignToken,
} from '@/lib/app-store-link';

const TOKEN = '123456789';

function ctOf(url: string) {
  return new URL(url).searchParams.get('ct');
}

/** Minimal browser globals: location.search + sessionStorage. */
function fakeBrowser(search: string) {
  const store = new Map<string, string>();
  (globalThis as any).window = {
    location: { search, pathname: '/' },
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
  };
  return {
    store,
    navigate(nextSearch: string) {
      (globalThis as any).window.location.search = nextSearch;
    },
  };
}

describe('getAppStoreUrl', () => {
  const envBefore = process.env.NEXT_PUBLIC_APPLE_PROVIDER_TOKEN;

  afterEach(() => {
    delete (globalThis as any).window;
    if (envBefore === undefined) delete process.env.NEXT_PUBLIC_APPLE_PROVIDER_TOKEN;
    else process.env.NEXT_PUBLIC_APPLE_PROVIDER_TOKEN = envBefore;
  });

  it('returns the plain store URL when no provider token is set', () => {
    delete process.env.NEXT_PUBLIC_APPLE_PROVIDER_TOKEN;
    expect(getAppStoreUrl('home-hero')).toBe(APP_STORE_BASE_URL);
    expect(getAppStoreUrl('home-hero', { providerToken: '  ' })).toBe(APP_STORE_BASE_URL);
  });

  it('adds pt, ct=web-<placement> and mt=8 when a token is set', () => {
    process.env.NEXT_PUBLIC_APPLE_PROVIDER_TOKEN = TOKEN;
    const url = getAppStoreUrl('home-hero');
    expect(url).toBe(`${APP_STORE_BASE_URL}?pt=${TOKEN}&ct=web-home-hero&mt=8`);
  });

  it('uses <utm_source>-<utm_campaign> when UTMs are given', () => {
    const url = getAppStoreUrl('get', { providerToken: TOKEN, utm: { source: 'ig', campaign: 'bio' } });
    expect(ctOf(url)).toBe('ig-bio');
  });

  it('keeps the first-touch UTMs from sessionStorage across pages', () => {
    const browser = fakeBrowser('?utm_source=ig&utm_campaign=bio');
    captureUtm();
    expect(JSON.parse(browser.store.get(UTM_STORAGE_KEY)!)).toEqual({ source: 'ig', campaign: 'bio' });

    browser.navigate('?utm_source=google&utm_campaign=other');
    expect(ctOf(getAppStoreUrl('nav', { providerToken: TOKEN }))).toBe('ig-bio');
  });

  it('falls back to web-<placement> when the session has no UTMs', () => {
    fakeBrowser('');
    expect(ctOf(getAppStoreUrl('nav', { providerToken: TOKEN }))).toBe('web-nav');
  });

  it('uses whichever UTM value exists when only one is present', () => {
    expect(getCampaignToken('x', { source: 'newsletter' })).toBe('newsletter');
    expect(getCampaignToken('x', { campaign: 'diwali' })).toBe('diwali');
  });

  it('limits ct to 40 characters', () => {
    const slug = 'a-very-long-blog-post-slug-about-muhurat-in-every-american-city';
    const ct = ctOf(getAppStoreUrl(`blog-${slug}`, { providerToken: TOKEN, utm: null }))!;
    expect(ct.length).toBeLessThanOrEqual(40);
    expect(ct.startsWith('web-blog-a-very-long')).toBe(true);
    expect(ct.endsWith('-')).toBe(false);
  });

  it('lowercases and strips characters Apple does not allow', () => {
    const ct = ctOf(
      getAppStoreUrl('x', { providerToken: TOKEN, utm: { source: 'Instagram Ads', campaign: 'Diwali/2026 ✨ Sale!' } }),
    );
    expect(ct).toBe('instagram-ads-diwali-2026-sale');
    expect(ct).toMatch(/^[a-z0-9_-]+$/);
  });
});

describe('sanitizeCampaignToken', () => {
  it('keeps underscores and dashes', () => {
    expect(sanitizeCampaignToken('Web_Home--Hero')).toBe('web_home-hero');
  });

  it('returns an empty string for input with no allowed characters', () => {
    expect(sanitizeCampaignToken('✨✨')).toBe('');
    expect(getCampaignToken('✨', { source: '✨' })).toBe('web');
  });
});

beforeEach(() => {
  delete (globalThis as any).window;
});
