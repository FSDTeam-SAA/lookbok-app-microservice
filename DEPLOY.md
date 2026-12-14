# Deploying my lookbook (all free tiers)

Order matters: **Atlas → Cloudinary → Render (backend) → Vercel (frontend) → back to Render (CLIENT_ORIGIN) → seed → domain**.
The repo must be on GitHub first (Render and Vercel both deploy from it).

---

## 0. Push the repo to GitHub
```bash
cd lookbook-app
git remote add origin https://github.com/<you>/lookbook-app.git   # create an empty PRIVATE repo first
git push -u origin master
```

## 1. MongoDB Atlas (database)
1. https://cloud.mongodb.com → create a free **M0** cluster (any region close to the Render region you'll pick).
2. **Database Access** → Add user → username + strong password (role: *Read and write to any database*).
3. **Network Access** → Add IP → `0.0.0.0/0` (Render's free tier has no fixed IPs; the DB is still protected by the user/password).
4. **Connect → Drivers** → copy the URI and add the database name `lookbook`:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/lookbook?retryWrites=true&w=majority`
   (URL-encode special characters in the password.)

## 2. Cloudinary (photos, videos, music)
1. https://cloudinary.com → free account.
2. Dashboard → copy **Cloud name**, **API Key**, **API Secret**.
3. Nothing else to configure — uploads are signed by the API (no upload preset needed).

## 3. Render (backend API)
1. https://render.com → **New → Web Service** → connect the GitHub repo.
2. Settings:
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm start`
   - **Instance type:** Free
   - **Health Check Path** (Advanced): `/api/health`
3. **Environment** variables:

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | the Atlas URI from step 1 |
   | `JWT_SECRET` | 64+ random chars: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CLIENT_ORIGIN` | `https://placeholder.vercel.app` (fixed in step 5) |
   | `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | from step 2 |
   | `CLOUDINARY_FOLDER` | `lookbook` |

   (`PORT` is set by Render automatically. Don't put `ADMIN_PASSWORD` on Render.)
4. Deploy. Check `https://<your-service>.onrender.com/api/health` → `{"ok":true}`.

## 4. Vercel (frontend)
1. https://vercel.com → **Add New → Project** → import the same repo.
2. **Root Directory:** `frontend` (framework auto-detected as Next.js; keep default build settings).
3. **Environment Variables:** `BACKEND_URL` = `https://<your-service>.onrender.com` (no trailing slash).
   This is read at build time for the `/api/*` rewrite → **redeploy whenever you change it.**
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
Then **delete `ADMIN_PASSWORD` from your local `.env`**. The owner logs in at `https://<site>/admin/login`
and changes the password under **Profile → Change password**.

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
