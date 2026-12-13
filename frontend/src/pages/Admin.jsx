import { useEffect, useState } from "react";
import { api, formatDateTime, formatPrice } from "../api.js";

// Admin page: add, update and delete events, and add seats.
// Log in with the seeded admin account (admin@example.com / admin123);
// the backend rejects these calls for non-admin users with 403.

const EMPTY = {
  code: "", name: "", description: "", venue: "", category: "concert",
  start_time: "", ticket_price: 499, total_seats: 50,
};

export default function Admin() {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [events, setEvents] = useState([]);
  const [extraSeats, setExtraSeats] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function load() {
    api.listEvents().then(setEvents).catch((err) => setError(err.message));
  }

  useEffect(load, []);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  function payload() {
    return {
      ...form,
      ticket_price: Number(form.ticket_price),
      total_seats: Number(form.total_seats),
      start_time: new Date(form.start_time).toISOString(),
    };
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      if (editingId) {
        const updated = await api.updateEvent(editingId, payload());
        setMessage(`Updated event ${updated.code}.`);
      } else {
        const created = await api.createEvent(payload());
        setMessage(`Created event ${created.code}.`);
      }
      setForm(EMPTY);
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  function edit(event) {
    setEditingId(event.id);
    setForm({
      code: event.code,
      name: event.name,
      description: event.description,
      venue: event.venue,
      category: event.category,
      // datetime-local needs local wall-clock time, not UTC
      start_time: new Date(
        new Date(event.start_time).getTime() -
          new Date().getTimezoneOffset() * 60000
      )
        .toISOString()
        .slice(0, 16),
      ticket_price: event.ticket_price,
      total_seats: event.total_seats,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(event) {
    if (!window.confirm(`Delete "${event.name}" (${event.code})?`)) return;
    setError("");
    try {
      await api.deleteEvent(event.id);
      setMessage(`Deleted event ${event.code}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addSeats(event) {
    const seats = Number(extraSeats[event.id] || 0);
    if (!seats) return;
    setError("");
    try {
      const updated = await api.addSeats(event.id, seats);
      setMessage(`${updated.code} now has ${updated.total_seats} seats.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const input =
    "w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight">Admin</h1>
      <p className="mt-1 text-slate-500">Add, update and delete events, and add seats.</p>

      {message && <p className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <form
        onSubmit={submit}
        className="mt-6 grid gap-3 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2"
      >
        <h2 className="text-lg font-bold sm:col-span-2">
          {editingId ? "Update event" : "Add event"}
        </h2>
        <input required value={form.code} onChange={update("code")} placeholder="Event code (e.g. GIG-2027)" className={input} />
        <input required value={form.name} onChange={update("name")} placeholder="Event name" className={input} />
        <input value={form.description} onChange={update("description")} placeholder="Description" className={`${input} sm:col-span-2`} />
        <input required value={form.venue} onChange={update("venue")} placeholder="Venue" className={input} />
        <select value={form.category} onChange={update("category")} className={input}>
          {["concert", "conference", "sports", "theatre", "workshop"].map((c) => (
            <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
        <input required type="datetime-local" value={form.start_time} onChange={update("start_time")} className={input} />
        <input required type="number" min="0" step="0.01" value={form.ticket_price} onChange={update("ticket_price")} placeholder="Ticket price ₹" className={input} />
        <input required type="number" min="1" value={form.total_seats} onChange={update("total_seats")} placeholder="Total seats" className={input} />
        <div className="flex gap-2">
          <button className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700">
            {editingId ? "Save changes" : "Create event"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => { setEditingId(null); setForm(EMPTY); }}
              className="rounded-lg bg-slate-100 px-4 py-2.5 font-semibold hover:bg-slate-200"
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <h2 className="mt-8 text-xl font-bold">Upcoming events</h2>
      <div className="mt-3 grid gap-3">
        {events.map((event) => (
          <article
            key={event.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
          >
            <div>
              <p className="font-bold">{event.name} <span className="text-sm font-normal text-slate-400">{event.code}</span></p>
              <p className="text-sm text-slate-500">
                {event.venue} · {formatDateTime(event.start_time)} · {formatPrice(event.ticket_price)} ·{" "}
                {event.available_seats}/{event.total_seats} seats left
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number" min="1" placeholder="+ seats"
                value={extraSeats[event.id] || ""}
                onChange={(e) => setExtraSeats({ ...extraSeats, [event.id]: e.target.value })}
                className="w-24 rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              />
              <button onClick={() => addSeats(event)} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                Add seats
              </button>
              <button onClick={() => edit(event)} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700">
                Edit
              </button>
              <button onClick={() => remove(event)} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700">
                Delete
              </button>
            </div>
          </article>
        ))}
        {events.length === 0 && <p className="text-slate-500">No upcoming events yet — add one above.</p>}
      </div>
    </div>
  );
}
