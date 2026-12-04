import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const apiEndpoint = import.meta.env.VITE_API_URL || "";

const PAYMENT_METHODS = {
  telebirr: {
    label: "Telebirr",
    logo: "/telebirr-logo.svg",
    name: "Tomas Tesfaye",
    number: "0973048752",
  },
  cbe: {
    label: "CBE",
    logo: "/cbe-logo.svg",
    name: "Tomas Tesfaye",
    number: "1000352229427",
  },
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3e9d24] focus-visible:ring-offset-2";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#3e9d24] focus:ring-2 focus:ring-[#3e9d24]/30";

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

/* ---------- Status config ---------- */

const STATUS = {
  delivered: { label: "Delivered", badge: "bg-emerald-50 text-emerald-700" },
  in_production: {
    label: "In Production",
    badge: "bg-purple-50 text-purple-700",
  },
  confirmed_paid: {
    label: "Confirmed & Paid",
    badge: "bg-emerald-50 text-emerald-700",
  },
  called_quoted: {
    label: "Called & Quoted",
    badge: "bg-blue-50 text-blue-700",
  },
  cancelled: { label: "Cancelled", badge: "bg-red-50 text-red-700" },
};

const DEFAULT_STATUS = {
  label: "Waiting for Call",
  badge: "bg-amber-50 text-amber-700",
};

const getCustomStatus = (status) =>
  STATUS[(status || "").toLowerCase()] ?? DEFAULT_STATUS;

const isPayable = (order) =>
  order.agreed_price != null &&
  order.payment_status !== "paid" &&
  !["cancelled", "delivered"].includes(order.status);

/* ---------- Data hook ---------- */

function isAbortError(err) {
  return (
    axios.isCancel(err) ||
    err?.code === "ERR_CANCELED" ||
    err?.name === "CanceledError" ||
    err?.name === "AbortError"
  );
}

