# Hero Slider Data API (Cloudflare Worker)

A fast, cached Cloudflare Worker that fetches data from an AIO (Stremio) manifest, builds a randomized hero slider payload, and serves it to your frontend.

## ⚙️ Configuration Guide

If you need to change anything, do it in these specific files:
- **Change Cron Timing (Refresh Frequency):** `wrangler.toml` (e.g., `crons = ["0 */12 * * *"]`)
- **Change KV Namespace ID:** `wrangler.toml` (under `[[kv_namespaces]]`)
- **Change Refresh Token:** `wrangler.toml` (under `[vars]`)
- **Change AIO Manifest UUID / Catalogs / Timeouts:** `src/config.ts`

---

## 🚀 Deployment Guide (GitHub → Cloudflare)

Follow these steps exactly to deploy the worker without any coding knowledge.

### Step 1: Push to GitHub
1. Go to your GitHub repository (`hero-api-1`).
2. Upload all the files created so far (`wrangler.toml`, `package.json`, `tsconfig.json`, `.gitignore`, `README.md`, and the `src` folder with all `.ts` files).
3. Commit the changes.

### Step 2: Connect to Cloudflare Workers
1. Log in to your [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. On the left sidebar, go to **Workers & Pages**.
3. Click **Create application**.
4. Select the **Workers** tab and click **Import a repository** (Get started).
5. Connect your GitHub account and select your `hero-api-1` repository.
6. **Build Settings:**
   - Framework preset: `None`
   - Build command: `npm install` (or leave blank, Cloudflare usually auto-detects)
   - Deploy command: `npx wrangler deploy`
7. Click **Save and Deploy**.

### Step 3: Verify Deployment
Once deployed, Cloudflare will give you a URL like:
`https://hero-api-1.your-subdomain.workers.dev`

Test these endpoints in your browser:
- **Hero Data:** `https://hero-api-1.your-subdomain.workers.dev/hero`
- **Health Check:** `https://hero-api-1.your-subdomain.workers.dev/health`
- **Force Refresh (Requires Token):** `https://hero-api-1.your-subdomain.workers.dev/refresh?token=hero-slider-rfr-2026-a7K9mP2xQ4wR8nL5`

---

## 🔄 How it Works Under the Hood

1. **On-Demand (`GET /hero`):** If the KV cache has data, it serves it instantly. If the cache is empty (first run), it fetches from AIO, builds the payload, caches it, and serves it.
2. **Auto Trigger (Cron):** Every 12 hours, Cloudflare runs the `scheduled()` function. It fetches fresh data from AIO and overwrites the KV cache. It never deletes the old data first, ensuring zero downtime.
3. **Force Refresh (`GET /refresh`):** Forces the worker to fetch new data immediately.

## 🛡️ Data Filtering (BLTPDI Rule)
Every item chosen for the hero slider is scored based on completeness:
- **B**ackdrop (Required)
- **L**ogo (Optional)
- **T**itle (Required)
- **P**oster (Optional)
- **D**escription (Optional)
- **I**Ds (At least 1 required)

If an item lacks a Backdrop, Title, or ID, it is discarded, and the worker picks the next best item.

## 🧪 Manual Testing
If you ever need to bypass the cache while developing:
Call `https://hero-api-1.your-subdomain.workers.dev/hero?nocache=1` 
*(Note: This requires the token if REFRESH_TOKEN is set).*
