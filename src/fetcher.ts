// =============================================================================
// AIO Catalog Fetcher — C+D Strategy & Timeouts
// =============================================================================
import type { AioMeta, AioResponse, CatalogConfig } from './types';
import { AIO_BASE_URL, REQUEST_TIMEOUT_MS, TOP_ITEMS_TO_FETCH } from './config';
import type { ResolvedCatalog } from './catalogs';

/**
 * Fetches items from a single catalog based on the genre strategy.
 * Returns max 10 items. Handles timeouts and fallbacks safely.
 */
export async function fetchCatalogItems(
  catalog: ResolvedCatalog,
  config: CatalogConfig
): Promise<AioMeta[]> {
  
  // Helper to construct the URL based on genre
  const buildUrl = (genre?: string) => {
    const base = `${AIO_BASE_URL}/catalog/${catalog.type}/${catalog.resolvedId}`;
    return genre ? `${base}/genre=${encodeURIComponent(genre)}.json` : `${base}.json`;
  };

  // Helper to fetch and slice top 10
  const attemptFetch = async (url: string): Promise<AioMeta[]> => {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!res.ok) return [];

      const data = (await res.json()) as AioResponse;
      return (data.metas || []).slice(0, TOP_ITEMS_TO_FETCH);
    } catch (err) {
      console.error(`[Fetcher] Error fetching ${url}:`, err);
      return []; // Fail safe
    }
  };

  // Strategy 1: Respect manifest default (e.g., 'Day' for tmdb.trending)
  if (config.genreStrategy === 'respect') {
    return attemptFetch(buildUrl(catalog.defaultGenre));
  }

  // Strategy 2: Skip genre parameter (e.g., for Anime)
  if (config.genreStrategy === 'skip') {
    return attemptFetch(buildUrl());
  }

  // Strategy 3: Skip first, fallback to default if empty (e.g., tmdb.top)
  if (config.genreStrategy === 'skip_fallback') {
    // 1. Try skip
    const items = await attemptFetch(buildUrl());
    if (items.length > 0) return items;

    // 2. Fallback if skip yields 0 items
    if (config.fallbackGenre) {
      console.warn(`[Fetcher] Empty catalog '${catalog.id}', falling back to genre=${config.fallbackGenre}`);
      return attemptFetch(buildUrl(config.fallbackGenre));
    }
  }

  return [];
}
