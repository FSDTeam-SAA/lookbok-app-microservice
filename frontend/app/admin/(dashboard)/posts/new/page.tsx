"use client";

import { PostForm } from "@/components/admin/PostForm";

export default function NewPostPage() {
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="glow-title text-2xl">new post</h1>
      <PostForm />
    </div>
  );
}
