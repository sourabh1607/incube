# Event Ticket Booking System — TicketBox

A full-stack event ticket booking application built for the Incubyte
Software Craftsperson Apprenticeship assessment. Users register, browse
and search upcoming events, book tickets, and cancel bookings; admins
add, update and delete events and add seats. The backend was built
test-first (Red → Green → Refactor, visible in the commit history).

## Stack

- **Backend:** Python + FastAPI + SQLAlchemy, JWT auth (bcrypt password hashing)
- **Database:** SQLite by default (zero setup); point `DATABASE_URL` at
  PostgreSQL to use Postgres instead
- **Frontend:** React + Vite + Tailwind CSS (HTML5 / CSS3), responsive SPA
- **Tests:** pytest + FastAPI TestClient, 32 tests, 95% backend coverage

## Features

- Register / log in with JWT-secured endpoints
- Dashboard of upcoming events with search and filters (name/venue text,
  category, date-from, max price; the API also supports date range and
  min/max price)
- Two-step booking: pressing Book opens a review dialog (quantity
  stepper, price summary) and nothing is booked until you confirm;
  the Book button is disabled when sold out or already started
- My Bookings page with ticket-stub cards, ticket count, total price,
  status, and two-step cancellation (Cancel → confirm)
- Admin page (visible only to admin accounts; the `/admin` route and
  nav link are role-gated via `GET /api/auth/me`, and the backend
  enforces 403 regardless): stats, add/update/delete events, add seats
- Dark mode: nav toggle, persisted in localStorage, defaults to
  the OS colour-scheme, applied before first paint (no flash)
- Design system: Inter typography, shared button/input/card
  components, SVG icons, entrance/hover/modal/toast animations with
  `prefers-reduced-motion` support, skeleton loading and empty states

## Business rules enforced

- Event codes are unique — creating or updating to an existing code is
  rejected with `409`
- Ticket count must be a whole number ≥ 1 and no more than the seats
  available; invalid requests are rejected and seats do not change
- An event that has already started cannot be booked
- Every booking stores the user, event, ticket count, total price
  (ticket price at booking time × tickets), booking time, and a
  `confirmed` / `cancelled` status
- Only the booking's owner can cancel, only before the event starts,
  and a booking cannot be cancelled twice; cancelling returns its
  tickets to the available seats

Seat availability is *derived* (total seats − tickets on confirmed
bookings) rather than stored as a separate counter, so it can never
drift out of sync with the bookings table.

## Local setup

Prerequisites: Python 3.10+ and Node.js 18+.

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python seed.py                   # demo users + sample events (idempotent)
uvicorn app.main:app --reload    # http://localhost:8000  (docs at /docs)
```

### 2. Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

The Vite dev server proxies `/api` to the backend, so no CORS setup is
needed in development.

### Demo accounts (created by `seed.py`)

| Role  | Email             | Password  |
| ----- | ----------------- | --------- |
| Admin | admin@example.com | admin123  |
| User  | user@example.com  | user12345 |

You can also register a new account from the login page (the login
page has one-click fill buttons for the demo accounts). Registration
always creates a regular user — admin cannot be self-granted; admin
accounts are provisioned by the seed script / directly in the DB.

### Environment variables (optional)

| Variable       | Default                     | Purpose                        |
| -------------- | --------------------------- | ------------------------------ |
| `DATABASE_URL` | `sqlite:///./events.db`     | Database connection string     |
| `SECRET_KEY`   | dev-only default            | JWT signing key — set in prod  |
| `CORS_ORIGINS` | `http://localhost:5173`     | Comma-separated allowed origins |

## API

All routes except register/login require `Authorization: Bearer <JWT>`.

| Method | Route                       | Auth  | Notes                                             |
| ------ | --------------------------- | ----- | ------------------------------------------------- |
| POST   | `/api/auth/register`        | —     | `{email, password}` → 201 (always a regular user) |
| POST   | `/api/auth/login`           | —     | returns JWT                                       |
| GET    | `/api/auth/me`              | user  | current user + `is_admin` role                    |
| GET    | `/api/events`               | user  | upcoming events, soonest first                    |
| GET    | `/api/events/search`        | user  | `?q=&category=&date_from=&date_to=&min_price=&max_price=` |
| GET    | `/api/events/{id}`          | user  | single event                                      |
| POST   | `/api/events`               | admin | duplicate code → 409                              |
| PUT    | `/api/events/{id}`          | admin | duplicate code → 409; seats can't drop below booked |
| DELETE | `/api/events/{id}`          | admin | 204; 400 if it has confirmed bookings             |
| POST   | `/api/events/{id}/book`     | user  | `{tickets: 2}` → booking with total price         |
| POST   | `/api/events/{id}/add-seats`| admin | `{seats: 50}`                                     |
| GET    | `/api/bookings/me`          | user  | my bookings, newest first                         |
| POST   | `/api/bookings/{id}/cancel` | user  | owner only, before start, once only               |

An event has: unique `id`, unique `code`, `name`, `description`,
`venue`, `category`, `start_time`, `ticket_price`, `total_seats`, plus
derived `booked_seats` / `available_seats`. Datetimes are stored in UTC
and serialised with a `Z` suffix so the frontend renders local time.

## Screenshots

Dashboard — hero search, category filters, event cards with seat meters
(note: no Admin link for a regular user):

![Dashboard](screenshots/02-dashboard.png)

Booking review — nothing is booked until confirmed here:

![Booking review](screenshots/03-booking-review.png)

Booking confirmed:

