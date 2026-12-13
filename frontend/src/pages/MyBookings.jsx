import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDateTime, formatPrice } from "../api.js";

export default function MyBookings() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");

  function load() {
    api.myBookings().then(setBookings).catch((err) => setError(err.message));
  }

  useEffect(load, []);

  async function cancel(id) {
    setError("");
    try {
      await api.cancelBooking(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!bookings && !error) return <p className="text-slate-500">Loading…</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight">My bookings</h1>
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {bookings?.length === 0 && (
        <p className="mt-6 rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">
          No bookings yet. <Link to="/" className="font-medium text-indigo-600 hover:underline">Browse events</Link>
        </p>
      )}

      <div className="mt-6 grid gap-3">
        {(bookings || []).map((b) => {
          const cancellable =
            b.status === "confirmed" && new Date(b.event_start_time) > new Date();
          return (
            <article
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
            >
              <div>
                <h2 className="font-bold">{b.event_name}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {b.event_code} · {formatDateTime(b.event_start_time)}
                </p>
                <p className="text-sm text-slate-600">
                  {b.tickets} ticket(s) · {formatPrice(b.total_price)} · booked {formatDateTime(b.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                    b.status === "confirmed"
                      ? "bg-green-100 text-green-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {b.status}
                </span>
                {cancellable && (
                  <button
                    onClick={() => cancel(b.id)}
                    className="rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
