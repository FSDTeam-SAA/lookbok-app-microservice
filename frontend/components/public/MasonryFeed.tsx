"use client";

import { useMemo, useSyncExternalStore } from "react";
import { PostCard, aspectOf } from "./PostCard";
import { Reveal } from "@/components/ui/motion";
import type { Post } from "@/lib/types";

const QUERY = "(min-width: 760px)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** 2 columns on mobile, 3 on desktop. */
function useColumnCount() {
  return useSyncExternalStore(
    subscribe,
    () => (window.matchMedia(QUERY).matches ? 3 : 2),
    () => 2,
  );
}

/** Rough height (in column widths) so we can always add to the shortest column. */
function estimateHeight(p: Post): number {
  const textLines = Math.ceil((p.caption?.length || 0) / 22);
  const meta = 0.18 + (p.tags.length ? 0.12 * Math.ceil(p.tags.length / 3) : 0);
  if (p.type === "photo" || p.type === "video") return aspectOf(p) + 0.12 + textLines * 0.1 + meta;
  if (p.type === "quote") return 0.25 + textLines * 0.14 + meta;
  return 0.15 + textLines * 0.11 + meta;
}

interface Props {
  posts: Post[];
  onOpen: (post: Post) => void;
  onTag: (tag: string) => void;
}

/**
 * JS masonry: posts are placed greedily into the shortest column, in order.
 * Appending more posts never moves the ones already placed (unlike CSS columns).
 */
export function MasonryFeed({ posts, onOpen, onTag }: Props) {
  const count = useColumnCount();
  const columns = useMemo(() => {
    const cols: Post[][] = Array.from({ length: count }, () => []);
    const heights = new Array(count).fill(0);
    for (const p of posts) {
      let min = 0;
      for (let i = 1; i < count; i++) if (heights[i] < heights[min] - 0.05) min = i;
      cols[min].push(p);
      heights[min] += estimateHeight(p);
    }
    return cols;
  }, [posts, count]);

  return (
    <div className="flex items-start gap-3 sm:gap-4">
      {columns.map((col, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col gap-3 sm:gap-4">
          {col.map((p) => (
            // stagger across columns so a row ripples in left → right
            <Reveal key={p.id} delay={i * 90}>
              <PostCard post={p} onOpen={onOpen} onTag={onTag} />
            </Reveal>
          ))}
        </div>
      ))}
    </div>
  );
}

export function FeedSkeleton() {
  const heights = [[260, 150], [200, 280], [240, 180]];
  return (
    <div className="fade-in flex gap-3 sm:gap-4" aria-hidden="true">
      {heights.map((col, i) => (
        <div key={i} className={`flex flex-1 flex-col gap-3 sm:gap-4 ${i === 2 ? "hidden min-[760px]:flex" : ""}`}>
          {col.map((h, j) => (
            <div key={j} className="skeleton rounded-2xl" style={{ height: h }} />
          ))}
        </div>
      ))}
    </div>
  );
}
