'use client';

import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { sendGAEvent } from '@next/third-parties/google';
import { captureUtm, getAppStoreUrl, getCampaignToken, readStoredUtm } from '@/lib/app-store-link';

/** How long to wait for GA to confirm the click before navigating anyway. */
const GA_NAVIGATION_TIMEOUT_MS = 600;

/**
 * Fire the GA4 `app_store_click` event. When `navigateTo` is given, the page
 * goes there once GA has sent the hit (or after a short timeout), so the event
 * is not lost to the navigation.
 */
export function trackAppStoreClick(placement: string, navigateTo?: string) {
  const ct = getCampaignToken(placement, readStoredUtm());
  const pagePath = typeof window !== 'undefined' ? window.location.pathname : '';

  let navigated = false;
  const go = () => {
    if (navigated || !navigateTo) return;
    navigated = true;
    window.location.href = navigateTo;
  };

  try {
    sendGAEvent('event', 'app_store_click', {
      placement,
      ct,
      page_path: pagePath,
      transport_type: 'beacon',
      ...(navigateTo ? { event_callback: go, event_timeout: GA_NAVIGATION_TIMEOUT_MS } : {}),
    });
  } catch {
    /* analytics must never block the download */
  }
  if (navigateTo) window.setTimeout(go, GA_NAVIGATION_TIMEOUT_MS);
}

type AppStoreLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  placement: string;
  children: ReactNode;
};

/**
 * An <a> to the App Store with campaign parameters for `placement` and the
 * visitor's UTM source, which fires `app_store_click` before leaving.
 * Server components can render it and pass only the placement.
 */
export function AppStoreLink({ placement, onClick, target, children, ...rest }: AppStoreLinkProps) {
  // Server render has no session: start from web-<placement> and add the UTM part after mount.
  const [href, setHref] = useState(() => getAppStoreUrl(placement, { utm: null }));

  useEffect(() => {
    captureUtm();
    setHref(getAppStoreUrl(placement));
  }, [placement]);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;

    const url = getAppStoreUrl(placement);
    const opensElsewhere =
      target === '_blank' || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

    if (opensElsewhere) {
      // This page stays open, so the hit has time to go out on its own.
      event.currentTarget.href = url;
      trackAppStoreClick(placement);
      return;
    }

    event.preventDefault();
    trackAppStoreClick(placement, url);
  };

  return (
    <a {...rest} href={href} target={target} onClick={handleClick}>
      {children}
    </a>
  );
}

/** Placement for the nav button: `blog-<slug>` on a blog post, `nav` elsewhere. */
export function NavAppStoreLink(props: Omit<AppStoreLinkProps, 'placement'>) {
  const pathname = usePathname() ?? '';
  const blogSlug = pathname.match(/^\/blog\/([^/]+)/)?.[1];
  return <AppStoreLink placement={blogSlug ? `blog-${blogSlug}` : 'nav'} {...props} />;
}

/** Records the visitor's UTM values on landing, even on pages without a store link. */
export function UtmCapture() {
  useEffect(() => {
    captureUtm();
  }, []);
  return null;
}
