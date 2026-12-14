// Phase 2 only: stand-in data so the public UI can be built before the API exists.
import type { Category, Post, SiteData } from "./types";

export const mockCategories: Category[] = [
  { id: "c1", name: "outfits", slug: "outfits", order: 0, icon: "☾", gradientFrom: "#b8292f", gradientTo: "#3a0e11" },
  { id: "c2", name: "colours", slug: "colours", order: 1, icon: "❦", gradientFrom: "#a3242a", gradientTo: "#2a0a0c" },
  { id: "c3", name: "details", slug: "details", order: 2, icon: "✧", gradientFrom: "#8a8485", gradientTo: "#1d1a1b" },
  { id: "c4", name: "seasons", slug: "seasons", order: 3, icon: "❄", gradientFrom: "#7a1a1f", gradientTo: "#1f0608" },
];

export const mockSite: SiteData = {
  profile: {
    name: "my lookbook",
    bio: "black lace, cold chrome and quiet colours. no likes, no comments, just looks.",
    musicEnabled: false,
  },
  categories: mockCategories,
  totalVisits: 1287,
};

const d = (s: string) => new Date(s).toISOString();

export const mockPosts: Post[] = [
  { id: "p1", type: "photo", caption: "black lace, silver clips", category: "c1", tags: ["y2k", "outfit", "lace"], views: 214, postedAt: d("2026-12-10"), mediaWidth: 4, mediaHeight: 5 },
  { id: "p2", type: "photo", caption: "smudged liner, cold gloss", category: "c3", tags: ["accessories", "makeup"], views: 98, postedAt: d("2026-11-21"), mediaWidth: 5, mediaHeight: 4 },
  { id: "p3", type: "quote", caption: "sad, but make it shiny.", quoteAuthor: "note to self", category: "c2", tags: ["mood"], views: 51, postedAt: d("2026-12-09") },
  { id: "p4", type: "quote", caption: "it is always november somewhere.", quoteAuthor: "late notes", category: "c4", tags: ["seasons", "mood"], views: 77, postedAt: d("2026-11-17") },
  { id: "p5", type: "text", caption: "rules for this week: one silver thing, one soft thing, nothing beige.", category: "c1", tags: ["rules", "outfit"], views: 33, postedAt: d("2026-12-01") },
  { id: "p6", type: "photo", caption: "chrome bag, tiny charms", category: "c3", tags: ["accessories", "chrome"], views: 140, postedAt: d("2026-12-06"), mediaWidth: 1, mediaHeight: 1 },
  { id: "p7", type: "photo", caption: "oxblood everything", category: "c2", tags: ["colours", "red"], views: 190, postedAt: d("2026-11-25"), mediaWidth: 3, mediaHeight: 4 },
  { id: "p8", type: "photo", caption: "first frost, silver coat", category: "c4", tags: ["winter", "chrome"], views: 66, postedAt: d("2025-10-30"), mediaWidth: 4, mediaHeight: 5 },
  { id: "p9", type: "photo", caption: "corset + cargo", category: "c1", tags: ["y2k", "outfit"], views: 120, postedAt: d("2026-11-29"), mediaWidth: 3, mediaHeight: 4 },
  { id: "p10", type: "photo", caption: "rings on every finger", category: "c3", tags: ["accessories", "chrome", "y2k"], views: 88, postedAt: d("2026-11-12"), mediaWidth: 1, mediaHeight: 1 },
];
