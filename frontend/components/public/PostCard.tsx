/* eslint-disable @next/next/no-img-element -- Cloudinary URLs, plain <img> by design */
"use client";

import { useEffect, useRef, useState } from "react";
import { imageUrl, videoPoster, videoUrl } from "@/lib/cloudinary";
import { formatPostDate } from "@/lib/format";
import type { Post } from "@/lib/types";

interface CardProps {
  post: Post;
  onOpen: (post: Post) => void;
  onTag: (tag: string) => void;
}

/** Deterministic red / chrome placeholder gradient (mock posts, or media that fails to load). */
function placeholderStyle(id: string): React.CSSProperties {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const chrome = h % 3 === 1;
  return {
    "--a": chrome ? "#a7a1a2" : "#a83a3f",
    "--b": chrome ? "#5d5657" : "#7a1519",
    "--ang": `${150 + (h % 40)}deg`,
  } as React.CSSProperties;
}

export function aspectOf(post: Post): number {
  if (post.mediaWidth && post.mediaHeight) {
    // clamp very tall / very wide media so the grid stays tidy
    return Math.min(Math.max(post.mediaHeight / post.mediaWidth, 0.6), 1.6);
  }
  return 1.25;
}

export function Tags({ tags, onTag }: { tags: string[]; onTag: (t: string) => void }) {
  if (!tags.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
      {tags.map((t) => (
        <button
          key={t}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTag(t);
          }}
          className="text-[15px] font-bold text-blood-400 transition-colors hover:text-blood-300 hover:underline"
        >
          #{t}
        </button>
      ))}
    </div>
  );
}

function Meta({ post, onTag }: { post: Post; onTag: (t: string) => void }) {
  return (
    <>
      <Tags tags={post.tags} onTag={onTag} />
      <p className="mt-2.5 text-sm text-ash-dim">{formatPostDate(post.postedAt)}</p>
    </>
  );
}

function FeedVideo({ post }: { post: Post }) {
  const ref = useRef<HTMLVideoElement>(null);

  // Only play while on screen (saves battery + data on phones).
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={videoUrl(post.mediaUrl!, 640)}
      poster={videoPoster(post.mediaUrl!, 640) || undefined}
      className="card-media absolute inset-0 size-full object-cover"
      muted
      loop
      playsInline
      autoPlay
      preload="metadata"
      aria-label={post.caption || "video"}
    />
  );
}

function Media({ post }: { post: Post }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const showPlaceholder = !post.mediaUrl || failed;
  return (
    <div
      className={`relative w-full overflow-hidden ${showPlaceholder ? "media-placeholder sparkle" : "bg-blood-950"}`}
      style={{ paddingBottom: `${aspectOf(post) * 100}%`, ...(showPlaceholder ? placeholderStyle(post.id) : {}) }}
    >
      {!showPlaceholder && post.type === "video" && <FeedVideo post={post} />}
      {!showPlaceholder && post.type === "photo" && (
        <img
          src={imageUrl(post.mediaUrl!, 640)}
          srcSet={`${imageUrl(post.mediaUrl!, 420)} 420w, ${imageUrl(post.mediaUrl!, 640)} 640w, ${imageUrl(post.mediaUrl!, 900)} 900w`}
          sizes="(min-width: 760px) 300px, 50vw"
          alt={post.caption || "outfit photo"}
          loading="lazy"
          decoding="async"
          ref={(img) => {
            // already in the browser cache → no load event; show immediately
            if (img?.complete && img.naturalWidth) setLoaded(true);
          }}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`card-media img-fade absolute inset-0 size-full object-cover ${loaded ? "is-loaded" : ""}`}
        />
      )}
      {!showPlaceholder && post.type === "video" && (
        <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-full bg-black/55 px-2 py-0.5 text-xs font-semibold text-ink">
          ▶
        </span>
      )}
    </div>
  );
}

export function PostCard({ post, onOpen, onTag }: CardProps) {
  const open = () => onOpen(post);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      open();
    }
  };
  const common = {
    role: "button" as const,
    tabIndex: 0,
    onClick: open,
    onKeyDown: onKey,
    "aria-label": `Open post${post.caption ? `: ${post.caption.slice(0, 60)}` : ""}`,
  };

  if (post.type === "quote") {
    return (
      <article {...common} className="card card-hover quote-card cursor-pointer px-5 pb-5 pt-7">
        <blockquote className="font-display text-xl leading-snug text-ink sm:text-[1.35rem]">
          “{post.caption}”
        </blockquote>
        {post.quoteAuthor && <p className="mt-3 text-sm text-ash">— {post.quoteAuthor}</p>}
        <Meta post={post} onTag={onTag} />
      </article>
    );
  }

  if (post.type === "text") {
    return (
      <article {...common} className="card card-hover cursor-pointer px-5 py-5">
        <p className="whitespace-pre-line text-[17px] leading-relaxed text-ink">{post.caption}</p>
        <Meta post={post} onTag={onTag} />
      </article>
    );
  }

  return (
    <article {...common} className="card card-hover cursor-pointer">
      <Media post={post} />
      <div className="px-4 pb-4 pt-3.5 sm:px-5">
        {post.caption && <p className="text-[17px] leading-snug text-ink">{post.caption}</p>}
        <Meta post={post} onTag={onTag} />
      </div>
    </article>
  );
}
