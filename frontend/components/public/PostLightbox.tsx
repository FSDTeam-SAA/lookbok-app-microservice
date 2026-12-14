/* eslint-disable @next/next/no-img-element -- Cloudinary URLs, plain <img> by design */
"use client";

import { useEffect, useRef } from "react";
import { imageUrl, videoPoster, videoUrl } from "@/lib/cloudinary";
import { formatCount, formatPostDate } from "@/lib/format";
import { Tags } from "./PostCard";
import type { Post } from "@/lib/types";

interface Props {
  post: Post;
  onClose: () => void;
  onTag: (tag: string) => void;
}

export function PostLightbox({ post, onClose, onTag }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const hasMedia = (post.type === "photo" || post.type === "video") && post.mediaUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Post"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="card relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-b-none sm:rounded-b-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="winbtn winbtn-close absolute right-3 top-3 z-10"
        >
          ×
        </button>

        {hasMedia && post.type === "photo" && (
          <img
            src={imageUrl(post.mediaUrl!, 1200)}
            alt={post.caption || "outfit photo"}
            className="max-h-[70dvh] w-full bg-blood-950 object-contain"
          />
        )}
        {hasMedia && post.type === "video" && (
          <video
            src={videoUrl(post.mediaUrl!, 1080)}
            poster={videoPoster(post.mediaUrl!, 1080) || undefined}
            className="max-h-[70dvh] w-full bg-blood-950 object-contain"
            autoPlay
            muted
            loop
            playsInline
            controls
          />
        )}
        {!hasMedia && (post.type === "photo" || post.type === "video") && (
          <div className="media-placeholder sparkle aspect-[4/5] w-full" />
        )}

        <div className={`px-5 pb-6 ${post.type === "quote" ? "quote-card pt-12" : post.type === "photo" || post.type === "video" ? "pt-4" : "pt-12"}`}>
          {post.type === "quote" ? (
            <>
              <blockquote className="font-display text-2xl leading-snug text-ink">“{post.caption}”</blockquote>
              {post.quoteAuthor && <p className="mt-3 text-sm text-ash">— {post.quoteAuthor}</p>}
            </>
          ) : (
            post.caption && <p className="whitespace-pre-line text-lg leading-relaxed text-ink">{post.caption}</p>
          )}
          <Tags tags={post.tags} onTag={onTag} />
          <div className="mt-3 flex items-center justify-between text-sm text-ash-dim">
            <span>{formatPostDate(post.postedAt)}</span>
            <span aria-label={`${post.views} views`}>👁 {formatCount(post.views)} {post.views === 1 ? "view" : "views"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
