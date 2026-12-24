# Deploying copypasta.dev

The site runs on a **Cloudflare Worker** that builds from this GitHub repo, with a **Neon** Postgres database and **GitHub** sign-in.

The Worker needs five settings. Without them, every page that reads data shows "This page couldn't load".

## 1. Create the database (Neon, free tier)

1. Sign up at <https://neon.com> with GitHub and create a project. Pick the region closest to you, such as US East.
2. On the project dashboard, click **Connect**. Leave **Connection pooling** on, and copy the connection string. It starts with `postgresql://` and has `-pooler` in the host name.

## 2. Create the GitHub sign-in app

1. Go to <https://github.com/settings/developers> → **OAuth Apps** → **New OAuth App**.
2. Fill in:
   - Application name: `copypasta.dev`
   - Homepage URL: `https://www.copypasta.dev`
   - Authorization callback URL: `https://www.copypasta.dev/auth/callback`
3. Click **Register application**, then **Generate a new client secret**. Keep the tab open.

## 3. Add the settings to the Worker

In the Cloudflare dashboard, open **Workers & Pages** → your copypasta Worker → **Settings**.

**Variables and Secrets** (what the running site uses). The three plain settings (`GITHUB_CLIENT_ID`, `ADMIN_GITHUB_LOGINS`, `APP_URL`) live in `wrangler.jsonc` in the repo, because each deploy replaces plain variables with what that file says. To change them, edit the file. Add the two **secrets** in the dashboard:

| Name | Type | Value |
| --- | --- | --- |
| `DATABASE_URL` | Secret | the Neon connection string from step 1 |
| `GITHUB_CLIENT_ID` | Text | Client ID from step 2 |
| `GITHUB_CLIENT_SECRET` | Secret | client secret from step 2 |
| `ADMIN_GITHUB_LOGINS` | Text | `luddit3` |
| `APP_URL` | Text | `https://www.copypasta.dev` |

**Build → Variables and secrets** (what the build uses). Add `DATABASE_URL` here too, with the same value. The build uses it to create the database tables. Without it, the tables are never created.

The build runs `npm run build`, which builds the Worker with `@opennextjs/cloudflare`. The deploy step uploads `.open-next/` using `wrangler.jsonc`.

## 4. Redeploy

Go to **Deployments**, or **Builds**, and retry the latest build. You can also push any commit to `main`. In the build log you should see `Schema is up to date.`

## 5. Fix the root domain

Right now `copypasta.dev` (without www) is still answered by Squarespace, which forwards it to www. Move it to the Worker:

1. In Cloudflare, open **copypasta.dev** → **DNS** and delete the old Squarespace records for the root (`@`). These are usually `A` records pointing to Squarespace IPs.
2. In the Worker, open **Settings** → **Domains & Routes** → **Add** → **Custom domain** and add `copypasta.dev`.
3. Optional: add a **Redirect Rule** under the zone's **Rules** that sends `copypasta.dev/*` to `https://www.copypasta.dev/$1`, so there's one address.

Keep `APP_URL` and the GitHub callback on the same host (`www`). Otherwise sign-in fails.

## 6. Check it works

1. Open <https://www.copypasta.dev> and click **Sign in**. You should land back on the site with an **Admin** tab.
2. Submit a config, approve it in **Admin**, and check it shows up on **New**.

## 7. Seed it before you share it

Post 20 to 30 strong entries yourself through **Submit** and approve them, and mark the best ones as staff picks.

## Notes

- The app opens one database connection per request on Workers, because Workers can't reuse a connection across requests. The Neon pooler handles that fine. For lower latency later, put Cloudflare **Hyperdrive** in front of Neon.
- The app still runs on Node (local dev, or Vercel) without changes. See the README.
