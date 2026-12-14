// Admin dashboard data access.
import { api, qs } from "./api";
import type { Category, MediaKind, Post, PostPage, PostType, Profile } from "./types";

export interface Stats {
  totalVisits: number;
  totalPosts: number;
  totalViews: number;
  posts: { id: string; type: PostType; caption: string; views: number; postedAt: string; mediaUrl?: string; mediaType?: "image" | "video" }[];
}

export interface MediaRef {
  publicId: string;
  kind: MediaKind;
}

export interface PostInput {
  type: PostType;
  caption: string;
  quoteAuthor: string;
  category: string | null;
  tags: string[];
  postedAt?: string;
  media?: { publicId: string; kind: "image" | "video" };
}

export interface CategoryInput {
  name: string;
  icon: string;
  gradientFrom: string;
  gradientTo: string;
  cover?: { publicId: string } | null;
}

export const adminApi = {
  login: (email: string, password: string) => api<{ email: string }>("/auth/login", { method: "POST", body: { email, password }, skipAuthRedirect: true }),
  logout: () => api<{ ok: true }>("/auth/logout", { method: "POST", skipAuthRedirect: true, timeout: 8_000 }),
  me: () => api<{ email: string }>("/auth/me", { skipAuthRedirect: true, timeout: 45_000, retries: 3 }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api<{ ok: true }>("/auth/password", { method: "PATCH", body: { currentPassword, newPassword }, skipAuthRedirect: true }),

  stats: () => api<Stats>("/stats"),

  posts: (cursor?: string | null) => api<PostPage>(`/posts${qs({ cursor, limit: 30 })}`),
  post: (id: string) => api<Post>(`/posts/${id}`),
  createPost: (body: PostInput) => api<Post>("/posts", { method: "POST", body }),
  updatePost: (id: string, body: PostInput) => api<Post>(`/posts/${id}`, { method: "PATCH", body }),
  deletePost: (id: string) => api<{ ok: true }>(`/posts/${id}`, { method: "DELETE" }),

  categories: () => api<Category[]>("/categories"),
  categoryCounts: () => api<Record<string, number>>("/categories/counts"),
  createCategory: (body: CategoryInput) => api<Category>("/categories", { method: "POST", body }),
  updateCategory: (id: string, body: CategoryInput) => api<Category>(`/categories/${id}`, { method: "PATCH", body }),
  reorderCategories: (ids: string[]) => api<Category[]>("/categories/reorder", { method: "PATCH", body: { ids } }),
  deleteCategory: (id: string) => api<{ ok: true; uncategorisedPosts: number }>(`/categories/${id}`, { method: "DELETE" }),

  profile: () => api<Profile>("/profile"),
  updateProfile: (body: { name: string; bio: string; avatar?: { publicId: string } | null }) =>
    api<Profile>("/profile", { method: "PATCH", body }),
  replaceMusic: (publicId: string) => api<Profile>("/profile/music", { method: "PUT", body: { publicId } }),
  setMusicEnabled: (enabled: boolean) => api<Profile>("/profile/music", { method: "PATCH", body: { enabled } }),
  deleteMusic: () => api<Profile>("/profile/music", { method: "DELETE" }),
};

// ---------- direct-to-Cloudinary upload ----------

export type UploadPurpose = "post" | "cover" | "avatar" | "music";

interface Signature {
  cloudName: string;
  apiKey: string;
  resourceType: "image" | "video";
  maxBytes: number;
  timestamp: number;
  folder: string;
  allowed_formats: string;
  signature: string;
}

const EXT_KIND: Record<string, MediaKind> = {
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", heic: "image", avif: "image",
  mp4: "video", mov: "video", webm: "video", m4v: "video",
  mp3: "audio", m4a: "audio", wav: "audio", ogg: "audio", aac: "audio",
};

export function kindOfFile(file: File): MediaKind | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (EXT_KIND[ext]) return EXT_KIND[ext];
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  return null;
}

/** Signs with our API, then uploads the file straight to Cloudinary (with progress, timeout and cancel). */
export async function uploadFile(
  file: File,
  purpose: UploadPurpose,
  kind: MediaKind,
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<MediaRef> {
  // Signing has no side effects, so it is safe to retry.
  const sig = await api<Signature>("/uploads/signature", { method: "POST", body: { purpose, kind }, retries: 2, signal });
  if (file.size > sig.maxBytes) {
    throw new Error(`That file is too big (max ${Math.round(sig.maxBytes / 1024 / 1024)} MB).`);
  }

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", String(sig.timestamp));
  form.append("signature", sig.signature);
  form.append("folder", sig.folder);
  form.append("allowed_formats", sig.allowed_formats);

  const url = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`;
  const result = await new Promise<{ public_id: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.timeout = 10 * 60_000; // big videos on slow phone connections
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    xhr.onload = () => {
      let body: { public_id?: string; error?: { message?: string } } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && body.public_id) {
        onProgress?.(100);
        resolve({ public_id: body.public_id });
      } else reject(new Error(body.error?.message ? `Upload failed: ${body.error.message}` : "Upload failed. Please try again."));
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.ontimeout = () => reject(new Error("The upload took too long. Try a smaller file or a better connection."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(form);
  });
  return { publicId: result.public_id, kind };
}
