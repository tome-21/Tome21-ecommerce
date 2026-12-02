import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Modal,
  Spinner,
  btnGhost,
  btnPrimary,
  getErrorMessage,
  inputClass,
  labelClass,
  useToast,
} from "./ui";

const apiEndpoint = import.meta.env.VITE_API_URL;

const STATUS_OPTIONS = [
  { value: "", label: "All Requests" },
  { value: "new_request", label: "New Request" },
  { value: "called_quoted", label: "Called & Quoted" },
  { value: "confirmed_paid", label: "Confirmed & Paid" },
  { value: "in_production", label: "In Production" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_BADGES = {
  new_request: "bg-amber-100 text-amber-800 border-amber-200",
  called_quoted: "bg-blue-100 text-blue-800 border-blue-200",
  confirmed_paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
  in_production: "bg-purple-100 text-purple-800 border-purple-200",
  delivered: "bg-slate-200 text-slate-800 border-slate-300",
  cancelled: "bg-rose-100 text-rose-700 border-rose-200",
};

function formatStatus(status) {
  return (
    STATUS_OPTIONS.find((s) => s.value === status)?.label ||
    status.replace(/_/g, " ")
  );
}

export default function CustomOrdersManager() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [toastNode, notify] = useToast();

  const fetchCustomOrders = useCallback(async () => {
    try {
      setLoading(true);
      const query = statusFilter ? `?status=${statusFilter}` : "";
      const { data } = await axios.get(`${apiEndpoint}/custom-orders${query}`, {
        withCredentials: true,
      });
      setOrders(Array.isArray(data) ? data : data.customOrders || []);
    } catch (err) {
      notify(getErrorMessage(err, "Failed to load custom orders"), "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, notify]);

  useEffect(() => {
    fetchCustomOrders();
  }, [fetchCustomOrders]);

  const handleOrderUpdated = (updatedOrder) => {
    setOrders((prev) =>
      prev.map((item) => (item.id === updatedOrder.id ? updatedOrder : item)),
    );
    setSelectedOrder(updatedOrder);
  };

  return (
    <div className="space-y-6">
      {toastNode}

      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Custom Design Requests
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Call customers, quote prices, verify payments, and track production.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-[#3e9d24] focus:ring-2 focus:ring-[#3e9d24]/30"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchCustomOrders}
            disabled={loading}
            className={btnGhost}
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500 gap-2 text-sm">
          <Spinner className="h-5 w-5 text-[#3e9d24]" />
          Loading requests…
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-sm font-medium text-slate-600">
            No custom design requests found.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {orders.map((order) => {
            const cleanTg = order.telegram_username?.replace(/^@/, "");
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col"
              >
                {/* Image Header */}
                <div className="relative h-48 bg-slate-100">
                  <img
                    src={order.reference_image_url}
                    alt={`Design by ${order.customer_name}`}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full border ${
                      STATUS_BADGES[order.status] ||
                      "bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    {formatStatus(order.status)}
                  </span>
                  <span className="absolute top-3 right-3 bg-slate-900/75 text-white text-xs font-semibold px-2 py-0.5 rounded-md">
                    #{order.id}
                  </span>
                </div>

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-base">
                        {order.customer_name}
                      </h3>
                      <span className="text-xs text-slate-400 shrink-0">
                        {new Date(order.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    {/* Quick Call & Telegram Links */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <a
                        href={`tel:${order.phone_number}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#2f7d1b] bg-green-50 border border-green-200 px-2.5 py-1 rounded-lg hover:bg-green-100"
                      >
                        Call {order.phone_number}
                      </a>

                      {cleanTg && (
                        <a
                          href={`https://t.me/${cleanTg}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg hover:bg-sky-100"
                        >
                          @{cleanTg}
                        </a>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 line-clamp-3 pt-1">
                      {order.description}
                    </p>
                  </div>

                  {/* Pricing / Payment Footer */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="text-xs">
                      {order.agreed_price != null ? (
                        <div>
                          <span className="text-slate-500">Quote: </span>
                          <span className="font-bold text-slate-900">
                            {Number(order.agreed_price).toLocaleString()} ETB
                          </span>
                          {order.payment_status === "paid" && (
                            <span className="ml-1.5 text-emerald-600 font-bold">
                              (Paid)
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-amber-700 font-medium">
                          Not quoted yet
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className={btnPrimary}
                    >
                      Manage
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manage Order Modal */}
      {selectedOrder && (
        <ManageCustomOrderModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdated={handleOrderUpdated}
          notify={notify}
        />
      )}
    </div>
  );
}

/* ---------- Modal: Quote/Status Update + Payment Verification ---------- */

function ManageCustomOrderModal({ order, onClose, onUpdated, notify }) {
  const [status, setStatus] = useState(order.status);
  const [agreedPrice, setAgreedPrice] = useState(order.agreed_price ?? "");
  const [adminNotes, setAdminNotes] = useState(order.admin_notes ?? "");
  const [saving, setSaving] = useState(false);

  // Payment verification state
  const [method, setMethod] = useState(order.payment_method || "telebirr");
  const [reference, setReference] = useState("");
  const [accountSuffix, setAccountSuffix] = useState("");
  const [verifying, setVerifying] = useState(false);

  const busy = saving || verifying;

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        status,
        agreed_price: agreedPrice === "" ? null : Number(agreedPrice),
        admin_notes: adminNotes,
      };

      const { data } = await axios.patch(
        `${apiEndpoint}/custom-orders/${order.id}`,
        payload,
        { withCredentials: true },
      );

      onUpdated(data.data);
      notify("Custom order updated");
    } catch (err) {
      notify(getErrorMessage(err, "Failed to update order"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyPayment = async (e) => {
    e.preventDefault();
    try {
      setVerifying(true);
      const { data } = await axios.post(
        `${apiEndpoint}/custom-orders/${order.id}/verify-payment`,
        {
          method,
          reference,
          accountSuffix: method === "cbe" ? accountSuffix : undefined,
        },
        { withCredentials: true },
      );

      onUpdated(data.data);
      notify(
        data.payerName
          ? `Payment verified from ${data.payerName}`
          : "Payment verified",
      );
      setReference("");
      setAccountSuffix("");
    } catch (err) {
      notify(getErrorMessage(err, "Payment verification failed"), "error");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Modal
      title={`Custom Order #${order.id} — ${order.customer_name}`}
      onClose={onClose}
      maxWidth="max-w-lg"
      busy={busy}
    >
      <div className="p-6 space-y-6">
        {/* Reference Image Preview */}
        <a
          href={order.reference_image_url}
          target="_blank"
          rel="noreferrer"
          className="block rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
          title="Open full image in new tab"
        >
          <img
            src={order.reference_image_url}
            alt="Customer reference"
            className="w-full max-h-64 object-contain mx-auto"
          />
        </a>

        {/* Customer Contact & Request Info */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm border border-slate-200/80">
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <div>
              <span className="text-slate-500">Phone: </span>
              <a
                href={`tel:${order.phone_number}`}
                className="font-semibold text-[#2f7d1b] underline"
              >
                {order.phone_number}
              </a>
            </div>
            {order.telegram_username && (
              <div>
                <span className="text-slate-500">Telegram: </span>
                <a
                  href={`https://t.me/${order.telegram_username.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-sky-700 underline"
                >
                  @{order.telegram_username.replace(/^@/, "")}
                </a>
              </div>
            )}
          </div>
          <div>
            <span className="text-slate-500 block text-xs font-bold uppercase tracking-wider mt-2">
              Design Description
            </span>
            <p className="text-slate-800 whitespace-pre-line mt-0.5">
              {order.description}
            </p>
          </div>
        </div>

        {/* Form 1: Quote & Status */}
        <form onSubmit={handleSaveDetails} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Order Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={inputClass}
              >
                {STATUS_OPTIONS.filter((s) => s.value !== "").map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Agreed Price (ETB)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={agreedPrice}
                onChange={(e) => setAgreedPrice(e.target.value)}
                placeholder="e.g. 1500"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Admin Notes (Call Summary)</label>
            <textarea
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Size confirmed, delivery location, promised date..."
              className={inputClass}
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={busy} className={btnPrimary}>
              {saving && <Spinner />}
              {saving ? "Saving…" : "Save Details"}
            </button>
          </div>
        </form>

        {/* Form 2: Payment Verification (CBE / Telebirr) */}
        <div className="border-t border-slate-200 pt-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Payment Verification
          </h4>

          {order.payment_status === "paid" ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-sm text-emerald-900 space-y-1">
              <p className="font-bold">Paid & Verified</p>
              <p className="text-xs">
                Method:{" "}
                <span className="uppercase font-semibold">
                  {order.payment_method}
                </span>{" "}
                • Amount:{" "}
                <span className="font-semibold">
                  {Number(order.verified_amount).toLocaleString()} ETB
                </span>
              </p>
              <p className="text-xs font-mono">
                Ref: {order.payment_reference}
              </p>
            </div>
          ) : (
            <form onSubmit={handleVerifyPayment} className="space-y-3">
              {order.agreed_price == null && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Save the agreed price above before verifying payment.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className={inputClass}
                  >
                    <option value="telebirr">Telebirr</option>
                    <option value="cbe">CBE</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Transaction Reference</label>
                  <input
                    type="text"
                    required
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="FT... or Receipt No"
                    className={inputClass}
                  />
                </div>
              </div>

              {method === "cbe" && (
                <div>
                  <label className={labelClass}>CBE Account Suffix</label>
                  <input
                    type="text"
                    required
                    value={accountSuffix}
                    onChange={(e) => setAccountSuffix(e.target.value)}
                    placeholder="Last digits of sender/account suffix"
                    className={inputClass}
                  />
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={busy || order.agreed_price == null}
                  className={btnPrimary}
                >
                  {verifying && <Spinner />}
                  {verifying ? "Verifying…" : "Verify Payment"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
}
