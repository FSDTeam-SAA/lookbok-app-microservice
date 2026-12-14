import type { RequestHandler } from "express";
import { Admin } from "../models/Admin";
import { SESSION_COOKIE, clearSessionCookie, verifySession } from "../utils/auth";

declare module "express-serve-static-core" {
  interface Request {
    adminId?: string;
  }
}

/** Protects every write route. Rejects missing / invalid / revoked sessions. */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const payload = typeof token === "string" ? verifySession(token) : null;
  if (!payload) {
    res.status(401).json({ error: "Please log in" });
    return;
  }
  const admin = await Admin.findById(payload.sub).select("tokenVersion").lean();
  if (!admin || admin.tokenVersion !== payload.v) {
    clearSessionCookie(res);
    res.status(401).json({ error: "Session expired, please log in again" });
    return;
  }
  req.adminId = String(admin._id);
  next();
};
