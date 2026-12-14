import { Schema, model } from "mongoose";

// Single document, keyed so upserts always hit the same one.
const siteStatsSchema = new Schema({
  key: { type: String, default: "global", unique: true },
  totalVisits: { type: Number, default: 0 },
});

export const SiteStats = model("SiteStats", siteStatsSchema);

export async function getTotalVisits(): Promise<number> {
  const doc = await SiteStats.findOne({ key: "global" }).lean();
  return doc?.totalVisits ?? 0;
}

export async function incrementVisits(): Promise<number> {
  const doc = await SiteStats.findOneAndUpdate(
    { key: "global" },
    { $inc: { totalVisits: 1 } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  ).lean();
  return doc?.totalVisits ?? 0;
}
