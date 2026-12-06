// =============================================================================
// Data Normalizer — AIO Meta to HeroSlide
// =============================================================================
import type { AioMeta, HeroSlide } from './types';
import { cleanText, extractIds, hasUsableId } from './utils';

/**
 * Normalizes a raw AIO meta item into our strict HeroSlide format.
 * Returns null if the item lacks the mandatory fields (Backdrop, Title, ID).
 */
export function normalizeMeta(meta: AioMeta): HeroSlide | null {
  // 1. Mandatory Fields Check (B + T + I)
  const backdrop = meta.background || meta.backdrop;
  const title = meta.name;
  
  if (!backdrop || !title) {
    return null; // Discard if missing backdrop or title
  }

  const ids = extractIds(meta);
  if (!hasUsableId(ids)) {
    return null; // Discard if no usable IDs exist
  }

  // 2. Optional Fields
  const logo = meta.logo || null;
  const poster = meta.poster || null;
  
  // 3. Clean Synopsis
  // We trim it to roughly 500 characters to keep payload small, 
  // but leave enough for a nice hero description.
  let synopsis = cleanText(meta.description);
  if (synopsis.length > 500) {
    synopsis = synopsis.substring(0, 497) + "...";
  }

  // 4. Return the perfectly structured object
  return {
    backdrop,
    logo,
    title,
    synopsis,
    poster,
    ids,
  };
}
