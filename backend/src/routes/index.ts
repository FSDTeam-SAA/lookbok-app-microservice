import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { counterLimiter, loginGlobalLimiter, loginLimiter, writeLimiter } from "../middleware/rateLimits";
import * as auth from "../controllers/auth";
import * as posts from "../controllers/posts";
import * as categories from "../controllers/categories";
import * as profile from "../controllers/profile";
import * as stats from "../controllers/stats";

export const apiRouter = Router();

// Never cache API responses (admin data, counters).
apiRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

const admin = [writeLimiter, requireAuth];

apiRouter.get("/health", (_req, res) => {
  res.json({ ok: true });
});

// ---------- auth ----------
apiRouter.post("/auth/login", loginGlobalLimiter, loginLimiter, auth.login);
apiRouter.post("/auth/logout", auth.logout);
apiRouter.get("/auth/me", requireAuth, auth.me);
apiRouter.patch("/auth/password", ...admin, auth.changePassword);

// ---------- public ----------
apiRouter.get("/site", profile.getSite);
apiRouter.get("/profile", profile.getProfile);
apiRouter.get("/categories", categories.listCategories);
apiRouter.get("/posts", posts.listPosts);
apiRouter.get("/posts/:id", posts.getPost);
apiRouter.post("/posts/:id/view", counterLimiter, posts.addView);
apiRouter.post("/stats/visit", counterLimiter, stats.addVisit);

// ---------- admin ----------
apiRouter.post("/uploads/signature", ...admin, stats.uploadSignature);

apiRouter.patch("/profile", ...admin, profile.updateProfile);
apiRouter.put("/profile/music", ...admin, profile.replaceMusic);
apiRouter.patch("/profile/music", ...admin, profile.setMusicEnabled);
apiRouter.delete("/profile/music", ...admin, profile.deleteMusic);

apiRouter.get("/categories/counts", ...admin, categories.categoryCounts);
apiRouter.post("/categories", ...admin, categories.createCategory);
apiRouter.patch("/categories/reorder", ...admin, categories.reorderCategories);
apiRouter.patch("/categories/:id", ...admin, categories.updateCategory);
apiRouter.delete("/categories/:id", ...admin, categories.deleteCategory);

apiRouter.post("/posts", ...admin, posts.createPost);
apiRouter.patch("/posts/:id", ...admin, posts.updatePost);
apiRouter.delete("/posts/:id", ...admin, posts.deletePost);

apiRouter.get("/stats", ...admin, stats.getStats);
