# Community Marketplace + Matrimony

A members-only platform for one community: a marketplace, a matrimony
service and a business directory, all behind a trust layer where every member
is vouched for by someone already inside.

## Running it on your own machine

You need nothing but Node. No accounts, no card, no paid services.

```bash
npm install
npm run db:start
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000 and sign in from the **Local development sign-in**
panel — pick any seeded member. That panel only exists in development.

`npm run db:start` runs a local Postgres on your machine (Prisma's dev
server). Data lives on your disk and never leaves it. Stop it with
`npm run db:stop`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run db:start` / `db:stop` | Local Postgres for development |
| `npm run db:migrate` | Create and apply a migration |
| `npm run db:seed` | Fill the database with a demo community |
| `npm run db:reset` | Wipe and re-migrate |
| `npm run db:studio` | Browse the database in a GUI |
| `npm run bootstrap:admin` | Create or promote the first admin |
| `npm run import:members` | Bulk-import real members from a CSV |

## Turning on real sign-in (free)

The app ships with Google sign-in wired up but not configured, so the local
dev panel stands in. To switch it on:

1. Google Cloud console → **APIs & Services → Credentials → Create OAuth
   client ID → Web application**. It costs nothing.
2. Add the redirect URIs:
   `http://localhost:3000/api/auth/callback/google` and
   `https://YOUR-DOMAIN/api/auth/callback/google`.
3. Put the id and secret in `.env.local` as `AUTH_GOOGLE_ID` and
   `AUTH_GOOGLE_SECRET`, and set `AUTH_DEV_LOGIN_ENABLED="false"`.
4. Create your own account: `npm run bootstrap:admin -- --email "you@gmail.com" --name "Your Name"`.

Phone OTP is fully built but dormant, because SMS costs money per message.
When there is budget, set `AUTH_PHONE_OTP_ENABLED="true"`, add
`OTP_HASH_SECRET`, and implement one of the two provider stubs in
`src/lib/sms/index.ts`.

## Going live on the internet

1. Create a free Neon Postgres database. Copy both connection strings into
   the Vercel project as `DATABASE_URL` (the **pooled** one, with `-pooler`
   in the host) and `DIRECT_DATABASE_URL` (without). They are not
   interchangeable — `prisma migrate` needs the direct one, and the running
   app needs the pooled one.
2. Set `AUTH_SECRET` (`npx auth secret`), the two Google variables, and
   `NEXT_PUBLIC_APP_NAME`.
3. Deploy to Vercel. Run `npm run db:migrate:deploy` against the Neon
   database once.
4. Never set `AUTH_DEV_LOGIN_ENABLED` in production — it is ignored there
   anyway, but do not leave it lying around.

The code picks its database driver from the connection string, so nothing
else changes between your laptop and production.

## Where the security boundaries are

- **`src/lib/authz.ts` is the real boundary.** Every protected page and every
  mutation calls `requireUser`, `requireActiveMember` or `requireRole`.
- **`src/proxy.ts`** (Next 16's renamed middleware) only produces friendly
  redirects. It runs on the Edge without database access and must never be
  the only thing between a visitor and member data.
- **No Prisma auth adapter.** Auth.js adapters create a user row on first
  OAuth sign-in, which would defeat invite-only membership. `signIn` in
  `src/lib/auth.ts` refuses anyone who is not already a member, unless they
  arrived holding a valid invite — and then only into the waiting room.
- **Matrimony photos** are stored as object keys, never public URLs, and are
  served by `/api/photos/[photoId]` which decides per request whether you get
  the original or a blurred derivative. There is no CSS blur to inspect away.
  Moderators get **no** blanket bypass: they see an original only while an
  open report names that member, and that view is written to the audit log.
- **Uploads** are identified by their magic bytes, not the browser's
  Content-Type. SVG is refused outright (it can carry script). The uploaded
  filename is discarded in favour of a UUID, so a path-traversal name is not
  representable.
- **Every privileged action** — approvals, rejections, suspensions, business
  verification, report outcomes — writes an `AuditLog` row naming the actor.
- Role and status ride on the session token and are re-read from the database
  every five minutes, so a suspension takes effect within that window.

## Build phases

| Phase | Scope | State |
| --- | --- | --- |
| 0 | Scaffold, schema, auth, roles, admin shell | done |
| 1 | Invite codes, vouching, approval queue, verified badges | done |
| 2 | Matrimony: wizard, photo tiers, search, interest → match → chat | done |
| 3 | Marketplace: listings, uploads, ratings, shared chat | done |
| 4 | Directory, events, chapters, public landing stats | done |
| 5 | Mobile audit, rate limits, moderation, CSV import, legal pages | mostly done |

Still open: photo uploads for matrimony profiles reuse the marketplace
uploader but have no UI yet; the legal pages are structured placeholders that
need a lawyer; and there is no email notification when an interest arrives.

## A note on the seed data

`npm run db:seed` invents 40-odd members, their listings and their
conversations. None of it is real. Clear it with `npm run db:reset` before
importing actual members, and use `npm run import:members -- --dry-run` first
to check a CSV without writing anything.
