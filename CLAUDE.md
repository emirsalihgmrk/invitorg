# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
pnpm dev            # start dev server (Next.js)
pnpm build          # production build (also enforces the Suspense rules)
pnpm start          # serve the production build
pnpm lint           # ESLint: naming, imports, layer boundaries
pnpm format         # Prettier (format:check in CI)
pnpm typecheck      # next typegen + tsc --noEmit

pnpm db:generate    # generate a migration from src/db/schema/ into drizzle/
pnpm db:migrate     # apply migrations (uses DATABASE_URL_UNPOOLED)
pnpm vercel-build   # Vercel build command: migrate, then build (preview runs on its own Neon branch)
pnpm db:studio      # Drizzle Studio
pnpm email          # preview the email templates in src/emails/
```

A change is done when `lint`, `format:check`, `typecheck` and `build` all pass.

**Do not write test files (`*.test.ts`).** Verify changes with the commands above and by running the
app.

## Workflow

Start every new piece of work on its own branch off `main`; never commit to `main` directly.

## Stack

Next.js 16 (App Router, React 19, React Compiler, `cacheComponents`) · Drizzle ORM (+ drizzle-zod) ·
PostgreSQL on Neon (WebSocket driver) · better-auth (email OTP + Google) · Resend · Zod v4 ·
Tailwind CSS v4 with shadcn (Base UI) · react-email · pnpm.

## Conventions

Every file follows written rules; read the relevant doc before writing code:

- [`docs/architecture/code-style.md`](./docs/architecture/code-style.md): language, naming, types,
  imports, exports and comments (all of `src/`).
- [`docs/architecture/backend.md`](./docs/architecture/backend.md): layers and modules, `db/`,
  schemas, DAL, services, actions, route handlers, auth and integrations.
- [`docs/architecture/frontend.md`](./docs/architecture/frontend.md): route anatomy
  (`page.tsx` → sections), Suspense, data rules, component files and styling. The design system
  itself is governed by the `ui-design` skill.

Code, comments and docs are in English; everything the user sees (UI, emails, `AppError` messages)
is in Turkish.

```
src/
  app/          # routes: page.tsx → _components/ sections; api/ = auth, payments, webhooks, cron
  actions/      # server actions: one per mutation service
  services/     # module public API: auth, business rules, cached reads
  dal/          # raw Drizzle, per module: {queries,mutations}.ts
  policies/     # who may do what (ABAC): pure rules, enforced by services
  schemas/      # Zod DTOs per module; column-types.ts = JSONB shapes (below db/)
  constants/    # value arrays + literal types; source of the DB enums
  emails/       # react-email templates, rendered by services
  lib/          # auth.ts, auth-client.ts, action.ts (ActionResult), errors.ts (AppError), email.ts, ids.ts, iyzico.ts, qr.ts, tokens.ts, utils.ts
  db/           # schema/ (tables per area), rows.ts (generated row schemas), index.ts (db)
  components/   # shared/ (app-wide) and ui/ (shadcn)
  env.ts        # validated environment (server-only)
  proxy.ts      # optimistic session-cookie redirect for /dashboard
```

The product plan, scope and weekly milestones live in [`roadmap.md`](./roadmap.md) (Turkish).

### Data model

Invitorg handles invitations, payment and QR check-in for small private events (dinners, supper
clubs, workshops).

Auth tables (`user`, `session`, `account`, `verification`) are owned by better-auth. `user.role` is a
global role (`user` | `admin`) only. **Host and staff are per event:** the host is `events.hostId`,
staff are rows in `event_staff`. The host can always check in guests of their own event; staff only
those of events they are assigned to; an admin can view and check in any event but not manage it.
`src/policies/event.ts` holds this table (flow in `docs/flows/check-in.md`).

An event (`events`, unguessable `slug`, `isPrivate` = reachable only by link) has `ticket_types`
(price and `quota`), `menu_options` (with `dietaryTags`), `invitations` (a unique `code`, optional
`email`, `plusOnes`) and `waitlist_entries` (ordered by `position`). Its `status` moves from
`draft` → `published`, and ends as `cancelled` or `completed`.

A purchase is an `orders` row. A `pending` order **is** the temporary seat hold: it is valid until
`expiresAt` (about 10 minutes), after which it becomes `expired` and the seats are free again. Seats
are taken inside a transaction that locks the ticket type rows (`SELECT … FOR UPDATE`), so the last
seat cannot be sold twice. `payments` has one row per checkout attempt (`providerRef` = the iyzico
checkout token, unique per provider); the callback and the webhook both confirm through a guarded
status update on that row, so a repeated confirmation never pays an order twice. A successful
payment the order can no longer take (hold over, or already paid by another attempt) is cancelled
at iyzico (refunded once the bank's end of day has passed) and marked `refunded`. Raw provider
payloads are kept in `rawPayload`.

A cron job (`/api/cron/expire-orders`, scheduled in `vercel.json`: daily on the Hobby plan, every
5 minutes once on Pro) only marks pending orders past `expiresAt` as `expired`; seat counts never
wait for it, they already ignore expired holds. Nothing checks payments later: the webhook answers
500 while iyzico cannot be reached, so iyzico resends it (every 15 minutes, 3 times), and a
payment neither the callback nor the webhook could settle is left to an admin (runbook in
`docs/flows/payment.md`).

A paid order issues one `tickets` row per seat. The QR code carries only `qrToken` (from
`randomToken()`), never personal data. Check-in is a single guarded update (`SET checked_in_at =
now() WHERE id = … AND checked_in_at IS NULL`), so a second scan of the same code is rejected. Every
scan, including invalid ones, writes a `check_in_logs` row with its `result` (`valid` |
`already_used` | `invalid`).

All money (`price`, `total`) is an integer in kuruş. Allergy and diet data is sensitive under KVKK:
only the event's host sees it, and only the minimum personal data is collected.

Payment runs in the provider's sandbox mode only. The iyzico account is a marketplace: ticket money
goes to the host as an iyzico sub-merchant (every basket item carries a `subMerchantKey`), and the
platform keeps `PLATFORM_COMMISSION_PERCENT` (currently 0). Until hosts onboard their own
sub-merchant, `IYZICO_SUB_MERCHANT_KEY` is used for every event.

## Environment variables

`DATABASE_URL` (Neon pooled), `DATABASE_URL_UNPOOLED` (direct, for migrations),
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`RESEND_API_KEY` (optional: without it, emails and sign-in codes are printed to the server console),
`EMAIL_FROM`, `IYZICO_API_KEY`, `IYZICO_SECRET_KEY`, `IYZICO_BASE_URL` (must be the sandbox URL),
`IYZICO_SUB_MERCHANT_KEY` (a test sub-merchant that stands in for every host), `CRON_SECRET`
(the Bearer token Vercel Cron sends).
All are validated in `src/env.ts`; see `.env.example`.
