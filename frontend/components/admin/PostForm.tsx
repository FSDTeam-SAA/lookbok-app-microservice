"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, type MediaRef, type PostInput } from "@/lib/admin-api";
import { errorMessage } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { parseTags } from "@/lib/format";
import { MediaUpload } from "./MediaUpload";
import { useConfirm, useToast } from "./AdminProviders";
import type { Category, Post, PostType } from "@/lib/types";

const TYPES: { value: PostType; label: string; icon: string; help: string }[] = [
  { value: "photo", label: "Photo", icon: "▣", help: "An outfit picture" },
  { value: "video", label: "Video", icon: "▶", help: "A short clip (plays muted on loop)" },
  { value: "text", label: "Text", icon: "¶", help: "Just words" },
  { value: "quote", label: "Quote", icon: "❝", help: "A quote in big letters" },
];

function toDateInput(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-10" → ISO at local noon (so time zones never shift the day). */
function fromDateInput(v: string) {
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12).toISOString();
}

export function PostForm({ post }: { post?: Post }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<PostType>(post?.type ?? "photo");
  const [caption, setCaption] = useState(post?.caption ?? "");
  const [quoteAuthor, setQuoteAuthor] = useState(post?.quoteAuthor ?? "");
  const [category, setCategory] = useState<string>(post?.category ?? "");
  const [tagText, setTagText] = useState(post?.tags.map((t) => `#${t}`).join(" ") ?? "");
  const [date, setDate] = useState(toDateInput(post?.postedAt));
  const [media, setMedia] = useState<MediaRef | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  // Bring any form error into view (the button is at the bottom of a long form on phones).
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  useEffect(() => {
    adminApi.categories().then(setCategories).catch(() => {});
  }, []);

  const tags = parseTags(tagText);
  const needsMedia = type === "photo" || type === "video";
  const wantedKind = type === "video" ? "video" : "image";
  const savedMediaFits = post?.mediaUrl && post.mediaType === wantedKind;
  const newMediaFits = media && media.kind === wantedKind;
  const hasMedia = Boolean(newMediaFits || savedMediaFits);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (needsMedia && !hasMedia) return setError(`Please upload a ${type === "photo" ? "photo" : "video"} first.`);
    if ((type === "text" || type === "quote") && !caption.trim()) {
      return setError(type === "quote" ? "Please write the quote." : "Please write some text.");
    }

    const body: PostInput = {
      type,
      caption: caption.trim(),
      quoteAuthor: type === "quote" ? quoteAuthor.trim() : "",
      category: category || null,
      tags,
      postedAt: fromDateInput(date),
      ...(needsMedia && newMediaFits ? { media: { publicId: media!.publicId, kind: wantedKind } } : {}),
    };

    setSaving(true);
    try {
      if (post) {
        await adminApi.updatePost(post.id, body);
        toast("Post saved");
      } else {
        await adminApi.createPost(body);
        toast("Post published");
      }
      router.push("/admin/posts");
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!post) return;
    const ok = await confirm({
      title: "Delete this post?",
      message: "It will disappear from your lookbook. This can't be undone.",
      confirmLabel: "Delete post",
      busyLabel: "Deleting…",
      action: () => adminApi.deletePost(post.id),
    });
    if (!ok) return;
    toast("Post deleted");
    router.push("/admin/posts");
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {/* type */}
      <fieldset>
        <legend className="adm-label">What kind of post?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TYPES.map((t) => (
            <label
              key={t.value}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-3 text-center transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blood-400 ${
                type === t.value ? "border-blood-400 bg-blood-800 text-white" : "border-[#4a1a1d] bg-[#160909] text-ash hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name="type"
                value={t.value}
                checked={type === t.value}
                onChange={() => setType(t.value)}
                className="sr-only"
              />
              <span aria-hidden="true" className="text-2xl">
                {t.icon}
              </span>
              <span className="font-bold">{t.label}</span>
              <span className="text-xs">{t.help}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* media */}
      {needsMedia && (
        <MediaUpload
          key={type /* reset when switching photo ↔ video */}
          label={type === "photo" ? "Photo" : "Video"}
          purpose="post"
          kinds={[wantedKind]}
          currentUrl={savedMediaFits ? post?.mediaUrl : undefined}
          currentKind={savedMediaFits ? wantedKind : undefined}
          onChange={(ref) => setMedia(ref)}
          onBusyChange={setUploading}
          hint={type === "photo" ? "JPG, PNG, WEBP or HEIC, up to 10 MB." : "MP4 or MOV, up to 50 MB. Short clips (~6 s) work best."}
        />
      )}

      {/* caption */}
      <div>
        <label htmlFor="caption" className="adm-label">
          {type === "quote" ? "The quote" : type === "text" ? "Text" : "Caption (optional)"}
        </label>
        <textarea
          id="caption"
          rows={type === "text" ? 5 : 3}
          maxLength={2000}
          className="adm-input"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder={type === "quote" ? "it is always november somewhere." : "black lace, silver clips"}
        />
      </div>

      {type === "quote" && (
        <div>
          <label htmlFor="author" className="adm-label">
            Who said it? (optional)
          </label>
          <input id="author" maxLength={120} className="adm-input" value={quoteAuthor} onChange={(e) => setQuoteAuthor(e.target.value)} placeholder="note to self" />
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="adm-label">
            Bubble
          </label>
          <select id="category" className="adm-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">No bubble (shows under &ldquo;all&rdquo; only)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="date" className="adm-label">
            Date shown on the post
          </label>
          <input id="date" type="date" required className="adm-input" value={date} onChange={(e) => setDate(e.target.value || toDateInput())} />
        </div>
      </div>

      <div>
        <label htmlFor="tags" className="adm-label">
          Hashtags
        </label>
        <input id="tags" className="adm-input" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="#y2k #outfit #lace" />
        <p className="adm-hint">Separate with spaces or commas. Visitors can tap a hashtag to see every post with it.</p>
        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {tags.map((t) => (
              <span key={t} className="rounded-full border border-blood-600 px-2.5 py-0.5 text-sm font-bold text-blood-400">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p ref={errorRef} key={error} role="alert" className="shake rounded-lg border border-blood-500 bg-blood-850 px-3 py-2 text-[15px] text-white">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-[#3a1215] pt-5">
        <button type="submit" className="adm-btn adm-btn-primary" disabled={saving || uploading}>
          {(saving || uploading) && <Spinner />}
          {uploading ? "Wait for upload…" : saving ? (post ? "Saving…" : "Publishing…") : post ? "Save changes" : "Publish post"}
        </button>
        <button type="button" className="adm-btn" onClick={() => router.push("/admin/posts")} disabled={saving}>
          Cancel
        </button>
        {post && (
          <button type="button" className="adm-btn adm-btn-danger ml-auto" onClick={remove} disabled={saving}>
            Delete post
          </button>
        )}
      </div>
    </form>
  );
}
