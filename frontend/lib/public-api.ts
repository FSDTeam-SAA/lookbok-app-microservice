// Public data access (the lookbook page).
import { api, qs } from "./api";
import type { Post, PostFilter, PostPage, SiteData } from "./types";

const PAGE_SIZE = 24;

/** First load can hit a sleeping free-tier server, so allow a long timeout + retries. */
export function getSite(signal?: AbortSignal): Promise<SiteData> {
  return api<SiteData>("/site", { signal, timeout: 45_000, retries: 3 });
}

export function getPosts(filter: PostFilter, cursor?: string | null, signal?: AbortSignal): Promise<PostPage> {
  return api<PostPage>(`/posts${qs({ category: filter.category, tag: filter.tag, cursor, limit: PAGE_SIZE })}`, {
    signal,
    timeout: 45_000,
    retries: 3,
  });
}

// Counters are fire-and-forget; a short timeout keeps them out of the way.
export async function trackVisit(): Promise<number | null> {
  const r = await api<{ totalVisits: number }>("/stats/visit", { method: "POST", timeout: 10_000 });
  return r.totalVisits;
}

export async function trackView(post: Post): Promise<number | null> {
  const r = await api<{ views: number }>(`/posts/${post.id}/view`, { method: "POST", timeout: 10_000 });
  return r.views;
}
