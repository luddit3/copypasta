# copypasta.dev

Agent definitions, skills and harness setups for AI coding tools, ranked by the people who use them.

- **Community ranked.** Entries rise with upvotes and sink with age, Hacker News style.
- **Curated.** Every submission waits in an admin review queue. Admins can mark staff picks, hide entries, and undo any of it.
- **Safe to copy.** Submissions are scanned for API keys, tokens and passwords, and anything that looks like a secret is refused before it is saved.

## Stack

Next.js 16 (App Router, server actions) · Postgres via [`postgres`](https://github.com/porsager/postgres) · GitHub sign-in (OAuth, no scopes) · hosted on Cloudflare Workers (also runs on Node or Vercel).

There is no ORM: the schema is plain SQL in [`db/schema.sql`](db/schema.sql) and is applied on every build when `DATABASE_URL` is set.

## Run it locally

```bash
cp .env.example .env.local   # fill in DATABASE_URL and the GitHub OAuth app
npm install
npm run db:migrate
npm run db:seed-samples      # optional: 12 example entries for development
npm run dev
```

For local sign-in, create a separate GitHub OAuth app with the callback `http://localhost:3000/auth/callback`.
Anyone whose GitHub login is in `ADMIN_GITHUB_LOGINS` gets the **Admin** tab after signing in (re-checked at every sign-in).

## Checks

```bash
npm run typecheck
npm test        # secret scanner and helper tests
npm run build
```

## Layout

| Path | What it is |
| --- | --- |
| `app/` | Pages: front page, `/new`, `/agents` `/skills` `/harness`, `/e/[slug]`, `/submit`, `/admin` |
| `app/auth/` | GitHub sign-in start and callback |
| `lib/actions.ts` | Server actions: vote, comment, submit, and admin approve / reject / pick / hide / undo |
| `lib/checks.ts` | Secret scan and other automatic submission checks |
| `lib/entries.ts`, `lib/admin.ts` | Queries |
| `db/schema.sql` | Database schema |

Deploying (Cloudflare Workers + Neon): see [DEPLOY.md](DEPLOY.md).
