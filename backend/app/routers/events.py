"""Event routes: admin CRUD, upcoming list, and search.

Business rules:
  - event codes are unique on create and update (duplicate -> 409)
  - only admins can create / update / delete / add seats (others -> 403)
  - the list endpoint returns upcoming events only, soonest first
  - search filters by name/venue text, category, date range, price range
  - total_seats can never drop below seats already booked
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import get_current_user, require_admin
from ..database import get_db
from ..models import utcnow


def _naive_utc(value: datetime | None) -> datetime | None:
    if value is not None and value.tzinfo is not None:
        return value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


def _commit_or_conflict(db: Session, code: str):
    """Commit, translating a unique-code race into the same 409 the
    pre-check returns instead of leaking a 500."""
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An event with code '{code}' already exists",
        )

router = APIRouter(prefix="/api/events", tags=["events"])


def get_event_or_404(db: Session, event_id: int,
                     lock: bool = False) -> models.Event:
    query = db.query(models.Event).filter(models.Event.id == event_id)
    if lock and db.bind.dialect.name == "postgresql":
        # Serialise concurrent bookings for the last seats. SQLite
        # serialises writers itself, so no lock is needed there.
        query = query.with_for_update()
    event = query.first()
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail="Event not found")
    return event


def _ensure_code_is_free(db: Session, code: str, exclude_id: int | None = None):
    query = db.query(models.Event).filter(models.Event.code == code)
    if exclude_id is not None:
        query = query.filter(models.Event.id != exclude_id)
    if query.first() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An event with code '{code}' already exists",
        )


@router.get("", response_model=list[schemas.EventOut])
def list_events(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """All upcoming events, soonest first."""
    return (
        db.query(models.Event)
        .filter(models.Event.start_time > utcnow())
        .order_by(models.Event.start_time)
        .all()
    )


@router.get("/search", response_model=list[schemas.EventOut])
def search_events(
    q: str | None = Query(default=None, description="Matches name or venue"),
    category: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Search upcoming events; every supplied filter narrows the result."""
    query = db.query(models.Event).filter(models.Event.start_time > utcnow())
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(models.Event.name.ilike(like), models.Event.venue.ilike(like))
        )
    if category:
        query = query.filter(models.Event.category == category.strip().lower())
    if date_from:
        query = query.filter(models.Event.start_time >= _naive_utc(date_from))
    if date_to:
        query = query.filter(models.Event.start_time <= _naive_utc(date_to))
    if min_price is not None:
        query = query.filter(models.Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.filter(models.Event.ticket_price <= max_price)
    return query.order_by(models.Event.start_time).all()


@router.get("/{event_id}", response_model=schemas.EventOut)
def get_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return get_event_or_404(db, event_id)


@router.post("", response_model=schemas.EventOut,
             status_code=status.HTTP_201_CREATED)
def create_event(
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    _ensure_code_is_free(db, payload.code)
    event = models.Event(**payload.model_dump())
    db.add(event)
    _commit_or_conflict(db, payload.code)
    db.refresh(event)
    return event


@router.put("/{event_id}", response_model=schemas.EventOut)
def update_event(
    event_id: int,
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    event = get_event_or_404(db, event_id)
    _ensure_code_is_free(db, payload.code, exclude_id=event.id)
    if payload.total_seats < event.booked_seats:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Total seats cannot be less than seats already booked",
        )
    for field, value in payload.model_dump().items():
        setattr(event, field, value)
    _commit_or_conflict(db, payload.code)
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    event = get_event_or_404(db, event_id)
    if event.booked_seats > 0:
        # Deleting would silently erase paying customers' bookings.
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete an event with confirmed bookings",
        )
    db.delete(event)
    db.commit()


@router.post("/{event_id}/add-seats", response_model=schemas.EventOut)
def add_seats(
    event_id: int,
    payload: schemas.AddSeats,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    event = get_event_or_404(db, event_id)
    event.total_seats += payload.seats
    db.commit()
    db.refresh(event)
    return event
