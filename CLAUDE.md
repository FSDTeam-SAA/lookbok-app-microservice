# Lookbook App — Fiverr Client (lolapavlova)

Personal fashion lookbook website (Tumblr/Instagram-profile style). The owner posts outfit photos/videos; visitors only browse. Built for one non-technical owner who must manage everything through an admin dashboard.

- **Deadline:** Dec 21, 2026 (8-day order, started Dec 13)
- **Stack:** Next.js (App Router, TypeScript, Tailwind) in `frontend/`, Node.js + Express in `backend/`, MongoDB Atlas, Cloudinary (media)
- **Hosting (free tiers):** Vercel (frontend), Render (backend), MongoDB Atlas, Cloudinary. Client buys her own domain; we connect it.

## Design references

- `reference/gothi.png` — **FINAL visual style.** Dark red / black gothic Y2K, chrome/glossy bubbles, red hashtags, glowing red display font.
- `reference/prototype.html` — layout & behaviour reference ONLY. **Ignore its pastel colours.** Reuse its structure: title bar, header, bubbles, tag chip, masonry feed, post types.

Design elements that must match the reference:
- Retro window title bar at top: "my lookbook - Web Explorer" with _ □ × buttons
- **Square** (rounded-corner) profile picture + name heading + bio text
- Round glossy highlight bubbles with label underneath (all / outfits / colours / details / seasons); active bubble has red ring/glow
- Masonry feed: 2 columns on mobile, 3 on desktop
- Post card: media → caption → clickable #hashtags → date
- Fonts: Audiowide (display), Quicksand or similar (body)

## Scope — build exactly this, nothing more

### Public site
1. Profile header: square avatar, name, bio (all editable from admin)
2. Highlight bubbles = category filters. Each bubble supports a **custom uploaded cover image** (fallback: icon + gradient)
3. Masonry feed with post types: **photo, video, text, quote**
4. Clicking a #hashtag filters the feed to posts with that tag; show a dismissible chip "#tag ×"
5. View counter: **total site visits** + **per-post views** (open post detail/lightbox counts as a view)
6. Background music: plays site-wide, visible play/mute toggle. Browsers block audio autoplay → start on first user interaction.
7. Videos: short clips (~6 s), muted autoplay loop in feed, playsInline
8. **No likes, no comments, no shop links, no public signup**
9. Mobile-first, fully responsive. Empty state: "nothing here yet"

### Admin dashboard (`/admin`)
- Single owner account. Secure login (no registration route)
- Posts: create / edit / delete; upload image or video to Cloudinary; set type, caption, category, hashtags, date
- Categories / bubbles: create, rename, reorder, delete, upload cover image
- Profile: avatar, name, bio
- Music: upload/replace audio file, on/off
- Stats: total visits, views per post
- Must be simple for a non-technical user: clear labels, upload previews, confirm before delete

## Security requirements
- bcrypt password hash; owner credentials seeded from env (seed script)
- JWT in httpOnly, secure, sameSite cookie
- helmet, CORS restricted to client origin, rate limit on login
- Validate all input (zod or express-validator); validate file type & size on upload
- All write routes protected by auth middleware
- Never commit `.env`; keep `.env.example` updated

## Project structure
```
frontend/  ONE Next.js App Router codebase (TypeScript, Tailwind):
             app/(public)/  public lookbook site at `/` (own layout)
             app/admin/(auth)/login       login page (no sidebar, no guard)
             app/admin/(dashboard)/       admin dashboard (layout: sidebar/topbar + auth guard → /admin/login)
           Public pages never use the admin layout and vice versa.
backend/   Express + MongoDB + Cloudinary API (routes, controllers, models, middleware)
reference/ design files (do not modify)
```

## Data models (starting point)
- **Post:** type, mediaUrl, mediaPublicId, mediaType, caption, quoteAuthor, category, tags[], views, postedAt
- **Category:** name, slug, order, coverImageUrl, icon, gradient colours
- **Profile:** name, bio, avatarUrl, musicUrl, musicEnabled
- **SiteStats:** totalVisits (count once per session)
- **Admin:** email, passwordHash

## Working rules
- Use Next.js ONLY as the frontend; all data goes through the Express API (no Next API routes, no direct DB access from Next).
- Public feed and admin pages are client components; no SSR complexity needed (SEO not a priority).
- Use plain `<img>` / `<video>` with Cloudinary URLs (use Cloudinary transformations for sizing), not `next/image`.
- Auth is same-origin via a proxy: `next.config.ts` rewrites `/api/*` → Express (`BACKEND_URL`). The frontend always calls relative `/api/...`. Cookie is `httpOnly; secure (prod); sameSite=lax`, first-party on the frontend domain. This is a rewrite, not a Next API route — Next still never touches the DB. CORS stays restricted to `CLIENT_ORIGIN` as defence in depth.
- Next.js 16.5: the middleware file is called `proxy.ts` (renamed upstream). `cacheComponents`/`partialPrefetching` are deliberately OFF (all pages are client components).
- Uploads go browser → Cloudinary directly with a signature from `POST /api/uploads/signature` (large files never pass through the Vercel proxy or Render). The API then verifies every asset via the Cloudinary Admin API (folder, kind, format, size) before saving, and deletes rejected/replaced assets.
- Protect `/admin` routes: `proxy.ts` redirects to `/admin/login` when the cookie is missing; the dashboard layout also verifies via `GET /api/auth/me`.
- Plan first, then implement in small steps. Do not generate the whole app at once.
- Order: public UI with mock data → backend & models → admin dashboard → view counter & music → deploy → QA
- Keep it simple. No overengineering, no extra features outside the scope above.
- If a requirement is unclear, ask instead of guessing.
- Test on mobile viewport (375px) for every UI change.
- Commit after each working step with a clear message.

## Decisions (approved Dec 14)
- "All" bubble is built-in (not a DB category), no custom cover.
- Deleting a category un-assigns its posts (they still show under "all"); confirm dialog states the count.
- Admin has a small change-password form (`PATCH /api/auth/password`).
- View counts: total visits shown in the public footer. Per-post views are tracked but shown only in admin stats (client asked Dec 28 to hide them from cards and the post view).
- Backend in TypeScript. Admin uses the same dark-red palette, plainer and high-contrast.
- Custom bubble covers are in scope (client requirements list "custom pic bubbles").
- Music: one track, uploaded by the owner from the dashboard.

## Open questions (awaiting client confirmation)
- Music file: who provides the actual track.
