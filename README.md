# Abir Ounifi — Interactive Biomedical Engineering Portfolio

Internationally competitive interactive portfolio for **Abir Ounifi** (`Final-Year Biomedical Engineering Student`, INTeK — University of Jendouba, Tunisia), featuring the **P4 · Neural Aura** abstract feminine 3D digital intelligence with organic CC0 4-viseme + Web Audio API FFT speech synchronization, verified CV/GitHub portfolio showcase across 8 sections, real PDF CV download, and a modular FastAPI assistant backend.

---

## Architecture Overview

- **Frontend (`apps/web`)**: React 19, TypeScript, Vite 6, Tailwind CSS 4, Three.js / React Three Fiber, Zustand.
  - Default public 3D entity: **P4 · Neural Aura** (abstract line/filament/particle neural geometry with CC0 ARKit/Oculus 4-viseme morph targets + 307 neural lip-contour filigree edges).
  - Preserved comparison prototypes (`P1 · Lattice`, `P2 · Constellation`, `P3 · Filaments`, `A1 · Ref`) and 5-state previews remain accessible inside the `(i)` Information & Visual Lab popover.
  - Real CV PDF download served from `apps/web/public/cv/Abir-Ounifi-CV.pdf`, and 5 locally mirrored, optimized project visuals in `apps/web/public/images/projects/`.
- **Backend (`apps/api`)**: Python 3.12 + FastAPI + Uvicorn.
  - Default assistant engine: `AI_PROVIDER=local_verified` — a **deterministic verified-knowledge engine** (not a generative LLM), grounded strictly in `apps/api/knowledge/verified_portfolio.json` at `$0` cost and zero API keys. Modular adapters for optional server-side `openai` or `gemini` providers are included.
  - Default voice synthesis: `TTS_PROVIDER=edge_tts` (`en-US-AriaNeural`) via `POST /api/tts-timed` returning real millisecond `WordBoundary` viseme events + bounded in-memory LRU cache (`TTS_CACHE_MAX_ENTRIES=64`). Preserves offline `WindowsSapiTTSProvider` on Windows local dev and falls back honestly to browser `speechSynthesis` (`VOICE FALLBACK`, non-FFT) when backend TTS is unavailable.

---

## Running Locally

### 1. Start the FastAPI Backend (`http://127.0.0.1:8000`)

```powershell
cd apps/api
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```

### 2. Start the Vite Frontend (`http://localhost:5173`)

```powershell
npm install
npm run dev:web
```

Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 3. Production Frontend Build Check

```powershell
npm run build:web
```

---

## Environment Variables

### Backend (`apps/api/.env` or Render Environment Settings — Server-Side ONLY)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `APP_ENV` | `development` | Set to `production` on Render (disables `/docs` & `/redoc`, switches logs to INFO). |
| `ALLOWED_ORIGINS` | `http://localhost:5173,...` | Comma-separated exact HTTPS frontend origin(s), e.g. `https://abir-portfolio.vercel.app`. |
| `AI_PROVIDER` | `local_verified` | `local_verified` (deterministic verified-knowledge engine, `$0`), `gemini`, or `openai`. |
| `TTS_PROVIDER` | `edge_tts` | `edge_tts` (`en-US-AriaNeural`, `$0`), `windows_sapi` (Windows local), `openai_tts`, or `none`. |
| `TTS_VOICE` | `en-US-AriaNeural` | Female neural voice identifier for `edge_tts`. |
| `RATE_LIMIT_RPM` | `40` | Per-IP sliding-window limit (requests/min per route bucket). |
| `TTS_CACHE_MAX_ENTRIES` | `64` | Bounded in-memory LRU cache for synthesized audio + visemes. |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | *(empty)* | Optional server-side secrets ONLY if switching away from `local_verified`. |

### Frontend (`apps/web/.env` or Vercel Environment Variables — Public ONLY)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | *(empty)* | Production HTTPS Render API base URL without trailing slash (e.g. `https://abir-portfolio-api.onrender.com`). **Never put API secrets here.** |

---

## Deploying to Production (Render Backend + Vercel Frontend)

### Step 1 — Push Repository to GitHub

Push this repository (ensuring `.env` is ignored) to your GitHub account.

### Step 2 — Deploy FastAPI Backend on Render

1. In Render Dashboard -> **New + -> Blueprint** (auto-reads [`render.yaml`](./render.yaml)), or create a **Web Service** manually with:
   - **Root Directory:** `apps/api`
   - **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips='*'`
   - **Health Check Path:** `/api/health`
2. Configure environment variables (`APP_ENV=production`, `AI_PROVIDER=local_verified`, `TTS_PROVIDER=edge_tts`, `TTS_VOICE=en-US-AriaNeural`, `ALLOWED_ORIGINS=https://<your-vercel-domain>`).
3. Verify `GET https://<your-render-url>/api/health` returns `HTTP 200` with `"knowledge_loaded": true`.

### Step 3 — Deploy Static Frontend on Vercel

1. In Vercel Dashboard -> **Add New Project** -> import the repository (`vercel.json` at repo root configures `npm ci`, `npm run build:web`, `apps/web/dist`, SPA routing, and security headers including `Permissions-Policy: microphone=(self)`).
2. Add Environment Variable: `VITE_API_BASE_URL=https://<your-render-url>`.
3. Deploy and copy your final HTTPS Vercel domain into Render's `ALLOWED_ORIGINS` env var, then redeploy Render.
4. Verify live HTTPS chat, female voice viseme sync, CV PDF download, contact links, and mobile layout.

---

## Known Limitations & Operational Notes

- **Render Free Tier Cold Starts:** Free Render services spin down after 15 minutes idle (30–90 s wake-up). The frontend warms `/api/health` on mount and retries once automatically on transient wake-up errors; upgrading to Render Starter (`$7/mo`) removes cold starts during active internship outreach.
- **Cloud Datacenter `edge-tts` Reliability:** Microsoft's free Edge TTS endpoint can occasionally throttle or return HTTP `403` from shared cloud datacenter IPs (and `windows_sapi` is Windows-only). Bounded in-memory LRU caching reduces repeat outbound calls dramatically, and if `/api/tts-timed` returns `503`, the frontend degrades gracefully to browser `speechSynthesis` (`VOICE FALLBACK`, never claiming live viseme/FFT sync) or text-only.
- **Browser Voice Input Support:** Live microphone speech recognition requires HTTPS and Chromium-based browsers (Chrome/Edge); unsupported browsers display a clear notice while keeping text chat 100% usable.
- **Preserved Git Checkpoints:** All development milestones (`checkpoint-pre-p4`, `checkpoint-p4-verified`, `checkpoint-c1-p4-default`, `checkpoint-c2-interactive-ai`, `checkpoint-c3-complete-portfolio`, `checkpoint-c4-complete`) remain untouched in Git history.
