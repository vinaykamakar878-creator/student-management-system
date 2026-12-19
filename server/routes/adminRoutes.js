import { Router } from "express";
import { listUsers, resetUserPassword } from "../controllers/adminController.js";
import { requireAdmin, requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth, requireAdmin);
router.get("/users", listUsers);
router.patch("/users/:id/password", resetUserPassword);

export default router;
