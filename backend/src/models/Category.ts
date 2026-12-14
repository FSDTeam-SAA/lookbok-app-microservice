import { Schema, model, type InferSchemaType } from "mongoose";

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 30 },
    slug: { type: String, required: true, unique: true },
    order: { type: Number, default: 0 },
    coverImageUrl: { type: String },
    coverImagePublicId: { type: String },
    icon: { type: String, default: "✧", maxlength: 4 },
    gradientFrom: { type: String, default: "#b8292f" },
    gradientTo: { type: String, default: "#3a0e11" },
  },
  { timestamps: true },
);

categorySchema.set("toJSON", {
  versionKey: false,
  transform: (_doc, ret: Record<string, unknown>) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.coverImagePublicId;
    delete ret.createdAt;
    delete ret.updatedAt;
    return ret;
  },
});

export type CategoryDoc = InferSchemaType<typeof categorySchema>;
export const Category = model("Category", categorySchema);
