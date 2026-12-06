// =============================================================================
// Utility Functions — Hero Slider Data API
// =============================================================================
import type { AioMeta, HeroSlideIds } from './types';

/**
 * Cleans text by removing HTML tags and trimming extra whitespace.
 */
export function cleanText(text?: string): string {
  if (!text) return "";
  return text
    .replace(/<[^>]*>?/gm, '') // Remove HTML tags
    .replace(/\s+/g, ' ')      // Collapse multiple spaces
    .trim();
}

/**
 * Safely extracts and normalizes all available IDs from an AIO meta item.
 * AIO can sometimes send snake_case, sometimes camelCase, and sometimes both.
 */
export function extractIds(meta: AioMeta): HeroSlideIds {
  const raw = String(meta.id || "");
  const type = String(meta.type || "");

  // 1. Initialize with explicit fields (handling both camelCase and snake_case)
  let imdbId = meta.imdb_id || null;
  let tmdbId = meta.tmdbId || meta.tmdb_id || null;
  let tvdbId = meta.tvdbId || meta.tvdb_id || null;
  let malId = meta.mal_id || null;
  let anilistId = meta.anilist_id || null;
  let kitsuId = meta.kitsu_id || null;

  // 2. Fallback: Parse the raw "id" string if it has a prefix
  // Example raw IDs: "tt123456", "tmdb:456", "mal:789", "kitsu:1011"
  if (raw.startsWith("tt")) {
    imdbId = imdbId || raw;
  } else if (raw.startsWith("tmdb:")) {
    tmdbId = tmdbId || raw.split(":")[1];
  } else if (raw.startsWith("tvdb:")) {
    tvdbId = tvdbId || raw.split(":")[1];
  } else if (raw.startsWith("mal:")) {
    malId = malId || raw.split(":")[1];
  } else if (raw.startsWith("anilist:")) {
    anilistId = anilistId || raw.split(":")[1];
  } else if (raw.startsWith("kitsu:")) {
    kitsuId = kitsuId || raw.split(":")[1];
  }

  return {
    raw,
    type,
    imdbId,
    tmdbId,
    tvdbId,
    malId,
    anilistId,
    kitsuId,
  };
}

/**
 * Checks if the item has at least one usable ID (P1 Rule).
 */
export function hasUsableId(ids: HeroSlideIds): boolean {
  return Boolean(
    ids.imdbId || ids.tmdbId || ids.tvdbId || ids.malId || ids.anilistId || ids.kitsuId || ids.raw
  );
}

/**
 * Returns the best unique identifier for deduplication.
 * Priority: imdb > tmdb > raw
 */
export function getBestId(ids: HeroSlideIds): string {
  return ids.imdbId || ids.tmdbId || ids.malId || ids.raw;
}

/**
 * Shuffles an array randomly using the Fisher-Yates algorithm.
 * Returns a new array.
 */
export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Calculates the completeness score of an item (0 to 6).
 * B=1, L=1, T=1, P=1, D=1, I=1
 */
export function computeScore(meta: AioMeta): number {
  let score = 0;
  if (meta.background || meta.backdrop) score++; // Backdrop
  if (meta.logo) score++;                       // Logo
  if (meta.name) score++;                       // Title
  if (meta.poster) score++;                     // Poster
  if (meta.description) score++;                // Description
  
  const ids = extractIds(meta);
  if (hasUsableId(ids)) score++;                // At least 1 ID
  
  return score;
}
