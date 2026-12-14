export const baseAssets = process.env.NEXT_PUBLIC_ASSETS_BASE ?? 'https://162.35.53.231:9443';

export function urlAffiche(url?: string | null) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${baseAssets}${url}`;
}
