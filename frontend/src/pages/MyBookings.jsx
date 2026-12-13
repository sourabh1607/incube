import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate, formatPrice, formatTime } from "../api.js";
import { categoryTheme } from "../components/EventCard.jsx";
import { Icon, Spinner } from "../components/icons.jsx";
import { useToast } from "../components/Toast.jsx";

export default function MyBookings() {
  const [bookings, setBookings] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState("");
  const toast = useToast();

  function load() {
    api.myBookings().then(setBookings).catch((err) => setError(err.message));
  }

  useEffect(load, []);

  async function cancel(booking) {
    setCancellingId(booking.id);
    try {
      await api.cancelBooking(booking.id);
      toast(`Cancelled ${booking.tickets} ticket(s) for ${booking.event_name}`);
      setConfirmingId(null);
      load();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setCancellingId(null);
    }
  }

  const upcoming = (bookings || []).filter(
    (b) => b.status === "confirmed" && new Date(b.event_start_time) > new Date()
  ).length;
  const spent = (bookings || [])
    .filter((b) => b.status === "confirmed")
    .reduce((sum, b) => sum + b.total_price, 0);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">My bookings</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your tickets, newest first. Cancel free of charge until the event starts.
          </p>
        </div>
        {bookings?.length > 0 && (
          <dl className="flex gap-6 text-right">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Upcoming
              </dt>
              <dd className="text-xl font-extrabold">{upcoming}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Total spent
              </dt>
              <dd className="text-xl font-extrabold">{formatPrice(spent)}</dd>
            </div>
          </dl>
        )}
      </div>

      {error && (
        <p className="mt-5 rounded-xl bg-red-50 dark:bg-red-950 px-4 py-3 text-sm font-medium text-red-700 dark:text-red-300 ring-1 ring-red-100 dark:ring-red-900">
          {error}
        </p>
      )}

      {bookings === null && !error && (
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
      )}

      {bookings?.length === 0 && (
        <div className="card animate-fade-up mt-6 px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 dark:bg-brand-600/20 text-brand-600 dark:text-brand-100">
            <Icon name="ticket" className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold">No bookings yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            When you book tickets, they'll show up here as stubs you can
            review or cancel.
          </p>
          <Link to="/" className="btn-primary mt-6">
            Browse events <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {(bookings || []).map((b, i) => {
          const cancellable =
            b.status === "confirmed" && new Date(b.event_start_time) > new Date();
          const date = new Date(b.event_start_time);
          return (
            <article
              key={b.id}
              className={`card animate-fade-up flex overflow-hidden transition hover:shadow-lift ${
                b.status === "cancelled" ? "opacity-70" : ""
              }`}
              style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
            >
              {/* Date stub */}
              <div
                className={`flex w-24 shrink-0 flex-col items-center justify-center bg-gradient-to-br px-2 py-5 text-center text-white ${categoryTheme(
                  // event category isn't on the booking; theme by status
                  b.status === "confirmed" ? "conference" : "theatre"
                )}`}
              >
                <span className="text-3xl font-extrabold leading-none">{date.getDate()}</span>
                <span className="mt-1 text-xs font-bold uppercase tracking-widest">
                  {date.toLocaleString("en-IN", { month: "short" })}
                </span>
                <span className="mt-1 text-[11px] font-medium text-white/80">
                  {date.toLocaleString("en-IN", { weekday: "short" })} · {formatTime(b.event_start_time)}
                </span>
              </div>

              {/* Perforation */}
              <div className="relative w-0 border-l-2 border-dashed border-slate-200 dark:border-slate-700">
                <span className="absolute -left-[9px] -top-2 h-4 w-4 rounded-full bg-slate-50 dark:bg-slate-950 ring-1 ring-slate-200 dark:ring-slate-700" />
                <span className="absolute -bottom-2 -left-[9px] h-4 w-4 rounded-full bg-slate-50 dark:bg-slate-950 ring-1 ring-slate-200 dark:ring-slate-700" />
              </div>

              <div className="min-w-0 flex-1 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-[17px] font-bold leading-snug tracking-tight">
                    {b.event_name}
                  </h2>
                  <span
                    className={`badge ${
                      b.status === "confirmed"
                        ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {b.event_code} · {formatDate(b.event_start_time)}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                    <Icon name="ticket" className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                    {b.tickets} ticket{b.tickets === 1 ? "" : "s"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                    <Icon name="wallet" className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                    {formatPrice(b.total_price)}
                  </span>
                  <span className="text-slate-400 dark:text-slate-500">
                    Booked {formatDate(b.created_at)}
                  </span>
                </div>

                {cancellable &&
                  (confirmingId === b.id ? (
                    <div className="animate-fade-in mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950 px-3.5 py-2.5 ring-1 ring-red-100 dark:ring-red-900">
                      <span className="text-sm font-medium text-red-800 dark:text-red-200">
                        Cancel this booking and free {b.tickets} seat{b.tickets === 1 ? "" : "s"}?
                      </span>
                      <span className="ml-auto flex gap-2">
                        <button
                          onClick={() => setConfirmingId(null)}
                          className="btn-ghost px-3 py-1.5 text-xs"
                        >
                          Keep booking
                        </button>
                        <button
                          onClick={() => cancel(b)}
                          disabled={cancellingId === b.id}
                          className="btn-danger px-3 py-1.5 text-xs"
                        >
                          {cancellingId === b.id ? <Spinner className="h-3.5 w-3.5" /> : null}
                          Yes, cancel
                        </button>
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmingId(b.id)}
                      className="mt-4 text-sm font-semibold text-red-600 transition hover:text-red-700 hover:underline"
                    >
                      Cancel booking
                    </button>
                  ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
