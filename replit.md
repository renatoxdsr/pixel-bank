# The Pixel Banking Group

A modern, elegant UK digital banking app for The Pixel Banking Group — featuring account management, savings goals, credit card dashboard, credit score analysis, payment reminders, notifications, and referral rewards.

## Run & Operate

- API server runs via workflow: `cd artifacts/api-server && uvicorn server.main:app --host 0.0.0.0 --port 8080 --reload`
- `pnpm --filter @workspace/pixel-banking run dev` — run the frontend (port 23618)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9 (frontend tooling only)
- Frontend: React 19 + Vite, wouter (routing), TanStack Query, react-hook-form + zod, framer-motion, recharts, shadcn/ui
- API: **Python 3.11 + FastAPI + uvicorn** (hot-reload in dev)
- DB: PostgreSQL + psycopg2-binary (direct SQL, no ORM)
- Auth: JWT (python-jose), bcrypt (password hashing), token stored as `pbg_token` in localStorage
- Validation: Pydantic v2
- API codegen: Orval (from OpenAPI spec) — generates frontend hooks only
- Build: esbuild (CJS bundle for frontend)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts (drives frontend codegen)
- `lib/db/src/schema/` — database table definitions (Drizzle, for schema push only — not used at runtime)
- `artifacts/api-server/server/` — **Python FastAPI backend**
  - `main.py` — app entry point, middleware, router registration
  - `auth.py` — JWT helpers (python-jose), bcrypt password utils
  - `database.py` — psycopg2 connection pool, `query()` / `execute()` helpers
  - `models.py` — Pydantic v2 request/response models
  - `routers/` — per-domain route handlers (auth, users, accounts, savings, credit_cards, payments, credit_score, notifications, referrals, bills)
- `artifacts/pixel-banking/src/` — React frontend (pages, components, hooks)
- `lib/api-client-react/src/generated/` — auto-generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — auto-generated Zod schemas (do not edit)

## Architecture decisions

- OpenAPI-first: `openapi.yaml` drives frontend codegen (Orval); Python backend implements the same contract manually via Pydantic models
- JWT auth stored in localStorage (`pbg_token`); custom fetch in `api-client-react` attaches it automatically
- Python backend uses raw psycopg2 SQL (no ORM); schema lives in the Drizzle lib (for `db push` only)
- All API routes protected by `get_current_user_id` FastAPI dependency; public routes: `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout`, `/api/healthz`
- Credit score computed dynamically from account/card data — not hard-coded
- Use `bcrypt` library directly (not passlib) — passlib 1.7 is incompatible with bcrypt 5.x

## Product

- **Splash screen** — brand intro with Pixel the collie mascot
- **Auth** — multi-step signup (personal details, document/photo upload, password, biometrics UI), login, JWT session
- **Dashboard** — total balance, monthly income/spending, accounts overview, recent transactions
- **Accounts** — current account, savings account (ISA), with transaction history and PDF statement download
- **Savings goals** — create/edit/delete goals with progress bars and deadline countdowns
- **Credit cards** — visual card display, spending limit setter, request new card form
- **Payments** — monthly reminders and auto-payments from any account
- **Credit score** — Experian-style 0–999 gauge, UK factor breakdown with improvement tips, score history chart
- **Notifications** — bank messages with read/unread states, mark all read
- **Profile** — personal details, proof of address PDF, referral code share, update info form
- **Bill split** — create and track bill sharing requests

## Demo account

- Email: `demo@pixelbanking.co.uk`
- Password: `Password123!`

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any change to `openapi.yaml`, always re-run `pnpm --filter @workspace/api-spec run codegen` before touching route handlers or frontend
- After adding new schema files to `lib/db/src/schema/`, run `pnpm run typecheck:libs` to rebuild declarations before typechecking the API server
- The `date` column type in Drizzle expects a `string`, not a `Date` — use `String(parsed.data.dueDate)` when inserting

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
