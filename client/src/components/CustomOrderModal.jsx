import { useState } from "react";
import axios from "axios";

const apiEndpoint = import.meta.env.VITE_API_URL;

export default function CustomOrderModal({ isOpen, onClose }) {
  const [customerName, setCustomerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!file) {
      setError("Please attach a reference image.");
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append("customer_name", customerName);
      formData.append("phone_number", phoneNumber);
      formData.append("telegram_username", telegramUsername);
      formData.append("description", description);
      formData.append("referenceImage", file);

      await axios.post(`${apiEndpoint}/custom-orders`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.error || "Could not submit request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setCustomerName("");
    setPhoneNumber("");
    setTelegramUsername("");
    setDescription("");
    setFile(null);
    setError("");
    setSubmitted(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative">
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-xl leading-none"
          aria-label="Close modal"
        >
          ×
        </button>

        {submitted ? (
          <div className="text-center py-6 space-y-3">
            <h3 className="text-xl font-bold text-gray-800">Request Received</h3>
            <p className="text-sm text-gray-600">
              We got your design and phone number. We'll call you shortly to
              confirm details and pricing.
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-2 bg-[#3e9d24] text-white text-sm font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
            >
              Back to Store
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                Order a Custom Design
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                No payment needed now we call you first to agree on price and details.
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-2.5 rounded-lg">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Your Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Dawit Kebede"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#3e9d24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+251 9..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#3e9d24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Telegram Username (Optional)
              </label>
              <input
                type="text"
                value={telegramUsername}
                onChange={(e) => setTelegramUsername(e.target.value)}
                placeholder="@username"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#3e9d24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Design Notes (Size, Color, Material, Delivery) (optional)
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell us what you want made..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#3e9d24]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Reference Image *
              </label>
              <input
                type="file"
                accept="image/*"
                required
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#3e9d24]/10 file:text-[#3e9d24] hover:file:bg-[#3e9d24]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#3e9d24] hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm py-2.5 rounded-xl transition cursor-pointer"
            >
              {submitting ? "Sending..." : "Request Call"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}