# my lookbook

Personal fashion lookbook — public site + admin dashboard.

- `frontend/` Next.js (public site at `/`, admin at `/admin`)
- `backend/` Express + MongoDB + Cloudinary API

See `CLAUDE.md` for scope and conventions. Setup instructions: see "Run locally" below.

## Run locally

```bash
# 1. backend
cd backend
cp .env.example .env      # fill in MongoDB + Cloudinary + admin credentials
npm install
npm run seed              # creates owner account, default bubbles, profile
npm run dev               # http://localhost:4000

# 2. frontend (second terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev               # http://localhost:3000  (admin: /admin)
```
