// Tiny fetch wrapper around the backend API.
//
// The Vite dev server proxies /api to http://localhost:8000
// (see vite.config.js), so these are same-origin calls in development.

const TOKEN_KEY = "ticket_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function errorMessage(data, status) {
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    // FastAPI validation errors: [{loc, msg}, ...]
    return data.detail.map((d) => d.msg).join("; ");
  }
  return `Request failed: ${status}`;
}

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (!token) throw new Error("Please log in first");
    headers["Authorization"] = `Bearer ${token}`;
  }
  const resp = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (resp.status === 204) return null;
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(errorMessage(data, resp.status));
  return data;
}

export const api = {
  login: (email, password) =>
    request("/api/auth/login", { method: "POST", body: { email, password } }),
  register: (email, password) =>
    request("/api/auth/register", { method: "POST", body: { email, password } }),
  listEvents: () => request("/api/events", { auth: true }),
  searchEvents: (params) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v != null)
    ).toString();
    return request(`/api/events/search${qs ? `?${qs}` : ""}`, { auth: true });
  },
  getEvent: (id) => request(`/api/events/${id}`, { auth: true }),
  createEvent: (event) =>
    request("/api/events", { method: "POST", body: event, auth: true }),
  updateEvent: (id, event) =>
    request(`/api/events/${id}`, { method: "PUT", body: event, auth: true }),
  deleteEvent: (id) =>
    request(`/api/events/${id}`, { method: "DELETE", auth: true }),
  addSeats: (id, seats) =>
    request(`/api/events/${id}/add-seats`, {
      method: "POST",
      body: { seats },
      auth: true,
    }),
  book: (id, tickets) =>
    request(`/api/events/${id}/book`, {
      method: "POST",
      body: { tickets },
      auth: true,
    }),
  myBookings: () => request("/api/bookings/me", { auth: true }),
  cancelBooking: (id) =>
    request(`/api/bookings/${id}/cancel`, { method: "POST", auth: true }),
};

export function formatPrice(value) {
  return `₹${Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(value) {
  return new Date(value).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
