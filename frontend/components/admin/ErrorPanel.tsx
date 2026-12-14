"use client";

import { useState } from "react";
import { Spinner } from "@/components/ui/Spinner";

/** Friendly load-error box with a retry button. */
export function ErrorPanel({ message, onRetry, bare = false }: { message: string; onRetry?: () => void; bare?: boolean }) {
  const [retrying, setRetrying] = useState(false);
  return (
    <div role="alert" className={`fade-in flex flex-wrap items-center gap-3 p-4 ${bare ? "" : "adm-panel border-blood-600"}`}>
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-blood-800 font-bold text-blood-300">
        !
      </span>
      <p className="min-w-0 flex-1 text-[15px]">{message}</p>
      {onRetry && (
        <button
          type="button"
          className="adm-btn adm-btn-sm"
          disabled={retrying}
          onClick={() => {
            setRetrying(true);
            onRetry();
            setTimeout(() => setRetrying(false), 1200);
          }}
        >
          {retrying && <Spinner />} Try again
        </button>
      )}
    </div>
  );
}
