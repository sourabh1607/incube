# Event Ticket Booking System

Full-stack take-home: JWT auth, admin event management, search, booking
with seat counts, and cancellations — built test-first.

## Stack

- **Backend:** Python + FastAPI + SQLAlchemy (SQLite by default, Postgres via `DATABASE_URL`)
- **Frontend:** React + Vite + Tailwind CSS
- **Tests:** pytest + FastAPI TestClient

## Quickstart

Backend:

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload   # http://localhost:8000/docs
```

Frontend:

```bash
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

The Vite dev server proxies `/auth`, `/events` and `/bookings` to the
backend, so no CORS setup is needed in development.

## Tests

```bash
cd backend
pytest -v
```

Auth tests pass. Event and booking tests are written first and fail
until `app/routers/events.py` and `app/routers/bookings.py` are
implemented — that is the intended Red-Green-Refactor flow. Commit
after each step so the history shows red → green → refactor.

## API

| Method | Route | Auth | Notes |
| ------ | ----- | ---- | ----- |
| POST | `/auth/register` | — | `{"email","password","is_admin"}` |
| POST | `/auth/login` | — | returns JWT |
| GET | `/events?q=` | — | search title / venue |
| GET | `/events/{code}` | — | |
| POST | `/events` | admin | codes are unique |
| PUT | `/events/{code}` | admin | |
| DELETE | `/events/{code}` | admin | |
| POST | `/events/{code}/bookings` | user | `{"seats": n}` |
| GET | `/bookings/me` | user | |
| DELETE | `/bookings/{id}` | user | only the booker, before start |

Business rules: event codes are unique; no booking for an event that
has already started; no booking more seats than are available; only the
booker can cancel, and only before the event starts; cancelling frees
the seats.

## Test report

<!-- Fill in before submitting: paste `pytest -v` output or a summary. -->

- Total tests: ___
- Passed: ___
- How to run: `cd backend && pytest -v`

## My AI Usage

<!-- Incubyte requires full AI transparency. Keep this section honest
and specific; add the co-author trailer to every AI-assisted commit. -->

- What was AI-assisted: the initial project scaffold (project layout,
  auth implementation, test skeletons, frontend shell) was generated
  with an AI coding assistant. The event and booking business logic
  was written by me, test-first.
- Tools used: Muse (Meta) — scaffold and review.
- Full unedited chat history: `prompts/` folder.

## Submission checklist

- [ ] All tests green (`pytest -v`)
- [ ] README test report filled in
- [ ] Screenshots of the running app added (see `screenshots/` — create it)
- [ ] `prompts/` holds the complete, unedited AI chat history
- [ ] Every AI-assisted commit carries the co-author trailer
- [ ] Fresh public GitHub repo (or git bundle) submitted via the Google Form
