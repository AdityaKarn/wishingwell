# The Wishing Well

An anonymous wishing well. Visitors leave a wish, draw a stranger's, and send a few kind words back. Every wish and reply is read by a moderator before anyone else sees it.

Built with Next.js, TypeScript, Supabase (Postgres, Row Level Security, Auth for moderators), Tailwind CSS and Motion.

## Put it online

1. **The database.** The live Supabase project already has the tables. To set up a different one, or to apply later migrations:
   ```sh
   npm install
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npm run db:push
   ```
2. **Import this repository into Vercel** and add the environment variables from [`.env.example`](.env.example). Only the three Supabase values are required. Mark `SUPABASE_SECRET_KEY` as sensitive, and `APP_SECRET` too if you set one. None of them start with `NEXT_PUBLIC_`, so none reach the browser. `SITE_URL` is only needed once you have a domain of your own. `vercel.json` runs the server in Dublin, next to the database; change it if your database is elsewhere.
3. **Create your moderator login.** Put the same Supabase values in a local `.env.local`, then:
   ```sh
   npm run admin:create -- you@example.com
   ```
   Or, without a terminal, add a user in Supabase under Authentication, then add a row with their user ID and email to `admin_users`. Sign in at `/admin`.
4. **Turn off public sign-ups** in Supabase under Authentication. Accounts that aren't in `admin_users` can't do anything, but there's no reason to allow them.

`BUY_ME_A_COFFEE_URL` controls the support links. They stay hidden until it is set.

## Run it locally

You need Docker and Node 22 or later.

```sh
npm install
npm run db:start            # prints the local URL and keys
cp .env.example .env.local  # paste them in
npm run admin:create -- you@example.com
npm run dev
```

## Tests

`npm test` builds the site and drives it in a real browser against the local Supabase. **It erases every wish in that database**, and refuses to run against any other. Run `npx playwright install chromium` once first, or point `CHROMIUM_PATH` at a browser you already have.

- `tests/journeys.spec.ts`: writing, drawing, replying, private pages, moderation, reports, controls
- `tests/guards.spec.ts`: database lockdown, sign-in, spam guards, rate limits, privacy
- `tests/access.spec.ts`: WCAG checks, 320px to 1280px layouts, keyboard use, stillness

## How it fits together

| Path | What lives there |
| --- | --- |
| `supabase/migrations` | Tables, security rules, and the functions that draw, moderate and log |
| `src/app/(site)` | Public pages |
| `src/app/admin` | The moderators' desk |
| `src/app/api` | Every write, and anything sensitive |
| `src/components/scene` | The painted well, the doodles, the evening meadow and the folding paper. The paintings in `public/art` are drawn by `scripts/art` |
| `src/lib` | Validation, tokens, rate limits, database access |

**Privacy choices worth knowing before you change anything**

- The browser never talks to Supabase. Row Level Security is on everywhere with no public access, so the publishable key opens nothing.
- A private link looks like `/keep#token`. Browsers don't send the part after `#`, so the token stays out of server logs, referrers and link previews. The database stores only its SHA-256 hash. A lost link can't be recovered.
- Rate limits use an address hashed with a server secret and the date. It is never stored beside a wish.
- The audit log records decisions, never what people wrote.
- Wishes that suggest someone may be in crisis move to the top of the queue, and the writer is shown a helpline directory. The check is a short English word list in `src/lib/text.ts`, not a safeguard to rely on.
