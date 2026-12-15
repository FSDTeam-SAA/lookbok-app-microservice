# Deploying my lookbook (all free tiers)

One GitHub repo, two deployments (monorepo):

```
lookbook-app/          ← GitHub repo (main branch)
├── frontend/   →  Vercel  (Root Directory = frontend)
└── backend/    →  Render  (Root Directory = backend)
```

Both services watch the same repo; each one only builds its own folder. The browser only ever talks to
Vercel — Vercel forwards `/api/*` to Render (rewrite in `frontend/next.config.ts`), so login cookies stay
first-party on the site's domain.

Order matters: **Atlas → Cloudinary → Render (backend) → Vercel (frontend) → back to Render (CLIENT_ORIGIN) → seed → domain**.

---

## 0. Push the repo to GitHub
The repo already has `origin`; just push `main`:
```bash
cd lookbook-app
git push origin main
```
Never commit `.env` files (they are git-ignored). All secrets go into the Render / Vercel dashboards.

## 1. MongoDB Atlas (database)
1. https://cloud.mongodb.com → create a free **M0** cluster (any region close to the Render region you'll pick).
2. **Database Access** → Add user → username + strong password (role: *Read and write to any database*).
3. **Network Access** → Add IP → `0.0.0.0/0` (Render's free tier has no fixed IPs; the DB is still protected by the user/password).
4. **Connect → Drivers** → copy the URI and add a database name:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/lookbook-prod?retryWrites=true&w=majority`
   (URL-encode special characters in the password.)

   > Use a **fresh database name for production** (e.g. `lookbook-prod`). The database used during development
   > already contains the demo owner account (`owner@example.com`) and demo posts — the seed script never
   > overwrites an existing owner, so a clean database is the easiest way to start with the client's real login.

## 2. Cloudinary (photos, videos, music)
1. https://cloudinary.com → free account.
2. Dashboard → copy **Cloud name**, **API Key**, **API Secret**.
3. Nothing else to configure — uploads are signed by the API (no upload preset needed).

## 3. Render (backend API)
> **Shortcut:** Render → **New → Blueprint** → pick this repo. It reads `render.yaml` (root dir, build/start
> commands, health check, NODE_ENV, a generated `JWT_SECRET`) and only asks for `MONGODB_URI`, `CLIENT_ORIGIN`
> and the three Cloudinary keys. Or set it up by hand:

1. https://render.com → **New → Web Service** → connect the GitHub repo → branch `main`.
2. Settings:
   - **Root Directory:** `backend`  ← Render only sees this folder, and only redeploys when files in it change
   - **Runtime:** Node
   - **Build Command:** `npm ci --include=dev && npm run build`
     (`--include=dev` is required: with `NODE_ENV=production` npm skips devDependencies, and TypeScript is one)
   - **Start Command:** `npm start`
   - **Instance type:** Free
   - **Health Check Path** (Advanced): `/api/health`
3. **Environment** variables:

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` (turns on secure cookies) |
   | `NODE_VERSION` | `22` |
   | `MONGODB_URI` | the production Atlas URI from step 1 |
   | `JWT_SECRET` | 64+ random chars: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CLIENT_ORIGIN` | `https://placeholder.vercel.app` (fixed in step 5) |
   | `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | from step 2 |
   | `CLOUDINARY_FOLDER` | `lookbook` |

   (`PORT` is set by Render automatically. Don't put `ADMIN_PASSWORD` on Render.)
4. Deploy. Check `https://<your-service>.onrender.com/api/health` → `{"ok":true}`.

## 4. Vercel (frontend)
1. https://vercel.com → **Add New → Project** → import the same repo.
2. **Root Directory:** click *Edit* → choose `frontend`. Framework is auto-detected as Next.js; keep the default
   build settings (Install `npm install`, Build `next build`).
3. **Environment Variables:** `BACKEND_URL` = `https://<your-service>.onrender.com` (no trailing slash, no `/api`),
   for **Production** and **Preview**. It is read at build time for the `/api/*` rewrite → **redeploy whenever you change it.**
   This is the only frontend variable; nothing in `frontend/` needs MongoDB or Cloudinary secrets.
4. Deploy. Note the URL, e.g. `https://lookbook-xyz.vercel.app`.

## 5. Point the backend at the frontend
Render → Environment → set `CLIENT_ORIGIN` = your exact Vercel URL (no trailing slash) → save (auto-redeploys).

## 6. Create the owner account (seed) — run once, from your computer
Render's free tier has no shell, so run the seed locally against Atlas:
```bash
cd backend
cp .env.example .env
# edit .env: MONGODB_URI = Atlas URI, JWT_SECRET = any 32+ chars,
#            ADMIN_EMAIL = the owner's email, ADMIN_PASSWORD = a strong temporary password
npm install
npm run seed
```
Use the production URI (`…/lookbook-prod…`) here, and **no `--demo` flag** (that adds sample posts).
Then **delete `ADMIN_PASSWORD` from your local `.env`** and switch `MONGODB_URI` back to your dev database. The owner logs in at `https://<site>/admin/login`
and changes the password under **Profile → Change password**.

## 6b. Only build what changed (optional)
Pushing to `main` triggers both services. Render already skips deploys when nothing in `backend/` changed.
To make Vercel skip builds when nothing in `frontend/` changed: Vercel → Project → **Settings → Git →
Ignored Build Step** → *Custom* → `git diff --quiet HEAD^ HEAD -- .` (runs inside `frontend/`; exit 0 = skip).

## 7. Keep the API awake (recommended)
Render free services sleep after 15 min idle → the first visitor waits ~30–50 s.
Free fix: https://uptimerobot.com → new HTTP monitor → `https://<your-service>.onrender.com/api/health`, every 5 minutes.

## 8. Custom domain (after the client buys it)
1. Vercel → Project → **Settings → Domains** → add `herdomain.com` (and `www`). Add the DNS records Vercel shows at the registrar.
2. Render → set `CLIENT_ORIGIN` = `https://herdomain.com`.
3. Nothing else changes — the API stays behind the `/api` proxy, so login cookies are first-party on her domain.

## 9. Final QA checklist (on a real phone)
- [ ] `/` loads, bubbles filter, hashtag chip works, lightbox opens and view count goes up
- [ ] Footer visit count goes up once per new browser session
- [ ] `/admin` redirects to login; wrong password shows an error; 6th wrong try is blocked
- [ ] Upload a photo, a ~6 s iPhone video (.mov), a bubble cover, an avatar and an mp3 — all show on the site
- [ ] Music starts on first tap on iPhone Safari; ♪ button mutes it
- [ ] Delete a bubble with posts → posts still visible under "all"
- [ ] Change password → old password no longer works
