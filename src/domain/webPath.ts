/**
 * URL for a file in `public/`. A GitHub Pages project site lives under
 * `/<repo>`, so the static build sets EXPO_PUBLIC_BASE_PATH to that prefix.
 * Dev and native builds leave it empty.
 */
export function webPath(path: string): string {
  const base = (process.env.EXPO_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
  return `${base}/${path.replace(/^\/+/, '')}`;
}
