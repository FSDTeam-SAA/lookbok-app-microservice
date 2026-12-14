import jwt from "jsonwebtoken";
import type { CookieOptions, Response } from "express";
import { env, isProd } from "../config/env";

// Must match the cookie name checked in frontend/proxy.ts.
export const SESSION_COOKIE = "lb_session";

interface SessionPayload {
  sub: string;
  v: number;
}

function parseDurationMs(value: string): number {
  const m = /^(\d+)\s*([smhd])$/.exec(value.trim());
  if (!m) return 7 * 24 * 3600 * 1000;
  const n = Number(m[1]);
  return n * { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[m[2] as "s" | "m" | "h" | "d"];
}

const maxAge = parseDurationMs(env.JWT_EXPIRES_IN);

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax", // first-party: the frontend proxies /api/* to this server
  path: "/",
};

export function signSession(adminId: string, tokenVersion: number): string {
  return jwt.sign({ sub: adminId, v: tokenVersion } satisfies SessionPayload, env.JWT_SECRET, {
    expiresIn: Math.floor(maxAge / 1000),
    algorithm: "HS256",
  });
}

export function verifySession(token: string): SessionPayload | null {
  try {
    const p = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof p === "object" && typeof p.sub === "string" && typeof p.v === "number") return { sub: p.sub, v: p.v };
    return null;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
