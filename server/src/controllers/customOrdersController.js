import {
  uploadImage,
  deleteCloudinaryImage,
} from "../services/cloudinaryService.js";
import { verifyPayment } from "../services/paymentService.js";
import {
  insertCustomOrder,
  findAllCustomOrders,
  findCustomOrderById,
  updateCustomOrderDetails,
  markCustomOrderPaid,
  findCustomOrderByUserId,
} from "../models/customOrderModel.js";

// POST /api/custom-orders
export const createCustomOrder = async (req, res) => {
  let uploadedImage;
  let databaseCreated = false;

  try {
    const { customer_name, phone_number, telegram_username, description } =
      req.body;

    if (!customer_name?.trim() || !phone_number?.trim()) {
      return res.status(400).json({
        error: "Name and phone number are required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: "Please select a reference image",
      });
    }

    // Uploads to Cloudinary under tome21/custom-orders
    uploadedImage = await uploadImage(req.file.buffer, "custom-orders");

    const customOrder = await insertCustomOrder({
      userId: req.user?.id ?? null,
      customerName: customer_name.trim(),
      phoneNumber: phone_number.trim(),
      telegramUsername: telegram_username?.trim() || null,
      description: description.trim() || null,
      referenceImageUrl: uploadedImage.image_url,
      referencePublicId: uploadedImage.public_id,
    });

    databaseCreated = true;

    return res.status(201).json({
      message: "Custom order request submitted successfully",
      data: customOrder,
    });
  } catch (error) {
    if (uploadedImage?.public_id && !databaseCreated) {
      try {
        await deleteCloudinaryImage(uploadedImage.public_id);
      } catch (cleanupError) {
        console.error("Cloudinary cleanup failed:", cleanupError);
      }
    }

    console.error("Error creating custom order:", error);

    return res.status(500).json({
      error: "Failed to submit custom order",
    });
  }
};

// GET /api/custom-orders
export const listCustomOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const customOrders = await findAllCustomOrders(status || null);

    return res.status(200).json(customOrders);
  } catch (error) {
    console.error("Error getting custom orders:", error);

    return res.status(500).json({
      error: "Failed to get custom orders",
    });
  }
};

export const getCustomOrdersByUser = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await findCustomOrderByUserId(userId);

    return res.status(200).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "server error",
    });
  }
};
// PATCH /api/custom-orders/:id
export const updateCustomOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, agreed_price, admin_notes } = req.body;

    const updated = await updateCustomOrderDetails(id, {
      status,
      agreedPrice: agreed_price,
      adminNotes: admin_notes,
    });

    if (!updated) {
      return res.status(404).json({
        error: "Custom order not found",
      });
    }

    return res.status(200).json({
      message: "Custom order updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Error updating custom order:", error);

    return res.status(500).json({
      error: "Failed to update custom order",
    });
  }
};

// POST /api/custom-orders/:id/verify-payment
export const verifyCustomOrderPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { method, reference, accountSuffix } = req.body;

    const order = await findCustomOrderById(id);

    // 404 for both "doesn't exist" and "not yours", so IDs can't be probed
    if (!order || order.user_id !== req.user.id) {
      return res.status(404).json({ error: "Custom order not found" });
    }

    if (order.agreed_price == null) {
      return res.status(400).json({
        error:
          "This order has no quote yet. We'll call you with a price first.",
      });
    }

    if (order.payment_status === "paid") {
      return res.status(400).json({ error: "This order is already paid" });
    }

    if (["cancelled", "delivered"].includes(order.status)) {
      return res.status(400).json({ error: "This order can't be paid" });
    }
    const cleanMethod = String(method || "")
      .trim()
      .toLowerCase();

    if (!["telebirr", "cbe"].includes(cleanMethod)) {
      return res.status(400).json({ error: "Choose Telebirr or CBE" });
    }

    if (cleanMethod === "cbe" && !/^\d{8}$/.test(String(accountSuffix || ""))) {
      return res.status(400).json({
        error: "Enter the last 8 digits of the account you paid from",
      });
    }

    const verified = await verifyPayment({ method, reference, accountSuffix });

    if (verified.verifiedAmount < Number(order.agreed_price)) {
      return res.status(400).json({
        error: `Paid amount (${verified.verifiedAmount}) is less than the agreed price (${order.agreed_price})`,
      });
    }

    const updated = await markCustomOrderPaid(id, {
      paymentMethod: String(method).trim().toLowerCase(),
      paymentReference: verified.reference,
      verifiedAmount: verified.verifiedAmount,
    });

    return res.status(200).json({
      message: "Payment verified successfully",
      data: updated,
      payerName: verified.payerName,
    });
  } catch (error) {
    console.error("Error verifying custom order payment:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        error: "This payment reference has already been used",
      });
    }

    return res.status(500).json({
      error: error.message || "Failed to verify payment",
    });
  }
};
