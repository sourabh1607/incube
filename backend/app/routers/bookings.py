"""Booking routes: book tickets, list my bookings, cancel.

Business rules:
  - booking requires a logged-in user (no token -> 401)
  - ticket count is a whole number >= 1 (schema rejects the rest -> 422)
  - cannot book an event that has already started (400)
  - cannot book more tickets than are available (400, seats unchanged)
  - total price is ticket price at booking time x tickets
  - only the booking's owner can cancel it (others -> 403)
  - a booking can only be cancelled before the event starts (400 after)
  - a booking cannot be cancelled twice (400)
  - cancelling frees the seats (availability is derived from confirmed
    bookings, so no counter needs adjusting)
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import get_current_user
from ..database import get_db
from .events import get_event_or_404

router = APIRouter(tags=["bookings"])


@router.post("/api/events/{event_id}/book",
             response_model=schemas.BookingOut,
             status_code=status.HTTP_201_CREATED)
def book_tickets(
    event_id: int,
    payload: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    event = get_event_or_404(db, event_id, lock=True)
    if event.has_started:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This event has already started and cannot be booked",
        )
    if payload.tickets > event.available_seats:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Only {event.available_seats} seat(s) available, "
                f"cannot book {payload.tickets}"
            ),
        )
    booking = models.Booking(
        user_id=current_user.id,
        event_id=event.id,
        tickets=payload.tickets,
        total_price=round(event.ticket_price * payload.tickets, 2),
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


@router.get("/api/bookings/me", response_model=list[schemas.BookingOut])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """The logged-in user's bookings, newest first."""
    return (
        db.query(models.Booking)
        .filter(models.Booking.user_id == current_user.id)
        .order_by(models.Booking.created_at.desc(), models.Booking.id.desc())
        .all()
    )


@router.post("/api/bookings/{booking_id}/cancel",
             response_model=schemas.BookingOut)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    booking = (
        db.query(models.Booking)
        .filter(models.Booking.id == booking_id)
        .first()
    )
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail="Booking not found")
    if booking.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the person who made this booking can cancel it",
        )
    if booking.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This booking has already been cancelled",
        )
    if booking.event.has_started:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bookings cannot be cancelled after the event has started",
        )
    booking.status = "cancelled"
    db.commit()
    db.refresh(booking)
    return booking
