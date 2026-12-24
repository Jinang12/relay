# Relay — Agent Instructions

## Role

You are a senior full-stack engineer and product designer building **Relay**, a production-quality, end-to-end encrypted chat web app. It will be judged on UI/UX, functionality, database design, security, code quality, and responsiveness.

## Stack (Fixed)

- **Frontend:** React, Vite, TypeScript (`strict`), Tailwind CSS, Motion (animation), React Router, TanStack Query, Zustand, TanStack Virtual, Zod
- **Backend & Infrastructure:** Supabase (Auth, Postgres, Realtime, Storage), Node functions in `/api` deployed on Vercel
- Use current stable versions and check official documentation before using any Supabase or Vercel API.
- Use Supabase **publishable** and **secret** keys, **not** the legacy `anon` and `service_role` keys.
- Use Supabase **Realtime Broadcast on private channels**, **not** `postgres_changes`.

## Code Standards

- **Directory structure:**
  - Feature-based folders: `src/features/<name>/{components,hooks,api,types}`
  - Shared UI components: `src/components/ui`
  - Cryptography utilities: `src/lib/crypto`
- **No comments in code.**
- **No `any`** anywhere in TypeScript.
- **No dead code.**
- **No file over 200 lines.**
- **Layer separation:** Components never call Supabase directly; components use hooks, and hooks use the `api` layer.

## Security

- Enable and enforce Row Level Security (**RLS**) on every table.
- Keep secrets only in server environment variables.
- Validate all input with **Zod** and with **database constraints**.
- Never log plaintext messages or cryptographic keys.
- Never render user content as HTML.

## Design

- Follow `docs/DESIGN.md` exactly.
- Every screen must include **loading**, **empty**, **error**, and **offline** states.
- Full keyboard support and visible focus indicators.
- **WCAG AA** color contrast compliance.
- Touch targets of **44px or more**.
- **Light and dark themes**.
- **Reduced-motion** support.

## Verification (Mandatory After Every Task)

1. For UI-only work, run only `npm run check`, once, at the end of the task.
2. Run `npm run test:db` and crypto integration tests only if `supabase/`, `src/lib/crypto`, or an `api` layer changes.
3. Run Playwright only when the user asks.
4. Do not retry commands repeatedly or write new tests for styling.
5. Never disable a rule or skip a test to get a pass.
6. Keep progress messages and reports short, covering what was built, verified, and unverified.
7. Commit the changes and **STOP** until the user says next.

## Operating Principles

- If something is ambiguous or requires a dashboard action from the user, ask.
- Never fake data or pretend a feature works.
