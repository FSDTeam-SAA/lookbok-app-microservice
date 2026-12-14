"use client";

import { useEffect, useRef, useState } from "react";

/** Thin glowing reading-progress line at the very top of the page. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={bar} aria-hidden="true" className="scroll-progress" />;
}

/** Floating "back to top" bubble that appears after scrolling down. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 900);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button
      type="button"
      aria-label="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      className={`bubble to-top fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-[54] size-12 ${show ? "is-shown" : ""}`}
    >
      <span className="bubble-inner text-lg font-bold" style={{ "--b1": "#8a8485", "--b2": "#1d1a1b" } as React.CSSProperties}>
        ↑
      </span>
    </button>
  );
}

/** Toast when the visitor's connection drops / comes back. */
export function useOnlineToasts(toast: (text: string, tone?: "ok" | "error" | "info", o?: { id?: string; duration?: number }) => void) {
  useEffect(() => {
    const off = () => toast("You're offline. Some things may not load.", "error", { id: "net", duration: 8000 });
    const on = () => toast("Back online", "ok", { id: "net" });
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, [toast]);
}
