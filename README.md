# Abir — Interactive Biomedical Engineering Portfolio

An original, premium interactive portfolio and hybrid AI assistant built for **Abir**, a final-year Biomedical Engineering student seeking international internship opportunities.

## Workspace Layout

```text
Abir-Portfolio/
├── apps/
│   ├── web/        # React 19 + TypeScript + Vite + Three.js/R3F + GSAP + Zustand + Tailwind CSS
│   └── api/        # Python + FastAPI modular, provider-independent AI backend (local verified fallback)
└── package.json
```

## Quick Start

### Frontend (`apps/web`)
```bash
npm install
npm run dev:web
```
Opens at `http://localhost:5173`.

### Backend (`apps/api`, Python + FastAPI)
```bash
cd apps/api
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Health check: `GET http://127.0.0.1:8000/api/health`
Grounded SSE chat: `POST http://127.0.0.1:8000/api/chat`

## Updating Abir's Verified Portfolio Data
- Frontend single-source content: `apps/web/src/data/portfolioData.ts`
- Backend verified AI knowledge base: `apps/api/knowledge/verified_portfolio.json`
- Future realistic ARKit `.glb` character config: `apps/web/src/scene/avatar/types.ts`
