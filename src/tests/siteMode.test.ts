import { isSocialPath, siteAssetUrl, socialEnabled, staticRelease } from '@/features/release/siteMode';

const originalSocial = process.env.EXPO_PUBLIC_SOCIAL_ENABLED;
const originalSite = process.env.EXPO_PUBLIC_SITE_BUILD;
const originalBase = process.env.EXPO_PUBLIC_BASE_PATH;

afterEach(() => {
  if (originalSocial === undefined) delete process.env.EXPO_PUBLIC_SOCIAL_ENABLED;
  else process.env.EXPO_PUBLIC_SOCIAL_ENABLED = originalSocial;
  if (originalSite === undefined) delete process.env.EXPO_PUBLIC_SITE_BUILD;
  else process.env.EXPO_PUBLIC_SITE_BUILD = originalSite;
  if (originalBase === undefined) delete process.env.EXPO_PUBLIC_BASE_PATH;
  else process.env.EXPO_PUBLIC_BASE_PATH = originalBase;
});

describe('site release mode', () => {
  it('keeps Social on unless the build turns it off', () => {
    delete process.env.EXPO_PUBLIC_SOCIAL_ENABLED;
    expect(socialEnabled()).toBe(true);

    process.env.EXPO_PUBLIC_SOCIAL_ENABLED = 'false';
    expect(socialEnabled()).toBe(false);
  });

  it('turns on the static release only for the site build', () => {
    delete process.env.EXPO_PUBLIC_SITE_BUILD;
    expect(staticRelease()).toBe(false);

    process.env.EXPO_PUBLIC_SITE_BUILD = '1';
    expect(staticRelease()).toBe(true);
  });

  it('puts price guide files under the site base path', () => {
    process.env.EXPO_PUBLIC_BASE_PATH = '/vellum';
    expect(siteAssetUrl('price-guides/mlp-moon-1.json')).toBe(
      '/vellum/price-guides/mlp-moon-1.json',
    );
  });

  it('names the Social routes that the site build blocks', () => {
    for (const path of [
      '/social',
      '/compose',
      '/messages',
      '/messages/chat-1',
      '/people',
      '/post/post-1',
      '/profile/edit',
      '/sign-in',
      '/sign-up',
      '/u/mira',
    ]) {
      expect(isSocialPath(path)).toBe(true);
    }

    for (const path of ['/', '/home', '/preferences', '/profile', '/set/mlp-moon-1', '/u']) {
      expect(isSocialPath(path)).toBe(false);
    }
  });
});
