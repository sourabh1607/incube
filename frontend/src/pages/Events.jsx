import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDateTime, formatPrice } from "../api.js";

const CATEGORIES = ["", "concert", "conference", "sports", "theatre", "workshop"];

function EventCard({ event, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const soldOut = event.available_seats === 0;
  const started = new Date(event.start_time) <= new Date();
  const pctBooked = event.total_seats
    ? Math.round((event.booked_seats / event.total_seats) * 100)
    : 0;

  async function book() {
    setError("");
    setMessage("");
    try {
      const booking = await api.book(event.id, Number(tickets));
      setMessage(
        `Booked ${booking.tickets} ticket(s) for ${formatPrice(booking.total_price)}.`
      );
      onBooked();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold capitalize text-violet-700">
          {event.category}
        </span>
        <span className="text-lg font-bold text-indigo-700">
          {formatPrice(event.ticket_price)}
        </span>
      </div>

      <Link to={`/events/${event.id}`} className="mt-3 text-lg font-bold hover:text-indigo-700">
        {event.name}
      </Link>
      <p className="mt-1 line-clamp-2 text-sm text-slate-500">{event.description}</p>
      <p className="mt-3 text-sm text-slate-600">📍 {event.venue}</p>
      <p className="text-sm text-slate-600">🗓️ {formatDateTime(event.start_time)}</p>

      <div className="mt-4">
        <div className="flex justify-between text-xs text-slate-500">
          <span>{soldOut ? "Sold out" : `${event.available_seats} seats left`}</span>
          <span>{event.booked_seats}/{event.total_seats} booked</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${soldOut ? "bg-red-400" : "bg-indigo-500"}`}
            style={{ width: `${pctBooked}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <input
          type="number" min="1" max={event.available_seats} value={tickets}
          onChange={(e) => setTickets(e.target.value)}
          disabled={soldOut || started}
          aria-label="Number of tickets"
          className="w-20 rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100"
        />
        <button
          onClick={book}
          disabled={soldOut || started}
          className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {soldOut ? "Sold out" : started ? "Already started" : "Book tickets"}
        </button>
      </div>

      {message && <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </article>
  );
}

export default function Events() {
  const [events, setEvents] = useState(null);
  const [filters, setFilters] = useState({ q: "", category: "", max_price: "", date_from: "" });
  const [error, setError] = useState("");

  async function load(params) {
    setError("");
    try {
      setEvents(params ? await api.searchEvents(params) : await api.listEvents());
    } catch (err) {
      setError(err.message);
      setEvents([]);
    }
  }

  useEffect(() => { load(); }, []);

  function search(e) {
    e.preventDefault();
    load({
      ...filters,
      date_from: filters.date_from ? new Date(filters.date_from).toISOString() : "",
    });
  }

  const input =
    "rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight">Upcoming events</h1>
      <p className="mt-1 text-slate-500">Find an event, pick your seats, book in seconds.</p>

      <form onSubmit={search} className="mt-6 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]">
        <input
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          placeholder="Search by name or venue…"
          className={input}
        />
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className={input}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c ? c[0].toUpperCase() + c.slice(1) : "All categories"}</option>
          ))}
        </select>
        <input
          type="number" min="0" value={filters.max_price}
          onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
          placeholder="Max price ₹"
          className={`${input} w-32`}
        />
        <input
          type="date" value={filters.date_from}
          onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
          className={input}
          aria-label="From date"
        />
        <button className="rounded-lg bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-700">
          Search
        </button>
      </form>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {events === null && <p className="mt-8 text-slate-500">Loading events…</p>}
      {events?.length === 0 && (
        <p className="mt-8 rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">
          No upcoming events match. Try clearing the filters.
        </p>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {(events || []).map((event) => (
          <EventCard key={event.id} event={event} onBooked={() => load()} />
        ))}
      </div>
    </div>
  );
}
