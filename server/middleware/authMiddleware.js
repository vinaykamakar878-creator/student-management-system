import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import { getJwtSecret } from "../services/authService.js";

export async function requireAuth(request, response, next) {
  const authorization = request.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return response.status(401).json({ message: "Authentication is required." });
  }

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
      return response.status(401).json({ message: "Your session is invalid or has expired." });
    }
    console.error("Authentication token verification failed:", error);
    return response.status(500).json({ message: "Unable to authenticate request." });
  }

  if (!payload || typeof payload === "string" || typeof payload.sub !== "string") {
    return response.status(401).json({ message: "Your session is invalid or has expired." });
  }

  try {
    const user = await User.findById(payload.sub).select("_id email role authVersion");
    if (!user || payload.ver !== user.authVersion) {
      return response.status(401).json({ message: "Your session is invalid or has expired." });
    }
    request.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    return next();
  } catch (error) {
    console.error("Authenticated user lookup failed:", error);
    return response.status(500).json({ message: "Unable to authenticate request." });
  }
}

export function requireAdmin(request, response, next) {
  if (request.user?.role !== "admin") {
    return response.status(403).json({ message: "Administrator access is required." });
  }
  return next();
}
