/**
 * The one place that builds App Store links for the website.
 *
 * Every link carries Apple's campaign parameters so App Store Connect
 * (App Analytics → Sources → Campaigns) can say which page, placement or
 * marketing channel brought the install:
 *   pt = provider token (NEXT_PUBLIC_APPLE_PROVIDER_TOKEN)
 *   ct = campaign token, max 40 chars of [a-z0-9_-]
 *   mt = 8 (media type: apps)
 *
 * ct is `<utm_source>-<utm_campaign>` when the visitor arrived with UTM
 * parameters (first touch in this browser session), otherwise
 * `web-<placement>`.
 *
 * Safe to import from server and client code: the browser-only parts check
 * for `window` first.
 */

export const APP_STORE_BASE_URL = 'https://apps.apple.com/us/app/mihira/id6785519525';

/** sessionStorage key for the first-touch UTM values of this browser session. */
export const UTM_STORAGE_KEY = 'mihira_utm';

const CT_MAX_LENGTH = 40;

export type CampaignUtm = { source?: string | null; campaign?: string | null };

/** Lowercase, keep only a-z 0-9 - _, collapse runs of dashes, cap at 40 chars. */
export function sanitizeCampaignToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, CT_MAX_LENGTH)
    .replace(/-+$/g, '');
}

function utmFromSearch(search: string): CampaignUtm | null {
  const params = new URLSearchParams(search);
  const source = params.get('utm_source');
  const campaign = params.get('utm_campaign');
  if (!source && !campaign) return null;
  return { source, campaign };
}

/**
 * Store the UTM values from the current URL in sessionStorage, unless this
 * session already has some (first touch wins). Call once per page load.
 */
export function captureUtm(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.sessionStorage.getItem(UTM_STORAGE_KEY)) return;
    const utm = utmFromSearch(window.location.search);
    if (utm) window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(utm));
  } catch {
    /* storage blocked (private mode etc.): fall back to web-<placement> */
  }
}

/** The session's first-touch UTM values, or null. Captures them first if needed. */
export function readStoredUtm(): CampaignUtm | null {
  if (typeof window === 'undefined') return null;
  captureUtm();
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as CampaignUtm;
  } catch {
    /* fall through */
  }
  // Storage unavailable: still honour UTMs on the current URL.
  return utmFromSearch(window.location.search);
}

/** The ct value for a placement, given (optional) UTM values. */
export function getCampaignToken(placement: string, utm?: CampaignUtm | null): string {
  const fromUtm = utm ? [utm.source, utm.campaign].filter(Boolean).join('-') : '';
  const token = sanitizeCampaignToken(fromUtm);
  if (token) return token;
  return sanitizeCampaignToken(`web-${placement}`) || 'web';
}

export type AppStoreUrlOptions = {
  /** UTM values to use instead of the session's (e.g. from a server request's searchParams). */
  utm?: CampaignUtm | null;
  /** Override for tests; defaults to NEXT_PUBLIC_APPLE_PROVIDER_TOKEN. */
  providerToken?: string;
};

/**
 * App Store URL for a placement (e.g. 'home-hero', 'nav', 'diwali-edison-nj').
 * Without a provider token, returns the plain store URL.
 */
export function getAppStoreUrl(placement: string, options: AppStoreUrlOptions = {}): string {
  const providerToken = (options.providerToken ?? process.env.NEXT_PUBLIC_APPLE_PROVIDER_TOKEN ?? '').trim();
  if (!providerToken) return APP_STORE_BASE_URL;

  const utm = options.utm !== undefined ? options.utm : readStoredUtm();
  const ct = getCampaignToken(placement, utm);
  const params = new URLSearchParams({ pt: providerToken, ct, mt: '8' });
  return `${APP_STORE_BASE_URL}?${params.toString()}`;
}
