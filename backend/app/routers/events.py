"""Event routes.

TODO (TDD): implement these against tests/test_events.py.
Business rules the tests encode:
  - event codes are unique (duplicate -> 409)
  - only admins can create / update / delete (others -> 403)
  - list supports ?q= search over title and venue
  - GET /events/{code} for an unknown code -> 404
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import get_current_user, require_admin
from ..database import get_db

router = APIRouter(prefix="/events", tags=["events"])


@router.get("", response_model=list[schemas.EventOut])
def list_events(q: str | None = None, db: Session = Depends(get_db)):
    # TODO: return all events, filtered by q on title/venue when given.
    raise NotImplementedError


@router.get("/{code}", response_model=schemas.EventOut)
def get_event(code: str, db: Session = Depends(get_db)):
    # TODO: return the event with this code, or 404.
    raise NotImplementedError


@router.post("", response_model=schemas.EventOut, status_code=201)
def create_event(
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    # TODO: create the event; duplicate code -> 409.
    raise NotImplementedError


@router.put("/{code}", response_model=schemas.EventOut)
def update_event(
    code: str,
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    # TODO: update title/description/venue/start_time/total_seats; unknown code -> 404.
    # Note: do not allow total_seats below seats already booked.
    raise NotImplementedError


@router.delete("/{code}", status_code=204)
def delete_event(
    code: str,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    # TODO: delete the event; unknown code -> 404.
    raise NotImplementedError
