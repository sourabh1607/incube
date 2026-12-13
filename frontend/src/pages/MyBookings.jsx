import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function MyBookings() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");

  function load() {
    api
      .myBookings()
      .then(setBookings)
      .catch((err) => setError(err.message));
  }

  useEffect(load, []);

  async function cancel(id) {
    setError("");
    try {
      await api.cancelBooking(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <p className="text-red-600">{error}</p>;
  if (!bookings) return <p>Loading...</p>;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">My bookings</h1>
      {bookings.length === 0 && <p className="text-gray-500">No bookings yet.</p>}
      <div className="grid gap-3">
        {bookings.map((b) => (
          <div key={b.id} className="flex items-center justify-between rounded border bg-white p-4">
            <div>
              <span className="font-semibold">{b.event_code}</span>
              <span className="ml-3 text-sm text-gray-600">
                {b.seats} seat(s) · {b.status}
              </span>
            </div>
            {b.status === "active" && (
              <button
                onClick={() => cancel(b.id)}
                className="rounded bg-red-600 px-3 py-1 text-sm text-white"
              >
                Cancel
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
