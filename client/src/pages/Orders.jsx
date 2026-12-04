import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "../components/Header";
import Footer from "../components/Footer";
import CustomOrdersTab from "../components/CustomOrdersTab";

const apiEndpoint = import.meta.env.VITE_API_URL || "";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3e9d24] focus-visible:ring-offset-2";

/* ---------- Helpers ---------- */

const money = (n) => `ETB ${Number(n || 0).toLocaleString("en-US")}`;

const formatDate = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// step: 1 = placed, 2 = processing, 3 = delivered, 0 = cancelled (no tracker)
const STATUSES = {
  pending: { label: "Pending", badge: "bg-amber-50 text-amber-700", step: 1 },
  processing: {
    label: "Processing",
    badge: "bg-blue-50 text-blue-700",
    step: 2,
  },
  confirmed: {
    label: "Processing",
    badge: "bg-blue-50 text-blue-700",
    step: 2,
  },
  shipped: { label: "Processing", badge: "bg-blue-50 text-blue-700", step: 2 },
  delivered: {
    label: "Delivered",
    badge: "bg-emerald-50 text-emerald-700",
    step: 3,
  },
  completed: {
    label: "Delivered",
    badge: "bg-emerald-50 text-emerald-700",
    step: 3,
  },
  cancelled: { label: "Cancelled", badge: "bg-red-50 text-red-700", step: 0 },
  canceled: { label: "Cancelled", badge: "bg-red-50 text-red-700", step: 0 },
};

const getStatus = (status) =>
  STATUSES[(status || "pending").toLowerCase()] ?? STATUSES.pending;

const STEPS = ["Placed", "Processing", "Delivered"];

/* ---------- Icons ---------- */

const Icon = ({ path, className = "w-5 h-5" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);

const ICONS = {
  check: "M5 13l4 4L19 7",
  close: "M6 18L18 6M6 6l12 12",
  box: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
};

/* ---------- Data hooks ---------- */

function useOrders() {
  const [state, setState] = useState({
    orders: [],
    loading: true,
    error: "",
    unauthorized: false,
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: "", unauthorized: false }));

    axios
      .get(`${apiEndpoint}/orders`, {
        withCredentials: true,
        signal: controller.signal,
      })
      .then(({ data }) => {
        const orders = Array.isArray(data) ? [...data] : [];
        orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setState({ orders, loading: false, error: "", unauthorized: false });
      })
      .catch((err) => {
        if (axios.isCancel(err)) return;
        console.error(err);
        const unauthorized = err.response?.status === 401;
        setState({
          orders: [],
          loading: false,
          unauthorized,
          error: unauthorized
            ? ""
            : "We couldn't load your orders. Check your connection and try again.",
        });
      });

    return () => controller.abort();
  }, [reloadKey]);

  return { ...state, reload: () => setReloadKey((k) => k + 1) };
}

// Loads the full order (items etc.) each time the card is opened
function useOrderDetails(id, enabled) {
  const [state, setState] = useState({
    data: null,
    loading: false,
    error: false,
  });

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: false }));

    axios
      .get(`${apiEndpoint}/orders/${id}`, {
        withCredentials: true,
        signal: controller.signal,
      })
      .then(({ data }) => setState({ data, loading: false, error: false }))
      .catch((err) => {
        if (axios.isCancel(err)) return;
        console.error(err);
        setState((s) => ({ ...s, loading: false, error: true }));
      });

    return () => controller.abort();
  }, [id, enabled]);

  return state;
}

/* ---------- Small components ---------- */

function PageShell({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-100 text-gray-800">
      <Header />
      {children}
      <Footer />
    </div>
  );
}

function IconCircle({ path, size = "w-16 h-16", iconSize = "w-8 h-8" }) {
  return (
    <div
      className={`mx-auto ${size} rounded-full bg-green-50 text-[#3e9d24] flex items-center justify-center mb-4`}
    >
      <Icon path={path} className={iconSize} />
    </div>
  );
}

