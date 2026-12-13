import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, getToken } from "../api.js";

export default function EventDetail() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState(1);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    api
      .getEvent(code)
      .then(setEvent)
      .catch((err) => setError(err.message));
  }, [code]);

  async function book(e) {
    e.preventDefault();
    setError("");
    if (!getToken()) {
      navigate("/login");
      return;
    }
    try {
      await api.book(code, Number(seats));
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <p className="text-red-600">{error}</p>;
  if (!event) return <p>Loading...</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold">{event.title}</h1>
      <p className="mt-1 text-gray-600">
        {event.venue} · {new Date(event.start_time).toLocaleString()}
      </p>
      <p className="mt-4">{event.description}</p>
      <p className="mt-2 text-sm">
        {event.available_seats} of {event.total_seats} seats available
      </p>

      {done ? (
        <p className="mt-6 rounded bg-green-100 px-4 py-3 text-green-800">
          Booked! See it under <a className="underline" href="/bookings">My bookings</a>.
        </p>
      ) : (
        <form onSubmit={book} className="mt-6 flex items-center gap-2">
          <input
            type="number"
            min="1"
            max={event.available_seats}
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="w-20 rounded border px-3 py-2"
          />
          <button className="rounded bg-blue-600 px-4 py-2 text-white">Book seats</button>
        </form>
      )}
      {error && <p className="mt-3 text-red-600">{error}</p>}
    </div>
  );
}
