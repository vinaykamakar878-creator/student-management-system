import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/userModel.js";

export async function listUsers(request, response) {
  try {
    const users = await User.find({})
      .select("_id email role createdAt lastLoginAt")
      .sort({ createdAt: -1 })
      .lean();
    return response.json(
      users.map((user) => ({
        id: user._id.toString(),
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      })),
    );
  } catch (error) {
    console.error("User listing failed:", error);
    return response.status(500).json({ message: "Unable to retrieve users." });
  }
}

export async function resetUserPassword(request, response) {
  const { id } = request.params;
  const { password } = request.body || {};

  if (!mongoose.isObjectIdOrHexString(id)) {
    return response.status(400).json({ message: "Invalid user ID." });
  }
  if (
    typeof password !== "string" ||
    Buffer.byteLength(password, "utf8") < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return response.status(400).json({ message: "Password must be between 8 and 72 bytes." });
  }

  try {
    const user = await User.findById(id);
    if (!user) {
      return response.status(404).json({ message: "User not found." });
    }

    user.password = await bcrypt.hash(password, 12);
    user.authVersion += 1;
    await user.save();
    return response.json({ message: "Password reset successfully. Existing sessions were signed out." });
  } catch (error) {
    console.error("User password reset failed:", error);
    return response.status(500).json({ message: "Unable to reset user password." });
  }
}
