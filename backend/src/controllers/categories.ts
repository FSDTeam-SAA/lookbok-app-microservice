import type { RequestHandler } from "express";
import { Category } from "../models/Category";
import { Post } from "../models/Post";
import { categorySchema, idParam, reorderSchema } from "../validators";
import { destroyAsset, verifyAsset } from "../utils/media";
import { slugify } from "../utils/slugify";
import { HttpError } from "../utils/httpError";

async function uniqueSlug(name: string, excludeId?: string) {
  const base = slugify(name);
  if (base === "all") throw new HttpError(400, '"all" is built in — pick another name');
  let slug = base;
  for (let i = 2; await Category.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }); i++) {
    slug = `${base}-${i}`;
  }
  return slug;
}

export const listCategories: RequestHandler = async (_req, res) => {
  const cats = await Category.find().sort({ order: 1, createdAt: 1 });
  res.json(cats.map((c) => c.toJSON()));
};

export const createCategory: RequestHandler = async (req, res) => {
  const body = categorySchema.parse(req.body);
  const cover = body.cover ? await verifyAsset("cover", body.cover.publicId, "image") : null;
  const last = await Category.findOne().sort({ order: -1 }).select("order").lean();
  const cat = await Category.create({
    name: body.name,
    slug: await uniqueSlug(body.name),
    order: (last?.order ?? -1) + 1,
    icon: body.icon || "✧",
    gradientFrom: body.gradientFrom,
    gradientTo: body.gradientTo,
    ...(cover ? { coverImageUrl: cover.url, coverImagePublicId: cover.publicId } : {}),
  });
  res.status(201).json(cat.toJSON());
};

export const updateCategory: RequestHandler = async (req, res) => {
  const { id } = idParam.parse(req.params);
  const body = categorySchema.parse(req.body);
  const cat = await Category.findById(id);
  if (!cat) throw new HttpError(404, "Bubble not found");

  const oldCover = cat.coverImagePublicId;
  let dropOld = false;
  if (body.cover === null && oldCover) {
    cat.set({ coverImageUrl: undefined, coverImagePublicId: undefined });
    dropOld = true;
  } else if (body.cover && body.cover.publicId !== oldCover) {
    const cover = await verifyAsset("cover", body.cover.publicId, "image");
    cat.set({ coverImageUrl: cover.url, coverImagePublicId: cover.publicId });
    dropOld = Boolean(oldCover);
  }

  if (body.name !== cat.name) cat.slug = await uniqueSlug(body.name, id);
  cat.set({ name: body.name, icon: body.icon || "✧", gradientFrom: body.gradientFrom, gradientTo: body.gradientTo });
  await cat.save();
  if (dropOld) await destroyAsset(oldCover, "image");
  res.json(cat.toJSON());
};

export const reorderCategories: RequestHandler = async (req, res) => {
  const { ids } = reorderSchema.parse(req.body);
  await Category.bulkWrite(ids.map((id, order) => ({ updateOne: { filter: { _id: id }, update: { $set: { order } } } })));
  const cats = await Category.find().sort({ order: 1, createdAt: 1 });
  res.json(cats.map((c) => c.toJSON()));
};

/** Posts in the bubble stay, and become uncategorised (still visible under "all"). */
export const deleteCategory: RequestHandler = async (req, res) => {
  const { id } = idParam.parse(req.params);
  const cat = await Category.findByIdAndDelete(id);
  if (!cat) throw new HttpError(404, "Bubble not found");
  const { modifiedCount } = await Post.updateMany({ category: cat._id }, { $set: { category: null } });
  await destroyAsset(cat.coverImagePublicId, "image");
  res.json({ ok: true, uncategorisedPosts: modifiedCount });
};

/** How many posts are in each bubble (used by the delete confirmation). */
export const categoryCounts: RequestHandler = async (_req, res) => {
  const rows = await Post.aggregate<{ _id: unknown; count: number }>([
    { $match: { category: { $ne: null } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  res.json(Object.fromEntries(rows.map((r) => [String(r._id), r.count])));
};
