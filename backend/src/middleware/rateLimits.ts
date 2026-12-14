import { rateLimit } from "express-rate-limit";

const message = (text: string) => ({ error: text });

/** 5 failed login attempts per IP per 15 minutes. */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message("Too many login attempts. Please wait 15 minutes and try again."),
});

/** Global backstop for login, in case IPs are spoofed or rotated. */
export const loginGlobalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  skipSuccessfulRequests: true,
  keyGenerator: () => "global",
  standardHeaders: false,
  legacyHeaders: false,
  message: message("Too many login attempts. Please try again later."),
});

/** Public counters (visits / views). */
export const counterLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message("Slow down"),
});

/** All admin write routes. Generous — just a guard against runaway scripts. */
export const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message("Too many requests, please slow down"),
});
