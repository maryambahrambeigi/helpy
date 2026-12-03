# HELPY

HELPY is a mobile-first, installable web app for crowdsourced disaster-aid coordination. Someone with a phone can report what a place needs. A driver can claim that load and mark it delivered, so the same village is not forgotten or supplied twice.

The visual language follows Maryam Bahram Beigi’s HELPY portfolio concept: a bright red header, a driver panel of large colored actions, a numbered cargo list, orange map clusters, and pins that fill as aid arrives.

Reports are real data stored in Postgres. A labeled Kermanshah earthquake scenario can be loaded for local development only, and only when you opt in.

## Run it locally

Node.js 22 or newer, plus a Postgres database. Neon’s free project is enough (see below).

```bash
npm install
cp .env.example .env.local
```

Put your Neon connection string in `.env.local`:

```bash
DATABASE_URL=postgresql://USER:PASSWORD@HOST/neondb?sslmode=require
SEED_DEMO=true
```

`SEED_DEMO=true` loads the demo villages the first time the database is empty. Leave it unset, or set it to `false`, for a real empty deployment.

```bash
npm run dev
```

Open [http://127.0.0.1:4179](http://127.0.0.1:4179).

Empty the tables and start over:

```bash
npm run db:reset
```

The next server start with `SEED_DEMO=true` fills the demo scenario again. Without that flag, the app stays empty.

Production build, bound to `PORT` (or 4179 if `PORT` is unset):

```bash
npm run build
npm start
```

## Two phones

1. Open the app in two browser windows.
2. In the first, use **Cargo report** or the red **+** button. Pick a place, a category, and a quantity. Submit.
3. In the second, open **Map** or **Available cargo**. The new need shows up within a few seconds.
4. Open the need, choose **I'm bringing**, then **Mark delivered**. The pin fraction fills (`delivered/needed`).
5. Open the menu and switch to **فارسی**. The layout flips to right-to-left.
6. To try the offline queue, use the browser’s offline mode, submit a report, and turn the network back on.

No account is required. A name and phone are optional on a report, and a name is asked only when someone claims a load.

## Create the Neon database

1. Sign in at [https://neon.tech](https://neon.tech) and create a project. The free plan is enough. Any region is fine.
2. Open the project and choose **Connect**.
3. Copy the **connection string**. It looks like `postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require`.
4. If Neon offers a pooled connection string and a direct one, use the **pooled** string for the hosted app. Either string works for one small web service.
5. Keep the password secret. You will paste this string into Render as `DATABASE_URL`. Do not commit it.

The app creates its tables the first time it starts. You do not run a migration by hand.

## Put the code on GitHub

The app deploys from a GitHub repository. Create a public repo named `helpy` on the account `maryambahrambeigi01-art` (empty, without a generated README), then push this project’s `main` branch to it:

```bash
git remote add github https://github.com/maryambahrambeigi01-art/helpy.git
git push -u github main
```

## Deploy on Render

1. Sign in at [https://render.com](https://render.com) with the same GitHub account.
2. Choose **New** → **Blueprint**.
3. Connect the `helpy` repository. Render reads `render.yaml`.
4. When it asks for `DATABASE_URL`, paste the Neon connection string. This value is a secret. `SEED_DEMO` is already `false`, so production starts empty.
5. Apply the blueprint. Render builds with `npm ci && npm run build` and starts with `npm start`.
6. Render sets `PORT`. The start script listens on that port.
7. Open the service URL. `/api/health` returns `{ "ok": true }` once Postgres answers.

If the first deploy fails because `DATABASE_URL` was left blank, add it under the service’s **Environment** tab and choose **Manual Deploy**.

The free web service sleeps after inactivity. The first visit after that can take half a minute.

To install HELPY on a phone, open the Render URL in the browser and use **Add to Home Screen**.

## What the env vars do

| Variable | Required | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon (or any Postgres) connection string. SSL is used for Neon hosts and whenever `sslmode=require`. |
| `SESSION_SECRET` | Yes, for sign-in | Long random string that signs the login cookie. The map and anonymous requests work without it. Sign-in stays off, and the server logs a clear error, until it is set. |
| `SEED_DEMO` | No | Anything other than `false` inserts the central-Italy demo once, and only if no demo rows exist. Real reports are not deleted. |
| `ADMIN_EMAILS` | For the first admin | Comma-separated emails. Matching accounts become admins. |
| `RESEND_API_KEY` | No | If set, one-time sign-in codes are emailed. Without it, email and password still work. In development only, the code is printed in the server log. |
| `RESEND_FROM` | No | From address for those emails. |
| `CONTACT_EMAIL` | No | Shown on the privacy and terms pages. |
| `PORT` | Set by Render | Port the web process binds to. Local `npm start` uses 4179 when this is unset. |

## Stack

Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Leaflet, OpenStreetMap, and Postgres (`pg`). English and Persian strings live in `lib/dictionary.ts`.
