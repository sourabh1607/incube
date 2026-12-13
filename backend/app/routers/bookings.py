"""Booking routes.

TODO (TDD): implement these against tests/test_bookings.py.
Business rules the tests encode:
  - booking requires a logged-in user (no token -> 401)
  - cannot book an event that has already started (400)
  - cannot book more seats than are available (400)
  - a successful booking reduces available seats
  - only the user who made a booking can cancel it (others -> 403)
  - a booking can only be cancelled before the event starts (400 after)
  - cancelling frees the seats again
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import get_current_user
from ..database import get_db

router = APIRouter(tags=["bookings"])


@router.post("/events/{code}/bookings", response_model=schemas.BookingOut, status_code=201)
def create_booking(
    code: str,
    payload: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # TODO: find the event (404 if unknown), enforce the rules above, save the booking.
    raise NotImplementedError


@router.get("/bookings/me", response_model=list[schemas.BookingOut])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # TODO: return the current user's bookings, newest first.
    raise NotImplementedError


@router.delete("/bookings/{booking_id}", response_model=schemas.BookingOut)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # TODO: mark the booking cancelled (status="cancelled"); unknown id -> 404.
    raise NotImplementedError
