import type { RequestHandler } from "express";
import { Types } from "mongoose";
import { Post } from "../models/Post";
import { Category } from "../models/Category";
import { idParam, postQuerySchema, postSchema } from "../validators";
import { destroyAsset, verifyAsset, type VerifiedAsset } from "../utils/media";
import { HttpError } from "../utils/httpError";

function encodeCursor(postedAt: Date, id: unknown) {
  return Buffer.from(`${postedAt.toISOString()}_${String(id)}`).toString("base64url");
}

function decodeCursor(cursor: string): { postedAt: Date; id: Types.ObjectId } | null {
  try {
    const [iso, id] = Buffer.from(cursor, "base64url").toString().split("_");
    const postedAt = new Date(iso);
    if (Number.isNaN(postedAt.getTime()) || !Types.ObjectId.isValid(id)) return null;
    return { postedAt, id: new Types.ObjectId(id) };
  } catch {
    return null;
  }
}

/** GET /posts?category=slug&tag=x&cursor=&limit= — newest first. A tag filter overrides category. */
export const listPosts: RequestHandler = async (req, res) => {
  const q = postQuerySchema.parse(req.query);
  const filter: Record<string, unknown> = {};

  if (q.tag) {
    filter.tags = q.tag.replace(/^#/, "");
  } else if (q.category) {
    const cat = await Category.findOne({ slug: q.category }).select("_id").lean();
    if (!cat) {
      res.json({ posts: [], nextCursor: null });
      return;
    }
    filter.category = cat._id;
  }

  if (q.cursor) {
    const c = decodeCursor(q.cursor);
    if (!c) throw new HttpError(400, "Invalid cursor");
    filter.$or = [{ postedAt: { $lt: c.postedAt } }, { postedAt: c.postedAt, _id: { $lt: c.id } }];
  }

  const docs = await Post.find(filter)
    .sort({ postedAt: -1, _id: -1 })
    .limit(q.limit + 1);
  const hasMore = docs.length > q.limit;
  const page = hasMore ? docs.slice(0, q.limit) : docs;
  const last = page[page.length - 1];
  res.json({
    posts: page.map((d) => d.toJSON()),
    nextCursor: hasMore && last ? encodeCursor(last.postedAt, last._id) : null,
  });
};

export const getPost: RequestHandler = async (req, res) => {
  const { id } = idParam.parse(req.params);
  const post = await Post.findById(id);
  if (!post) throw new HttpError(404, "Post not found");
  res.json(post.toJSON());
};

/** POST /posts/:id/view — public, the frontend calls it once per post per session. */
export const addView: RequestHandler = async (req, res) => {
  const { id } = idParam.parse(req.params);
  const post = await Post.findByIdAndUpdate(id, { $inc: { views: 1 } }, { returnDocument: "after" })
    .select("views")
    .lean();
  if (!post) throw new HttpError(404, "Post not found");
  res.json({ views: post.views });
};

async function assertCategory(category: string | null) {
  if (category && !(await Category.exists({ _id: category }))) throw new HttpError(400, "That bubble no longer exists");
}

function mediaFields(asset: VerifiedAsset) {
  return {
    mediaUrl: asset.url,
    mediaPublicId: asset.publicId,
    mediaType: asset.kind as "image" | "video",
    mediaWidth: asset.width,
    mediaHeight: asset.height,
  };
}

const NO_MEDIA = {
  mediaUrl: undefined,
  mediaPublicId: undefined,
  mediaType: undefined,
  mediaWidth: undefined,
  mediaHeight: undefined,
};

export const createPost: RequestHandler = async (req, res) => {
  const body = postSchema.parse(req.body);
  await assertCategory(body.category);
  const needsMedia = body.type === "photo" || body.type === "video";
  if (needsMedia && !body.media) throw new HttpError(400, `Please upload a ${body.type === "photo" ? "photo" : "video"}`);

  const asset = needsMedia && body.media ? await verifyAsset("post", body.media.publicId, body.media.kind) : null;
  const post = await Post.create({
    type: body.type,
    caption: body.caption,
    quoteAuthor: body.type === "quote" ? body.quoteAuthor : "",
    category: body.category,
    tags: body.tags,
    postedAt: body.postedAt ?? new Date(),
    ...(asset ? mediaFields(asset) : {}),
  });
  res.status(201).json(post.toJSON());
};

export const updatePost: RequestHandler = async (req, res) => {
  const { id } = idParam.parse(req.params);
  const body = postSchema.parse(req.body);
  const post = await Post.findById(id);
  if (!post) throw new HttpError(404, "Post not found");
  await assertCategory(body.category);

  const needsMedia = body.type === "photo" || body.type === "video";
  const oldPublicId = post.mediaPublicId;
  const oldKind = post.mediaType;
  let replaceOld = false;

  if (needsMedia) {
    if (body.media && body.media.publicId !== oldPublicId) {
      const asset = await verifyAsset("post", body.media.publicId, body.media.kind);
      post.set(mediaFields(asset));
      replaceOld = Boolean(oldPublicId);
    } else {
      const expected = body.type === "photo" ? "image" : "video";
      if (!post.mediaUrl || post.mediaType !== expected) {
        throw new HttpError(400, `Please upload a ${body.type === "photo" ? "photo" : "video"}`);
      }
    }
  } else if (oldPublicId) {
    post.set(NO_MEDIA);
    replaceOld = true;
  }

  post.set({
    type: body.type,
    caption: body.caption,
    quoteAuthor: body.type === "quote" ? body.quoteAuthor : "",
    category: body.category,
    tags: body.tags,
    ...(body.postedAt ? { postedAt: body.postedAt } : {}),
  });
  await post.save();
  if (replaceOld && oldKind) await destroyAsset(oldPublicId, oldKind);
  res.json(post.toJSON());
};

export const deletePost: RequestHandler = async (req, res) => {
  const { id } = idParam.parse(req.params);
  const post = await Post.findByIdAndDelete(id);
  if (!post) throw new HttpError(404, "Post not found");
  if (post.mediaType) await destroyAsset(post.mediaPublicId, post.mediaType);
  res.json({ ok: true });
};
