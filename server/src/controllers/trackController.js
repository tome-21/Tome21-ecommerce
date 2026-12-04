import pool from "../config/db.js";

const TYPES = new Set(["page_view", "product_view", "add_to_cart", "begin_checkout"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// POST /api/track (public). Always answers 204 so tracking never breaks the site.
export const trackEvent = async (req, res) => {
  try {
    const { visitorId, type, path, productId } = req.body || {};

    if (!UUID_RE.test(visitorId) || !TYPES.has(type)) return res.sendStatus(204);
    if (req.user?.role === "admin") return res.sendStatus(204); // don't count yourself

    const pid = Number.isInteger(Number(productId)) ? Number(productId) : null;

    await pool.query(
      `INSERT INTO site_events (visitor_id, user_id, event_type, path, product_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [visitorId, req.user?.id ?? null, type, String(path || "").slice(0, 200), pid],
    );
  } catch (err) {
    console.error("track error:", err.message);
  }
  res.sendStatus(204);
};