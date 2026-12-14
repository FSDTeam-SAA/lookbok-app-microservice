/* eslint-disable @next/next/no-img-element -- local previews + Cloudinary URLs */
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { kindOfFile, uploadFile, type MediaRef, type UploadPurpose } from "@/lib/admin-api";
import { imageUrl, videoUrl } from "@/lib/cloudinary";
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
}: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ url: string; kind: MediaKind; local: boolean } | null>(
    currentUrl && currentKind ? { url: currentUrl, kind: currentKind, local: false } : null,
  );
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Free local object URLs.
  useEffect(() => {
    return () => {
      if (preview?.local) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const kind = kindOfFile(file);
    if (!kind || !kinds.includes(kind)) {
      setError(`Please choose a ${kinds.map((k) => NOUN[k]).join(" or ")}.`);
      return;
    }
    if (file.size > MAX_MB[kind] * 1024 * 1024) {
      setError(`That ${NOUN[kind]} is too big (max ${MAX_MB[kind]} MB).`);
      return;
    }
    const localUrl = URL.createObjectURL(file);
    setPreview({ url: localUrl, kind, local: true });
    setProgress(0);
    onBusyChange?.(true);
    try {
      const ref = await uploadFile(file, purpose, kind, setProgress);
      onChange(ref, localUrl);
    } catch (err) {
      setError((err as Error).message);
      setPreview(currentUrl && currentKind ? { url: currentUrl, kind: currentKind, local: false } : null);
      onChange(null, null);
    } finally {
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
    shape === "circle"
      ? "size-28 rounded-full"
      : shape === "square"
        ? "size-32 rounded-2xl"
        : "w-full max-w-sm rounded-xl min-h-40";

  const src = preview ? (preview.local ? preview.url : preview.kind === "image" ? imageUrl(preview.url, 600) : preview.kind === "video" ? videoUrl(preview.url, 600) : preview.url) : "";

  return (
    <div>
      <span className="adm-label" id={`${id}-label`}>
        {label}
      </span>
      <div className="flex flex-wrap items-start gap-4">
        {preview && preview.kind !== "audio" && (
          <div className={`relative overflow-hidden border border-[#4a1a1d] bg-[#160909] ${frame}`}>
            {preview.kind === "image" ? (
              <img src={src} alt="Preview" className={`size-full ${shape === "wide" ? "max-h-80 object-contain" : "object-cover"}`} />
            ) : (
              <video src={src} className="max-h-80 w-full object-contain" muted loop autoPlay playsInline controls />
            )}
            {progress !== null && (
              <div className="absolute inset-0 grid place-items-center bg-black/60 text-sm font-bold">Uploading {progress}%</div>
            )}
          </div>
        )}
        {preview && preview.kind === "audio" && (
          <div className="w-full max-w-sm">
            <audio src={preview.local ? preview.url : preview.url} controls className="w-full" />
            {progress !== null && <p className="adm-hint">Uploading {progress}%</p>}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={kinds.map((k) => ACCEPT[k]).join(",")}
            className="sr-only"
            aria-labelledby={`${id}-label`}
            onChange={(e) => pick(e.target.files?.[0])}
            disabled={progress !== null}
          />
          <label htmlFor={id} className={`adm-btn cursor-pointer ${progress !== null ? "pointer-events-none opacity-55" : ""}`}>
            {preview ? "Replace…" : `Choose ${kinds.map((k) => NOUN[k]).join(" / ")}…`}
          </label>
          {allowRemove && preview && progress === null && (
            <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={remove}>
              Remove
            </button>
          )}
        </div>
      </div>
      {progress !== null && (
        <div className="mt-2 h-2 w-full max-w-sm overflow-hidden rounded bg-[#2a0d0f]" aria-hidden="true">
          <div className="h-full bg-blood-400 transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[15px] font-semibold text-[#ff8a8e]">
          {error}
        </p>
      )}
      {hint && !error && <p className="adm-hint">{hint}</p>}
    </div>
  );
}
