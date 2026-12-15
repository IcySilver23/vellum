/**
 * Release switches for the public static site (GitHub Pages). Local
 * development and native builds keep Social on, because they run against a
 * local Convex backend. The site build sets EXPO_PUBLIC_SOCIAL_ENABLED=false
 * and EXPO_PUBLIC_SITE_BUILD=1. It reads PriceCharting values from the static
 * price-guide snapshot and hides the sold-price panel, because GitHub Pages
 * cannot run the server route that keeps CARD_API_KEY secret.
 */

import { webPath } from '@/domain/webPath';

const SOCIAL_ROUTES = [
  '/social',
  '/compose',
  '/messages',
  '/people',
  '/post',
  '/sign-in',
  '/sign-up',
  '/profile/edit',
];
const SOCIAL_PREFIXES = ['/messages/', '/post/', '/u/'];

export function socialEnabled(): boolean {
  return process.env.EXPO_PUBLIC_SOCIAL_ENABLED !== 'false';
}

/** True for the static GitHub Pages build. */
export function staticRelease(): boolean {
  return process.env.EXPO_PUBLIC_SITE_BUILD === '1';
}

/** A public file with the site's base path applied. */
export function siteAssetUrl(path: string): string {
  return webPath(path);
}

export function isSocialPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return (
    SOCIAL_ROUTES.includes(clean) ||
    SOCIAL_PREFIXES.some((prefix) => clean.startsWith(prefix))
  );
}
