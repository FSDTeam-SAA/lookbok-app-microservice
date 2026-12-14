import { z } from "zod";
import { POST_TYPES } from "../models/Post";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, "Must be a colour like #b8292f");
const publicId = z.string().min(1).max(300);

export const idParam = z.object({ id: objectId });

// ---------- auth ----------
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  password: z.string().min(1, "Enter your password").max(200),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(200),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(200),
});

// ---------- uploads ----------
export const signatureSchema = z.object({
  purpose: z.enum(["post", "cover", "avatar", "music"]),
  kind: z.enum(["image", "video", "audio"]),
});

// ---------- posts ----------
const tag = z
  .string()
  .trim()
  .toLowerCase()
  .transform((t) => t.replace(/^#+/, "").replace(/[^\p{L}\p{N}_-]/gu, ""))
  .pipe(z.string().min(1).max(40));

export const postSchema = z
  .object({
    type: z.enum(POST_TYPES),
    caption: z.string().trim().max(2000).default(""),
    quoteAuthor: z.string().trim().max(120).default(""),
    category: objectId.nullable().default(null),
    tags: z
      .array(tag)
      .max(20, "Max 20 hashtags")
      .default([])
      .transform((t) => Array.from(new Set(t))),
    postedAt: z.coerce.date().optional(),
    media: z.object({ publicId, kind: z.enum(["image", "video"]) }).optional(),
  })
  .superRefine((v, ctx) => {
    if ((v.type === "text" || v.type === "quote") && !v.caption) {
      ctx.addIssue({ code: "custom", path: ["caption"], message: v.type === "quote" ? "Write the quote" : "Write some text" });
    }
    if (v.type === "photo" && v.media && v.media.kind !== "image") {
      ctx.addIssue({ code: "custom", path: ["media"], message: "A photo post needs an image" });
    }
    if (v.type === "video" && v.media && v.media.kind !== "video") {
      ctx.addIssue({ code: "custom", path: ["media"], message: "A video post needs a video" });
    }
  });

export const postQuerySchema = z.object({
  category: z.string().trim().max(60).optional(),
  tag: z.string().trim().toLowerCase().max(40).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

// ---------- categories ----------
export const categorySchema = z.object({
  name: z.string().trim().min(1, "Give the bubble a name").max(30),
  icon: z.string().trim().max(4).default("✧"),
  gradientFrom: hexColor.default("#b8292f"),
  gradientTo: hexColor.default("#3a0e11"),
  // undefined = keep, null = remove, object = replace
  cover: z.object({ publicId }).nullable().optional(),
});

export const reorderSchema = z.object({ ids: z.array(objectId).min(1).max(100) });

// ---------- profile ----------
export const profileSchema = z.object({
  name: z.string().trim().min(1, "Name can't be empty").max(40),
  bio: z.string().trim().max(300).default(""),
  musicEnabled: z.boolean().optional(),
  avatar: z.object({ publicId }).nullable().optional(),
});

export const musicSchema = z.object({ publicId });

export const musicToggleSchema = z.object({ enabled: z.boolean() });
