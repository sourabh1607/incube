import { useEffect, useState } from "react";
import { api, formatDate, formatPrice, formatTime } from "../api.js";
import { Icon, Spinner } from "../components/icons.jsx";
import { useToast } from "../components/Toast.jsx";

// Admin page: add, update and delete events, and add seats.
// Only reachable by admin accounts (nav + route are role-gated, and
// the backend rejects non-admin calls with 403 regardless).

const EMPTY = {
  code: "", name: "", description: "", venue: "", category: "concert",
  start_time: "", ticket_price: 499, total_seats: 50,
};
const CATEGORIES = ["concert", "conference", "sports", "theatre", "workshop"];

export default function Admin() {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [events, setEvents] = useState(null);
  const [extraSeats, setExtraSeats] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  function load() {
    api.listEvents().then(setEvents).catch((err) => setError(err.message));
  }

  useEffect(load, []);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const payload = {
      ...form,
      ticket_price: Number(form.ticket_price),
      total_seats: Number(form.total_seats),
      start_time: new Date(form.start_time).toISOString(),
    };
    try {
      if (editingId) {
        const updated = await api.updateEvent(editingId, payload);
        toast(`Updated "${updated.name}"`);
      } else {
        const created = await api.createEvent(payload);
        toast(`Created "${created.name}" (${created.code})`);
      }
      setForm(EMPTY);
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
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
    if (!window.confirm(`Delete "${event.name}" (${event.code})? This cannot be undone.`)) {
      return;
    }
    try {
      await api.deleteEvent(event.id);
      toast(`Deleted "${event.name}"`);
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function addSeats(event) {
    const seats = Number(extraSeats[event.id] || 0);
    if (!seats || seats < 1) {
      toast("Enter how many seats to add first", "error");
      return;
    }
    try {
      const updated = await api.addSeats(event.id, seats);
      toast(`${updated.code} now has ${updated.total_seats} seats`);
      setExtraSeats({ ...extraSeats, [event.id]: "" });
      load();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  const stats = [
    ["calendar", "Upcoming events", events?.length ?? "—"],
    ["ticket", "Seats on sale", events?.reduce((s, e) => s + e.total_seats, 0).toLocaleString("en-IN") ?? "—"],
    ["users", "Tickets booked", events?.reduce((s, e) => s + e.booked_seats, 0).toLocaleString("en-IN") ?? "—"],
    ["wallet", "Gross value booked", events ? formatPrice(events.reduce((s, e) => s + e.booked_seats * e.ticket_price, 0)) : "—"],
  ];

  return (
    <div className="animate-fade-up">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
          <Icon name="shield" className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Admin</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Add, update and delete events, and add seats.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([icon, label, value], i) => (
          <div
            key={label}
            className="card animate-fade-up flex items-center gap-3.5 p-4"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-600/20 text-brand-600 dark:text-brand-100">
              <Icon name={icon} className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-lg font-extrabold leading-tight">{value}</span>
              <span className="block text-xs font-medium text-slate-400 dark:text-slate-500">{label}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Create / edit form */}
      <form onSubmit={submit} className="card mt-6 p-6 sm:p-8">
        <h2 className="text-lg font-extrabold tracking-tight">
          {editingId ? "Update event" : "Add a new event"}
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="code" className="label">Event code (unique)</label>
            <input id="code" required value={form.code} onChange={update("code")}
              placeholder="e.g. GIG-2027" className="input" />
          </div>
          <div>
            <label htmlFor="name" className="label">Event name</label>
            <input id="name" required value={form.name} onChange={update("name")}
              placeholder="e.g. Indie Music Night" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="description" className="label">Description</label>
            <textarea id="description" rows={2} value={form.description}
              onChange={update("description")}
              placeholder="What should attendees expect?" className="input resize-none" />
          </div>
          <div>
            <label htmlFor="venue" className="label">Venue</label>
            <input id="venue" required value={form.venue} onChange={update("venue")}
              placeholder="e.g. Skyline Rooftop, Bengaluru" className="input" />
          </div>
          <div>
            <label htmlFor="category" className="label">Category</label>
            <select id="category" value={form.category} onChange={update("category")} className="input capitalize">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="start" className="label">Date & time</label>
            <input id="start" required type="datetime-local" value={form.start_time}
              onChange={update("start_time")} className="input" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="price" className="label">Price ₹</label>
              <input id="price" required type="number" min="0" step="0.01"
                value={form.ticket_price} onChange={update("ticket_price")} className="input" />
            </div>
            <div>
              <label htmlFor="seats" className="label">Total seats</label>
              <input id="seats" required type="number" min="1"
                value={form.total_seats} onChange={update("total_seats")} className="input" />
            </div>
          </div>
        </div>

        {error && (
          <p className="animate-fade-in mt-4 rounded-xl bg-red-50 dark:bg-red-950 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:text-red-300 ring-1 ring-red-100 dark:ring-red-900">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-2">
          <button disabled={busy} className="btn-primary px-6 py-3">
            {busy ? <Spinner /> : <Icon name={editingId ? "check" : "plus"} className="h-4 w-4" />}
            {editingId ? "Save changes" : "Create event"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY);
              }}
              className="btn-ghost px-5 py-3"
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {/* Event list */}
      <h2 className="mt-9 text-xl font-extrabold tracking-tight">Upcoming events</h2>
      {events === null ? (
        <div className="mt-4 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-24 rounded-2xl" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="card mt-4 px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          No upcoming events yet — add your first one above.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {events.map((event, i) => {
            const pct = event.total_seats
              ? Math.round((event.booked_seats / event.total_seats) * 100)
              : 0;
            return (
              <article
                key={event.id}
                className="card animate-fade-up flex flex-wrap items-center gap-x-5 gap-y-4 p-5 transition hover:shadow-lift"
                style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
              >
                <div className="min-w-[220px] flex-1">
                  <p className="font-bold leading-snug">
                    {event.name}{" "}
                    <span className="ml-1 rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {event.code}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {event.venue} · {formatDate(event.start_time)} · {formatTime(event.start_time)} ·{" "}
                    {event.ticket_price === 0 ? "Free" : formatPrice(event.ticket_price)}
                  </p>
                  <div className="mt-2.5 flex max-w-xs items-center gap-2.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-brand-600 transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="whitespace-nowrap text-xs font-medium text-slate-400 dark:text-slate-500">
                      {event.booked_seats}/{event.total_seats} booked
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex overflow-hidden rounded-xl ring-1 ring-slate-200 dark:ring-slate-700 focus-within:ring-2 focus-within:ring-brand-500">
                    <input
                      type="number"
                      min="1"
                      placeholder="+ seats"
                      aria-label={`Seats to add to ${event.name}`}
                      value={extraSeats[event.id] || ""}
                      onChange={(e) =>
                        setExtraSeats({ ...extraSeats, [event.id]: e.target.value })
                      }
                      className="w-20 bg-transparent px-3 py-2.5 text-sm focus:outline-none"
                    />
                    <button
                      onClick={() => addSeats(event)}
                      className="bg-emerald-600 px-3.5 text-sm font-semibold text-white transition hover:bg-emerald-700 active:scale-[0.98]"
                    >
                      Add
                    </button>
                  </div>
                  <button onClick={() => edit(event)} className="btn-dark">
                    <Icon name="pencil" className="h-4 w-4" /> Edit
                  </button>
                  <button
                    onClick={() => remove(event)}
                    disabled={event.booked_seats > 0}
                    title={
                      event.booked_seats > 0
                        ? "Events with confirmed bookings cannot be deleted"
                        : "Delete event"
                    }
                    className="btn-danger"
                  >
                    <Icon name="trash" className="h-4 w-4" /> Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
