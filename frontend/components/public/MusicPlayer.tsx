"use client";

import { useEffect, useRef, useState } from "react";
import { audioUrl } from "@/lib/cloudinary";
import { useSite } from "./SiteProvider";

const MUTE_KEY = "lb:music-muted";

/**
 * Site-wide background music. Browsers block autoplay with sound, so playback
 * starts on the visitor's first interaction (tap / click / key) unless they
 * previously muted it. The toggle is always visible.
 */
export function MusicPlayer() {
  const { site } = useSite();
  const src = site?.profile.musicEnabled && site.profile.musicUrl ? audioUrl(site.profile.musicUrl) : null;
  const audioRef = useRef<HTMLAudioElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!src || !audio) return;
    audio.volume = 0.5;

    let mutedByUser = false;
    try {
      mutedByUser = localStorage.getItem(MUTE_KEY) === "1";
    } catch {}
    if (mutedByUser) return;

    const start = (e: Event) => {
      // A tap on the toggle itself is handled by the toggle.
      if (buttonRef.current && e.target instanceof Node && buttonRef.current.contains(e.target)) return;
      audio.play().catch(() => {});
      remove();
    };
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    const remove = () => events.forEach((ev) => window.removeEventListener(ev, start));
    events.forEach((ev) => window.addEventListener(ev, start, { passive: true }));
    return remove;
  }, [src]);

  if (!src) return null;

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().catch(() => {});
      try {
        localStorage.removeItem(MUTE_KEY);
      } catch {}
    } else {
      audio.pause();
      try {
        localStorage.setItem(MUTE_KEY, "1");
      } catch {}
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={src}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? "Mute music" : "Play music"}
        title={playing ? "mute music" : "play music"}
        className="bubble fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[55] size-14"
      >
        <span className="bubble-inner text-xl" style={{ "--b1": "#c0353b", "--b2": "#3a0e11" } as React.CSSProperties}>
          {playing ? (
            <span className="flex h-5 items-end gap-[3px]" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-[3px] animate-pulse rounded-sm bg-ink"
                  style={{ height: `${[60, 100, 75][i]}%`, animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </span>
          ) : (
            <span aria-hidden="true">♪</span>
          )}
        </span>
      </button>
    </>
  );
}
