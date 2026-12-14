import { cloudinary } from "../config/cloudinary";
import { cloudinaryConfigured, env } from "../config/env";
import { HttpError } from "./httpError";

/**
 * Uploads go browser → Cloudinary directly (signed), so large files never pass
 * through the Next.js proxy or the API server. The API then verifies every
 * uploaded asset (folder, kind, format, size) before it is saved to the DB.
 */

export type Purpose = "post" | "cover" | "avatar" | "music";
export type MediaKind = "image" | "video" | "audio";
type CloudinaryResourceType = "image" | "video";

const MB = 1024 * 1024;

export const LIMITS: Record<MediaKind, { formats: string[]; maxBytes: number }> = {
  image: { formats: ["jpg", "jpeg", "png", "webp", "gif", "heic", "avif"], maxBytes: 10 * MB },
  video: { formats: ["mp4", "mov", "webm", "m4v"], maxBytes: 50 * MB },
  audio: { formats: ["mp3", "m4a", "wav", "ogg", "aac"], maxBytes: 15 * MB },
};

const ALLOWED_KINDS: Record<Purpose, MediaKind[]> = {
  post: ["image", "video"],
  cover: ["image"],
  avatar: ["image"],
  music: ["audio"],
};

const FOLDER: Record<Purpose, string> = {
  post: "posts",
  cover: "covers",
  avatar: "avatar",
  music: "music",
};

/** Cloudinary stores audio under the "video" resource type. */
export const resourceTypeFor = (kind: MediaKind): CloudinaryResourceType =>
  kind === "image" ? "image" : "video";

function assertConfigured() {
  if (!cloudinaryConfigured) {
    throw new HttpError(503, "Media uploads are not configured yet (Cloudinary keys missing).");
  }
}

export function createUploadSignature(purpose: Purpose, kind: MediaKind) {
  assertConfigured();
  if (!ALLOWED_KINDS[purpose].includes(kind)) {
    throw new HttpError(400, `A ${kind} file can't be used here.`);
  }
  const timestamp = Math.round(Date.now() / 1000);
  const folder = `${env.CLOUDINARY_FOLDER}/${FOLDER[purpose]}`;
  const allowed_formats = LIMITS[kind].formats.join(",");
  const params = { timestamp, folder, allowed_formats };
  const signature = cloudinary.utils.api_sign_request(params, env.CLOUDINARY_API_SECRET);
  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    resourceType: resourceTypeFor(kind),
    maxBytes: LIMITS[kind].maxBytes,
    ...params,
    signature,
  };
}

export interface VerifiedAsset {
  url: string;
  publicId: string;
  kind: MediaKind;
  width?: number;
  height?: number;
}

/** Looks the asset up on Cloudinary and checks it is something we allow. Deletes it if not. */
export async function verifyAsset(purpose: Purpose, publicId: string, kind: MediaKind): Promise<VerifiedAsset> {
  assertConfigured();
  if (!ALLOWED_KINDS[purpose].includes(kind)) throw new HttpError(400, `A ${kind} file can't be used here.`);
  const folder = `${env.CLOUDINARY_FOLDER}/${FOLDER[purpose]}/`;
  if (!publicId.startsWith(folder)) throw new HttpError(400, "Invalid media reference.");

  const resourceType = resourceTypeFor(kind);
  let res: {
    secure_url: string;
    format: string;
    bytes: number;
    width?: number;
    height?: number;
    is_audio?: boolean;
  };
  try {
    res = await cloudinary.api.resource(publicId, { resource_type: resourceType });
  } catch {
    throw new HttpError(400, "Uploaded file not found. Please upload it again.");
  }

  const limit = LIMITS[kind];
  const format = (res.format || "").toLowerCase();
  const isAudio = kind === "audio";
  const problem =
    !limit.formats.includes(format)
      ? `File type .${format} is not allowed.`
      : res.bytes > limit.maxBytes
        ? `File is too large (max ${limit.maxBytes / MB} MB).`
        : isAudio && res.width
          ? "That file is a video, not audio."
          : !isAudio && kind === "video" && !res.width
            ? "That file is audio, not a video."
            : null;

  if (problem) {
    await destroyAsset(publicId, kind);
    throw new HttpError(400, problem);
  }

  return { url: res.secure_url, publicId, kind, width: res.width, height: res.height };
}

export async function destroyAsset(publicId: string | undefined | null, kind: MediaKind) {
  if (!publicId || !cloudinaryConfigured) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceTypeFor(kind), invalidate: true });
  } catch (err) {
    console.error("Cloudinary destroy failed", publicId, err);
  }
}
