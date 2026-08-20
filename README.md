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

## Turning on Google sign-in (free)

Google sign-in is fully built. It switches itself on the moment a client id
and secret are present, and until then the local dev panel stands in — there
is no code to write, only credentials to create. Two minutes:

1. Google Cloud console → **APIs & Services → Credentials → Create OAuth
   client ID → Web application**. It costs nothing and needs no card.
2. Under *Authorised redirect URIs* add both:
   `http://localhost:3000/api/auth/callback/google` and
   `https://YOUR-DOMAIN/api/auth/callback/google`.
   These must match exactly — a trailing slash is a different URI to Google.
3. Put the id and secret in `.env.local` as `AUTH_GOOGLE_ID` and
   `AUTH_GOOGLE_SECRET`, and set `AUTH_DEV_LOGIN_ENABLED="false"`.
4. Create your own account: `npm run bootstrap:admin -- --email "you@gmail.com" --name "Your Name"`.

Signing in with Google does **not** create an account. `signIn` in
`src/lib/auth.ts` turns away any address that is not already a member or
holding a valid invite, which is what keeps the community closed.

Phone OTP is fully built but dormant, because SMS costs money per message.
When there is budget, set `AUTH_PHONE_OTP_ENABLED="true"`, add
`OTP_HASH_SECRET`, and implement one of the two provider stubs in
`src/lib/sms/index.ts`.

## Going live on the internet

You can do all of this from a browser — no terminal needed.

**1. Get a database.** Create a free account at neon.tech and make a project.
From **Connect**, copy two connection strings: the **pooled** one (its host
contains `-pooler`) and the **direct** one (same string without `-pooler`).
They are not interchangeable.

**2. Get Google sign-in credentials.** In the Google Cloud console:
**APIs & Services → Credentials → Create OAuth client ID → Web application**.
Under *Authorised redirect URIs* add
`https://YOUR-VERCEL-DOMAIN/api/auth/callback/google`. Free, no card.

**3. Put them in Vercel.** Project → **Settings → Environment Variables**:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | the **pooled** Neon string |
| `DIRECT_DATABASE_URL` | the **direct** Neon string |
| `AUTH_SECRET` | any long random string (32+ characters) |
| `AUTH_GOOGLE_ID` | from step 2 |
| `AUTH_GOOGLE_SECRET` | from step 2 |
| `BOOTSTRAP_ADMIN_EMAIL` | the Google address you will sign in with |
| `NEXT_PUBLIC_APP_NAME` | what the community is called |

> **Tick every environment, not just Production.** Vercel scopes each
> variable to Production, Preview and Development separately, and anything
> built from a branch other than your production branch is a *Preview* build.
> A variable ticked Production-only is simply absent there, and the deploy
> fails at `prisma migrate deploy` before the app is ever built.

If you attached Neon through the Vercel integration rather than by hand, it
provisions `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you; Vercel Postgres
provisions `POSTGRES_PRISMA_URL` and `POSTGRES_URL_NON_POOLING`. Both spellings
are accepted as-is — see `src/lib/db-url.ts`. You do not need to rename them.

**4. Redeploy.** The deploy runs `prisma migrate deploy` before building, so
the database tables are created for you.

**5. Sign in.** Use the Google account you put in `BOOTSTRAP_ADMIN_EMAIL`.
That first sign-in creates your admin account. Then delete that variable —
it only works while no admin exists, but there is no reason to leave it set.

Your live site starts genuinely empty: no members, no listings, no seed data.
Create invite codes from **Your account → Manage invites**, or bulk-import a
list with `npm run import:members` if you do have a terminal.

Do not set `AUTH_DEV_LOGIN_ENABLED` in production. It is ignored there
regardless, but do not leave it lying around.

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
- **Matrimony photos** are never public URLs. `/api/photos/[photoId]` decides
  per request whether you get the original bytes or the blurred derivative,
  and it **fails closed**: a photo with no derivative degrades to a
  placeholder rather than falling back to the original. The blur is baked into
  stored bytes that were downscaled to 64px first, so there is no CSS blur to
  inspect away and nothing to sharpen back up. Moderators get **no** blanket
  bypass: they see an original only while an open report names that member,
  and that view is written to the audit log.
- **Uploads** are identified by their magic bytes, not the browser's
  Content-Type. SVG is refused outright (it can carry script). Everything is
  re-encoded to WebP, which also strips EXIF — including the GPS coordinates
  of where a photo was taken.
- **Image bytes live in Postgres**, not on disk. Vercel's filesystem is
  read-only outside `/tmp`, so disk-backed uploads cannot work there at all.
  See the note in `src/lib/storage.ts` before moving them to object storage.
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

Still open: the legal pages are structured placeholders that need a lawyer;
there is no email or SMS notification when an interest arrives; and phone OTP
is built but dormant, because SMS costs money per message and no provider has
been chosen (see `src/lib/sms/index.ts`).

## Node version

Pinned to **Node 22 or newer** in `package.json`. This is not cosmetic: the
Neon driver speaks WebSocket and picks up the global `WebSocket` constructor,
which Node 21 and below do not have. On an older runtime every query fails
with a bare "WebSocket is not defined". On Vercel, check **Settings → General
→ Node.js Version** if you ever see that.

## A note on the seed data

`npm run db:seed` invents 40-odd members, their listings and their
conversations. None of it is real. Clear it with `npm run db:reset` before
importing actual members, and use `npm run import:members -- --dry-run` first
to check a CSV without writing anything.
