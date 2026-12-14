// Public data access (the lookbook page).
import { api, qs } from "./api";
import type { Post, PostFilter, PostPage, SiteData } from "./types";

const PAGE_SIZE = 24;

export function getSite(): Promise<SiteData> {
  return api<SiteData>("/site");
}

export function getPosts(filter: PostFilter, cursor?: string | null): Promise<PostPage> {
  return api<PostPage>(`/posts${qs({ category: filter.category, tag: filter.tag, cursor, limit: PAGE_SIZE })}`);
}

export async function trackVisit(): Promise<number | null> {
  const r = await api<{ totalVisits: number }>("/stats/visit", { method: "POST" });
  return r.totalVisits;
}

export async function trackView(post: Post): Promise<number | null> {
  const r = await api<{ views: number }>(`/posts/${post.id}/view`, { method: "POST" });
  return r.views;
}
