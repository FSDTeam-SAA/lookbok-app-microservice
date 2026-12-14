/* eslint-disable @next/next/no-img-element -- Cloudinary URLs, plain <img> by design */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusTrap, useScrollLock } from "@/components/ui/motion";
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
  const panelRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useFocusTrap(panelRef);
  useScrollLock();

  // Play the exit animation, then unmount.
  const requestClose = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 190);
  }, [onClose]);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && requestClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [requestClose]);

  const hasMedia = (post.type === "photo" || post.type === "video") && post.mediaUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Post"
      className={`modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-6 ${closing ? "is-closing" : ""}`}
      onClick={requestClose}
    >
      <div
        ref={panelRef}
        className="sheet-panel card relative max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-b-none shadow-[0_30px_80px_#000e,0_0_0_1px_#5a1a1e] sm:rounded-b-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={requestClose}
          aria-label="Close"
          className="winbtn winbtn-close absolute right-3 top-3 z-10 transition-transform hover:scale-110 active:scale-95"
        >
          ×
        </button>

        {hasMedia && post.type === "photo" && (
          <div className={loaded ? "bg-blood-950" : "skeleton min-h-[45dvh]"}>
            <img
              src={imageUrl(post.mediaUrl!, 1200)}
              alt={post.caption || "outfit photo"}
              ref={(img) => {
                if (img?.complete && img.naturalWidth) setLoaded(true);
              }}
              onLoad={() => setLoaded(true)}
              className={`img-fade max-h-[70dvh] w-full object-contain ${loaded ? "is-loaded" : ""}`}
            />
          </div>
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