function useCustomOrders() {
  const [customOrders, setCustomOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await axios.get(`${apiEndpoint}/custom-orders/mine`, {
          withCredentials: true,
          signal: controller.signal,
        });

        const raw = Array.isArray(data) ? data : data?.customOrders;
        const list = Array.isArray(raw) ? [...raw] : [];
        list.sort(
          (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
        );

        setCustomOrders(list);
      } catch (err) {
        if (isAbortError(err)) return;
        console.error(err);
        setError("We couldn't load your custom design orders.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const updateOrder = useCallback((updated) => {
    setCustomOrders((prev) =>
      prev.map((o) => (o.id === updated.id ? updated : o)),
    );
  }, []);

  return { customOrders, loading, error, reload, updateOrder };
}

/* ---------- Small components ---------- */

function LoadingState() {
  return (
    <div className="space-y-4 animate-pulse">
      {[1, 2].map((i) => (
        <div key={i} className="h-32 bg-gray-200 rounded-xl" />
      ))}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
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

function EmptyState({ onOpenCustomModal }) {
  const buttonClass = `inline-block bg-[#3e9d24] text-white font-semibold px-8 py-2.5 rounded-full hover:bg-[#2f7d1b] transition-colors ${focusRing}`;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-10 sm:p-14 text-center">
      <h2 className="text-lg font-bold text-gray-900">
        No custom design orders yet
      </h2>
      <p className="text-sm text-gray-500 mt-1 mb-6">
        Upload a design photo and share your phone number. We'll call you to
        agree on price and details.
      </p>
      {onOpenCustomModal ? (
        <button
          type="button"
          onClick={onOpenCustomModal}
          className={`${buttonClass} cursor-pointer`}
        >
          + Request custom order
        </button>
      ) : (
        <Link to="/" className={buttonClass}>
          Request custom order
        </Link>
      )}
    </div>
  );
}

function DetailItem({ label, children, mono = false }) {
  return (
    <div>
      <p className="text-gray-500">{label}</p>
      <p
        className={`font-medium text-gray-900 mt-0.5 break-words ${
          mono ? "font-mono" : ""
        }`}
      >
        {children}
      </p>
    </div>
  );
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked, user can still select the number manually
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`text-xs font-semibold text-[#2f7d1b] border border-green-200 bg-white px-2.5 py-1 rounded-md hover:bg-green-50 cursor-pointer ${focusRing}`}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function PaymentPanel({ order, onPaid }) {
  const [method, setMethod] = useState("telebirr");
  const [reference, setReference] = useState("");
  const [accountSuffix, setAccountSuffix] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const account = PAYMENT_METHODS[method];
  const suffixValid = /^\d{8}$/.test(accountSuffix);
  const canSubmit = reference.trim() && (method !== "cbe" || suffixValid);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const { data } = await axios.post(
        `${apiEndpoint}/custom-orders/${order.id}/verify-payment`,
        {
          method,
          reference: reference.trim(),
          accountSuffix: method === "cbe" ? accountSuffix : undefined,
        },
        { withCredentials: true },
      );
      onPaid(data.data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "We couldn't verify this payment. Check the reference and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-gray-100 bg-green-50/50 p-4 sm:p-5 space-y-4"
    >
      <div>
        <h3 className="font-bold text-gray-900">Pay for this order</h3>
        <p className="text-sm text-gray-600 mt-0.5">
          Send{" "}
          <span className="font-semibold">{money(order.agreed_price)}</span>,
          then enter your transaction reference to confirm.
        </p>
      </div>

      {/* Method picker */}
      <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-2 gap-3">
        {Object.entries(PAYMENT_METHODS).map(([key, m]) => {
          const selected = method === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setMethod(key)}
              className={`flex items-center justify-center gap-2 rounded-xl border-2 bg-white px-3 py-3 text-sm font-semibold transition-colors cursor-pointer ${focusRing} ${
                selected
                  ? "border-[#3e9d24] text-gray-900"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              <img src={m.logo} alt="" className="h-6 w-auto" />
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Where to send */}
      <div className="rounded-xl bg-white border border-gray-200 p-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-gray-500">Send to ({account.label})</p>
          <p className="text-sm font-semibold text-gray-900">{account.name}</p>
          <p className="font-mono text-sm text-gray-800 break-all">
            {account.number}
          </p>
        </div>
        <CopyButton value={account.number} />
      </div>

      <label className="text-sm block">
        <span className="block text-gray-600 mb-1">Transaction reference</span>
        <input
          required
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder={method === "cbe" ? "FT..." : "Receipt no."}
          className={inputClass}
        />
      </label>

      {method === "cbe" && (
        <label className="text-sm block">
          <span className="block text-gray-600 mb-1">
            Last 8 digits of the account you paid from
          </span>
          <input
            required
            inputMode="numeric"
            maxLength={8}
            value={accountSuffix}
            onChange={(e) =>
              setAccountSuffix(e.target.value.replace(/\D/g, ""))
            }
            placeholder="12345678"
            className={`${inputClass} font-mono`}
          />
        </label>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || !canSubmit}
        className={`bg-[#3e9d24] text-white text-sm font-semibold px-6 py-2.5 rounded-full hover:bg-[#2f7d1b] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer ${focusRing}`}
      >
        {submitting ? "Verifying..." : "Verify payment"}
      </button>
    </form>
  );
}



function CustomOrderCard({ order, onUpdated }) {
  const [isOpen, setIsOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const status = getCustomStatus(order.status);
  const detailsId = `custom-order-details-${order.id}`;
  const telegram = order.telegram_username
    ? `@${order.telegram_username.replace(/^@/, "")}`
    : "Not provided";

  return (
    <li className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-4">
          {order.reference_image_url && !imageFailed ? (
            <img
              src={order.reference_image_url}
              alt={`Reference design for custom order #${order.id}`}
              onError={() => setImageFailed(true)}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 bg-gray-100 border border-gray-200"
            />
          ) : (
            <div
              aria-hidden="true"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl shrink-0 bg-gray-100 border border-gray-200"
            />
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-bold text-gray-900">
                    Custom #{order.id}
                  </h2>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${status.badge}`}
                  >
                    {status.label}
                  </span>
                  {order.payment_status === "paid" && (
                    <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded uppercase">
                      {order.payment_method} (paid)
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Requested on {formatDate(order.created_at)}
                </p>
              </div>

              <div className="text-right">
                <p className="text-xs text-gray-500">Quoted Price</p>
                {order.agreed_price != null ? (
                  <p className="text-base sm:text-lg font-extrabold text-gray-900">
                    {money(order.agreed_price)}
                  </p>
                ) : (
                  <p className="text-sm font-semibold text-amber-700">
                    Pending call
                  </p>
                )}
              </div>
            </div>

            {order.description && !isOpen && (
              <p className="text-sm text-gray-700 line-clamp-2 mt-2">
                {order.description}
              </p>
            )}

            <button
              type="button"
              onClick={() => setIsOpen((v) => !v)}
              aria-expanded={isOpen}
              aria-controls={detailsId}
              className={`mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2f7d1b] hover:underline rounded cursor-pointer ${focusRing}`}
            >
              {isOpen ? "Hide details" : "View details"}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div
          id={detailsId}
          className="border-t border-gray-100 bg-gray-50/60 p-4 sm:p-5 text-sm space-y-3"
        >
          {order.description && (
            <div>
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">
                Design Notes
              </p>
              <p className="text-gray-800 mt-0.5 whitespace-pre-line">
                {order.description}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-200">
            <DetailItem label="Phone">
              {order.phone_number || "Not provided"}
            </DetailItem>
            <DetailItem label="Telegram">{telegram}</DetailItem>
            <DetailItem label="Payment Reference" mono>
              {order.payment_reference || "Pending"}
            </DetailItem>
          </div>
        </div>
      )}

      {isPayable(order) && <PaymentPanel order={order} onPaid={onUpdated} />}
    </li>
  );
}

/* ---------- Main component ---------- */

export default function CustomOrdersTab({ onOpenCustomModal }) {
  const { customOrders, loading, error, reload, updateOrder } =
    useCustomOrders();

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (customOrders.length === 0) {
    return <EmptyState onOpenCustomModal={onOpenCustomModal} />;
  }

  return (
    <ul className="space-y-4">
      {customOrders.map((order) => (
        <CustomOrderCard key={order.id} order={order} onUpdated={updateOrder} />
      ))}
    </ul>
  );
}
