"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/api";
import { Spinner } from "./Spinner";
import { useToast } from "./Toast";
import { useFocusTrap, useScrollLock } from "./motion";

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  /** Label while `action` runs, e.g. "Deleting…". */
  busyLabel?: string;
  tone?: "danger" | "default";
  /** Runs inside the dialog (with a spinner). If it throws, the error is toasted and confirm resolves false. */
  action?: () => Promise<unknown>;
}

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmContext);

interface Pending extends ConfirmOptions {
  resolve: (v: boolean) => void;
}

function Dialog({ state, onDone }: { state: Pending; onDone: (v: boolean) => void }) {
  const toast = useToast();
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const danger = (state.tone ?? "danger") === "danger";

  useFocusTrap(panelRef);
  useScrollLock();

  const finish = useCallback(
    (v: boolean) => {
      setClosing(true);
      setTimeout(() => onDone(v), 170);
    },
    [onDone],
  );

  const accept = async () => {
    if (!state.action) return finish(true);
    setBusy(true);
    try {
      await state.action();
      finish(true);
    } catch (err) {
      toast(errorMessage(err), "error");
      setBusy(false);
      finish(false);
    }
  };

  useEffect(() => {
    (danger ? cancelRef : confirmRef).current?.focus();
  }, [danger]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) finish(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, finish]);

  return (
    <div className={`modal-backdrop fixed inset-0 z-[70] grid place-items-center bg-black/75 p-4 backdrop-blur-sm ${closing ? "is-closing" : ""}`} onClick={() => !busy && finish(false)}>
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={state.message ? "confirm-message" : undefined}
        className="modal-panel adm-panel w-full max-w-sm p-5 shadow-[0_24px_60px_#000c,0_0_0_1px_#5a1a1e]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`grid size-10 shrink-0 place-items-center rounded-full text-lg font-bold ${danger ? "bg-blood-800 text-blood-300" : "bg-[#2a2526] text-chrome"}`}
          >
            {danger ? "!" : "?"}
          </span>
          <div className="min-w-0">
            <h2 id="confirm-title" className="text-lg leading-snug font-bold">
              {state.title}
            </h2>
            {state.message && (
              <p id="confirm-message" className="mt-1.5 text-[15px] text-ash">
                {state.message}
              </p>
            )}
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button ref={cancelRef} type="button" className="adm-btn" onClick={() => finish(false)} disabled={busy}>
            Cancel
          </button>
          <button ref={confirmRef} type="button" className="adm-btn adm-btn-primary" onClick={accept} disabled={busy}>
            {busy && <Spinner />}
            {busy ? (state.busyLabel ?? "Working…") : (state.confirmLabel ?? "Delete")}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Pending | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const done = useCallback(
    (v: boolean) => {
      state?.resolve(v);
      setState(null);
    },
    [state],
  );

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && <Dialog state={state} onDone={done} />}
    </ConfirmContext.Provider>
  );
}
