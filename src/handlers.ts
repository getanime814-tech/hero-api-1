// =============================================================================
// HTTP Route Handlers — Hero Slider Data API
// =============================================================================
import type { Env, HeroPayload } from './types';
import { buildHeroData } from './builder';
import { getCachedHeroData, setCachedHeroData } from './cache';
import { BROWSER_CACHE_MAX_AGE } from './config';

/**
 * Generates standard CORS headers based on env config.
 */
export function getCorsHeaders(env: Env): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Refresh-Token',
  };
}

/**
 * Helper to return a JSON response with default headers.
 */
function jsonResponse(
  data: unknown,
  status: number = 200,
  additionalHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...additionalHeaders,
    },
  });
}

/**
 * Validates the refresh token from various locations.
 * If no REFRESH_TOKEN is set in env, it's open (returns true).
 */
function isAuthorized(req: Request, env: Env): boolean {
  if (!env.REFRESH_TOKEN) return true; // Open access if not configured

  const url = new URL(req.url);
  
  // 1. Check URL parameter (?token=xyz)
  if (url.searchParams.get('token') === env.REFRESH_TOKEN) return true;

  // 2. Check standard Authorization Header (Bearer xyz)
  const authHeader = req.headers.get('Authorization');
  if (authHeader === `Bearer ${env.REFRESH_TOKEN}`) return true;

  // 3. Check custom header (X-Refresh-Token: xyz)
  const customHeader = req.headers.get('X-Refresh-Token');
  if (customHeader === env.REFRESH_TOKEN) return true;

  return false;
}

/**
 * Handles OPTIONS preflight requests.
 */
export function handleOptions(env: Env): Response {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(env),
  });
}

/**
 * Handles GET /hero
 * Returns cache if exists, otherwise builds fresh data, stores it, and returns.
 */
export async function handleHero(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const headers = getCorsHeaders(env);

  // If force refresh is triggered via query param, delegate to handleRefresh
  if (url.searchParams.has('refresh') || url.searchParams.has('nocache')) {
    return handleRefresh(req, env);
  }

  // 1. Try to get from Cache
  let payload = await getCachedHeroData(env);

  // 2. Cache Miss: Build synchronously
  if (!payload) {
    try {
      payload = await buildHeroData();
      
      // Only write to cache if we actually got items (prevents caching empty failures)
      if (payload.count > 0) {
        await setCachedHeroData(env, payload);
      }
    } catch (err) {
      console.error("[Handler] Sync build failed:", err);
      // Return 200 with empty array so frontend handles gracefully
      return jsonResponse(
        { updatedAt: new Date().toISOString(), count: 0, items: [], warning: "build_failed" },
        200,
        { ...headers, 'Cache-Control': 'no-store' }
      );
    }
  }

  // 3. Return Response (Set browser cache only if we have items)
  const cacheControl = payload.count > 0 
    ? `public, max-age=${BROWSER_CACHE_MAX_AGE}, stale-while-revalidate=600` 
    : 'no-store';

  return jsonResponse(payload, 200, { ...headers, 'Cache-Control': cacheControl });
}

/**
 * Handles GET /refresh or /hero?refresh=1
 * Always forces a new build from AIO, overwriting the cache.
 */
export async function handleRefresh(req: Request, env: Env): Promise<Response> {
  const headers = { ...getCorsHeaders(env), 'Cache-Control': 'no-store' };

  // 1. Verify Token
  if (!isAuthorized(req, env)) {
    return jsonResponse(
      { error: "unauthorized", message: "Invalid or missing REFRESH_TOKEN" },
      401,
      headers
    );
  }

  // Get previous payload for fallback info (optional)
  const previousPayload = await getCachedHeroData(env);

  try {
    // 2. Force Build
    const newPayload = await buildHeroData();

    // 3. If build failed (0 items), do NOT overwrite existing cache
    if (newPayload.count === 0) {
      return jsonResponse(
        { 
          error: "build_empty", 
          message: "AIO returned 0 valid items; kept previous cache intact", 
          previousCount: previousPayload?.count || 0 
        },
        503,
        headers
      );
    }

    // 4. Overwrite Cache and Return
    await setCachedHeroData(env, newPayload);
    return jsonResponse(newPayload, 200, headers);
    
  } catch (err) {
    return jsonResponse(
      { error: "build_failed", message: String(err) },
      500,
      headers
    );
  }
}

/**
 * Handles GET /health
 */
export function handleHealth(env: Env): Response {
  return jsonResponse(
    { ok: true, timestamp: new Date().toISOString() },
    200,
    { ...getCorsHeaders(env), 'Cache-Control': 'no-store' }
  );
}

/**
 * Handles 404 Not Found
 */
export function handleNotFound(env: Env): Response {
  return jsonResponse(
    { error: "not_found", message: "Endpoint does not exist" },
    404,
    { ...getCorsHeaders(env), 'Cache-Control': 'no-store' }
  );
}

/**
 * Handles 405 Method Not Allowed
 */
export function handleMethodNotAllowed(env: Env): Response {
  return jsonResponse(
    { error: "method_not_allowed", message: "HTTP method is not supported for this endpoint" },
    405,
    { ...getCorsHeaders(env), 'Cache-Control': 'no-store' }
  );
}
