/* eslint-disable @next/next/no-img-element -- local previews + Cloudinary URLs */
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { kindOfFile, uploadFile, type MediaRef, type UploadPurpose } from "@/lib/admin-api";
import { errorMessage, isAbortError } from "@/lib/api";
import { audioUrl, imageUrl, videoUrl } from "@/lib/cloudinary";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import type { MediaKind } from "@/lib/types";

const ACCEPT: Record<MediaKind, string> = {
  image: "image/jpeg,image/png,image/webp,image/gif,image/heic,image/avif,.heic",
  video: "video/mp4,video/quicktime,video/webm,.mov,.m4v",
  audio: "audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/ogg,audio/aac,.mp3,.m4a,.wav",
};
const MAX_MB: Record<MediaKind, number> = { image: 10, video: 50, audio: 15 };
const NOUN: Record<MediaKind, string> = { image: "photo", video: "video", audio: "audio file" };

interface Props {
  label: string;
  purpose: UploadPurpose;
  kinds: MediaKind[]; // accepted kinds
  currentUrl?: string; // already-saved media
  currentKind?: MediaKind;
  shape?: "square" | "wide" | "circle";
  /** Called with the uploaded ref (or null when the user clears the field). */
  onChange: (ref: MediaRef | null, previewUrl: string | null) => void;
  onBusyChange?: (busy: boolean) => void;
  allowRemove?: boolean;
  hint?: string;
  /** Show an "uploaded" toast (off when the parent saves + toasts right away). */
  announce?: boolean;
}

export function MediaUpload({
  label,
  purpose,
  kinds,
  currentUrl,
  currentKind,
  shape = "wide",
  onChange,
  onBusyChange,
  allowRemove = false,
  hint,
  announce = true,
}: Props) {
  const id = useId();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [preview, setPreview] = useState<{ url: string; kind: MediaKind; local: boolean } | null>(
    currentUrl && currentKind ? { url: currentUrl, kind: currentKind, local: false } : null,
  );
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uploading = progress !== null;
  const noun = kinds.map((k) => NOUN[k]).join(" or ");

  // Free local object URLs.
  useEffect(() => {
    return () => {
      if (preview?.local) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  // Cancel an in-flight upload if the form goes away.
  useEffect(() => () => abortRef.current?.abort(), []);

  const restore = () => setPreview(currentUrl && currentKind ? { url: currentUrl, kind: currentKind, local: false } : null);

  const pick = async (file: File | undefined) => {
    if (!file || uploading) return;
    setError(null);
    const kind = kindOfFile(file);
    if (!kind || !kinds.includes(kind)) {
      setError(`That isn't a ${noun}. Please choose a ${noun}.`);
      return;
    }
    if (file.size > MAX_MB[kind] * 1024 * 1024) {
      setError(`That ${NOUN[kind]} is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is ${MAX_MB[kind]} MB.`);
      return;
    }
    const localUrl = URL.createObjectURL(file);
    setPreview({ url: localUrl, kind, local: true });
    setProgress(0);
    onBusyChange?.(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const ref = await uploadFile(file, purpose, kind, setProgress, ctrl.signal);
      onChange(ref, localUrl);
      if (announce) toast(`${NOUN[kind][0].toUpperCase()}${NOUN[kind].slice(1)} uploaded`);
    } catch (err) {
      restore();
      onChange(null, null);
      if (isAbortError(err)) toast("Upload cancelled", "info");
      else setError(errorMessage(err));
    } finally {
      abortRef.current = null;
      setProgress(null);
      onBusyChange?.(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = () => {
    setPreview(null);
    setError(null);
    onChange(null, null);
  };

  const frame =
    shape === "circle" ? "size-28 rounded-full" : shape === "square" ? "size-32 rounded-2xl" : "w-full max-w-sm rounded-xl min-h-40";

  const src = preview
    ? preview.local
      ? preview.url
      : preview.kind === "image"
        ? imageUrl(preview.url, 600)
        : preview.kind === "video"
          ? videoUrl(preview.url, 600)
          : audioUrl(preview.url)
    : "";

  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      if (!uploading) setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      pick(e.dataTransfer.files?.[0]);
    },
  };

  return (
    <div>
      <span className="adm-label" id={`${id}-label`}>
        {label}
      </span>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={kinds.map((k) => ACCEPT[k]).join(",")}
        className="sr-only"
        aria-labelledby={`${id}-label`}
        onChange={(e) => pick(e.target.files?.[0])}
        disabled={uploading}
      />

      {!preview ? (
        // Empty: a big drop zone (tap to browse on phones)
        <label
          htmlFor={id}
          {...dropProps}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
            dragging ? "border-blood-400 bg-blood-850" : "border-[#4a1a1d] bg-[#120808] hover:border-blood-600 hover:bg-[#1a0a0b]"
          } ${shape === "wide" ? "w-full max-w-sm" : "w-full max-w-xs"}`}
        >
          <span aria-hidden="true" className={`text-3xl transition-transform ${dragging ? "scale-125" : ""}`}>
            {kinds[0] === "audio" ? "♪" : kinds[0] === "video" ? "▶" : "▣"}
          </span>
          <span className="font-semibold">{dragging ? "Drop it here" : `Choose a ${noun}`}</span>
          <span className="text-sm text-ash">or drag &amp; drop</span>
        </label>
      ) : (
        <div className="flex flex-wrap items-start gap-4" {...dropProps}>
          {preview.kind !== "audio" && (
            <div className={`fade-in relative overflow-hidden border bg-[#160909] ${dragging ? "border-blood-400" : "border-[#4a1a1d]"} ${frame}`}>
              {preview.kind === "image" ? (
                <img src={src} alt="Preview" className={`size-full ${shape === "wide" ? "max-h-80 object-contain" : "object-cover"}`} />
              ) : (
                <video src={src} className="max-h-80 w-full object-contain" muted loop autoPlay playsInline controls={!uploading} />
              )}
              {uploading && (
                <div className="absolute inset-0 grid place-items-center bg-black/65 text-sm font-bold">
                  <span className="flex flex-col items-center gap-2">
                    <Spinner className="size-6" />
                    {progress}%
                  </span>
                </div>
              )}
            </div>
          )}
          {preview.kind === "audio" && (
            <div className="fade-in w-full max-w-sm">
              <audio src={src} controls className="w-full" />
            </div>
          )}
          <div className="flex flex-col gap-2">
            {uploading ? (
              <button type="button" className="adm-btn adm-btn-sm" onClick={() => abortRef.current?.abort()}>
                Cancel upload
              </button>
            ) : (
              <label htmlFor={id} className="adm-btn cursor-pointer">
                Replace…
              </label>
            )}
            {allowRemove && !uploading && (
              <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={remove}>
                Remove
              </button>
            )}
          </div>
        </div>
      )}

      {uploading && (
        <div className="mt-3 w-full max-w-sm" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
          <div className="mb-1 flex justify-between text-xs font-semibold text-ash">
            <span>Uploading…</span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#2a0d0f]">
            <div className="h-full rounded-full bg-gradient-to-r from-blood-600 to-blood-300 shadow-[0_0_10px_#e0454a] transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
      {error && (
        <p key={error} role="alert" className="shake mt-2 text-[15px] font-semibold text-[#ff8a8e]">
          {error}
        </p>
      )}
      {hint && !error && <p className="adm-hint">{hint}</p>}
    </div>
  );
}
