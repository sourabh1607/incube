import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDateTime, formatPrice } from "../api.js";

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function load() {
    api.getEvent(id).then(setEvent).catch((err) => setError(err.message));
  }

  useEffect(load, [id]);

  async function book(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const booking = await api.book(id, Number(tickets));
      setMessage(
        `Booked ${booking.tickets} ticket(s) for ${formatPrice(booking.total_price)} — see My bookings.`
      );
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!event && !error) return <p className="text-slate-500">Loading…</p>;
  if (!event) return <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>;

  const soldOut = event.available_seats === 0;
  const started = new Date(event.start_time) <= new Date();

  return (
    <div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <Link to="/" className="text-sm font-medium text-indigo-600 hover:underline">← All events</Link>
      <div className="mt-4 flex items-start justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">{event.name}</h1>
        <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold capitalize text-violet-700">
          {event.category}
        </span>
      </div>
      <p className="mt-2 text-slate-600">{event.description}</p>

      <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-slate-400">Venue</dt><dd className="font-medium">{event.venue}</dd></div>
        <div><dt className="text-slate-400">Date & time</dt><dd className="font-medium">{formatDateTime(event.start_time)}</dd></div>
        <div><dt className="text-slate-400">Ticket price</dt><dd className="font-medium">{formatPrice(event.ticket_price)}</dd></div>
        <div><dt className="text-slate-400">Availability</dt>
          <dd className="font-medium">{event.available_seats} of {event.total_seats} seats left</dd></div>
        <div><dt className="text-slate-400">Event code</dt><dd className="font-medium">{event.code}</dd></div>
      </dl>

      <form onSubmit={book} className="mt-6 flex items-center gap-2">
        <input
          type="number" min="1" max={event.available_seats} value={tickets}
          onChange={(e) => setTickets(e.target.value)}
          disabled={soldOut || started}
          aria-label="Number of tickets"
          className="w-24 rounded-lg border border-slate-300 px-3 py-2.5 disabled:bg-slate-100"
        />
        <button
          disabled={soldOut || started}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {soldOut ? "Sold out" : started ? "Already started" : `Book · ${formatPrice(event.ticket_price * Number(tickets || 0))}`}
        </button>
      </form>

      {message && <p className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
