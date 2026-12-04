import pool from "../config/db.js";

const TZ = "Africa/Addis_Ababa";
const PAID = "o.payment_status = 'paid' AND o.status <> 'cancelled'";

const rows = (sql, params = []) => pool.query(sql, params).then((r) => r.rows);
const num = (v) => Number(v || 0);

// GET /api/analytics?range=7|30|90
export const getAnalytics = async (req, res) => {
  try {
    const requested = Number(req.query.range);
    const days = [7, 30, 90].includes(requested) ? requested : 30;
    const since = new Date(Date.now() - days * 86_400_000);
    const prevSince = new Date(Date.now() - 2 * days * 86_400_000);

    const [
      [summary],
      [custom],
      daily,
      topProducts,
      categories,
      [users],
      [traffic],
      mostViewed,
      [cart],
      orderStatus,
      paymentMethods,
      customPipeline,
      lowStock,
    ] = await Promise.all([
      // Store revenue, this period vs previous period
      rows(
        `SELECT
           COALESCE(SUM(o.total_amount) FILTER (WHERE o.created_at >= $1), 0) AS revenue,
           COUNT(*) FILTER (WHERE o.created_at >= $1) AS orders,
           COALESCE(SUM(o.total_amount) FILTER (WHERE o.created_at < $1), 0) AS prev_revenue,
           COUNT(*) FILTER (WHERE o.created_at < $1) AS prev_orders
         FROM orders o
         WHERE ${PAID} AND o.created_at >= $2`,
        [since, prevSince],
      ),

      // Paid custom orders (dated by request date)
      rows(
        `SELECT COALESCE(SUM(agreed_price), 0) AS revenue, COUNT(*) AS count
         FROM custom_orders
         WHERE payment_status = 'paid' AND status <> 'cancelled' AND created_at >= $1`,
        [since],
      ),

      // Revenue per day (Ethiopian time, gaps filled with zeros)
      rows(
        `SELECT to_char(d, 'YYYY-MM-DD') AS day,
                COALESCE(SUM(o.total_amount), 0) AS revenue,
                COUNT(o.id) AS orders
         FROM generate_series(
                ($1::timestamptz AT TIME ZONE '${TZ}')::date::timestamp,
                (NOW() AT TIME ZONE '${TZ}')::date::timestamp,
                interval '1 day'
              ) d
         LEFT JOIN orders o
           ON (o.created_at AT TIME ZONE '${TZ}')::date = d::date
          AND ${PAID}
         GROUP BY d ORDER BY d`,
        [since],
      ),

      // Best sellers
      rows(
        `SELECT p.id, p.name,
                SUM(oi.quantity)::int AS units,
                SUM(oi.quantity * oi.price) AS revenue
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         JOIN products p ON p.id = oi.product_id
         WHERE ${PAID} AND o.created_at >= $1
         GROUP BY p.id ORDER BY units DESC LIMIT 5`,
        [since],
      ),

      // Revenue by category
      rows(
        `SELECT c.name, SUM(oi.quantity * oi.price) AS revenue
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         JOIN products p ON p.id = oi.product_id
         JOIN categories c ON c.id = p.category_id
         WHERE ${PAID} AND o.created_at >= $1
         GROUP BY c.id ORDER BY revenue DESC`,
        [since],
      ),

      // Users
      rows(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE created_at >= $1)::int AS new_users
         FROM users`,
        [since],
      ),

      // Traffic + funnel (anonymous visitors)
      rows(
        `SELECT
           COUNT(DISTINCT visitor_id) FILTER (WHERE created_at >= NOW() - interval '5 minutes') AS active_now,
           COUNT(DISTINCT visitor_id) AS visitors,
           COUNT(*) FILTER (WHERE event_type = 'page_view') AS page_views,
           COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'product_view') AS product_viewers,
           COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'add_to_cart') AS cart_adders,
           COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'begin_checkout') AS checkouts
         FROM site_events WHERE created_at >= $1`,
        [since],
      ),

      // Most viewed (compare with best sellers to spot products that get looks but no sales)
      rows(
        `SELECT p.id, p.name, COUNT(*)::int AS views
         FROM site_events e JOIN products p ON p.id = e.product_id
         WHERE e.event_type = 'product_view' AND e.created_at >= $1
         GROUP BY p.id ORDER BY views DESC LIMIT 5`,
        [since],
      ),

      // Carts right now; abandoned = untouched for 24h
      rows(
        `SELECT COUNT(DISTINCT ci.user_id)::int AS carts,
                COALESCE(SUM(ci.quantity * p.price), 0) AS value,
                COUNT(DISTINCT ci.user_id) FILTER (WHERE ci.updated_at < NOW() - interval '24 hours')::int AS abandoned,
                COALESCE(SUM(ci.quantity * p.price) FILTER (WHERE ci.updated_at < NOW() - interval '24 hours'), 0) AS abandoned_value
         FROM cart_items ci JOIN products p ON p.id = ci.product_id`,
      ),

      rows(
        `SELECT status, COUNT(*)::int AS count FROM orders
         WHERE created_at >= $1 GROUP BY status ORDER BY count DESC`,
        [since],
      ),

      rows(
        `SELECT o.payment_method AS method, COUNT(*)::int AS count, SUM(o.total_amount) AS revenue
         FROM orders o WHERE ${PAID} AND o.created_at >= $1
         GROUP BY o.payment_method ORDER BY count DESC`,
        [since],
      ),

      // Custom order pipeline (all time, it's a live work queue)
      rows(
        `SELECT status, COUNT(*)::int AS count FROM custom_orders GROUP BY status`,
      ),

      rows(
        `SELECT id, name, stock FROM products
         WHERE stock <= 5 ORDER BY stock ASC, name LIMIT 8`,
      ),
    ]);

    const orders = num(summary.orders);

    res.json({
      range: days,
      summary: {
        revenue: num(summary.revenue),
        prevRevenue: num(summary.prev_revenue),
        orders,
        prevOrders: num(summary.prev_orders),
        aov: orders ? num(summary.revenue) / orders : 0,
        customRevenue: num(custom.revenue),
        customOrders: num(custom.count),
      },
      users: { total: users.total, newUsers: users.new_users },
      traffic: {
        activeNow: num(traffic.active_now),
        visitors: num(traffic.visitors),
        pageViews: num(traffic.page_views),
        productViewers: num(traffic.product_viewers),
        cartAdders: num(traffic.cart_adders),
        checkouts: num(traffic.checkouts),
      },
      daily: daily.map((d) => ({
        day: d.day,
        revenue: num(d.revenue),
        orders: num(d.orders),
      })),
      topProducts: topProducts.map((p) => ({ ...p, revenue: num(p.revenue) })),
      mostViewed,
      categories: categories.map((c) => ({ ...c, revenue: num(c.revenue) })),
      cart: {
        carts: cart.carts,
        value: num(cart.value),
        abandoned: cart.abandoned,
        abandonedValue: num(cart.abandoned_value),
      },
      orderStatus,
      paymentMethods: paymentMethods.map((m) => ({
        ...m,
        revenue: num(m.revenue),
      })),
      customPipeline,
      lowStock,
    });
  } catch (err) {
    console.error("analytics error:", err);
    res.status(500).json({ error: "Failed to load analytics" });
  }
};
