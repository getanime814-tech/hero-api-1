// =============================================================================
// Hero Data Builder — Orchestration & Selection Logic
// =============================================================================
import type { AioMeta, HeroSlide, HeroPayload } from './types';
import { HERO_CATALOGS } from './config';
import { fetchManifest, resolveHeroCatalogs } from './catalogs';
import { fetchCatalogItems } from './fetcher';
import { normalizeMeta } from './normalizer';
import { computeScore, shuffleArray, getBestId } from './utils';

/**
 * Main orchestration function to build the hero payload.
 * 1. Fetches 6 catalogs in parallel.
 * 2. Picks top 2 (primary + backup) per catalog based on completeness score.
 * 3. Fills missing slots (if any catalog failed) using backups.
 * 4. Returns exactly 6 items (or less if extreme failure).
 */
export async function buildHeroData(): Promise<HeroPayload> {
  // 1. Fetch Manifest & Resolve Catalogs
  const manifest = await fetchManifest();
  const resolvedCatalogs = resolveHeroCatalogs(manifest);

  if (resolvedCatalogs.length === 0) {
    throw new Error("No hero catalogs resolved from manifest.");
  }

  // 2. Fetch all catalogs in parallel (Promise.allSettled ensures 1 fail doesn't break all)
  const fetchPromises = resolvedCatalogs.map(async (resolvedCat) => {
    // Find the corresponding config for genre strategy
    const config = HERO_CATALOGS.find(
      (c) => c.type === resolvedCat.type && resolvedCat.resolvedId.startsWith(c.id)
    );
    
    if (!config) return [];

    const rawMetas = await fetchCatalogItems(resolvedCat, config);
    return { resolvedCat, rawMetas };
  });

  const results = await Promise.allSettled(fetchPromises);

  const primaries: HeroSlide[] = [];
  const backups: HeroSlide[] = [];

  // 3. Process each catalog's results
  for (const result of results) {
    if (result.status === 'rejected') {
      console.warn("[Builder] A catalog failed to fetch:", result.reason);
      continue;
    }

    const { rawMetas } = result.value;
    if (!rawMetas || rawMetas.length === 0) continue;

    // Normalize and score items
    const validItems: { slide: HeroSlide; score: number }[] = [];
    
    for (const meta of rawMetas) {
      const slide = normalizeMeta(meta);
      if (slide) {
        validItems.push({ slide, score: computeScore(meta) });
      }
    }

    // If no valid items in this catalog, skip to next
    if (validItems.length === 0) continue;

    // Shuffle first to ensure random tie-breaking for items with the same score
    const shuffled = shuffleArray(validItems);

    // Sort by score descending (highest score first)
    shuffled.sort((a, b) => b.score - a.score);

    // Pick Top 1 as Primary
    primaries.push(shuffled[0].slide);

    // Pick Top 2 as Backup (if exists)
    if (shuffled.length > 1) {
      backups.push(shuffled[1].slide);
    }
  }

  // 4. Global Deduplication & Selection
  const finalSlides: HeroSlide[] = [];
  const seenIds = new Set<string>();

  // Step A: Add primaries
  for (const slide of primaries) {
    const bestId = getBestId(slide.ids);
    if (!seenIds.has(bestId)) {
      seenIds.add(bestId);
      finalSlides.push(slide);
    }
  }

  // Step B: Fill missing slots using backups (if primary count < 6)
  if (finalSlides.length < 6) {
    // Shuffle backups so we don't always pick the same catalog's backup
    const shuffledBackups = shuffleArray(backups);
    
    for (const slide of shuffledBackups) {
      if (finalSlides.length >= 6) break; // Stop when we hit 6

      const bestId = getBestId(slide.ids);
      if (!seenIds.has(bestId)) {
        seenIds.add(bestId);
        finalSlides.push(slide);
      }
    }
  }

  // 5. Return Final Payload
  return {
    updatedAt: new Date().toISOString(),
    count: finalSlides.length,
    items: finalSlides,
    ...(finalSlides.length === 0 ? { warning: "build_empty" } : {})
  };
}
