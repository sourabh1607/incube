import { useState } from "react";
import { api } from "../api.js";

// Admin page: create events. Register an admin user via the API first:
//   POST /auth/register {"email": "...", "password": "...", "is_admin": true}
export default function Admin() {
  const [form, setForm] = useState({
    code: "",
    title: "",
    description: "",
    venue: "",
    start_time: "",
    total_seats: 50,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const created = await api.createEvent({
        ...form,
        total_seats: Number(form.total_seats),
        start_time: new Date(form.start_time).toISOString(),
      });
      setMessage(`Created event ${created.code}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-4 text-2xl font-bold">Admin — create event</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input required value={form.code} onChange={update("code")} placeholder="Event code (e.g. CONF-2027)" className="rounded border px-3 py-2" />
        <input required value={form.title} onChange={update("title")} placeholder="Title" className="rounded border px-3 py-2" />
        <input value={form.description} onChange={update("description")} placeholder="Description" className="rounded border px-3 py-2" />
        <input required value={form.venue} onChange={update("venue")} placeholder="Venue" className="rounded border px-3 py-2" />
        <input required type="datetime-local" value={form.start_time} onChange={update("start_time")} className="rounded border px-3 py-2" />
        <input required type="number" min="1" value={form.total_seats} onChange={update("total_seats")} className="rounded border px-3 py-2" />
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Create event</button>
      </form>
      {message && <p className="mt-3 text-green-700">{message}</p>}
      {error && <p className="mt-3 text-red-600">{error}</p>}
    </div>
  );
}
