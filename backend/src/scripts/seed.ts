/**
 * Idempotent seed: creates the owner account (from ADMIN_EMAIL / ADMIN_PASSWORD),
 * the profile, the stats doc and the default bubbles — only if they don't exist.
 * Safe to run more than once. It never overwrites an existing password.
 *
 *   npm run seed          (dev, TypeScript)
 *   npm run seed:prod     (after `npm run build`)
 *
 * Pass --demo to also add a few sample text/quote posts (no media needed).
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "../config/env";
import { connectDb } from "../config/db";
import { Admin } from "../models/Admin";
import { Category } from "../models/Category";
import { Post } from "../models/Post";
import { Profile } from "../models/Profile";
import { SiteStats } from "../models/SiteStats";

const DEFAULT_CATEGORIES = [
  { name: "outfits", slug: "outfits", icon: "☾", gradientFrom: "#b8292f", gradientTo: "#3a0e11" },
  { name: "colours", slug: "colours", icon: "❦", gradientFrom: "#a3242a", gradientTo: "#2a0a0c" },
  { name: "details", slug: "details", icon: "✧", gradientFrom: "#8a8485", gradientTo: "#1d1a1b" },
  { name: "seasons", slug: "seasons", icon: "❄", gradientFrom: "#7a1a1f", gradientTo: "#1f0608" },
];

async function main() {
  await connectDb();

  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first");
  if (password.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters");

  if (await Admin.exists({ email })) {
    console.log(`✓ owner account ${email} already exists (password unchanged)`);
  } else {
    await Admin.create({ email, passwordHash: await bcrypt.hash(password, 12) });
    console.log(`✓ created owner account ${email}`);
  }

  if (!(await Profile.exists({}))) {
    await Profile.create({
      name: "my lookbook",
      bio: "black lace, cold chrome and quiet colours. no likes, no comments, just looks.",
    });
    console.log("✓ created profile");
  }

  await SiteStats.updateOne({ key: "global" }, { $setOnInsert: { totalVisits: 0 } }, { upsert: true });

  if ((await Category.countDocuments()) === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES.map((c, order) => ({ ...c, order })));
    console.log("✓ created default bubbles");
  }

  if (process.argv.includes("--demo") && (await Post.countDocuments()) === 0) {
    const cats = await Category.find().lean();
    const id = (slug: string) => cats.find((c) => c.slug === slug)?._id ?? null;
    await Post.insertMany([
      { type: "quote", caption: "sad, but make it shiny.", quoteAuthor: "note to self", category: id("colours"), tags: ["mood"], postedAt: new Date(Date.now() - 864e5) },
      { type: "quote", caption: "it is always november somewhere.", quoteAuthor: "late notes", category: id("seasons"), tags: ["seasons", "mood"], postedAt: new Date(Date.now() - 3 * 864e5) },
      { type: "text", caption: "rules for this week: one silver thing, one soft thing, nothing beige.", category: id("outfits"), tags: ["rules", "outfit"], postedAt: new Date(Date.now() - 5 * 864e5) },
    ]);
    console.log("✓ added demo posts");
  }

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err.message ?? err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
