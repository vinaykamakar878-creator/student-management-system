import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("JWT_SECRET must be set to a random secret of at least 32 bytes.");
  }
  return secret;
}

export function issueToken(user) {
  return jwt.sign(
    { ver: user.authVersion },
    getJwtSecret(),
    { subject: user._id.toString(), expiresIn: "8h" },
  );
}

export async function bootstrapAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email && !password) {
    return;
  }
  if (!email || !password) {
    throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD to create the initial admin.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  if (Buffer.byteLength(password, "utf8") < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD must be between 8 and 72 bytes.");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    if (existingUser.role !== "admin") {
      throw new Error("ADMIN_EMAIL belongs to a non-admin account. Configure a different admin email.");
    }
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  await User.create({ email, password: hashedPassword, role: "admin" });
  console.log("Initial admin account created.");
}
