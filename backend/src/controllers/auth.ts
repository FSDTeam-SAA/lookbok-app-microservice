import type { RequestHandler } from "express";
import bcrypt from "bcryptjs";
import { Admin } from "../models/Admin";
import { loginSchema, passwordSchema } from "../validators";
import { clearSessionCookie, setSessionCookie, signSession } from "../utils/auth";
import { HttpError } from "../utils/httpError";

// Compared against when the email is unknown, so response time doesn't reveal valid emails.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export const login: RequestHandler = async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const admin = await Admin.findOne({ email });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok) throw new HttpError(401, "Wrong email or password");
  setSessionCookie(res, signSession(String(admin._id), admin.tokenVersion));
  res.json({ email: admin.email });
};

export const logout: RequestHandler = (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
};

export const me: RequestHandler = async (req, res) => {
  const admin = await Admin.findById(req.adminId).select("email").lean();
  if (!admin) throw new HttpError(401, "Please log in");
  res.json({ email: admin.email });
};

export const changePassword: RequestHandler = async (req, res) => {
  const { currentPassword, newPassword } = passwordSchema.parse(req.body);
  const admin = await Admin.findById(req.adminId);
  if (!admin) throw new HttpError(401, "Please log in");
  if (!(await bcrypt.compare(currentPassword, admin.passwordHash))) {
    throw new HttpError(400, "Current password is wrong");
  }
  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  admin.tokenVersion += 1; // log out every other device
  await admin.save();
  setSessionCookie(res, signSession(String(admin._id), admin.tokenVersion));
  res.json({ ok: true });
};
