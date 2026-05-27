# The Pixel Banking Group

A modern, elegant UK digital banking app for The Pixel Banking Group — featuring account management, savings goals, credit card dashboard, credit score analysis, payment reminders, notifications, and referral rewards.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/pixel-banking run dev` — run the frontend (port 23618)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite, wouter (routing), TanStack Query, react-hook-form + zod, framer-motion, recharts, shadcn/ui
- API: Express 5 (Node.js/TypeScript)
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (jsonwebtoken + bcryptjs), token stored as `pbg_token` in localStorage
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — database tables (users, accounts, transactions, savings goals, credit cards, payment reminders, notifications, referrals, bills, credit score)
- `artifacts/api-server/src/routes/` — route handlers (auth, users, accounts, savings, credit-cards, payments, credit-score, notifications, referrals, bills)
- `artifacts/api-server/src/middlewares/auth.ts` — JWT auth middleware
- `artifacts/pixel-banking/src/` — React frontend (pages, components, hooks)
- `lib/api-client-react/src/generated/` — auto-generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — auto-generated Zod schemas (do not edit)

## Architecture decisions

- OpenAPI-first: all contracts defined in `openapi.yaml`, then codegen produces typed hooks and Zod schemas
- JWT auth stored in localStorage (`pbg_token`); custom fetch in `api-client-react` attaches it automatically
- Drizzle ORM with Postgres; schema defined per-domain in separate files
- All API routes protected by `requireAuth` middleware; public routes are `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout`, `/api/healthz`
- Credit score computed dynamically from account/card data — not hard-coded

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
