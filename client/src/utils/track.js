const API = import.meta.env.VITE_API_URL;
const KEY = "t21_visitor_id";

function getVisitorId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

export function track(type, extra = {}) {
  const visitorId = getVisitorId();
  if (!visitorId) return;

  fetch(`${API}/track`, {
    method: "POST",
    credentials: "include",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      visitorId,
      type,
      path: window.location.pathname,
      ...extra,
    }),
  }).catch(() => {});
}