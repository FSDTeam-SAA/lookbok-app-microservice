// Fetch client for the Express API.
// All calls are same-origin `/api/...` (Next rewrites them to Express), so the httpOnly session cookie
// is sent automatically. Adds: timeouts, retries with backoff for safe requests (the free Render tier
// sleeps and takes a while to wake up), cancellation, typed errors and a global "session expired" hook.

export type ApiErrorKind = "network" | "timeout" | "http";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public kind: ApiErrorKind = "http",
  ) {
    super(message);
    this.name = "ApiError";
  }
  /** Worth offering a "try again" button. */
  get retryable() {
    return this.kind !== "http" || this.status === 429 || this.status >= 500;
  }
}

export const isAbortError = (err: unknown) => (err as Error | null)?.name === "AbortError";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiOptions {
  method?: Method;
  body?: unknown;
  signal?: AbortSignal;
  /** Per-attempt timeout in ms. */
  timeout?: number;
  /** Extra attempts after a network error / timeout / 502-504. Defaults to 2 for GET, 0 otherwise. */
  retries?: number;
  /** Don't fire the global 401 handler (login, session checks). */
  skipAuthRedirect?: boolean;
}

const DEFAULT_TIMEOUT = 20_000;
const RETRY_STATUS = new Set([502, 503, 504]);

// ---------- global 401 hook (the admin dashboard registers one) ----------
let unauthorizedHandler: (() => void) | null = null;
export function onUnauthorized(handler: (() => void) | null) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });

function friendlyHttpMessage(status: number, res: Response): string {
  if (status === 429) {
    const after = Number(res.headers.get("retry-after"));
    const mins = after > 0 ? Math.ceil(after / 60) : 0;
    return mins ? `Too many attempts. Please wait ${mins} minute${mins === 1 ? "" : "s"} and try again.` : "Too many requests. Please slow down and try again.";
  }
  if (status === 401) return "Your session has ended. Please log in again.";
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "That item no longer exists.";
  if (status === 413) return "That's too large to send.";
  if (status >= 500) return "The server is waking up or having trouble. Please try again in a moment.";
  return `Something went wrong (${status}). Please try again.`;
}

async function attempt<T>(path: string, o: ApiOptions): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, o.timeout ?? DEFAULT_TIMEOUT);
  const forwardAbort = () => controller.abort();
  o.signal?.addEventListener("abort", forwardAbort, { once: true });

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: o.method ?? "GET",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        ...(o.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (err) {
    if (o.signal?.aborted) throw err; // the caller cancelled
    if (timedOut || isAbortError(err)) throw new ApiError(0, "The server is taking too long to answer. Please try again.", "timeout");
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    throw new ApiError(0, offline ? "You're offline. Check your connection and try again." : "Can't reach the server. Please try again.", "network");
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener("abort", forwardAbort);
  }

  const text = await res.text().catch(() => "");
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const serverMsg = (data as { error?: unknown } | null)?.error;
    const message = typeof serverMsg === "string" && serverMsg && res.status < 500 ? serverMsg : friendlyHttpMessage(res.status, res);
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const retries = options.retries ?? (method === "GET" ? 2 : 0);

  for (let i = 0; ; i++) {
    try {
      return await attempt<T>(path, options);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && !options.skipAuthRedirect) unauthorizedHandler?.();
      const canRetry = err instanceof ApiError && (err.kind !== "http" || RETRY_STATUS.has(err.status)) && i < retries;
      if (!canRetry) throw err;
      await sleep(600 * 2 ** i, options.signal); // 0.6s, 1.2s, …
    }
  }
}

export const qs = (params: Record<string, string | number | undefined | null>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : "";
};

/** A user-facing message for anything thrown by api()/uploads. */
export const errorMessage = (err: unknown) => (err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");
