import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { api, formatDate, formatPrice, formatTime } from "../api.js";
import { Icon, Spinner } from "./icons.jsx";
import Stepper from "./Stepper.jsx";
import { useToast } from "./Toast.jsx";

// Two-step booking: pressing "Book" only opens this review dialog.
// Nothing is booked until the user confirms the summary here.
export default function BookingModal({ event, initialTickets = 1, onClose, onBooked }) {
  const [tickets, setTickets] = useState(
    Math.max(1, Math.min(initialTickets, event.available_seats || 1))
  );
  const [state, setState] = useState("review"); // review | booking | done
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState("");
  const toast = useToast();

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && state !== "booking" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, state]);

  async function confirm() {
    setState("booking");
    setError("");
    try {
      const result = await api.book(event.id, tickets);
      setBooking(result);
      setState("done");
      toast(`Booked ${result.tickets} ticket(s) for ${event.name}`);
      onBooked?.();
    } catch (err) {
      setError(err.message);
      setState("review");
    }
  }

  const total = event.ticket_price * tickets;

  // Portal to <body>: cards use transforms/overflow-hidden for hover
  // and entrance animations, which would clip a fixed-position modal.
  return createPortal(
    <div
      className="animate-fade-in fixed inset-0 z-[60] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={() => state !== "booking" && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={`Book tickets for ${event.name}`}
    >
      <div
        className="animate-modal-in w-full max-w-md overflow-hidden rounded-t-3xl bg-white dark:bg-slate-900 shadow-lift sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {state === "done" ? (
          <div className="px-6 py-10 text-center">
            <span className="animate-pop-in mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600">
              <Icon name="check" className="h-8 w-8" strokeWidth={2.4} />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold tracking-tight">You're in!</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {booking.tickets} ticket(s) for <strong className="text-ink dark:text-slate-100">{event.name}</strong>
              <br />
              {formatDate(event.start_time)} · {formatTime(event.start_time)} · {event.venue}
              <br />
              Total paid: <strong className="text-ink dark:text-slate-100">{formatPrice(booking.total_price)}</strong>
            </p>
            <div className="mt-7 flex gap-2">
              <button onClick={onClose} className="btn-ghost flex-1">Keep browsing</button>
              <Link to="/bookings" onClick={onClose} className="btn-primary flex-1">
                View my bookings
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 px-6 pt-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-100">
                  Review booking
                </p>
                <h2 className="mt-1 text-xl font-extrabold leading-snug tracking-tight">
                  {event.name}
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="rounded-full p-2 text-slate-400 dark:text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-ink dark:hover:text-white"
              >
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>

            <dl className="space-y-2.5 px-6 pt-4 text-sm">
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <Icon name="calendar" className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                {formatDate(event.start_time)} · {formatTime(event.start_time)}
              </div>
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <Icon name="pin" className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                {event.venue}
              </div>
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <Icon name="ticket" className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                {event.available_seats} seats remaining
              </div>
            </dl>

            <div className="mx-6 mt-5 flex items-center justify-between rounded-2xl bg-slate-50 dark:bg-slate-800 px-4 py-3 ring-1 ring-slate-100 dark:ring-slate-800">
              <div>
                <p className="text-sm font-semibold">Tickets</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatPrice(event.ticket_price)} each
                </p>
              </div>
              <Stepper
                value={tickets}
                onChange={setTickets}
                max={event.available_seats}
                disabled={state === "booking"}
              />
            </div>

            <div className="space-y-1.5 px-6 pt-4 text-sm">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>{formatPrice(event.ticket_price)} × {tickets}</span>
                <span>{formatPrice(total)}</span>
              </div>
              <div className="flex justify-between border-t border-dashed border-slate-200 dark:border-slate-700 pt-2.5 text-base font-extrabold">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {error && (
              <p className="mx-6 mt-4 rounded-xl bg-red-50 dark:bg-red-950 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                {error}
              </p>
            )}

            <div className="flex gap-2 px-6 py-6">
              <button onClick={onClose} disabled={state === "booking"} className="btn-ghost flex-1">
                Cancel
              </button>
              <button onClick={confirm} disabled={state === "booking"} className="btn-primary flex-[2]">
                {state === "booking" ? (
                  <><Spinner /> Booking…</>
                ) : (
                  <>Confirm booking · {formatPrice(total)}</>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}