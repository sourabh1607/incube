"""Booking tests — RED: these fail until routers/bookings.py is implemented.

Run: pytest -v
"""

from .conftest import auth_headers, login, make_event, register


def _book(client, token, code, seats):
    return client.post(
        f"/events/{code}/bookings", json={"seats": seats}, headers=auth_headers(token)
    )


def test_booking_reduces_available_seats(client, admin_token, user_token):
    make_event(client, admin_token, seats=10)
    resp = _book(client, user_token, "CONF-2027", 4)
    assert resp.status_code == 201
    assert resp.json()["seats"] == 4
    event = client.get("/events/CONF-2027").json()
    assert event["available_seats"] == 6


def test_overbooking_is_rejected(client, admin_token, user_token):
    make_event(client, admin_token, seats=2)
    resp = _book(client, user_token, "CONF-2027", 3)
    assert resp.status_code == 400


def test_booking_past_event_is_rejected(client, admin_token, user_token):
    make_event(client, admin_token, start="2020-01-01T10:00:00")
    resp = _book(client, user_token, "CONF-2027", 1)
    assert resp.status_code == 400


def test_booking_unknown_event_is_404(client, user_token):
    resp = _book(client, user_token, "NOPE-404", 1)
    assert resp.status_code == 404


def test_only_booker_can_cancel(client, admin_token, user_token):
    make_event(client, admin_token, seats=10)
    booking_id = _book(client, user_token, "CONF-2027", 2).json()["id"]

    register(client, "other@example.com")
    other_token = login(client, "other@example.com")
    resp = client.delete(f"/bookings/{booking_id}", headers=auth_headers(other_token))
    assert resp.status_code == 403


def test_cancelling_frees_seats(client, admin_token, user_token):
    make_event(client, admin_token, seats=10)
    booking_id = _book(client, user_token, "CONF-2027", 4).json()["id"]
    resp = client.delete(f"/bookings/{booking_id}", headers=auth_headers(user_token))
    assert resp.status_code == 200
    assert resp.json()["status"] == "cancelled"
    event = client.get("/events/CONF-2027").json()
    assert event["available_seats"] == 10


def test_cancel_after_event_start_is_rejected(client, admin_token, user_token, db_session):
    # A booking on a past event cannot be made through the API (booking a
    # past event is itself rejected), so seed one directly in the DB.
    from datetime import datetime

    from app import models

    user = db_session.query(models.User).filter_by(email="user@example.com").first()
    event = models.Event(
        code="PAST-1",
        title="Past event",
        venue="Hall",
        start_time=datetime(2020, 1, 1, 10, 0, 0),
        total_seats=10,
    )
    db_session.add(event)
    db_session.commit()
    booking = models.Booking(user_id=user.id, event_id=event.id, seats=2, status="active")
    db_session.add(booking)
    db_session.commit()

    resp = client.delete(f"/bookings/{booking.id}", headers=auth_headers(user_token))
    assert resp.status_code == 400
