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
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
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
 */
function isAuthorized(req: Request, env: Env): boolean {
  if (!env.REFRESH_TOKEN) return true;

  const url = new URL(req.url);
  if (url.searchParams.get('token') === env.REFRESH_TOKEN) return true;

  const authHeader = req.headers.get('Authorization');
  if (authHeader === `Bearer ${env.REFRESH_TOKEN}`) return true;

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
 * Handles GET /hero and HEAD /hero
 */
export async function handleHero(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const headers = getCorsHeaders(env);

  if (url.searchParams.has('refresh') || url.searchParams.has('nocache')) {
    return handleRefresh(req, env);
  }

  let payload = await getCachedHeroData(env);

  if (!payload) {
    try {
      payload = await buildHeroData();
      if (payload.count > 0) {
        await setCachedHeroData(env, payload);
      }
    } catch (err) {
      console.error("[Handler] Sync build failed:", err);
      
      const errorHeaders = { ...headers, 'Cache-Control': 'no-store' };
      if (req.method === 'HEAD') return new Response(null, { status: 200, headers: errorHeaders });
      
      return jsonResponse(
        { updatedAt: new Date().toISOString(), count: 0, items: [], warning: "build_failed" },
        200,
        errorHeaders
      );
    }
  }

  const cacheControl = payload.count > 0 
    ? `public, max-age=${BROWSER_CACHE_MAX_AGE}, stale-while-revalidate=600` 
    : 'no-store';
  
  const finalHeaders = { ...headers, 'Cache-Control': cacheControl };

  // HEAD রিকোয়েস্ট হলে বডি ছাড়া শুধু হেডার পাঠাবে
  if (req.method === 'HEAD') {
    return new Response(null, { status: 200, headers: finalHeaders });
  }

  return jsonResponse(payload, 200, finalHeaders);
}

/**
 * Handles GET /refresh or /hero?refresh=1
 */
export async function handleRefresh(req: Request, env: Env): Promise<Response> {
  const headers = { ...getCorsHeaders(env), 'Cache-Control': 'no-store' };

  if (!isAuthorized(req, env)) {
    return jsonResponse(
      { error: "unauthorized", message: "Invalid or missing REFRESH_TOKEN" },
      401,
      headers
    );
  }

  const previousPayload = await getCachedHeroData(env);

  try {
    const newPayload = await buildHeroData();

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

    await setCachedHeroData(env, newPayload);
    
    if (req.method === 'HEAD') return new Response(null, { status: 200, headers });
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
 * Handles GET /health and HEAD /health
 */
export function handleHealth(req: Request, env: Env): Response {
  const headers = { ...getCorsHeaders(env), 'Cache-Control': 'no-store' };
  
  if (req.method === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }

  return jsonResponse(
    { ok: true, timestamp: new Date().toISOString() },
    200,
    headers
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
