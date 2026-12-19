import { Router } from "express";
import {
  changePassword,
  getCurrentUser,
  login,
  register,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, getCurrentUser);
router.patch("/change-password", requireAuth, changePassword);

export default router;
