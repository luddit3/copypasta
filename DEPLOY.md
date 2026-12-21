# Deploying copypasta.dev

About 20 minutes. You need a GitHub account (you have one) and a Vercel account (free to start; sign up with GitHub).

## 1. Create the Vercel project

1. Go to <https://vercel.com/new> and import the `luddit3/copypasta` repository.
2. Leave the framework as **Next.js** and the build settings as they are. Don't deploy yet if it asks for environment variables; the first deploy can fail and that's fine.

## 2. Add a database

1. In the Vercel project, open **Storage** and add a **Neon** Postgres database (free tier is plenty to start).
2. Connect it to the project for all environments. This adds `DATABASE_URL` to the project's environment variables. Check it's there under **Settings → Environment Variables**.

The tables are created automatically on the next build.

> Prefer Supabase? Create a project there, copy the **transaction pooler** connection string, and add it yourself as `DATABASE_URL`.

## 3. Create the GitHub sign-in app

1. Go to <https://github.com/settings/developers> → **OAuth Apps** → **New OAuth App**.
2. Fill in:
   - Application name: `copypasta.dev`
   - Homepage URL: `https://copypasta.dev`
   - Authorization callback URL: `https://copypasta.dev/auth/callback`
3. Click **Register application**, then **Generate a new client secret**. Keep this tab open.

## 4. Set the environment variables

In Vercel, **Settings → Environment Variables**, add these for Production:

| Name | Value |
| --- | --- |
| `GITHUB_CLIENT_ID` | the Client ID from step 3 |
| `GITHUB_CLIENT_SECRET` | the client secret from step 3 |
| `ADMIN_GITHUB_LOGINS` | `luddit3` (comma-separate more admins later) |
| `APP_URL` | `https://copypasta.dev` |

Then **Deployments → ⋯ → Redeploy**.

## 5. Point copypasta.dev at Vercel

1. In Vercel, **Settings → Domains**, add `copypasta.dev` (and `www.copypasta.dev`, set to redirect to it).
2. Vercel shows the DNS records to create. Add exactly those at your domain registrar. That's usually an `A` record for `@` and a `CNAME` for `www`.
   - If your DNS is on **Cloudflare**, add the records there and set each one to **DNS only** (grey cloud), not Proxied, so Vercel can issue the certificate.
3. Wait for Vercel to show the domain as valid. HTTPS is set up for you (`.dev` domains only work over HTTPS).

## 6. Check it works

1. Open <https://copypasta.dev> and click **Sign in**. You should land back on the site with an **Admin** tab.
2. Submit a config from **Submit**, approve it in **Admin**, and check it shows on **New**.

## 7. Seed it before you share it

Post 20 to 30 strong entries yourself through **Submit** and approve them, marking the best as staff picks. A new community site that opens empty rarely recovers.

`npm run db:seed-samples` loads 12 example entries for development. Don't run it against production unless you want those on the live site.

## Notes

- Preview deployments use the same `APP_URL`, so sign-in on a preview sends you back to production. Fine for now.
- Backups: Neon keeps point-in-time history on its free tier for a short window. Check its current limits before launch.
