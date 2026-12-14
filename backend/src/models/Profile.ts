import { Schema, model, type InferSchemaType } from "mongoose";

// Single document.
const profileSchema = new Schema(
  {
    name: { type: String, default: "my lookbook", maxlength: 40 },
    bio: { type: String, default: "", maxlength: 300 },
    avatarUrl: { type: String },
    avatarPublicId: { type: String },
    musicUrl: { type: String },
    musicPublicId: { type: String },
    musicEnabled: { type: Boolean, default: false },
  },
  { timestamps: true },
);

profileSchema.set("toJSON", {
  versionKey: false,
  transform: (_doc, ret: Record<string, unknown>) => {
    delete ret._id;
    delete ret.avatarPublicId;
    delete ret.musicPublicId;
    delete ret.createdAt;
    delete ret.updatedAt;
    return ret;
  },
});

export type ProfileDoc = InferSchemaType<typeof profileSchema>;
export const Profile = model("Profile", profileSchema);

/** Returns the single profile document, creating it if missing. */
export async function getProfileDoc() {
  return (await Profile.findOne()) ?? (await Profile.create({}));
}