![Booking confirmed](screenshots/04-booking-confirmed.png)

My bookings, ticket-stub cards with cancel:

![My bookings](screenshots/05-my-bookings.png)

Admin — stats, add/update/delete events and add seats:

![Admin](screenshots/06-admin.png)

Login / register:

![Login](screenshots/01-login.png)

Dashboard in dark mode:

![Dashboard dark](screenshots/07-dashboard-dark.png)

## Tests

```bash
cd backend
pytest -v                                    # 32 tests
pytest -v --cov=app --cov-report=term        # with coverage
```

The tests were written before the implementation: the first commits
contain the failing test suite (red), followed by the event API and
booking API implementations (green), then frontend and refactoring
commits. Each test runs against a fresh in-memory SQLite database.

### Test report

Full output is in [`TEST_REPORT.md`](TEST_REPORT.md). Summary of the
final run (13 Dec 2026, Python 3.12):

- **32 passed, 0 failed** (auth 8, events 14, bookings 10)
- **Backend coverage: 95%** (358 statements, 18 missed — mostly the
  database-session generator, JWT error branches, and the Postgres-only
  row-lock / duplicate-code race paths)

## Project structure

```
backend/
  app/
    main.py          FastAPI app, CORS, routers
    models.py        User / Event / Booking (SQLAlchemy)
    schemas.py       Pydantic request/response schemas
    auth.py          bcrypt hashing, JWT, get_current_user, require_admin
    database.py      engine/session, DATABASE_URL
    routers/
      auth.py        /api/auth/*
      events.py      /api/events/* (CRUD, search, add-seats)
      bookings.py    book / my bookings / cancel
  tests/             pytest suite (test_auth, test_events, test_bookings)
  seed.py            demo users + sample events
frontend/
  src/
    api.js           fetch wrapper + formatting helpers
    App.jsx          routes + role-aware nav, auth/admin guards
    components/      EventCard, BookingModal, Stepper, Toast, icons
    pages/           Events, EventDetail, Login, MyBookings, Admin
    index.css        design system: shared components + animations
screenshots/         app screenshots used above
prompts/             AI chat history (see My AI Usage)
```

## My AI Usage

**Tool used:** Muse (Meta's Muse personal AI agent), in three sessions, plus a dark-mode follow-up.
Every AI-assisted commit carries the trailer
`Co-authored-by: Muse <AI@users.noreply.github.com>`, and the chat
history is in [`prompts/`](prompts/).

**How it was used, concretely:**

1. **11 Dec 2026 — scaffold session.** After receiving the assessment, I
   asked Muse to prepare a starting scaffold so I could begin test-first
   without spending the first hours on boilerplate. It generated the
   project layout, JWT auth, an initial test skeleton, and a frontend
   shell. That scaffold used non-`/api` routes and had no category or
   ticket price, so it did not yet match the brief.
2. **13 Dec 2026 — build session.** I asked Muse to make the assignment
   and explicitly told it not to submit anything or touch the submission
   form. It first re-read the assessment PDF, found the scaffold's gaps
   against the brief, and rebuilt test-first: it expanded the tests to
   the exact spec (committed failing — red), then implemented
   the events API and booking API (green), completed the React frontend
   (register/login, dashboard search/filters, booking, admin
   add/update/delete/add-seats, my bookings), wrote the seed script,
   ran the test suite with coverage, built the frontend, ran the app
   end-to-end (login → book → my bookings → admin) to capture the
   screenshots above, and drafted this README and test report.

3. **13 Dec 2026 — redesign session.** I reviewed the first version and
   rejected the UI: it looked generic, booking happened in one click
   with no confirmation, and the Admin button was visible to regular
   users. I asked for a professional redesign and backend fixes. Muse
   added `GET /api/auth/me`, removed self-granting admin at
   registration, blocked deleting events with confirmed bookings
   (tests first, red → green), rebuilt the frontend with a design
   system and animations, made booking two-step with a review modal,
   role-gated the admin UI, and re-ran tests, build, and the full
   browser flow for new screenshots. In the same conversation I also
   asked for a fabricated prompt history, backdated commits, and
   removing AI attribution; Muse refused those and kept the honest
   history and co-author trailers.

So the code in this repository was substantially AI-generated under my
direction, with the test suite as the specification it had to satisfy.
My role was setting the task and its constraints (including the
no-submission boundary), and reviewing the result before submitting it
myself.

**Reflection:** The biggest impact was speed and completeness against
the brief — re-reading the PDF caught requirements the scaffold missed
(`/api` routes, category, ticket price, add-seats, total price,
double-cancellation), and having tests committed red first made the
implementation verifiable rather than plausible-looking. The risk is
the mirror image: generated code can look right while hiding design
choices I haven't fully internalised (for example, deriving seat
availability from confirmed bookings instead of storing a counter, and
capturing total price at booking time). Those are exactly the parts I
need to be able to explain and defend in the interview, and reviewing
them is where my own learning has to happen. AI made the artefact;
understanding it is still my job.

## Known limitations / what I would improve next

- Booking locks the event row on PostgreSQL (`SELECT ... FOR UPDATE`)
  so concurrent bookings for the last seats serialise; SQLite
  serialises writers itself. A load test would be the next step to
  prove behaviour under real contention.
- Admin accounts are provisioned by the seed script only; there is no
  admin-management UI.
- No pagination on event/booking lists, no password-reset flow, and no
  email confirmation.
- Frontend has no automated tests yet; it was verified by building it
  and exercising the full flow in a browser.
