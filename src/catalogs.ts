// =============================================================================
// Catalog Discovery & Resolution
// =============================================================================
import type { AioManifest, AioCatalog } from './types';
import { AIO_MANIFEST_URL, HERO_CATALOGS, REQUEST_TIMEOUT_MS } from './config';

/**
 * Represents a resolved catalog ready to be fetched.
 */
export interface ResolvedCatalog {
  type: string;
  id: string;
  resolvedId: string; // The actual ID from the manifest (may include suffixes)
  defaultGenre?: string; // Extracted from manifest extra options
}

/**
 * Fetches the AIO manifest with a timeout.
 */
export async function fetchManifest(): Promise<AioManifest> {
  const res = await fetch(AIO_MANIFEST_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch manifest: HTTP ${res.status}`);
  }

  return res.json() as Promise<AioManifest>;
}

/**
 * Finds the 6 required hero catalogs from the manifest based on config.
 * Handles both exact ID matching and pattern matching (for anime).
 */
export function resolveHeroCatalogs(manifest: AioManifest): ResolvedCatalog[] {
  const manifestCatalogs = manifest.catalogs || [];
  const resolved: ResolvedCatalog[] = [];

  for (const target of HERO_CATALOGS) {
    let match: AioCatalog | undefined;

    if (target.isPattern) {
      // Pattern match: e.g., match "anilist.discover.anime.anilist_trending_anime.*"
      match = manifestCatalogs.find(
        (c) => c.type === target.type && c.id.startsWith(target.id)
      );
    } else {
      // Exact match: e.g., match "tmdb.trending" AND type "movie"
      match = manifestCatalogs.find(
        (c) => c.type === target.type && c.id === target.id
      );
    }

    if (match) {
      // Extract default genre if it exists in the manifest's "extra" field
      const genreExtra = match.extra?.find((e) => e.name === 'genre');

      resolved.push({
        type: match.type,
        id: target.id, // The config ID (cleaner, without suffix)
        resolvedId: match.id, // The actual ID from manifest (with suffix if any)
        defaultGenre: genreExtra?.default, // e.g., 'Day' for tmdb.trending
      });
    } else {
      console.warn(`Catalog not found in manifest: [${target.type}] ${target.id}`);
    }
  }

  return resolved;
}
