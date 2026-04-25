# BME HUB

Community-driven platform for biomedical engineering students.
**Learn → Connect → Share → Innovate.**

| Layer | Stack |
|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind + Radix UI + TanStack Query + React Router |
| Backend | FastAPI + Supabase (Auth + Postgres + RLS + Realtime + Storage) + Groq (LLM) |
| Hosting | Frontend on **Vercel** · Backend on **Render** · Database/Auth/Storage on **Supabase** |

## Features

- **BME AI Assistant** — Llama 3.3 70B via Groq, domain-gated to biomedical engineering, four modes (general / report / device / troubleshoot), persistent recents with star/rename/delete, slide-over panel reachable from any page
- **Notes & Resource Hub** — upload PDF/DOCX/MD up to 25 MB, browse / trending / saved tabs, like/save/comments, AI summary, **AI-generated multiple-choice quizzes**
- **Community Feed** — text/image/link/question posts, reactions (👍 ❤️ 💡 🤔), threaded comments
- **Discussions** — 10 topic categories (ECG, Imaging, Devices, Implants, Software/AI, Research, Physiology, Projects, Careers, Ethics) with auto-tagged posts
- **Realtime Messaging** — 1:1 DMs and group chats via Supabase Realtime, unread badges, user search by name or university
- **Profiles** — university-aware, live-preview editor, avatar URL, bio, year of study, specialization
- **Light + Dark mode** — theme toggle in topbar, system-aware default

## Repository layout

```
.
├── frontend/                React app
│   ├── src/
│   │   ├── components/      ui primitives + AppShell
│   │   ├── features/        chat / notes / feed / messages / discussions
│   │   ├── routes/          page-level wrappers
│   │   ├── lib/             api client, auth, supabase, theme
│   │   └── App.tsx          router + providers
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── vercel.json
├── backend/                 FastAPI app
│   ├── app/
│   │   ├── routes/          auth · chat · notes · feed · messages · community · health
│   │   ├── services/        ai (Groq) · db · supabase_client · auth · per-feature DB helpers
│   │   ├── middleware.py    sliding-window rate limiter
│   │   └── main.py          app factory + CORS
│   ├── migrations/          *.sql — apply via Supabase SQL editor
│   └── requirements.txt
├── supabase/
│   └── schema.sql           base schema (chats / messages / community_posts / profiles)
├── render.yaml              Render Blueprint for the API
├── SECURITY.md              RLS audit, threat model, known gaps
└── README.md
```

## 1) Local development

### Prerequisites
- Node.js ≥ 20
- Python ≥ 3.11
- A Supabase project (free tier is fine)
- A Groq API key (free tier — `console.groq.com`)

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
# edit .env, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
# leave VITE_API_BASE_URL empty (Vite proxies /api → 127.0.0.1:8000)
npm run dev
```

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # macOS/Linux
# .venv\Scripts\activate              # Windows
pip install -r requirements.txt
cp .env.example .env
# edit .env: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, GROQ_API_KEY
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Visit http://127.0.0.1:5173.

### Apply the database migrations

In **Supabase → SQL editor**, run these once in order (each is idempotent):

1. [`supabase/schema.sql`](supabase/schema.sql) — base tables
2. [`backend/migrations/add_starred_column.sql`](backend/migrations/add_starred_column.sql)
3. [`backend/migrations/create_community_posts.sql`](backend/migrations/create_community_posts.sql)
4. [`backend/migrations/extend_profiles_for_bme_hub.sql`](backend/migrations/extend_profiles_for_bme_hub.sql)
5. [`backend/migrations/notes_hub.sql`](backend/migrations/notes_hub.sql) — also creates the `notes` storage bucket
6. [`backend/migrations/community_feed.sql`](backend/migrations/community_feed.sql) — also creates the `feed` storage bucket
7. [`backend/migrations/messaging.sql`](backend/migrations/messaging.sql) — adds `direct_messages` to the Supabase Realtime publication

After step 7, double-check **Supabase → Database → Replication** and confirm `direct_messages` is enabled for `supabase_realtime`. The migration tries to add it automatically; the toggle is one click if it didn't.

## 2) Deploy the frontend on Vercel

1. Push this repository to GitHub: `https://github.com/sharonkatambala/BME-HUB.git`
2. In [Vercel](https://vercel.com), **Add New → Project** and import the repo
3. **Project Settings → General**
   - Framework Preset: **Other** (or **Vite**)
   - Root Directory: **`frontend`**
   - Node.js Version: **20.x**
   - Vercel will read `frontend/vercel.json` for build/output (`npm run build` → `dist`)
4. **Project Settings → Environment Variables** (Production + Preview):

   | Key | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Your Supabase project URL |
   | `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key |
   | `VITE_API_BASE_URL` | Render API URL **including /api**, e.g. `https://bme-hub-api.onrender.com/api` |

5. Trigger a deploy (push to `main` or use **Redeploy**)

## 3) Deploy the backend API on Render

1. Go to [Render](https://render.com)
2. **New → Blueprint** and pick this repo. Render reads `render.yaml`.
3. Confirm the auto-generated **bme-hub-api** service:
   - Root Directory: `backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Health Check: `/api/health`
4. **Environment** — set these (the blueprint marks them `sync: false` so you must enter them once):

   | Key | Value |
   |---|---|
   | `FRONTEND_ORIGINS` | Your Vercel URL, comma-separated for additional domains |
   | `SUPABASE_URL` | Same as frontend |
   | `SUPABASE_ANON_KEY` | Same as frontend |
   | `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** secret. Never put in frontend. |
   | `GROQ_API_KEY` | From `console.groq.com` |

5. Deploy. Verify: `https://your-bme-hub-api.onrender.com/api/health` returns `{"status":"ok","supabase_configured":true,"groq_configured":true}`

## 4) Configure Supabase auth URLs

In **Supabase → Authentication → URL Configuration**:
- **Site URL**: your production Vercel URL (e.g. `https://bme-hub.vercel.app`)
- **Redirect URLs**: Vercel URL + `http://localhost:5173`

## 5) Final wire-up

Once both deploys exist:
1. Copy the live Render URL (e.g. `https://bme-hub-api.onrender.com`)
2. Set `VITE_API_BASE_URL` in Vercel to **that URL plus `/api`**
3. Redeploy the Vercel project
4. Sign up / sign in, start a chat, upload a note, post in the feed, send a DM

## Security

See [SECURITY.md](SECURITY.md) for the RLS/policy audit, the rate-limit configuration, and the list of known gaps to address before public launch (email verification, content moderation, audit logs).

## Mobile

Responsive across breakpoints. Mobile-only floating AI button keeps the BME AI reachable on small screens. Safe-area insets handled for notched devices.

## License

This codebase is shared as a community project. Add a LICENSE file (MIT recommended) before public release.
