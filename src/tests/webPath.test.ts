import { webPath } from '@/domain/webPath';

const original = process.env.EXPO_PUBLIC_BASE_PATH;

afterEach(() => {
  if (original === undefined) delete process.env.EXPO_PUBLIC_BASE_PATH;
  else process.env.EXPO_PUBLIC_BASE_PATH = original;
});

describe('public file paths', () => {
  it('uses the site root when no base path is set', () => {
    delete process.env.EXPO_PUBLIC_BASE_PATH;
    expect(webPath('artwork/cards/a.jpg')).toBe('/artwork/cards/a.jpg');
    expect(webPath('/artwork/cards/a.jpg')).toBe('/artwork/cards/a.jpg');
  });

  it('adds a GitHub Pages repository path once', () => {
    process.env.EXPO_PUBLIC_BASE_PATH = '/vellum';
    expect(webPath('artwork/cards/a.jpg')).toBe('/vellum/artwork/cards/a.jpg');
    expect(webPath('price-guides/mlp-moon-1.json')).toBe('/vellum/price-guides/mlp-moon-1.json');

    process.env.EXPO_PUBLIC_BASE_PATH = '/vellum/';
    expect(webPath('/artwork/cards/a.jpg')).toBe('/vellum/artwork/cards/a.jpg');
  });
});
