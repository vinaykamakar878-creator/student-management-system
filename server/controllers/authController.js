import bcrypt from "bcryptjs";
import User from "../models/userModel.js";
import { issueToken } from "../services/authService.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidPassword(password) {
  return (
    typeof password === "string" &&
    Buffer.byteLength(password, "utf8") >= 8 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    lastLoginAt: user.lastLoginAt,
  };
}

export async function register(request, response) {
  const { email, password } = request.body || {};
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!emailPattern.test(normalizedEmail)) {
    return response.status(400).json({ message: "Enter a valid email address." });
  }
  if (!isValidPassword(password)) {
    return response.status(400).json({ message: "Password must be between 8 and 72 bytes." });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ email: normalizedEmail, password: hashedPassword });
    return response.status(201).json({
      token: issueToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: "An account with this email already exists." });
    }
    if (error instanceof Error && error.name === "ValidationError") {
      return response.status(400).json({ message: error.message });
    }
    console.error("User registration failed:", error);
    return response.status(500).json({ message: "Unable to create account." });
  }
}

export async function login(request, response) {
  const { email, password } = request.body || {};
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!emailPattern.test(normalizedEmail) || typeof password !== "string") {
    return response.status(400).json({ message: "Email and password are required." });
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    return response.status(400).json({ message: "Password cannot exceed 72 bytes." });
  }

  try {
    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return response.status(401).json({ message: "Email or password is incorrect." });
    }

    user.lastLoginAt = new Date();
    await user.save();
    return response.json({
      token: issueToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("User login failed:", error);
    return response.status(500).json({ message: "Unable to log in." });
  }
}

export async function changePassword(request, response) {
  const { currentPassword, newPassword } = request.body || {};
  if (
    typeof currentPassword !== "string" ||
    Buffer.byteLength(currentPassword, "utf8") > 72 ||
    !isValidPassword(newPassword)
  ) {
    return response.status(400).json({
      message: "Enter your current password and a new password of 8 to 72 bytes.",
    });
  }
  if (currentPassword === newPassword) {
    return response.status(400).json({
      message: "Your new password must be different from your current password.",
    });
  }

  try {
    const user = await User.findById(request.user.id).select("+password");
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return response.status(401).json({ message: "Current password is incorrect." });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.authVersion += 1;
    await user.save();
    return response.json({
      token: issueToken(user),
      user: publicUser(user),
      message: "Password changed. Other active sessions have been signed out.",
    });
  } catch (error) {
    console.error("Password change failed:", error);
    return response.status(500).json({ message: "Unable to change password." });
  }
}

export function getCurrentUser(request, response) {
  return response.json({
    user: {
      id: request.user.id,
      email: request.user.email,
      role: request.user.role,
    },
  });
}
