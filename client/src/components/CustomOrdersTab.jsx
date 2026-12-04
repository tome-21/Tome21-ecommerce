import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const apiEndpoint = import.meta.env.VITE_API_URL || "";

/* Same accounts as PaymentSection. Later, move this to one shared file. */
const PAYMENT_METHODS = {
  telebirr: {
    label: "Telebirr",
    logo: "/telebirr-logo.svg",
    name: "Tomas Tesfaye",
    number: "0973048752",
    placeholder: "e.g. DIR56OU8WP",
  },
  cbe: {
    label: "CBE",
    logo: "/cbe-logo.svg",
    name: "Tomas Tesfaye",
    number: "1000352229427",
    placeholder: "e.g. FT26184843Q8",
  },
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3e9d24] focus-visible:ring-offset-2";

const inputClass = (hasError) =>
  `w-full border rounded-xl px-3.5 py-2.5 text-sm bg-white transition-all focus:outline-none focus:ring-2 ${
    hasError
      ? "border-red-400 focus:ring-red-400/20 focus:border-red-500"
      : "border-gray-200 focus:ring-[#3e9d24]/20 focus:border-[#3e9d24]"
  }`;

const primaryButton = `bg-[#3e9d24] text-white font-bold rounded-xl hover:bg-[#2f7d1b] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${focusRing}`;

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
  delivered: {
    label: "Delivered",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
  in_production: {
    label: "In Production",
    badge: "bg-purple-50 text-purple-700 ring-purple-600/20",
  },
  confirmed_paid: {
    label: "Confirmed & Paid",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
  called_quoted: {
    label: "Called & Quoted",
    badge: "bg-blue-50 text-blue-700 ring-blue-600/20",
  },
  cancelled: {
    label: "Cancelled",
    badge: "bg-red-50 text-red-700 ring-red-600/20",
  },
};

const DEFAULT_STATUS = {
  label: "Waiting for Call",
  badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
};

const normalize = (value) => (value || "").toLowerCase();

const getCustomStatus = (status) => STATUS[normalize(status)] ?? DEFAULT_STATUS;

const isPayable = (order) =>
  order.agreed_price != null &&
  order.payment_status !== "paid" &&
  !["cancelled", "delivered"].includes(normalize(order.status));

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

/* ---------- Small pieces ---------- */

const Icon = ({ children, className = "w-4 h-4" }) => (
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
    {children}
  </svg>
);

function Badge({ className, children }) {
  return (
    <span
      className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full ring-1 ring-inset ${className}`}
    >
      {children}
    </span>
  );
}

function Thumbnail({ src, alt }) {
  const [failed, setFailed] = useState(false);
  const size = "w-16 h-16 sm:w-20 sm:h-20 rounded-xl shrink-0";

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className={`${size} object-cover bg-gray-100 border border-gray-100`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${size} bg-gray-100 border border-gray-100 flex items-center justify-center text-gray-300`}
    >
      <Icon className="w-7 h-7">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="M21 15l-5-5L5 21" />
      </Icon>
    </div>
  );
}

function DetailItem({ label, children, mono = false }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd
        className={`text-sm font-semibold text-gray-900 mt-0.5 break-words ${
          mono ? "font-mono" : ""
        }`}
      >
        {children}
      </dd>
    </div>
  );
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked. The user can still select the number by hand.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className={`shrink-0 text-xs font-bold text-[#2f7d1b] border border-green-200 bg-white px-3 py-1.5 rounded-lg hover:bg-green-50 cursor-pointer ${focusRing}`}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

/* ---------- States ---------- */

function LoadingState() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true">
      {[1, 2].map((i) => (
        <div key={i} className="h-32 bg-gray-200 rounded-2xl" />
      ))}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="bg-white rounded-2xl border border-gray-100 shadow-xs p-8 text-center"
    >
      <h2 className="text-lg font-bold text-gray-900">Something went wrong</h2>
      <p className="text-xs text-gray-500 mt-1 mb-6">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className={`${primaryButton} px-8 py-3`}
      >
        Try again
      </button>
    </div>
  );
}

function EmptyState({ onOpenCustomModal }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-8 sm:p-12 text-center">
      <h2 className="text-lg font-bold text-gray-900">
        No custom design orders yet
      </h2>
      <p className="text-xs text-gray-500 mt-1 mb-6 max-w-sm mx-auto">
        Upload a design photo and share your phone number. We'll call you to
        agree on price and details.
      </p>
      {onOpenCustomModal ? (
        <button
          type="button"
          onClick={onOpenCustomModal}
          className={`${primaryButton} px-8 py-3`}
        >
          + Request custom order
        </button>
      ) : (
        <Link to="/" className={`${primaryButton} inline-block px-8 py-3`}>
          Request custom order
        </Link>
      )}
    </div>
  );
}

/* ---------- Payment ---------- */

