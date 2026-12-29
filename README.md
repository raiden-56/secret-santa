# Secret Santa (Next.js full-stack)

A Christmas-themed Secret Santa app with real accounts and a Postgres database. Organisers create an event, invite people with one link, set rules and draw names on the server. Each person unwraps their own match with a gift-box animation. Nobody sees the whole list, including the organiser.

## Features

- **Accounts:** email and password sign-up, with optional "Continue with Google". Password reset works when email is set up.
- **Events:** a 3-step create wizard, then a dashboard with People, Rules, Draw and Settings tabs. Events can be archived, deleted, or run again next year (last year's pairs are blocked).
- **Joining:**
  - One invite link per event. People sign in and pick their name from the list. Names already in use, with an account or a personal link, disappear, and the same name can't be added twice.
  - Organisers can also let people add themselves.
  - People who don't want an account can use the personal link the organiser sends them. The organiser can replace a personal link at any time.
- **Draw:**
  - Runs on the server with crypto randomness and Fisher–Yates shuffling.
  - Supports exclusions in one or both directions and blocks last year's pairs.
  - Detects impossible rules and explains them in plain English.
  - Checks the result before saving. It is atomic and can only run once (reset if needed).
- **Reveal:** "Your Secret Santa mission is ready!" then *Reveal My Person*. The gift box wobbles, the lid flies off, confetti bursts, and the name card says "Keep it Secret!".
- **Draw together:** pass one phone around. Each person taps their name, picks a gift and sees their match. Their name then leaves the list.
- **Wishlists:** gift ideas with a link, price, category and priority. Your Santa can mark "I'll get this", and you never see it.
- **Anonymous messages:** ask your giftee a question. They see "Your Secret Santa" and can reply.
- **Email invites (optional):** with Resend set up, the organiser can email everyone their personal link.
- **Look and feel:** pine, cranberry and gold palette, snowfall, light and dark mode, mobile-first.

## Tech

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion · Better Auth · Drizzle ORM · Postgres (Neon in production, embedded PGlite locally) · Zod · React Hook Form · Vitest

## Run it locally

```bash
git clone https://github.com/raiden-56/secret-santa.git
cd secret-santa
npm install
cp .env.example .env.local   # then set BETTER_AUTH_SECRET (any long random string)
npm run dev                  # http://localhost:3000
```

There is no database to install. With `DATABASE_URL` empty, the app uses an embedded Postgres stored in `./.data`. `npm run dev` applies migrations first.

To use a real Postgres locally, set `DATABASE_URL` in `.env.local`.

## Deploy to Vercel

1. In Vercel, click **Add New → Project** and import this GitHub repo. The framework is detected as Next.js; keep the default settings.
2. Add a database. Open the project's **Storage** tab, click **Create Database → Neon (Postgres)** and connect it to the project. This sets `DATABASE_URL` for you.
3. Under **Settings → Environment Variables**, add:
   - `BETTER_AUTH_SECRET`: a long random string. You can generate one with `npx @better-auth/cli secret` or `openssl rand -base64 32`.
   - `BETTER_AUTH_URL`: your site URL, for example `https://your-app.vercel.app`. Use your custom domain if you add one.
4. Deploy. The build runs `node scripts/migrate.mjs` first, so the tables are created automatically on every deploy.

Optional settings:

| Variable | What it does |
| --- | --- |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Shows "Continue with Google". The redirect URI is `https://<your-domain>/api/auth/callback/google`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Turns on password-reset emails and "Email everyone their personal link". `EMAIL_FROM` must be on a domain verified in Resend. |

Any Postgres works (Neon, Supabase, Vercel Postgres, RDS); just set `DATABASE_URL`. Use a pooled connection string on serverless.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Migrate, then start the dev server |
| `npm run build` | Migrate, then make a production build |
| `npm test` | Draw-engine tests, and server tests against an in-memory Postgres |
| `npm run typecheck` | TypeScript check |
| `npm run db:generate` | Create a new migration after editing `src/db/schema.ts` |

## Project structure

```
src/
  app/                 routes (App Router)
    (auth)/            sign-in, sign-up, password reset
    dashboard/         my events
    events/new         create wizard
    events/[id]        organiser dashboard (+ /draw-together)
    e/[id]             a signed-in participant's page
    p/[token]          personal link (no account)
    join/[code]        invite link
    api/auth/[...all]  Better Auth
  server/
    services.ts        all business logic and access checks
    actions.ts         server actions (thin wrappers)
    session.ts         current user helpers
  db/                  Drizzle schema and client
  lib/                 draw engine, validation, auth, helpers
  components/          UI, animations, organiser and participant screens
drizzle/               SQL migrations
scripts/migrate.mjs    applies migrations
```

## Privacy and security

- Passwords are hashed by Better Auth. Sessions live in http-only cookies.
- Every server action checks who is asking. Organisers can only manage their own events, and participants can only read their own match, their giftee's wishlist and their own messages.
- The full assignment list is never sent to any browser, not even the organiser's.
- Wishlist reservations are never sent to the wishlist's owner.
- All input is validated with Zod on the server. Product links must be http(s). React escapes all text, and no user HTML is ever rendered.
- Personal links are random 192-bit tokens. They work like a key, so share each one only with its owner. The organiser can replace a link at any time.
- Security headers are set: `X-Frame-Options`, `nosniff`, `no-referrer` and `Permissions-Policy`.
- Auth endpoints are rate-limited. On serverless the limit counts per instance, so add a shared store (for example Redis) if you expect abuse.
