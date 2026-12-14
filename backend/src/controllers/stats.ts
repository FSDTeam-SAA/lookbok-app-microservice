import type { RequestHandler } from "express";
import { Post } from "../models/Post";
import { getTotalVisits, incrementVisits } from "../models/SiteStats";
import { signatureSchema } from "../validators";
import { createUploadSignature } from "../utils/media";

/** POST /stats/visit — public, the frontend calls it once per browser session. */
export const addVisit: RequestHandler = async (_req, res) => {
  res.json({ totalVisits: await incrementVisits() });
};

/** GET /stats — admin overview. */
export const getStats: RequestHandler = async (_req, res) => {
  const [totalVisits, posts] = await Promise.all([
    getTotalVisits(),
    Post.find().sort({ views: -1, postedAt: -1 }).select("type caption views postedAt mediaUrl mediaType").lean(),
  ]);
  res.json({
    totalVisits,
    totalPosts: posts.length,
    totalViews: posts.reduce((s, p) => s + (p.views ?? 0), 0),
    posts: posts.map((p) => ({
      id: String(p._id),
      type: p.type,
      caption: p.caption,
      views: p.views,
      postedAt: p.postedAt,
      mediaUrl: p.mediaUrl,
      mediaType: p.mediaType,
    })),
  });
};

/** POST /uploads/signature — lets the admin browser upload one file straight to Cloudinary. */
export const uploadSignature: RequestHandler = (req, res) => {
  const { purpose, kind } = signatureSchema.parse(req.body);
  res.json(createUploadSignature(purpose, kind));
};
