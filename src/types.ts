// =============================================================================
// Types & Interfaces — Hero Slider Data API
// =============================================================================

/**
 * Environment bindings from wrangler.toml
 */
export interface Env {
  HERO_KV: KVNamespace;
  ALLOWED_ORIGIN: string;
  REFRESH_TOKEN: string;
}

/**
 * Normalized IDs extracted from an AIO meta item.
 */
export interface HeroSlideIds {
  raw: string;              // Original ID from AIO (e.g. "tt123", "tmdb:456")
  type: string;             // "movie" | "series" | "anime"
  imdbId: string | null;
  tmdbId: string | null;
  tvdbId: string | null;
  malId: string | null;
  anilistId: string | null;
  kitsuId: string | null;
}

/**
 * The exact output format for a single hero slide.
 * Strict scope: NO ratings.
 */
export interface HeroSlide {
  backdrop: string;
  logo: string | null;
  title: string;
  synopsis: string;
  poster: string | null;
  ids: HeroSlideIds;
}

/**
 * The full cached payload structure.
 */
export interface HeroPayload {
  updatedAt: string;
  count: number;
  items: HeroSlide[];
  warning?: string;
}

/**
 * Raw Meta item from AIO catalog response.
 * Note: AIO can sometimes send snake_case and sometimes camelCase for IDs.
 */
export interface AioMeta {
  id: string;
  type: string;
  name: string;
  poster?: string;
  background?: string;
  backdrop?: string;
  logo?: string;
  description?: string;
  
  // ID fields (mixed case handling)
  imdb_id?: string;
  tmdbId?: string;
  tmdb_id?: string;
  tvdbId?: string;
  tvdb_id?: string;
  mal_id?: string;
  anilist_id?: string;
  kitsu_id?: string;
  
  [key: string]: unknown; // Allow other unknown fields safely
}

/**
 * Raw Catalog definition from AIO manifest.
 */
export interface AioCatalog {
  id: string;
  type: string;
  name: string;
  extra?: Array<{
    name: string;
    options?: string[];
    isRequired?: boolean;
    default?: string;
  }>;
}

/**
 * AIO Manifest structure.
 */
export interface AioManifest {
  id: string;
  version: string;
  catalogs: AioCatalog[];
}

/**
 * AIO Catalog response structure.
 */
export interface AioResponse {
  metas: AioMeta[];
}

/**
 * Internal configuration for how we fetch each catalog.
 */
export interface CatalogConfig {
  type: string;
  id: string;               // The catalog ID in the manifest
  isPattern?: boolean;      // If true, we match by prefix instead of exact ID
  genreStrategy: 'respect' | 'skip' | 'skip_fallback';
  fallbackGenre?: string;
}
