"""Pydantic schemas for requests and responses."""

from datetime import datetime, timezone

from pydantic import BaseModel, EmailStr, Field, field_serializer, field_validator


def _as_utc_iso(value: datetime) -> str:
    """Serialise stored naive-UTC datetimes with an explicit Z suffix,
    so browsers convert them to the viewer's local timezone."""
    return value.replace(tzinfo=timezone.utc).isoformat().replace("+00:00", "Z")


def _to_naive_utc(value: datetime) -> datetime:
    """Store every datetime as naive UTC so comparisons never mix
    timezone-aware and timezone-naive values."""
    if value.tzinfo is not None:
        return value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


# --- Auth ---
class UserCreate(BaseModel):
    # No is_admin field: public registration always creates a regular
    # user. Admins are provisioned by the seed script / directly in DB.
    email: EmailStr
    password: str = Field(min_length=8)


class UserOut(BaseModel):
    id: int
    email: EmailStr
    is_admin: bool

    model_config = {"from_attributes": True}


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# --- Events ---
class EventCreate(BaseModel):
    code: str = Field(min_length=1, max_length=32)
    name: str = Field(min_length=1)
    description: str = ""
    venue: str = Field(min_length=1)
    category: str = Field(min_length=1)
    start_time: datetime
    ticket_price: float = Field(ge=0)
    total_seats: int = Field(gt=0)

    @field_validator("code", "name", "venue", "category", mode="before")
    @classmethod
    def _strip(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("category")
    @classmethod
    def _lower_category(cls, value: str) -> str:
        return value.lower()

    @field_validator("start_time")
    @classmethod
    def _normalise_start(cls, value: datetime) -> datetime:
        return _to_naive_utc(value)


class EventOut(BaseModel):
    id: int
    code: str
    name: str
    description: str
    venue: str
    category: str
    start_time: datetime
    ticket_price: float
    total_seats: int
    booked_seats: int
    available_seats: int

    model_config = {"from_attributes": True}

    @field_serializer("start_time")
    def _serialise_start(self, value: datetime) -> str:
        return _as_utc_iso(value)


class AddSeats(BaseModel):
    seats: int = Field(gt=0)


# --- Bookings ---
class BookingCreate(BaseModel):
    # Strict int via gt=0 plus Pydantic's int parsing rejects 0,
    # negatives and fractions like 1.5 with a 422.
    tickets: int = Field(gt=0)


class BookingOut(BaseModel):
    id: int
    event_id: int
    event_code: str
    event_name: str
    event_start_time: datetime
    tickets: int
    total_price: float
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}

    @field_serializer("event_start_time", "created_at")
    def _serialise_times(self, value: datetime) -> str:
        return _as_utc_iso(value)
