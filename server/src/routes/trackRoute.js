import { Router } from "express";
import rateLimit from "express-rate-limit";
import { trackEvent } from "../controllers/trackController.js";

const router = Router();
router.post("/", rateLimit({ windowMs: 60_000, max: 60 }), trackEvent);
export default router;
