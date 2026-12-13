"""Event Ticket Booking System — FastAPI backend.

Interactive API docs are served at /docs once the server is running.
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import auth, bookings, events

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Event Ticket Booking System",
    description=(
        "JWT auth, admin event management, search, ticket booking with "
        "seat counts, and cancellations."
    ),
    version="1.0.0",
)

# Comma-separated list, e.g. CORS_ORIGINS=https://my-app.vercel.app
origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}
