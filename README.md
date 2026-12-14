# my lookbook

Personal fashion lookbook — public site + admin dashboard.

- `frontend/` Next.js (public site at `/`, admin at `/admin`)
- `backend/` Express + MongoDB + Cloudinary API

See `CLAUDE.md` for scope and conventions, `DEPLOY.md` for going live.

## Run locally

```bash
# 1. backend
cd backend
cp .env.example .env      # fill in MongoDB + Cloudinary + admin credentials
npm install
npm run seed              # owner account, default bubbles, profile (add `-- --demo` for sample posts)
npm run dev               # http://localhost:4000

# 2. frontend (second terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev               # http://localhost:3000  (admin: /admin)
```

Checks: `npm run lint`, `npm run typecheck`, `npm run build` in each folder.
Media uploads need the Cloudinary keys in `backend/.env`; everything else works without them.
