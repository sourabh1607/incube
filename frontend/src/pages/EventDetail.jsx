import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDate, formatPrice, formatTime } from "../api.js";
import BookingModal from "../components/BookingModal.jsx";
import { categoryTheme } from "../components/EventCard.jsx";
import { Icon } from "../components/icons.jsx";
import Stepper from "../components/Stepper.jsx";

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");

  function load() {
    api.getEvent(id).then(setEvent).catch((err) => setError(err.message));
  }

  useEffect(load, [id]);

  if (!event && !error) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-56 rounded-3xl" />
        <div className="skeleton h-8 w-1/2 rounded" />
        <div className="skeleton h-24 rounded-2xl" />
      </div>
    );
  }
  if (!event) {
    return (
      <div className="card animate-fade-up mx-auto max-w-md px-6 py-14 text-center">
        <h1 className="text-xl font-extrabold">Event not found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{error}</p>
        <Link to="/" className="btn-dark mt-6">
          <Icon name="arrowLeft" className="h-4 w-4" /> Back to events
        </Link>
      </div>
    );
  }

  const soldOut = event.available_seats === 0;
  const started = new Date(event.start_time) <= new Date();
  const pctBooked = event.total_seats
    ? Math.round((event.booked_seats / event.total_seats) * 100)
    : 0;

  const facts = [
    ["calendar", "Date", formatDate(event.start_time)],
    ["clock", "Starts", formatTime(event.start_time)],
    ["pin", "Venue", event.venue],
    ["ticket", "Event code", event.code],
  ];

  return (
    <div className="animate-fade-up">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 transition hover:text-brand-700"
      >
        <Icon name="arrowLeft" className="h-4 w-4" /> All events
      </Link>

      {/* Banner */}
      <section
        className={`relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br ${categoryTheme(event.category)} px-6 py-12 text-white sm:px-10`}
      >
        <span className="absolute -right-6 -top-14 select-none text-[180px] font-extrabold leading-none text-white/10">
          {event.name.charAt(0)}
        </span>
        <span className="absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="badge bg-white/90 text-slate-900">{event.category}</span>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            {event.name}
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[15px] font-medium text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="calendar" className="h-5 w-5" />
              {formatDate(event.start_time)} · {formatTime(event.start_time)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="pin" className="h-5 w-5" /> {event.venue}
            </span>
          </p>
        </div>
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        {/* Details */}
        <section className="card p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight">About this event</h2>
          <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-300">
            {event.description || "No description provided for this event."}
          </p>

          <dl className="mt-7 grid gap-4 sm:grid-cols-2">
            {facts.map(([icon, label, value]) => (
              <div key={label} className="flex items-start gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800 px-4 py-3.5 ring-1 ring-slate-100 dark:ring-slate-800">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-100 shadow-sm ring-1 ring-slate-100 dark:ring-slate-800">
                  <Icon name={icon} className="h-5 w-5" />
                </span>
                <span>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {label}
                  </dt>
                  <dd className="mt-0.5 font-semibold">{value}</dd>
                </span>
              </div>
            ))}
          </dl>

          <div className="mt-7">
            <div className="flex justify-between text-sm font-medium">
              <span className={soldOut ? "font-bold text-red-600" : "text-slate-600 dark:text-slate-300"}>
                {soldOut ? "Sold out" : `${event.available_seats} seats remaining`}
              </span>
              <span className="text-slate-400 dark:text-slate-500">
                {event.booked_seats} of {event.total_seats} booked
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  soldOut ? "bg-red-500" : pctBooked > 75 ? "bg-amber-500" : "bg-emerald-500"
                }`}
                style={{ width: `${pctBooked}%` }}
              />
            </div>
          </div>
        </section>

        {/* Booking panel */}
        <aside className="card sticky top-24 p-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Ticket price
              </p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight">
                {event.ticket_price === 0 ? "Free" : formatPrice(event.ticket_price)}
              </p>
            </div>
            <span
              className={`badge ${
                soldOut
                  ? "bg-red-100 text-red-700 dark:text-red-300"
                  : started
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    : "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {soldOut ? "Sold out" : started ? "Started" : "On sale"}
            </span>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <span className="text-sm font-semibold">Tickets</span>
            <Stepper
              value={tickets}
              onChange={setTickets}
              max={event.available_seats}
              disabled={soldOut || started}
            />
          </div>

          <dl className="mt-5 space-y-1.5 border-t border-dashed border-slate-200 dark:border-slate-700 pt-4 text-sm">
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>{formatPrice(event.ticket_price)} × {tickets}</span>
              <span>{formatPrice(event.ticket_price * tickets)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold">
              <span>Total</span>
              <span>{formatPrice(event.ticket_price * tickets)}</span>
            </div>
          </dl>

          <button
            onClick={() => setShowModal(true)}
            disabled={soldOut || started}
            className="btn-primary mt-6 w-full py-3"
          >
            <Icon name="ticket" className="h-4 w-4" />
            {soldOut ? "Sold out" : started ? "Event already started" : "Review & book"}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400 dark:text-slate-500">
            <Icon name="check" className="h-3.5 w-3.5 text-emerald-500" />
            Nothing is charged until you confirm on the next step.
          </p>
        </aside>
      </div>

      {showModal && (
        <BookingModal
          event={event}
          initialTickets={tickets}
          onClose={() => setShowModal(false)}
          onBooked={load}
        />
      )}
    </div>
  );
}
