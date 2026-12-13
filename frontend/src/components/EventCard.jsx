import { useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice, formatTime } from "../api.js";
import BookingModal from "./BookingModal.jsx";
import { Icon } from "./icons.jsx";
import Stepper from "./Stepper.jsx";

// Per-category banner artwork: layered gradients + oversized initial,
// so cards look designed without depending on external images.
const THEMES = {
  concert: "from-fuchsia-600 via-purple-600 to-indigo-700",
  conference: "from-sky-600 via-blue-700 to-indigo-800",
  sports: "from-emerald-500 via-teal-600 to-cyan-700",
  theatre: "from-rose-600 via-red-600 to-orange-600",
  workshop: "from-amber-500 via-orange-600 to-rose-600",
};

export function categoryTheme(category) {
  return THEMES[category] || "from-slate-700 via-slate-800 to-ink";
}

export default function EventCard({ event, index = 0, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const soldOut = event.available_seats === 0;
  const started = new Date(event.start_time) <= new Date();
  const pctBooked = event.total_seats
    ? Math.round((event.booked_seats / event.total_seats) * 100)
    : 0;
  const date = new Date(event.start_time);

  return (
    <article
      className="card animate-fade-up group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      {/* Banner */}
      <Link to={`/events/${event.id}`} className="relative block overflow-hidden">
        <div
          className={`relative h-36 bg-gradient-to-br ${categoryTheme(event.category)} transition-transform duration-500 group-hover:scale-[1.04]`}
        >
          <span className="absolute -right-3 -top-8 select-none text-[120px] font-extrabold leading-none text-white/10">
            {event.name.charAt(0)}
          </span>
          <span className="absolute -left-10 -bottom-16 h-40 w-40 rounded-full bg-white/10 blur-xl" />
          <span className="badge absolute left-4 top-4 bg-white/90 text-slate-900 backdrop-blur">
            {event.category}
          </span>
          <span className="absolute bottom-4 right-4 rounded-xl bg-ink/70 px-3 py-1.5 text-sm font-bold text-white backdrop-blur">
            {event.ticket_price === 0 ? "Free" : formatPrice(event.ticket_price)}
          </span>
          {/* Date chip */}
          <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 px-2.5 py-1.5 shadow-sm">
            <span className="text-center leading-none">
              <span className="block text-base font-extrabold text-ink dark:text-slate-100">{date.getDate()}</span>
              <span className="block text-[10px] font-bold uppercase tracking-wide text-red-600">
                {date.toLocaleString("en-IN", { month: "short" })}
              </span>
            </span>
            <span className="h-7 w-px bg-slate-200" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {date.toLocaleString("en-IN", { weekday: "short" })}
              <br />
              {formatTime(event.start_time)}
            </span>
          </span>
        </div>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <Link
          to={`/events/${event.id}`}
          className="text-[17px] font-bold leading-snug tracking-tight transition hover:text-brand-700"
        >
          {event.name}
        </Link>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {event.description}
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Icon name="pin" className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
          <span className="truncate">{event.venue}</span>
        </p>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className={soldOut ? "font-bold text-red-600" : "text-slate-500 dark:text-slate-400"}>
              {soldOut
                ? "Sold out"
                : event.available_seats <= 10
                  ? `Only ${event.available_seats} seats left`
                  : `${event.available_seats} seats available`}
            </span>
            <span className="text-slate-400 dark:text-slate-500">{pctBooked}% booked</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                soldOut ? "bg-red-500" : pctBooked > 75 ? "bg-amber-500" : "bg-emerald-500"
              }`}
              style={{ width: `${pctBooked}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5 border-t border-slate-100 dark:border-slate-800 pt-4">
          <Stepper
            value={tickets}
            onChange={setTickets}
            max={event.available_seats}
            disabled={soldOut || started}
          />
          <button
            onClick={() => setShowModal(true)}
            disabled={soldOut || started}
            className="btn-primary flex-1"
          >
            <Icon name="ticket" className="h-4 w-4" />
            {soldOut ? "Sold out" : started ? "Event started" : "Book tickets"}
          </button>
        </div>
      </div>

      {showModal && (
        <BookingModal
          event={event}
          initialTickets={tickets}
          onClose={() => setShowModal(false)}
          onBooked={onBooked}
        />
      )}
    </article>
  );
}
