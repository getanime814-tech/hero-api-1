// =============================================================================
// Centralized Configuration
// =============================================================================
import type { CatalogConfig } from './types';

// -----------------------------------------------------------------------------
// AIO (Stremio) API Settings
// -----------------------------------------------------------------------------
export const AIO_UUID = "a0193096-d6b6-4d0d-b3c6-9d7f270131f6";
export const AIO_BASE_URL = `https://aiometadata.elfhosted.com/stremio/${AIO_UUID}`;
export const AIO_MANIFEST_URL = `${AIO_BASE_URL}/manifest.json`;

// -----------------------------------------------------------------------------
// Worker & Cache Settings
// -----------------------------------------------------------------------------
// KV key where the final HeroPayload is stored
export const KV_KEY = "hero:v1:current";

// Network timeout for each AIO catalog request (in milliseconds)
export const REQUEST_TIMEOUT_MS = 8000;

// Number of items to take from the top of each catalog before picking
export const TOP_ITEMS_TO_FETCH = 10;

// Browser cache max-age (in seconds). 300s = 5 minutes.
export const BROWSER_CACHE_MAX_AGE = 300;

// -----------------------------------------------------------------------------
// Catalog Selection & Genre Policy (C+D Strategy)
// -----------------------------------------------------------------------------
// These are the 6 specific catalogs we fetch for the hero slider.
// "genreStrategy":
//   - 'respect'       -> Use the genre option from manifest (if provided)
//   - 'skip'          -> Do not send any genre parameter
//   - 'skip_fallback' -> Try skipping first; if it fails/empty, use fallbackGenre
// -----------------------------------------------------------------------------
export const HERO_CATALOGS: CatalogConfig[] = [
  {
    type: "movie",
    id: "tmdb.trending",
    genreStrategy: "respect", 
  },
  {
    type: "series",
    id: "tmdb.trending",
    genreStrategy: "respect",
  },
  {
    type: "anime",
    // Pattern match is enabled so we don't break when AIO changes the ".mxac46sg" suffix
    id: "anilist.discover.anime.anilist_trending_anime",
    isPattern: true,
    genreStrategy: "skip",
  },
  {
    type: "movie",
    id: "tmdb.top",
    genreStrategy: "skip_fallback",
    fallbackGenre: "Action",
  },
  {
    type: "series",
    id: "tmdb.airing_today",
    genreStrategy: "skip_fallback",
    fallbackGenre: "AU",
  },
  {
    type: "anime",
    id: "mal.airing",
    genreStrategy: "skip",
  }
];
