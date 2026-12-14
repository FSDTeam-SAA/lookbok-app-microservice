"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSite } from "@/components/public/SiteProvider";
import { ProfileHeader } from "@/components/public/ProfileHeader";
import { HighlightBubbles } from "@/components/public/HighlightBubbles";
import { FeedSkeleton, MasonryFeed } from "@/components/public/MasonryFeed";
import { PostLightbox } from "@/components/public/PostLightbox";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { errorMessage, isAbortError } from "@/lib/api";
import { getPosts, trackView } from "@/lib/public-api";
import { firstTimeThisSession } from "@/lib/session";
import { formatCount } from "@/lib/format";
import type { Post } from "@/lib/types";

function RetryBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="fade-in py-16 text-center text-ash" role="alert">
      <p className="text-3xl text-blood-400" aria-hidden="true">
        ☁
      </p>
      <p className="mt-2">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 rounded-full border border-blood-500 px-6 py-2 font-semibold text-ink transition hover:bg-blood-800 hover:shadow-[0_0_16px_#e0454a55] active:scale-95"
      >
        try again
      </button>
    </div>
  );
}

export default function HomePage() {
  const { site, error: siteError, reload } = useSite();
  const toast = useToast();
  const [category, setCategory] = useState(""); // slug, "" = all
  const [tag, setTag] = useState("");
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openPost, setOpenPost] = useState<Post | null>(null);
  const [attempt, setAttempt] = useState(0);
  const filterCtrl = useRef<AbortController | null>(null);
  const feedTop = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  // First page whenever the filter changes; a newer filter cancels the older request.
  useEffect(() => {
    const ctrl = new AbortController();
    filterCtrl.current = ctrl;
    getPosts({ category: category || undefined, tag: tag || undefined }, null, ctrl.signal)
      .then((page) => {
        setPosts(page.posts);
        setCursor(page.nextCursor);
        setError(null);
      })
      .catch((err) => {
        if (!isAbortError(err) && !ctrl.signal.aborted) setError(errorMessage(err));
      });
    return () => ctrl.abort();
  }, [category, tag, attempt]);

  const loadMore = useCallback(() => {
    if (!cursor || loadingMore) return;
    const signal = filterCtrl.current?.signal;
    setLoadingMore(true);
    getPosts({ category: category || undefined, tag: tag || undefined }, cursor, signal)
      .then((page) => {
        if (signal?.aborted) return;
        setPosts((prev) => {
          const seen = new Set((prev ?? []).map((p) => p.id));
          return [...(prev ?? []), ...page.posts.filter((p) => !seen.has(p.id))];
        });
        setCursor(page.nextCursor);
      })
      .catch((err) => {
        if (isAbortError(err) || signal?.aborted) return;
        // pause infinite scroll until the visitor asks again
        setMoreFailed(true);
        toast("couldn't load more posts.", "error", { id: "more", action: { label: "retry", onClick: () => setMoreFailed(false) } });
      })
      .finally(() => {
        if (!signal?.aborted) setLoadingMore(false);
      });
  }, [cursor, loadingMore, category, tag, toast]);

  // Infinite scroll.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor || loadingMore || moreFailed) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && loadMore(), { rootMargin: "800px" });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, loadingMore, moreFailed, loadMore]);

  const resetFeed = () => {
    setMoreFailed(false);
    setPosts(null);
    setCursor(null);
    setError(null);
  };

  const scrollToFeed = () =>
    requestAnimationFrame(() => {
      const el = feedTop.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });

  const selectCategory = (slug: string) => {
    if (slug === category && !tag) return;
    resetFeed();
    setTag("");
    setCategory(slug);
    scrollToFeed();
  };

  const selectTag = useCallback((t: string) => {
    setOpenPost(null);
    setMoreFailed(false);
    setPosts(null);
    setCursor(null);
    setError(null);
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
    return <RetryBox message={siteError} onRetry={reload} />;
  }

  return (
    <main>
      <ProfileHeader profile={site?.profile ?? null} />
      <HighlightBubbles categories={site?.categories ?? null} active={category} dimmed={Boolean(tag)} onSelect={selectCategory} />

      <div ref={feedTop} className="scroll-mt-4" />
      {tag && (
        <button
          key={tag}
          type="button"
          onClick={clearTag}
          aria-label={`Clear #${tag} filter`}
          className="pop mb-1 mt-1 inline-flex items-center gap-2 rounded-full border border-blood-600 bg-card px-4 py-1.5 text-[15px] font-bold text-blood-400 shadow-[0_0_14px_#e0454a33] transition hover:border-blood-400 hover:shadow-[0_0_20px_#e0454a55] active:scale-95"
        >
          #{tag} <span className="text-lg leading-none text-ink">×</span>
        </button>
      )}

      <div className="mt-4">
        {error ? (
          <RetryBox
            message={error}
            onRetry={() => {
              resetFeed();
              setAttempt((n) => n + 1);
            }}
          />
        ) : posts === null ? (
          <FeedSkeleton />
        ) : posts.length === 0 ? (
          <div className="fade-in py-20 text-center">
            <p className="text-3xl text-blood-500" aria-hidden="true">
              ✧
            </p>
            <p className="mt-2 text-lg text-ash">nothing here yet</p>
            {(tag || category) && (
              <button type="button" onClick={() => selectCategory("")} className="mt-4 text-[15px] font-semibold text-blood-400 hover:text-blood-300 hover:underline">
                see all posts
              </button>
            )}
          </div>
        ) : (
          <MasonryFeed posts={posts} onOpen={open} onTag={selectTag} />
        )}
      </div>

      <div ref={sentinel} />
      {loadingMore && (
        <p className="fade-in mt-8 flex items-center justify-center gap-2.5 text-sm text-ash" role="status">
          <Spinner className="size-4 text-blood-400" /> loading more looks…
        </p>
      )}
      {moreFailed && !loadingMore && (
        <p className="fade-in mt-8 text-center">
          <button type="button" onClick={() => setMoreFailed(false)} className="rounded-full border border-blood-500 px-5 py-2 text-sm font-semibold text-ink transition hover:bg-blood-800 active:scale-95">
            load more
          </button>
        </p>
      )}

      <footer className="mt-12 space-y-1 text-center text-sm text-ash-dim">
        {posts && posts.length > 0 && !cursor && <p className="fade-in">✧ that&rsquo;s everything so far ✧</p>}
        {site && <p>👁 {formatCount(site.totalVisits)} visits</p>}
      </footer>

      {openPost && <PostLightbox post={openPost} onClose={close} onTag={selectTag} />}
    </main>
  );
}