function ProgressTrack({ step }) {
  if (step === 0) return null;

  return (
    <ol className="flex items-center" aria-label="Order progress">
      {STEPS.map((label, i) => {
        const done = i + 1 <= step;
        const isLast = i === STEPS.length - 1;

        return (
          <li
            key={label}
            className={`flex items-center ${isLast ? "" : "flex-1"}`}
          >
            <div className="flex flex-col items-center">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-white ${
                  done ? "bg-[#3e9d24]" : "bg-gray-200"
                }`}
              >
                {done && <Icon path={ICONS.check} className="w-3.5 h-3.5" />}
              </span>
              <span
                className={`mt-1 text-xs ${
                  i + 1 === step
                    ? "font-semibold text-gray-900"
                    : "text-gray-500"
                }`}
              >
                {label}
              </span>
            </div>
            {!isLast && (
              <span
                className={`flex-1 h-0.5 mx-2 mb-5 ${
                  i + 1 < step ? "bg-[#3e9d24]" : "bg-gray-200"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function OrderItems({ id, enabled }) {
  const { data, loading, error } = useOrderDetails(id, enabled);
  const items = data?.items ?? [];

  if (error) {
    return (
      <p className="text-sm text-red-600">
        We couldn't load this order's details.
      </p>
    );
  }
  if (!data && loading) {
    return <p className="text-sm text-gray-500">Loading details...</p>;
  }
  if (items.length === 0) {
    return <p className="text-sm text-gray-500">No item details available.</p>;
  }

  return (
    <ul className="divide-y divide-gray-200">
      {items.map((item, i) => (
        <li key={item.id ?? i} className="flex items-center gap-3 py-2.5">
          {item.image_url && (
            <img
              src={item.image_url}
              alt=""
              className="w-12 h-12 rounded-lg object-cover bg-gray-100 border border-gray-200 shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {item.name || item.product_name}
            </p>
            <p className="text-xs text-gray-500">Qty {item.quantity}</p>
          </div>
          <p className="text-sm font-semibold text-gray-900">
            {money(Number(item.price) * Number(item.quantity))}
          </p>
        </li>
      ))}
    </ul>
  );
}

function OrderCard({ order, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const status = getStatus(order.status);
  const panelId = `order-details-${order.id}`;

  return (
    <li className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-bold text-gray-900">Order #{order.id}</h2>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${status.badge}`}
              >
                {status.label}
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Placed on {formatDate(order.created_at)}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs text-gray-500">Total</p>
            <p className="text-base sm:text-lg font-extrabold text-gray-900">
              {money(order.total_amount ?? order.total)}
            </p>
          </div>
        </div>

        <ProgressTrack step={status.step} />

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={panelId}
          className={`text-sm font-semibold text-[#2f7d1b] hover:underline rounded cursor-pointer ${focusRing}`}
        >
          {open ? "Hide details" : "View details"}
        </button>
      </div>

      {open && (
        <div
          id={panelId}
          className="border-t border-gray-100 bg-gray-50/60 p-4 sm:p-5"
        >
          <OrderItems id={order.id} enabled={open} />
        </div>
      )}
    </li>
  );
}

function PlacedBanner({ onDismiss }) {
  return (
    <div
      role="status"
      className="mb-5 flex items-start gap-3 rounded-xl bg-green-50 border border-green-200 text-[#1f4d14] p-4"
    >
      <span className="shrink-0 w-8 h-8 rounded-full bg-[#3e9d24] text-white flex items-center justify-center">
        <Icon path={ICONS.check} className="w-4 h-4" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="font-bold">Payment verified & order placed!</p>
        <p className="text-sm">
          Your payment was verified successfully. We will call you to confirm
          delivery.
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className={`shrink-0 w-7 h-7 rounded flex items-center justify-center hover:bg-green-100 cursor-pointer ${focusRing}`}
      >
        <Icon path={ICONS.close} className="w-4 h-4" />
      </button>
    </div>
  );
}

function Tabs({ tabs, active, onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Order types"
      className="inline-flex rounded-xl bg-gray-200/80 p-1 mb-5"
    >
      {tabs.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={`tab-${id}`}
          aria-selected={active === id}
          aria-controls={`panel-${id}`}
          onClick={() => onChange(id)}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${focusRing} ${
            active === id
              ? "bg-white text-gray-900 shadow-xs"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <PageShell>
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 animate-pulse">
        <div className="h-8 w-40 bg-gray-200 rounded mb-6" />
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-xl" />
          ))}
        </div>
      </main>
    </PageShell>
  );
}

function LoginPrompt() {
  return (
    <PageShell>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm bg-white rounded-xl border border-gray-200 p-8 text-center">
          <IconCircle path={ICONS.box} size="w-14 h-14" iconSize="w-7 h-7" />
          <h1 className="text-xl font-bold text-gray-900">
            Log in to see your orders
          </h1>
          <p className="text-sm text-gray-500 mt-1 mb-6">
            Your orders are saved to your account.
          </p>
          <button
            type="button"
            onClick={() => {
              window.location.href = `${apiEndpoint}/auth/google`;
            }}
            className={`w-full border border-gray-300 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-800 px-4 py-3 rounded-lg transition-colors cursor-pointer ${focusRing}`}
          >
            Continue with Google
          </button>
        </div>
      </main>
    </PageShell>
  );
}

function EmptyOrders() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-10 sm:p-14 text-center">
      <IconCircle path={ICONS.box} />
      <h2 className="text-lg font-bold text-gray-900">No orders yet</h2>
      <p className="text-sm text-gray-500 mt-1 mb-6">
        When you place an order, it will show up here.
      </p>
      <Link
        to="/products"
        className={`inline-block bg-[#3e9d24] text-white font-semibold px-8 py-2.5 rounded-full hover:bg-[#2f7d1b] transition-colors ${focusRing}`}
      >
        Start shopping
      </Link>
    </div>
  );
}

function ErrorBox({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <p className="text-sm">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className={`self-start sm:self-auto bg-red-600 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-red-700 cursor-pointer ${focusRing}`}
      >
        Try again
      </button>
    </div>
  );
}

/* ---------- Page ---------- */

const TABS = [
  { id: "orders", label: "Standard Orders" },
  { id: "custom", label: "Custom Orders" },
];

export default function Orders() {
  const location = useLocation();
  const navigate = useNavigate();

  const { orders, loading, error, unauthorized, reload } = useOrders();
  const [activeTab, setActiveTab] = useState("orders");

  // Order id sent from checkout. Read once, then clear router state.
  const [placedId] = useState(location.state?.placedOrderId ?? null);
  const [showBanner, setShowBanner] = useState(Boolean(placedId));

  useEffect(() => {
    if (placedId) navigate(location.pathname, { replace: true, state: null });
  }, [placedId, location.pathname, navigate]);

  if (loading) return <OrdersSkeleton />;
  if (unauthorized) return <LoginPrompt />;

  const count = orders.length;

  return (
    <PageShell>
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-4 sm:py-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          My orders
        </h1>
        <p className="text-sm text-gray-500 mt-0.5 mb-5">
          {count > 0
            ? `${count} ${count === 1 ? "order" : "orders"}`
            : "Track your deliveries here."}
        </p>

        <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

        {showBanner && <PlacedBanner onDismiss={() => setShowBanner(false)} />}

        {activeTab === "custom" ? (
          <div id="panel-custom" role="tabpanel" aria-labelledby="tab-custom">
            <CustomOrdersTab />
          </div>
        ) : (
          <div id="panel-orders" role="tabpanel" aria-labelledby="tab-orders">
            {error ? (
              <ErrorBox message={error} onRetry={reload} />
            ) : count === 0 ? (
              <EmptyOrders />
            ) : (
              <ul className="space-y-4">
                {orders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    defaultOpen={String(order.id) === String(placedId)}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </main>
    </PageShell>
  );
}
