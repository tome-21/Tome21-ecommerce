import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  CheckCircle2,
  ImagePlus,
  Phone,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
  Wallet,
  X,
} from "lucide-react";

const apiEndpoint = import.meta.env.VITE_API_URL;
const MAX_FILE_MB = 5;

const inputClass =
  "w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-[#3e9d24] focus:ring-2 focus:ring-[#3e9d24]/25";

/* ---------- Small pieces ---------- */

const STEPS = [
  { icon: UploadCloud, text: "Upload your design" },
  { icon: Phone, text: "We call you with a price" },
  { icon: Wallet, text: "You pay, we make it" },
];

function Steps() {
  return (
    <ol className="grid grid-cols-3 gap-2">
      {STEPS.map(({ icon: StepIcon, text }, i) => (
        <li
          key={text}
          className="flex flex-col items-center text-center gap-1.5 rounded-xl bg-gray-50 border border-gray-100 px-2 py-3"
        >
          <span className="relative w-9 h-9 rounded-full bg-[#3e9d24]/10 text-[#3e9d24] flex items-center justify-center">
            <StepIcon className="w-[18px] h-[18px]" />
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#3e9d24] text-white text-[10px] font-bold flex items-center justify-center">
              {i + 1}
            </span>
          </span>
          <span className="text-[11px] leading-tight font-medium text-gray-600">
            {text}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Field({ label, optional = false, children }) {
  return (
    <label className="block">
      <span className="flex items-baseline gap-1.5 text-sm font-semibold text-gray-800 mb-1.5">
        {label}
        {optional && (
          <span className="text-xs font-normal text-gray-400">(optional)</span>
        )}
      </span>
      {children}
    </label>
  );
}

function UploadBox({ file, preview, onPick, onClear }) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    onPick(e.dataTransfer.files?.[0]);
  };

  if (file && preview) {
    return (
      <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-50">
        <img
          src={preview}
          alt="Your design preview"
          className="w-full max-h-56 object-contain"
        />
        <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-white px-3.5 py-2.5">
          <p className="text-xs text-gray-600 truncate">{file.name}</p>
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove
          </button>
        </div>
      </div>
    );
  }

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`flex flex-col items-center justify-center text-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-[#3e9d24] focus-within:ring-offset-2 ${
        dragging
          ? "border-[#3e9d24] bg-[#3e9d24]/10"
          : "border-gray-300 bg-gray-50 hover:border-[#3e9d24] hover:bg-[#3e9d24]/[0.04]"
      }`}
    >
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => onPick(e.target.files?.[0])}
      />
      <span className="w-14 h-14 rounded-full bg-[#3e9d24]/10 text-[#3e9d24] flex items-center justify-center">
        <UploadCloud className="w-7 h-7" strokeWidth={1.75} />
      </span>
      <span className="text-sm font-semibold text-gray-800">
        Tap to upload a picture
      </span>
      <span className="text-xs text-gray-500">
        or drag and drop it here. JPG or PNG, up to {MAX_FILE_MB}MB.
      </span>
    </label>
  );
}

/* ---------- Modal ---------- */

export default function CustomOrderModal({ isOpen, onClose, user }) {
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Fill the name once the user loads
  useEffect(() => {
    if (user?.name && !customerName) setCustomerName(user.name);
  }, [user, customerName]);

  // Image preview (cleans up its object URL)
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Close on Escape + lock page scroll while open
  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e) => {
      if (e.key === "Escape" && !submitting) resetAndClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, submitting]);

  if (!isOpen) return null;

  const pickFile = (picked) => {
    if (!picked) return;
    if (!picked.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (picked.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`That picture is too big. Max size is ${MAX_FILE_MB}MB.`);
      return;
    }
    setError("");
    setFile(picked);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!file) {
      setError("Please upload a picture of your design.");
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
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });

      setSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "We couldn't send your request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  function resetAndClose() {
    setCustomerName(user?.name || "");
    setPhoneNumber("");
    setTelegramUsername("");
    setDescription("");
    setFile(null);
    setError("");
    setSubmitted(false);
    onClose();
  }

  const goToOrders = () => {
    resetAndClose();
    navigate("/orders");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => !submitting && resetAndClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-order-title"
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl"
      >
        <button
          type="button"
          onClick={resetAndClose}
          disabled={submitting}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/90 text-gray-500 hover:text-gray-900 hover:bg-white shadow-xs flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {submitted ? (
          <div className="px-6 py-10 text-center space-y-4">
            <span className="mx-auto w-16 h-16 rounded-full bg-[#3e9d24]/10 text-[#3e9d24] flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </span>
            <h3
              id="custom-order-title"
              className="text-xl font-bold text-gray-900"
            >
              Request sent!
            </h3>
            <p className="text-sm text-gray-600 max-w-sm mx-auto">
              We'll call you to agree on the price. Once we give you a price,
              you can pay for your order from the My Orders page.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={goToOrders}
                className="bg-[#3e9d24] hover:bg-[#2f7d1b] text-white text-sm font-semibold px-6 py-2.5 rounded-full transition-colors cursor-pointer"
              >
                View my orders
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="text-sm font-semibold text-gray-600 hover:text-gray-900 px-6 py-2.5 rounded-full cursor-pointer"
              >
                Back to store
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Header */}
            <div className="bg-gradient-to-br from-[#3e9d24] to-[#2f7d1b] text-white px-6 pt-7 pb-6 rounded-t-3xl">
              <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center mb-3">
                <Sparkles className="w-6 h-6" />
              </span>
              <h3 id="custom-order-title" className="text-xl font-bold">
                Order your own design
              </h3>
              <p className="text-sm text-white/85 mt-1">
                Show us what you want. We'll make it for you.
              </p>
            </div>

            <div className="p-6 space-y-5">
              <Steps />

              {error && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5 rounded-xl"
                >
                  {error}
                </div>
              )}

              <div>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-gray-800 mb-1.5">
                  <ImagePlus className="w-4 h-4 text-[#3e9d24]" />
                  Your design picture
                </span>
                <UploadBox
                  file={file}
                  preview={preview}
                  onPick={pickFile}
                  onClear={() => setFile(null)}
                />
              </div>

              <Field label="Tell us about it" optional>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Size, color, material, where to deliver..."
                  className={inputClass}
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Your name">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Dawit Kebede"
                    className={inputClass}
                  />
                </Field>

                <Field label="Phone number">
                  <input
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="09..."
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Telegram" optional>
                <input
                  type="text"
                  value={telegramUsername}
                  onChange={(e) => setTelegramUsername(e.target.value)}
                  placeholder="@username"
                  className={inputClass}
                />
              </Field>

              <div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#3e9d24] hover:bg-[#2f7d1b] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm py-3 rounded-xl transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? "Sending..." : "Send my design"}
                </button>
                <p className="text-xs text-gray-500 text-center mt-2.5">
                  No payment now. We'll call you first to agree on the price.
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
