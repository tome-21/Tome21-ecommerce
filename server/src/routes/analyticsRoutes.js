import { getAnalytics } from "../controllers/analyticsController.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";

import { Router } from "express";

const router = Router();
router.get("/", requireAuth, requireAdmin, getAnalytics);
export default router;
