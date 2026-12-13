"""Pydantic schemas for requests and responses."""

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    is_admin: bool = False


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
    title: str
    description: str = ""
    venue: str
    start_time: datetime
    total_seats: int = Field(gt=0)


class EventOut(BaseModel):
    code: str
    title: str
    description: str
    venue: str
    start_time: datetime
    total_seats: int
    available_seats: int

    model_config = {"from_attributes": True}


# --- Bookings ---
class BookingCreate(BaseModel):
    seats: int = Field(gt=0)


class BookingOut(BaseModel):
    id: int
    event_code: str
    seats: int
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}
