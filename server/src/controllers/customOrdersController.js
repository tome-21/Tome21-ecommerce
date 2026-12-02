import {
  uploadImage,
  deleteCloudinaryImage,
} from "../services/cloudinaryService.js";
import { verifyPayment } from "../services/paymentService.js"; // adjust filename if needed
import {
  insertCustomOrder,
  findAllCustomOrders,
  findCustomOrderById,
  updateCustomOrderDetails,
  markCustomOrderPaid,
} from "../models/customOrderModel.js";

// POST /api/custom-orders
export const createCustomOrder = async (req, res) => {
  let uploadedImage;
  let databaseCreated = false;

  try {
    const { customer_name, phone_number, telegram_username, description } =
      req.body;

    if (!customer_name?.trim() || !phone_number?.trim() || !description?.trim()) {
      return res.status(400).json({
        error: "Name, phone number, and description are required",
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
      description: description.trim(),
      referenceImageUrl: uploadedImage.image_url, // <-- matches your uploadImage return key
      referencePublicId: uploadedImage.public_id,
    });

    databaseCreated = true;

    return res.status(201).json({
      message: "Custom order request submitted successfully",
      data: customOrder,
    });
  } catch (error) {
    // Clean up the uploaded image if the database insert failed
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
    if (!order) {
      return res.status(404).json({
        error: "Custom order not found",
      });
    }

    if (order.agreed_price == null) {
      return res.status(400).json({
        error: "Set agreed_price after calling the customer first",
      });
    }

    const verified = await verifyPayment({ method, reference, accountSuffix });

    if (verified.verifiedAmount < Number(order.agreed_price)) {
      return res.status(400).json({
        error: `Paid amount (${verified.verifiedAmount}) is less than agreed price (${order.agreed_price})`,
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