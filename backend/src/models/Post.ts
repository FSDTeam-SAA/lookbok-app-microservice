import { Schema, model, type InferSchemaType } from "mongoose";

export const POST_TYPES = ["photo", "video", "text", "quote"] as const;

const postSchema = new Schema(
  {
    type: { type: String, enum: POST_TYPES, required: true },
    caption: { type: String, default: "", maxlength: 2000 }, // quote text for quote posts
    quoteAuthor: { type: String, default: "", maxlength: 120 },
    mediaUrl: { type: String },
    mediaPublicId: { type: String },
    mediaType: { type: String, enum: ["image", "video"] },
    mediaWidth: { type: Number },
    mediaHeight: { type: Number },
    category: { type: Schema.Types.ObjectId, ref: "Category", default: null, index: true },
    tags: { type: [String], default: [], index: true },
    views: { type: Number, default: 0 },
    postedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// Feed order: newest first, _id as tie-breaker for stable cursor pagination.
postSchema.index({ postedAt: -1, _id: -1 });

postSchema.set("toJSON", {
  versionKey: false,
  transform: (_doc, ret: Record<string, unknown>) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.mediaPublicId;
    delete ret.createdAt;
    delete ret.updatedAt;
    ret.category = ret.category ? String(ret.category) : null;
    return ret;
  },
});

export type PostDoc = InferSchemaType<typeof postSchema>;
export const Post = model("Post", postSchema);