function PaymentPanel({ order, onPaid }) {
  const [method, setMethod] = useState("telebirr");
  const [reference, setReference] = useState("");
  const [accountSuffix, setAccountSuffix] = useState("");
  const [touched, setTouched] = useState({
    reference: false,
    accountSuffix: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const account = PAYMENT_METHODS[method];

  const referenceInvalid = !reference.trim();
  const suffixInvalid = method === "cbe" && !/^\d{8}$/.test(accountSuffix);

  const referenceError =
    touched.reference && referenceInvalid
      ? "Enter your transaction reference."
      : "";
  const suffixError =
    touched.accountSuffix && suffixInvalid
      ? "Enter the last 8 digits of your CBE account."
      : "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setTouched({ reference: true, accountSuffix: true });
    if (referenceInvalid || suffixInvalid) return;

    setSubmitting(true);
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
      onPaid(data?.data ?? data);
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
      noValidate
      className="border-t border-green-100 bg-green-50/40 p-4 sm:p-5 space-y-5"
    >
      <div>
        <h3 className="text-base font-bold text-gray-900">
          Pay for this order
        </h3>
        <p className="text-xs text-gray-500 mt-0.5">
          Send{" "}
          <span className="font-bold text-[#2f7d1b]">
            {money(order.agreed_price)}
          </span>
          , then enter your transaction reference to confirm.
        </p>
      </div>

      {/* Step 1: method */}
      <fieldset className="min-w-0">
        <legend className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
          Step 1: Choose how you paid
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(PAYMENT_METHODS).map(([key, m]) => {
            const selected = method === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => setMethod(key)}
                className={`flex items-center justify-center gap-3 border rounded-xl py-3 px-4 transition-all duration-200 cursor-pointer bg-white ${focusRing} ${
                  selected
                    ? "border-[#3e9d24] bg-green-50/50 ring-2 ring-[#3e9d24]/20"
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
                }`}
              >
                <img src={m.logo} alt="" className="w-6 h-6 object-contain" />
                <span
                  className={`text-sm font-bold ${
                    selected ? "text-[#2f7d1b]" : "text-gray-700"
                  }`}
                >
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Step 2: where to send */}
      <div>
        <p className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
          Step 2: Send the money to
        </p>
        <div className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={account.logo}
              alt=""
              className="w-8 h-8 rounded-md object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{account.label} account</p>
              <p className="text-sm font-bold text-gray-900">{account.name}</p>
              <p className="font-mono text-sm text-gray-800 break-all">
                {account.number}
              </p>
            </div>
          </div>
          <CopyButton value={account.number} />
        </div>
      </div>

      {/* Step 3: proof */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`reference-${order.id}`}
            className="block text-xs font-semibold text-gray-700 mb-1"
          >
            Transaction Reference / Receipt No
          </label>
          <input
            id={`reference-${order.id}`}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, reference: true }))}
            placeholder={account.placeholder}
            aria-invalid={!!referenceError}
            className={inputClass(!!referenceError)}
          />
          {referenceError && (
            <p className="text-xs font-semibold text-red-500 mt-1">
              {referenceError}
            </p>
          )}
        </div>

        {method === "cbe" && (
          <div>
            <label
              htmlFor={`suffix-${order.id}`}
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              Account Suffix (Last 8 digits)
            </label>
            <input
              id={`suffix-${order.id}`}
              inputMode="numeric"
              maxLength={8}
              value={accountSuffix}
              onChange={(e) =>
                setAccountSuffix(e.target.value.replace(/\D/g, ""))
              }
              onBlur={() => setTouched((t) => ({ ...t, accountSuffix: true }))}
              placeholder="e.g. 12345729"
              aria-invalid={!!suffixError}
              className={`${inputClass(!!suffixError)} font-mono`}
            />
            {suffixError && (
              <p className="text-xs font-semibold text-red-500 mt-1">
                {suffixError}
              </p>
            )}
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className={`${primaryButton} w-full sm:w-auto px-8 py-3 text-sm`}
      >
        {submitting ? "Verifying..." : "Verify payment"}
      </button>
    </form>
  );
}

/* ---------- Order card ---------- */

function CustomOrderCard({ order, onUpdated }) {
  const [isOpen, setIsOpen] = useState(false);

  const status = getCustomStatus(order.status);
  const detailsId = `custom-order-details-${order.id}`;
  const telegram = order.telegram_username
    ? `@${order.telegram_username.replace(/^@/, "")}`
    : "Not provided";
  const paidWith =
    PAYMENT_METHODS[order.payment_method]?.label || order.payment_method;

  return (
    <li className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 flex gap-4">
        <Thumbnail
          src={order.reference_image_url}
          alt={`Reference design for custom order #${order.id}`}
        />

        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-gray-900">
                  Custom order #{order.id}
                </h2>
                <Badge className={status.badge}>{status.label}</Badge>
                {order.payment_status === "paid" && (
                  <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-600/20">
                    Paid{paidWith ? ` · ${paidWith}` : ""}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Requested on {formatDate(order.created_at)}
              </p>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="text-xs text-gray-500">Quoted price</p>
              {order.agreed_price != null ? (
                <p className="text-lg font-extrabold text-[#2f7d1b]">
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
            <p className="text-sm text-gray-600 line-clamp-2 mt-2">
              {order.description}
            </p>
          )}

          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
            aria-controls={detailsId}
            className={`mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#2f7d1b] hover:underline rounded cursor-pointer ${focusRing}`}
          >
            {isOpen ? "Hide details" : "View details"}
            <Icon
              className={`w-4 h-4 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            >
              <path d="M6 9l6 6 6-6" />
            </Icon>
          </button>
        </div>
      </div>

      <div
        id={detailsId}
        hidden={!isOpen}
        className="border-t border-gray-100 bg-gray-50/60 p-4 sm:p-5 space-y-4"
      >
        {order.description && (
          <div>
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              Design notes
            </h3>
            <p className="text-sm text-gray-700 mt-1 whitespace-pre-line">
              {order.description}
            </p>
          </div>
        )}

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-gray-200">
          <DetailItem label="Phone">
            {order.phone_number || "Not provided"}
          </DetailItem>
          <DetailItem label="Telegram">{telegram}</DetailItem>
          <DetailItem label="Payment reference" mono>
            {order.payment_reference || "Pending"}
          </DetailItem>
        </dl>
      </div>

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
