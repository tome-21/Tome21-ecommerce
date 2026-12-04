import { useEffect, useState } from "react";
import axios from "axios";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Spinner, btnGhost } from "./ui";

const apiEndpoint = import.meta.env.VITE_API_URL;

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const money = (n) => `ETB ${Math.round(Number(n || 0)).toLocaleString("en-US")}`;
const count = (n) => Number(n || 0).toLocaleString("en-US");
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const pretty = (s) => String(s || "").replace(/_/g, " ");

/* ---------- Data ---------- */

function useAnalytics(days) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    axios
      .get(`${apiEndpoint}/admin/analytics`, {
        params: { range: days },
        withCredentials: true,
        signal: controller.signal,
      })
      .then(({ data }) => setData(data))
      .catch((err) => {
        if (axios.isCancel(err)) return;
        console.error(err);
        setError(err.response?.data?.error || "Failed to load analytics");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [days, tick]);

  // Auto-refresh every minute so "Active now" stays live
  useEffect(() => {
    const t = setInterval(() => setTick((k) => k + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  return { data, loading, error, refresh: () => setTick((k) => k + 1) };
}

/* ---------- Building blocks ---------- */

function Card({ title, children, className = "" }) {
  return (
    <section
      className={`bg-white rounded-2xl border border-slate-200 p-5 ${className}`}
    >
      {title && (
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

function Delta({ now, prev }) {
  if (!prev) return null;
  const change = ((now - prev) / prev) * 100;
  const up = change >= 0;
  return (
    <span
      className={`text-xs font-semibold ${up ? "text-emerald-600" : "text-rose-600"}`}
    >
      {up ? "▲" : "▼"} {Math.abs(change).toFixed(0)}% vs previous
    </span>
  );
}

function Kpi({ label, value, hint }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="text-2xl font-extrabold text-slate-900 mt-1">{value}</p>
      <div className="mt-1 min-h-4 text-xs text-slate-500">{hint}</div>
    </div>
  );
}

// Horizontal bars: items = [{ label, value, display }]
function BarList({ items, empty = "No data yet" }) {
  if (!items.length) return <p className="text-sm text-slate-400">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-slate-800 truncate capitalize">
              {item.label}
            </span>
            <span className="text-xs text-slate-500 shrink-0">
              {item.display}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-slate-100">
            <div
              className="h-1.5 rounded-full bg-[#3e9d24]"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Funnel({ traffic, orders }) {
  const steps = [
    { label: "Visitors", value: traffic.visitors },
    { label: "Viewed a product", value: traffic.productViewers },
    { label: "Added to cart", value: traffic.cartAdders },
    { label: "Started checkout", value: traffic.checkouts },
    { label: "Orders paid", value: orders },
  ];
  const top = Math.max(steps[0].value, 1);

  return (
    <ul className="space-y-3">
      {steps.map((s) => (
        <li key={s.label}>
          <div className="flex justify-between text-sm">
            <span className="font-medium text-slate-800">{s.label}</span>
            <span className="text-slate-500">
              {count(s.value)}{" "}
              <span className="text-xs">({pct(s.value, top)}%)</span>
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-[#3e9d24]"
              style={{ width: `${Math.min(100, (s.value / top) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Page ---------- */

export default function AnalyticsDashboard() {
  const [days, setDays] = useState(30);
  const { data, loading, error, refresh } = useAnalytics(days);

  if (!data && loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Spinner className="h-5 w-5 text-[#3e9d24]" />
        Loading analytics…
      </div>
    );
  }

  if (!data) {
    return (
      <div
        role="alert"
        className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-5 text-sm"
      >
        {error || "Something went wrong."}{" "}
        <button
          type="button"
          onClick={refresh}
          className="font-semibold underline cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  const { summary, users, traffic, daily, cart } = data;
  const conversion = traffic.visitors
    ? ((summary.orders / traffic.visitors) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Analytics</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            How the store is doing. Revenue counts paid, non-cancelled orders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Time range"
            className="inline-flex rounded-xl bg-slate-200/70 p-1"
          >
            {RANGES.map((r) => (
              <button
                key={r.days}
                type="button"
                onClick={() => setDays(r.days)}
                aria-pressed={days === r.days}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                  days === r.days
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className={btnGhost}
          >
            Refresh
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi
          label="Store revenue"
          value={money(summary.revenue)}
          hint={
            <>
              <Delta now={summary.revenue} prev={summary.prevRevenue} />
              {summary.customRevenue > 0 && (
                <div>+ {money(summary.customRevenue)} custom orders</div>
              )}
            </>
          }
        />
        <Kpi
          label="Paid orders"
          value={count(summary.orders)}
          hint={<Delta now={summary.orders} prev={summary.prevOrders} />}
        />
        <Kpi label="Average order" value={money(summary.aov)} />
        <Kpi
          label="Conversion"
          value={`${conversion}%`}
          hint="Paid orders ÷ visitors"
        />
        <Kpi
          label="Active now"
          value={count(traffic.activeNow)}
          hint="Visitors in the last 5 min"
        />
        <Kpi
          label="Visitors"
          value={count(traffic.visitors)}
          hint={`${count(traffic.pageViews)} page views`}
        />
        <Kpi
          label="Users"
          value={count(users.total)}
          hint={`+${count(users.newUsers)} new in ${days} days`}
        />
        <Kpi
          label="Abandoned carts"
          value={count(cart.abandoned)}
          hint={`${money(cart.abandonedValue)} left behind (24h+)`}
        />
      </div>

      {/* Revenue chart + funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Revenue per day" className="lg:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={daily}
                margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3e9d24" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#3e9d24" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="day"
                  tickFormatter={(d) => d.slice(5)}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                />
                <Tooltip
                  formatter={(v) => [money(v), "Revenue"]}
                  labelFormatter={(d) => d}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3e9d24"
                  strokeWidth={2}
                  fill="url(#rev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Visitor funnel">
          <Funnel traffic={traffic} orders={summary.orders} />
        </Card>
      </div>

      {/* Products */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Best sellers">
          <BarList
            items={data.topProducts.map((p) => ({
              label: p.name,
              value: p.units,
              display: `${p.units} sold · ${money(p.revenue)}`,
            }))}
            empty="No sales in this period"
          />
        </Card>

        <Card title="Most viewed">
          <BarList
            items={data.mostViewed.map((p) => ({
              label: p.name,
              value: p.views,
              display: `${p.views} views`,
            }))}
            empty="No product views tracked yet"
          />
        </Card>

        <Card title="Revenue by category">
          <BarList
            items={data.categories.map((c) => ({
              label: c.name,
              value: c.revenue,
              display: money(c.revenue),
            }))}
            empty="No sales in this period"
          />
        </Card>
      </div>

      {/* Operations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Orders by status">
          <BarList
            items={data.orderStatus.map((s) => ({
              label: s.status,
              value: s.count,
              display: count(s.count),
            }))}
          />
        </Card>

        <Card title="Payment methods">
          <BarList
            items={data.paymentMethods.map((m) => ({
              label: m.method,
              value: m.count,
              display: `${m.count} orders · ${money(m.revenue)}`,
            }))}
          />
        </Card>

        <Card title="Custom orders pipeline">
          <BarList
            items={data.customPipeline.map((s) => ({
              label: pretty(s.status),
              value: s.count,
              display: count(s.count),
            }))}
            empty="No custom orders yet"
          />
        </Card>
      </div>

      {/* Carts + stock */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="Carts right now">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Customers with items</dt>
              <dd className="text-xl font-bold text-slate-900">
                {count(cart.carts)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Total value</dt>
              <dd className="text-xl font-bold text-slate-900">
                {money(cart.value)}
              </dd>
            </div>
          </dl>
        </Card>

        <Card title="Low stock (5 or fewer)">
          {data.lowStock.length === 0 ? (
            <p className="text-sm text-slate-400">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.lowStock.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span className="font-medium text-slate-800 truncate">
                    {p.name}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      p.stock === 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}