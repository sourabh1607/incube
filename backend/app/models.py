"""SQLAlchemy models: users, events, bookings.

Seat availability is derived, never stored separately: an event's
available seats are its total seats minus the tickets on confirmed
bookings. Cancelling a booking therefore frees its seats automatically,
and the two numbers can never drift apart.
"""

from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from .database import Base


def utcnow() -> datetime:
    """Naive UTC now, matching how SQLite stores datetimes here."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_admin = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    bookings = relationship("Booking", back_populates="user")


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, default="")
    venue = Column(String, nullable=False)
    category = Column(String, nullable=False, index=True)
    start_time = Column(DateTime, nullable=False, index=True)
    ticket_price = Column(Float, nullable=False, default=0.0)
    total_seats = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    bookings = relationship(
        "Booking", back_populates="event", cascade="all, delete-orphan"
    )

    @property
    def booked_seats(self) -> int:
        return sum(b.tickets for b in self.bookings if b.status == "confirmed")

    @property
    def available_seats(self) -> int:
        return self.total_seats - self.booked_seats

    @property
    def has_started(self) -> bool:
        return self.start_time <= utcnow()


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    event_id = Column(Integer, ForeignKey("events.id"), nullable=False)
    tickets = Column(Integer, nullable=False)
    # Price captured at booking time, so later price edits do not
    # rewrite what the user actually paid.
    total_price = Column(Float, nullable=False)
    status = Column(String, default="confirmed", nullable=False)  # confirmed | cancelled
    created_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="bookings")
    event = relationship("Event", back_populates="bookings")

    # Denormalised read helpers for the API response schema.
    @property
    def event_code(self) -> str:
        return self.event.code

    @property
    def event_name(self) -> str:
        return self.event.name

    @property
    def event_start_time(self) -> datetime:
        return self.event.start_time
