"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { PostForm } from "@/components/admin/PostForm";
import type { Post } from "@/lib/types";

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi.post(id).then(setPost).catch((e) => setError(e.message));
  }, [id]);

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/admin/posts" className="text-sm text-ash hover:text-ink">
        ← All posts
      </Link>
      <h1 className="glow-title text-2xl">edit post</h1>
      {error && <p className="text-[#ff8a8e]">{error}</p>}
      {!post && !error && <p className="text-ash">Loading…</p>}
      {post && <PostForm key={post.id} post={post} />}
    </div>
  );
}
