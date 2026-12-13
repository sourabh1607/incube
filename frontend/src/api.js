// Tiny fetch wrapper around the backend API.
//
// The Vite dev server proxies /auth, /events and /bookings to
// http://localhost:8000 (see vite.config.js), so these are same-origin
// calls in development.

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

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (!token) throw new Error("Not logged in");
    headers["Authorization"] = `Bearer ${token}`;
  }
  const resp = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.detail || `Request failed: ${resp.status}`);
  }
  return data;
}

export const api = {
  login: (email, password) => request("/auth/login", { method: "POST", body: { email, password } }),
  register: (email, password) =>
    request("/auth/register", { method: "POST", body: { email, password } }),
  listEvents: (q) => request(q ? `/events?q=${encodeURIComponent(q)}` : "/events"),
  getEvent: (code) => request(`/events/${code}`),
  createEvent: (event) => request("/events", { method: "POST", body: event, auth: true }),
  book: (code, seats) =>
    request(`/events/${code}/bookings`, { method: "POST", body: { seats }, auth: true }),
  myBookings: () => request("/bookings/me", { auth: true }),
  cancelBooking: (id) => request(`/bookings/${id}`, { method: "DELETE", auth: true }),
};
