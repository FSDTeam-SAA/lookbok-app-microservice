"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { PostForm } from "@/components/admin/PostForm";
import { ErrorPanel } from "@/components/admin/ErrorPanel";
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { ApiError, errorMessage } from "@/lib/api";
import type { Post } from "@/lib/types";

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    adminApi
      .post(id)
      .then((p) => {
        setPost(p);
        setError(null);
      })
      .catch((e) => setError(e instanceof ApiError && (e.status === 404 || e.status === 400) ? "This post doesn't exist any more. It may have been deleted." : errorMessage(e)));
  }, [id, attempt]);

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/admin/posts" className="text-sm text-ash hover:text-ink">
        ← All posts
      </Link>
      <h1 className="glow-title text-2xl">edit post</h1>
      {error && <ErrorPanel message={error} onRetry={() => setAttempt((n) => n + 1)} />}
      {!post && !error && (
        <div className="space-y-4">
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-56" />
          <SkeletonBlock className="h-28" />
        </div>
      )}
      {post && <PostForm key={post.id} post={post} />}
    </div>
  );
}
