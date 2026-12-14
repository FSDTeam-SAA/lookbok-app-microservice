import type { RequestHandler } from "express";
import { getProfileDoc } from "../models/Profile";
import { Category } from "../models/Category";
import { getTotalVisits } from "../models/SiteStats";
import { musicSchema, musicToggleSchema, profileSchema } from "../validators";
import { destroyAsset, verifyAsset } from "../utils/media";

/** GET /site — everything the public page needs in one round trip. */
export const getSite: RequestHandler = async (_req, res) => {
  const [profile, categories, totalVisits] = await Promise.all([
    getProfileDoc(),
    Category.find().sort({ order: 1, createdAt: 1 }),
    getTotalVisits(),
  ]);
  res.json({ profile: profile.toJSON(), categories: categories.map((c) => c.toJSON()), totalVisits });
};

export const getProfile: RequestHandler = async (_req, res) => {
  res.json((await getProfileDoc()).toJSON());
};

export const updateProfile: RequestHandler = async (req, res) => {
  const body = profileSchema.parse(req.body);
  const profile = await getProfileDoc();
  const oldAvatar = profile.avatarPublicId;
  let dropOld = false;

  if (body.avatar === null && oldAvatar) {
    profile.set({ avatarUrl: undefined, avatarPublicId: undefined });
    dropOld = true;
  } else if (body.avatar && body.avatar.publicId !== oldAvatar) {
    const a = await verifyAsset("avatar", body.avatar.publicId, "image");
    profile.set({ avatarUrl: a.url, avatarPublicId: a.publicId });
    dropOld = Boolean(oldAvatar);
  }

  profile.set({ name: body.name, bio: body.bio });
  if (body.musicEnabled !== undefined) profile.musicEnabled = body.musicEnabled;
  await profile.save();
  if (dropOld) await destroyAsset(oldAvatar, "image");
  res.json(profile.toJSON());
};

export const setMusicEnabled: RequestHandler = async (req, res) => {
  const { enabled } = musicToggleSchema.parse(req.body);
  const profile = await getProfileDoc();
  profile.musicEnabled = enabled && Boolean(profile.musicUrl);
  await profile.save();
  res.json(profile.toJSON());
};

export const replaceMusic: RequestHandler = async (req, res) => {
  const { publicId } = musicSchema.parse(req.body);
  const profile = await getProfileDoc();
  const old = profile.musicPublicId;
  if (publicId !== old) {
    const a = await verifyAsset("music", publicId, "audio");
    profile.set({ musicUrl: a.url, musicPublicId: a.publicId, musicEnabled: true });
    await profile.save();
    if (old) await destroyAsset(old, "audio");
  }
  res.json(profile.toJSON());
};

export const deleteMusic: RequestHandler = async (_req, res) => {
  const profile = await getProfileDoc();
  const old = profile.musicPublicId;
  profile.set({ musicUrl: undefined, musicPublicId: undefined, musicEnabled: false });
  await profile.save();
  await destroyAsset(old, "audio");
  res.json(profile.toJSON());
};
