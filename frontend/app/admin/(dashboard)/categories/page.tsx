"use client";

import { useEffect, useState } from "react";
import { adminApi, type CategoryInput } from "@/lib/admin-api";
import { Bubble } from "@/components/public/HighlightBubbles";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { useConfirm, useToast } from "@/components/admin/AdminProviders";
import { ErrorPanel } from "@/components/admin/ErrorPanel";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { errorMessage } from "@/lib/api";
import type { Category } from "@/lib/types";

const ICONS = ["☾", "❦", "✧", "❄", "✦", "†", "♡", "☆", "✿", "❀", "♛", "☁", "✂", "♪", "❖", "✝"];
const PALETTES = [
  { label: "Red", from: "#b8292f", to: "#3a0e11" },
  { label: "Wine", from: "#7a1a1f", to: "#1f0608" },
  { label: "Chrome", from: "#8a8485", to: "#1d1a1b" },
  { label: "Black", from: "#3a3536", to: "#050202" },
  { label: "Rose", from: "#c2566b", to: "#3a0e1a" },
];

interface EditorProps {
  initial?: Category;
  onSaved: (c: Category) => void;
  onCancel: () => void;
}

function CategoryEditor({ initial, onSaved, onCancel }: EditorProps) {
  const toast = useToast();
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "✧");
  const [from, setFrom] = useState(initial?.gradientFrom ?? PALETTES[0].from);
  const [to, setTo] = useState(initial?.gradientTo ?? PALETTES[0].to);
  // undefined = unchanged, null = removed, object = new upload
  const [cover, setCover] = useState<{ publicId: string } | null | undefined>(undefined);
  const [coverPreview, setCoverPreview] = useState<string | undefined>(initial?.coverImageUrl);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Give the bubble a name.");
    setSaving(true);
    setError(null);
    const body: CategoryInput = { name: name.trim(), icon, gradientFrom: from, gradientTo: to, ...(cover !== undefined ? { cover } : {}) };
    try {
      const saved = initial ? await adminApi.updateCategory(initial.id, body) : await adminApi.createCategory(body);
      toast(initial ? "Bubble saved" : "Bubble added");
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="fade-in adm-panel space-y-5 p-4" noValidate>
      <div className="flex items-start gap-5">
        <div inert className="pt-1">
          <Bubble label={name || "name"} icon={icon} from={from} to={to} cover={coverPreview} active={false} onClick={() => {}} />
          <p className="adm-hint text-center">preview</p>
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor="cat-name" className="adm-label">
            Name
          </label>
          <input id="cat-name" className="adm-input" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="outfits" />
        </div>
      </div>

      <MediaUpload
        label="Cover photo (optional)"
        purpose="cover"
        kinds={["image"]}
        shape="circle"
        currentUrl={initial?.coverImageUrl}
        currentKind={initial?.coverImageUrl ? "image" : undefined}
        allowRemove
        onBusyChange={setUploading}
        onChange={(ref, preview) => {
          setCover(ref ? { publicId: ref.publicId } : null);
          setCoverPreview(preview ?? undefined);
        }}
        hint="Shown inside the bubble, like Instagram highlights. Without one, the icon and colour below are used."
      />

      <fieldset>
        <legend className="adm-label">Icon (used when there&rsquo;s no cover photo)</legend>
        <div className="flex flex-wrap gap-1.5">
          {ICONS.map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={icon === i}
              onClick={() => setIcon(i)}
              className={`bubble-icon grid size-11 place-items-center rounded-lg border text-xl transition-colors ${icon === i ? "border-blood-400 bg-blood-800" : "border-[#4a1a1d] bg-[#160909] hover:border-blood-600"}`}
            >
              {`${i}︎`}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="adm-label">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {PALETTES.map((p) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={from === p.from && to === p.to}
              onClick={() => {
                setFrom(p.from);
                setTo(p.to);
              }}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${
                from === p.from && to === p.to ? "border-blood-400" : "border-[#4a1a1d]"
              }`}
            >
              <span className="size-5 rounded-full" style={{ background: `linear-gradient(160deg, ${p.from}, ${p.to})` }} />
              {p.label}
            </button>
          ))}
        </div>
      </fieldset>

      {error && (
        <p key={error} role="alert" className="shake rounded-lg border border-blood-500 bg-blood-850 px-3 py-2 text-[15px] text-white">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="adm-btn adm-btn-primary" disabled={saving || uploading}>
          {(saving || uploading) && <Spinner />}
          {uploading ? "Wait for upload…" : saving ? "Saving…" : initial ? "Save bubble" : "Add bubble"}
        </button>
        <button type="button" className="adm-btn" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function CategoriesPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [cats, setCats] = useState<Category[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    adminApi
      .categories()
      .then((c) => {
        setCats(c);
        setError(null);
      })
      .catch((e) => setError(errorMessage(e)));
    adminApi.categoryCounts().then(setCounts).catch(() => {});
  }, [attempt]);

  const move = async (index: number, dir: -1 | 1) => {
    if (!cats) return;
    const next = [...cats];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setCats(next);
    setMoving(true);
    try {
      setCats(await adminApi.reorderCategories(next.map((c) => c.id)));
      toast("Order saved", "ok", { id: "reorder", duration: 1800 });
    } catch (e) {
      toast(errorMessage(e), "error");
      adminApi.categories().then(setCats).catch(() => {});
    } finally {
      setMoving(false);
    }
  };

  const remove = async (c: Category) => {
    const n = counts[c.id] ?? 0;
    const ok = await confirm({
      title: `Delete the "${c.name}" bubble?`,
      message:
        n > 0
          ? `${n} post${n === 1 ? "" : "s"} will be uncategorised. They stay on your lookbook and still show under "all".`
          : "No posts are in this bubble.",
      confirmLabel: "Delete bubble",
      busyLabel: "Deleting…",
      action: () => adminApi.deleteCategory(c.id),
    });
    if (!ok) return;
    setCats((prev) => prev?.filter((x) => x.id !== c.id) ?? prev);
    toast(n > 0 ? `Bubble deleted — ${n} post${n === 1 ? "" : "s"} moved to "all"` : "Bubble deleted");
  };

  const onSaved = (saved: Category) => {
    setCats((prev) => {
      if (!prev) return [saved];
      return prev.some((c) => c.id === saved.id) ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved];
    });
    setEditing(null);
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="glow-title text-2xl">bubbles</h1>
        {editing !== "new" && (
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing("new")}>
            ＋ Add bubble
          </button>
        )}
      </div>
      <p className="adm-hint -mt-2">
        Bubbles are the round category filters under your bio. &ldquo;all&rdquo; is always first and can&rsquo;t be changed. Use ↑ ↓ to change the order.
      </p>

      {editing === "new" && <CategoryEditor onSaved={onSaved} onCancel={() => setEditing(null)} />}
      {error && <ErrorPanel message={error} onRetry={() => setAttempt((n) => n + 1)} />}
      {!cats && !error && <SkeletonRows rows={4} />}
      {cats?.length === 0 && editing !== "new" && <p className="adm-panel p-5 text-ash">No bubbles yet — only &ldquo;all&rdquo; is shown.</p>}

      <ul className="space-y-2">
        {cats?.map((c, i) =>
          editing === c.id ? (
            <li key={c.id}>
              <CategoryEditor initial={c} onSaved={onSaved} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={c.id} className="fade-in adm-panel flex items-center gap-3 p-3 transition-colors hover:border-[#5a1a1e]" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="flex flex-col gap-1">
                <button type="button" className="adm-btn adm-btn-sm min-h-8! px-2.5!" onClick={() => move(i, -1)} disabled={moving || i === 0} aria-label={`Move ${c.name} up`}>
                  ↑
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm min-h-8! px-2.5!"
                  onClick={() => move(i, 1)}
                  disabled={moving || i === cats.length - 1}
                  aria-label={`Move ${c.name} down`}
                >
                  ↓
                </button>
              </div>
              <div inert className="scale-90">
                <Bubble label="" icon={c.icon} from={c.gradientFrom} to={c.gradientTo} cover={c.coverImageUrl} active={false} onClick={() => {}} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{c.name}</p>
                <p className="text-sm text-ash">
                  {counts[c.id] ?? 0} post{(counts[c.id] ?? 0) === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                <button type="button" className="adm-btn adm-btn-sm" onClick={() => setEditing(c.id)}>
                  Edit
                </button>
                <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => remove(c)}>
                  Delete
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
