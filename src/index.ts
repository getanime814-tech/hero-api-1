// =============================================================================
// Main Worker Entry Point — Routing & Cron Triggers
// =============================================================================
import type { Env } from './types';
import { buildHeroData } from './builder';
import { setCachedHeroData } from './cache';
import {
  handleHero,
  handleRefresh,
  handleHealth,
  handleOptions,
  handleNotFound,
  handleMethodNotAllowed,
} from './handlers';

export default {
  /**
   * Handles incoming HTTP requests (API Routes).
   */
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // 1. Handle CORS Preflight globally for all endpoints
    if (method === 'OPTIONS') {
      return handleOptions(env);
    }

    // 2. Route matching
    // Hero Endpoints (GET only)
    if (path === '/' || path === '/hero' || path === '/api/hero') {
      if (method === 'GET') {
        return handleHero(request, env);
      }
      return handleMethodNotAllowed(env);
    }

    // Refresh Endpoints (GET or POST)
    if (path === '/refresh' || path === '/api/refresh') {
      if (method === 'GET' || method === 'POST') {
        return handleRefresh(request, env);
      }
      return handleMethodNotAllowed(env);
    }

    // Health Endpoint (GET only)
    if (path === '/health' || path === '/api/health') {
      if (method === 'GET') {
        return handleHealth(env);
      }
      return handleMethodNotAllowed(env);
    }

    // 3. Fallback for unknown routes
    return handleNotFound(env);
  },

  /**
   * Handles Cron Triggers (Auto Trigger from wrangler.toml).
   * Runs every 12 hours to refresh the cache automatically.
   */
  async scheduled(
    event: ScheduledController, 
    env: Env, 
    ctx: ExecutionContext
  ): Promise<void> {
    // We use ctx.waitUntil to ensure the worker doesn't terminate 
    // before the background AIO fetches and KV writes are finished.
    ctx.waitUntil(
      (async () => {
        try {
          console.log(`[Cron] Triggered at ${new Date(event.scheduledTime).toISOString()}`);
          
          // Build fresh data
          const payload = await buildHeroData();

          // Only overwrite cache if we successfully got items
          if (payload.count > 0) {
            await setCachedHeroData(env, payload);
            console.log(`[Cron] Success: Cache updated with ${payload.count} items.`);
          } else {
            console.warn(`[Cron] Build returned 0 items. Cache left untouched (preserving old data).`);
          }
        } catch (err) {
          console.error(`[Cron] Failed to rebuild cache:`, err);
        }
      })()
    );
  }
};
