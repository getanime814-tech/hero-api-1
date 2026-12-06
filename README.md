# Hero Slider Data API (Cloudflare Worker)

A fast, cached Cloudflare Worker that fetches data from an AIO (Stremio) manifest, builds a randomized hero slider payload, and serves it to your frontend. This repository is designed to be **100% Public-Safe** (no secrets or IDs in the code).

## ⚙️ Configuration Guide

Since this repository is public, sensitive information is managed via the Cloudflare Dashboard, not in the code. If you need to change settings:

- **Change Cron Timing (Refresh Frequency):** `wrangler.toml` (e.g., `crons = ["0 */12 * * *"]`)
- **Change AIO Manifest UUID / Catalogs / Timeouts:** `src/config.ts`
- **Change KV Namespace or Refresh Token:** Handled manually in the Cloudflare Dashboard (see Step 3 below).

---

## 🚀 Deployment Guide (GitHub → Cloudflare)

Follow these steps exactly to deploy a new Worker (e.g., `hero-api-1`, `hero-api-2`, etc.).

### Step 1: Push to GitHub
1. Go to your GitHub repository.
2. Ensure all files are uploaded (`wrangler.toml`, `package.json`, `tsconfig.json`, `.gitignore`, `README.md`, and the `src` folder with all `.ts` files).
3. Note: In `wrangler.toml`, change the `name` field to your desired worker name (e.g., `name = "hero-api-2"`).

### Step 2: Connect to Cloudflare Workers
1. Log in to your [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. On the left sidebar, go to **Workers & Pages**.
3. Click **Create application**.
4. Select the **Workers** tab and click **Import a repository** (Get started).
5. Connect your GitHub account and select your repository.
6. **Build Settings:**
   - Framework preset: `None`
   - Build command: `npm install` (or leave blank)
   - Deploy command: `npx wrangler deploy`
7. Click **Save and Deploy**.

### Step 3: Add KV Binding & Secret (CRITICAL)
After the first deployment, the Worker will NOT work until you add the database and token. On your Worker's page in Cloudflare:
1. Go to **Settings** -> **Bindings** -> **+ Add binding**.
   - Select **KV Namespace**.
   - **Variable name:** `HERO_KV`
   - **KV Namespace:** Select your created KV namespace (e.g., `hero-slider-cache-prod`).
2. Go to **Settings** -> **Variables and Secrets** -> **+ Add variable**.
   - **Type:** `Secret`
   - **Name:** `REFRESH_TOKEN`
   - **Value:** `hero-api-k9X2mP7qL4vN8wR3` *(or your own custom token)*
3. *(Optional)* Add a Variable (Type: Text) -> Name: `ALLOWED_ORIGIN`, Value: `*` (or your domain).

### Step 4: Verify Deployment
Once deployed, test these endpoints in your browser or Termux:
- **Hero Data:** `https://[your-worker-name].your-subdomain.workers.dev/hero`
- **Health Check:** `https://[your-worker-name].your-subdomain.workers.dev/health`
- **Force Refresh (Requires Token):** `https://[your-worker-name].your-subdomain.workers.dev/refresh?token=hero-api-k9X2mP7qL4vN8wR3`

---

## 🍴 How to Create Multiple APIs (hero-api-2, -3, etc.)

To bypass Cloudflare free-tier limits (100k requests/day per account), you can deploy multiple workers:
1. Fork this public repository into a new GitHub account.
2. Change `name = "hero-api-2"` in `wrangler.toml`.
3. Deploy to a new Cloudflare account.
4. Add the **KV Binding** (`HERO_KV`) and **Secret** (`REFRESH_TOKEN`) in that new account's Dashboard.
5. Use a random selection function in your frontend to load balance between these APIs!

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
Call `https://[your-worker-name].your-subdomain.workers.dev/hero?nocache=1` 
*(Note: This requires the token if REFRESH_TOKEN is set).*
