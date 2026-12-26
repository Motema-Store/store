export const baseImages = process.env.NEXT_PUBLIC_ASSETS_BASE ?? 'https://store.motema-technologie.com';

/** URL publique d'une icône d'application, avec repli sur le logo du store. */
export function urlImage(url?: string | null): string {
  if (!url) return '/logo-motema.png';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${baseImages}${url}`;
}
