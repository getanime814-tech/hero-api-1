// =============================================================================
// KV Cache Utilities
// =============================================================================
import type { Env, HeroPayload } from './types';
import { KV_KEY } from './config';

/**
 * Retrieves the hero payload from KV.
 * Returns null if not found or if the data is corrupted.
 */
export async function getCachedHeroData(env: Env): Promise<HeroPayload | null> {
  try {
    // We fetch as 'json' to let Cloudflare parse it automatically.
    const data = await env.HERO_KV.get(KV_KEY, { type: 'json' });
    
    if (!data) return null;
    
    // Basic validation to ensure we actually got what we expect
    const payload = data as HeroPayload;
    if (!Array.isArray(payload.items)) {
      console.warn("[Cache] Corrupted payload in KV, ignoring.");
      return null;
    }

    return payload;
  } catch (err) {
    console.error("[Cache] Failed to read from KV:", err);
    return null;
  }
}

/**
 * Writes the hero payload to KV.
 * Overwrites any existing data. No TTL is set (lives forever until overwritten).
 */
export async function setCachedHeroData(env: Env, payload: HeroPayload): Promise<void> {
  try {
    // We don't provide { expirationTtl: ... } because your design 
    // relies on Cron overwriting the data every 12h.
    await env.HERO_KV.put(KV_KEY, JSON.stringify(payload), {
      metadata: { updatedAt: payload.updatedAt }
    });
  } catch (err) {
    console.error("[Cache] Failed to write to KV:", err);
    throw new Error("KV_WRITE_FAILED");
  }
}
