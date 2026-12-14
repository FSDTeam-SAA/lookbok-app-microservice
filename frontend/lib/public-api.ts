// Public data access. Phase 2: backed by mock data (swapped for the real API in Phase 3).
import { mockPosts, mockSite } from "./mock-data";
import type { Post, PostFilter, PostPage, SiteData } from "./types";

const PAGE_SIZE = 24;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getSite(): Promise<SiteData> {
  await wait(250);
  return mockSite;
}

export async function getPosts(filter: PostFilter, cursor?: string | null): Promise<PostPage> {
  await wait(250);
  const cat = filter.category ? mockSite.categories.find((c) => c.slug === filter.category) : undefined;
  const list = mockPosts
    .filter((p) => (filter.tag ? p.tags.includes(filter.tag) : cat ? p.category === cat.id : true))
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  const start = cursor ? Number(cursor) : 0;
  const posts = list.slice(start, start + PAGE_SIZE);
  return { posts, nextCursor: start + PAGE_SIZE < list.length ? String(start + PAGE_SIZE) : null };
}

export async function trackVisit(): Promise<number | null> {
  return null;
}

export async function trackView(post: Post): Promise<number | null> {
  return post.views + 1;
}
