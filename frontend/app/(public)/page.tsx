"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSite } from "@/components/public/SiteProvider";
import { ProfileHeader } from "@/components/public/ProfileHeader";
import { HighlightBubbles } from "@/components/public/HighlightBubbles";
import { FeedSkeleton, MasonryFeed } from "@/components/public/MasonryFeed";
import { PostLightbox } from "@/components/public/PostLightbox";
import { getPosts, trackView } from "@/lib/public-api";
import { firstTimeThisSession } from "@/lib/session";
import { formatCount } from "@/lib/format";
import type { Post } from "@/lib/types";

export default function HomePage() {
  const { site, error: siteError, reload } = useSite();
  const [category, setCategory] = useState(""); // slug, "" = all
  const [tag, setTag] = useState("");
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openPost, setOpenPost] = useState<Post | null>(null);
  const [attempt, setAttempt] = useState(0);
  const requestId = useRef(0);
  const feedTop = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  // First page whenever the filter changes.
  useEffect(() => {
    const id = ++requestId.current;
    getPosts({ category: category || undefined, tag: tag || undefined })
      .then((page) => {
        if (id !== requestId.current) return;
        setPosts(page.posts);
        setCursor(page.nextCursor);
        setError(null);
      })
      .catch(() => {
        if (id === requestId.current) setError("couldn't load posts.");
      });
  }, [category, tag, attempt]);

  const loadMore = useCallback(() => {
    if (!cursor || loadingMore) return;
    const id = requestId.current;
    setLoadingMore(true);
    getPosts({ category: category || undefined, tag: tag || undefined }, cursor)
      .then((page) => {
        if (id !== requestId.current) return;
        setPosts((prev) => {
          const seen = new Set((prev ?? []).map((p) => p.id));
          return [...(prev ?? []), ...page.posts.filter((p) => !seen.has(p.id))];
        });
        setCursor(page.nextCursor);
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [cursor, loadingMore, category, tag]);

  // Infinite scroll.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && loadMore(), { rootMargin: "800px" });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, loadMore]);

  const resetFeed = () => {
    setPosts(null);
    setCursor(null);
    setError(null);
  };

  const selectCategory = (slug: string) => {
    if (slug === category && !tag) return;
    resetFeed();
    setTag("");
    setCategory(slug);
  };

  const selectTag = useCallback((t: string) => {
    setOpenPost(null);
    setPosts(null);
    setCursor(null);
    setCategory("");
    setTag(t);
    requestAnimationFrame(() => feedTop.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);

  const clearTag = () => {
    resetFeed();
    setTag("");
  };

  const open = useCallback((post: Post) => {
    setOpenPost(post);
    if (!firstTimeThisSession(`view:${post.id}`)) return;
    trackView(post)
      .then((views) => {
        if (views === null) return;
        const update = (p: Post) => (p.id === post.id ? { ...p, views } : p);
        setPosts((prev) => prev?.map(update) ?? prev);
        setOpenPost((cur) => (cur && cur.id === post.id ? { ...cur, views } : cur));
      })
      .catch(() => {});
  }, []);

  const close = useCallback(() => setOpenPost(null), []);

  if (siteError) {
    return (
      <div className="py-24 text-center text-ash">
        <p>{siteError}</p>
        <button type="button" onClick={reload} className="mt-4 rounded-full border border-blood-500 px-5 py-2 text-ink">
          try again
        </button>
      </div>
    );
  }

  return (
    <main>
      <ProfileHeader profile={site?.profile ?? null} />
      <HighlightBubbles
        categories={site?.categories ?? null}
        active={category}
        dimmed={Boolean(tag)}
        onSelect={selectCategory}
      />

      <div ref={feedTop} className="scroll-mt-4" />
      {tag && (
        <button
          type="button"
          onClick={clearTag}
          aria-label={`Clear #${tag} filter`}
          className="mb-1 mt-1 inline-flex items-center gap-2 rounded-full border border-blood-600 bg-card px-4 py-1.5 text-[15px] font-bold text-blood-400 shadow-[0_0_14px_#e0454a33] hover:border-blood-400"
        >
          #{tag} <span className="text-lg leading-none text-ink">×</span>
        </button>
      )}

      <div className="mt-4">
        {error ? (
          <div className="py-16 text-center text-ash">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                resetFeed();
                setAttempt((n) => n + 1);
              }}
              className="mt-4 rounded-full border border-blood-500 px-5 py-2 text-ink"
            >
              try again
            </button>
          </div>
        ) : posts === null ? (
          <FeedSkeleton />
        ) : posts.length === 0 ? (
          <p className="py-20 text-center text-lg text-ash">nothing here yet</p>
        ) : (
          <MasonryFeed posts={posts} onOpen={open} onTag={selectTag} />
        )}
      </div>

      <div ref={sentinel} />
      {loadingMore && <p className="mt-6 text-center text-sm text-ash">loading…</p>}

      <footer className="mt-10 space-y-1 text-center text-sm text-ash-dim">
        {posts && posts.length > 0 && !cursor && <p>✧ that&rsquo;s everything so far ✧</p>}
        {site && <p>👁 {formatCount(site.totalVisits)} visits</p>}
      </footer>

      {openPost && <PostLightbox post={openPost} onClose={close} onTag={selectTag} />}
    </main>
  );
}
