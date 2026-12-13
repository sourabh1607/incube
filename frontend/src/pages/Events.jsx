import { useEffect, useState } from "react";
import { api } from "../api.js";
import EventCard from "../components/EventCard.jsx";
import { Icon, Spinner } from "../components/icons.jsx";

const CATEGORIES = ["all", "concert", "conference", "sports", "theatre", "workshop"];

function SkeletonCard() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton h-36" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-5 w-3/4 rounded" />
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-4 w-1/2 rounded" />
        <div className="skeleton h-10 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function Events() {
  const [events, setEvents] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [searching, setSearching] = useState(false);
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

  useEffect(() => {
    load();
  }, []);

  async function search(e) {
    e?.preventDefault();
    setSearching(true);
    await load({
      q: query.trim(),
      category: category === "all" ? "" : category,
      max_price: maxPrice,
      date_from: dateFrom ? new Date(dateFrom).toISOString() : "",
    });
    setSearching(false);
  }

  function pickCategory(next) {
    setCategory(next);
    load({
      q: query.trim(),
      category: next === "all" ? "" : next,
      max_price: maxPrice,
      date_from: dateFrom ? new Date(dateFrom).toISOString() : "",
    });
  }

  const totalSeats = (events || []).reduce((sum, e) => sum + e.available_seats, 0);

  return (
    <div>
      {/* Hero */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl bg-ink px-6 py-10 text-white sm:px-10">
        <span className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-brand-600/40 blur-3xl" />
        <span className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-fuchsia-600/30 blur-3xl" />
        <Icon
          name="ticket"
          className="animate-float-slow absolute right-8 top-8 hidden h-24 w-24 text-white/10 lg:block"
          strokeWidth={1}
        />
        <div className="relative max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-100">
            <Icon name="sparkles" className="h-4 w-4" />
            Live events, real seats
          </p>
          <h1 className="mt-3 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Find your next
            <span className="bg-gradient-to-r from-brand-100 via-fuchsia-300 to-amber-300 bg-clip-text text-transparent">
              {" "}unforgettable night
            </span>
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-300">
            Concerts, conferences, derbies and theatre — search upcoming
            events, check live seat availability, and book in two steps.
          </p>

          <form
            onSubmit={search}
            className="mt-7 flex flex-col gap-2 rounded-2xl bg-white dark:bg-slate-900 p-2 shadow-lift sm:flex-row"
          >
            <label className="relative flex-1">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by event name or venue…"
                className="w-full rounded-xl bg-transparent py-3 pl-11 pr-3 text-sm text-ink dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
            </label>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max price ₹"
              className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-3 text-sm text-ink dark:text-slate-100 placeholder:text-slate-400 focus:outline-none sm:w-32"
            />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-3 text-sm text-ink dark:text-slate-100 focus:outline-none"
            />
            <button className="btn-primary px-6 py-3" disabled={searching}>
              {searching ? <Spinner /> : <Icon name="search" className="h-4 w-4" />}
              Search
            </button>
          </form>

          {events && (
            <dl className="mt-7 flex gap-8 text-sm">
              <div>
                <dt className="text-slate-400 dark:text-slate-500">Upcoming events</dt>
                <dd className="text-xl font-extrabold">{events.length}</dd>
              </div>
              <div>
                <dt className="text-slate-400 dark:text-slate-500">Seats available</dt>
                <dd className="text-xl font-extrabold">{totalSeats.toLocaleString("en-IN")}</dd>
              </div>
              <div>
                <dt className="text-slate-400 dark:text-slate-500">Categories</dt>
                <dd className="text-xl font-extrabold">
                  {new Set(events.map((e) => e.category)).size}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </section>

      {/* Category pills */}
      <div className="animate-fade-up mt-7 flex flex-wrap items-center gap-2" style={{ animationDelay: "80ms" }}>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => pickCategory(c)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition-all duration-200 active:scale-95 ${
              category === c
                ? "bg-ink text-white shadow-md dark:bg-white dark:text-slate-900"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 ring-1 ring-slate-200 dark:ring-slate-700 hover:ring-slate-300"
            }`}
          >
            {c === "all" ? "All events" : c}
          </button>
        ))}
        {events && (
          <span className="ml-auto text-sm text-slate-400 dark:text-slate-500">
            {events.length} result{events.length === 1 ? "" : "s"}
          </span>
        )}
      </div>

      {error && (
        <p className="mt-5 rounded-xl bg-red-50 dark:bg-red-950 px-4 py-3 text-sm font-medium text-red-700 dark:text-red-300 ring-1 ring-red-100 dark:ring-red-900">
          {error}
        </p>
      )}

      {/* Grid */}
      {events === null ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="card animate-fade-up mt-6 px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
            <Icon name="search" className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold">No events match your search</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Try a different name, category, or clear the price and date filters.
          </p>
          <button
            onClick={() => {
              setQuery("");
              setMaxPrice("");
              setDateFrom("");
              setCategory("all");
              load();
            }}
            className="btn-dark mt-5"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event, i) => (
            <EventCard key={event.id} event={event} index={i} onBooked={() => load()} />
          ))}
        </div>
      )}
    </div>
  );
}
