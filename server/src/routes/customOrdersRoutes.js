// routes/customOrders.routes.js
import { Router } from "express";
import multer from "multer";
import {
  createCustomOrder,
  listCustomOrders,
  updateCustomOrder,
  verifyCustomOrderPayment,
} from "../controllers/customOrdersController.js";
import { requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

const handleReferenceImageUpload = (req, res, next) => {
  upload.single("referenceImage")(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "Image must be 5 MB or smaller" });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }

    return res
      .status(400)
      .json({ error: err.message || "Invalid file upload" });
  });
};

// Customer submits custom design + phone number + 1 image
router.post("/", handleReferenceImageUpload, createCustomOrder);

// Admin routes (ensure auth middleware runs before requireAdmin if not already global)
router.get("/", requireAdmin, listCustomOrders);
router.patch("/:id", requireAdmin, updateCustomOrder);
router.post("/:id/verify-payment", requireAdmin, verifyCustomOrderPayment);

export default router;
