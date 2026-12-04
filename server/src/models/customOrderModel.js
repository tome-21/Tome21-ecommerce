import { query } from "../config/db.js";

export async function insertCustomOrder({
  userId,
  customerName,
  phoneNumber,
  telegramUsername,
  description,
  referenceImageUrl,
  referencePublicId,
}) {
  const { rows } = await query(
    `INSERT INTO custom_orders (
       user_id, customer_name, phone_number, telegram_username,
       description, reference_image_url, reference_public_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      userId,
      customerName,
      phoneNumber,
      telegramUsername,
      description,
      referenceImageUrl,
      referencePublicId,
    ],
  );
  return rows[0];
}

export async function findAllCustomOrders(status = null) {
  if (status) {
    const { rows } = await query(
      `SELECT * FROM custom_orders
       WHERE status = $1
       ORDER BY created_at DESC`,
      [status],
    );
    return rows;
  }

  const { rows } = await query(
    `SELECT * FROM custom_orders
     ORDER BY created_at DESC`,
  );
  return rows;
}

export async function findCustomOrderById(id) {
  const { rows } = await query(`SELECT * FROM custom_orders WHERE id = $1`, [
    id,
  ]);
  return rows[0] || null;
}

export async function findCustomOrderByUserId(userId) {
  const { rows } = await query(`SELECT * FROM custom_orders WHERE user_id = $1`, [
    userId,
  ]);
  return rows;
}

export async function updateCustomOrderDetails(
  id,
  { status, agreedPrice, adminNotes },
) {
  const { rows } = await query(
    `UPDATE custom_orders
     SET status = COALESCE($1, status),
         agreed_price = COALESCE($2, agreed_price),
         admin_notes = COALESCE($3, admin_notes),
         updated_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [status ?? null, agreedPrice ?? null, adminNotes ?? null, id],
  );
  return rows[0] || null;
}

export async function markCustomOrderPaid(
  id,
  { paymentMethod, paymentReference, verifiedAmount },
) {
  const { rows } = await query(
    `UPDATE custom_orders
     SET payment_method = $1,
         payment_reference = $2,
         verified_amount = $3,
         payment_status = 'paid',
         status = 'confirmed_paid',
         updated_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [paymentMethod, paymentReference, verifiedAmount, id],
  );
  return rows[0] || null;
}
