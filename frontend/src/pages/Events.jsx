import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Events() {
  const [events, setEvents] = useState(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  async function search(e) {
    e.preventDefault();
    setError("");
    try {
      setEvents(await api.listEvents(query.trim() || undefined));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Upcoming events</h1>
      <form onSubmit={search} className="mb-6 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search events..."
          className="flex-1 rounded border px-3 py-2"
        />
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Search</button>
      </form>
      {error && <p className="mb-4 text-red-600">{error}</p>}
      {events === null && (
        <p className="text-gray-500">Search to load events, or leave the box empty and hit Search.</p>
      )}
      <div className="grid gap-4">
        {(events || []).map((event) => (
          <Link
            key={event.code}
            to={`/events/${event.code}`}
            className="rounded border bg-white p-4 shadow-sm hover:shadow"
          >
            <div className="flex justify-between">
              <h2 className="font-semibold">{event.title}</h2>
              <span className="text-sm text-gray-500">{event.available_seats} seats left</span>
            </div>
            <p className="text-sm text-gray-600">
              {event.venue} · {new Date(event.start_time).toLocaleString()}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
