"""Booking tests: seat counts, total price, and cancellation rules."""

from .conftest import auth_headers, login, make_event, register


def _book(client, token, event_id, tickets):
    return client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": tickets},
        headers=auth_headers(token),
    )


def _event(client, token, event_id):
    return client.get(f"/api/events/{event_id}",
                      headers=auth_headers(token)).json()


def test_booking_reduces_available_seats_and_records_total_price(
        client, admin_token, user_token):
    event_id = make_event(client, admin_token, seats=10, price=250.0).json()["id"]
    resp = _book(client, user_token, event_id, 4)
    assert resp.status_code == 201
    body = resp.json()
    assert body["tickets"] == 4
    assert body["total_price"] == 1000.0
    assert body["status"] == "confirmed"
    assert body["event_code"] == "CONF-2027"
    assert _event(client, user_token, event_id)["available_seats"] == 6


def test_overbooking_is_rejected_and_seats_unchanged(
        client, admin_token, user_token):
    event_id = make_event(client, admin_token, seats=2).json()["id"]
    resp = _book(client, user_token, event_id, 3)
    assert resp.status_code == 400
    assert _event(client, user_token, event_id)["available_seats"] == 2


def test_booking_zero_or_fractional_tickets_is_rejected(
        client, admin_token, user_token):
    event_id = make_event(client, admin_token, seats=10).json()["id"]
    assert _book(client, user_token, event_id, 0).status_code == 422
    assert _book(client, user_token, event_id, 1.5).status_code == 422


def test_booking_past_event_is_rejected(client, admin_token, user_token):
    event_id = make_event(
        client, admin_token, start="2020-01-01T10:00:00").json()["id"]
    resp = _book(client, user_token, event_id, 1)
    assert resp.status_code == 400


def test_booking_unknown_event_is_404(client, user_token):
    resp = _book(client, user_token, 99999, 1)
    assert resp.status_code == 404


def test_my_bookings_lists_only_own_bookings(client, admin_token, user_token):
    event_id = make_event(client, admin_token, seats=10).json()["id"]
    _book(client, user_token, event_id, 2)
    register(client, "other@example.com")
    other_token = login(client, "other@example.com")
    _book(client, other_token, event_id, 1)

    mine = client.get("/api/bookings/me", headers=auth_headers(user_token)).json()
    assert len(mine) == 1
    assert mine[0]["tickets"] == 2


def test_only_booker_can_cancel(client, admin_token, user_token):
    event_id = make_event(client, admin_token, seats=10).json()["id"]
    booking_id = _book(client, user_token, event_id, 2).json()["id"]

    register(client, "other@example.com")
    other_token = login(client, "other@example.com")
    resp = client.post(f"/api/bookings/{booking_id}/cancel",
                       headers=auth_headers(other_token))
    assert resp.status_code == 403


def test_cancelling_frees_seats(client, admin_token, user_token):
    event_id = make_event(client, admin_token, seats=10).json()["id"]
    booking_id = _book(client, user_token, event_id, 4).json()["id"]
    resp = client.post(f"/api/bookings/{booking_id}/cancel",
                       headers=auth_headers(user_token))
    assert resp.status_code == 200
    assert resp.json()["status"] == "cancelled"
    assert _event(client, user_token, event_id)["available_seats"] == 10


def test_booking_cannot_be_cancelled_twice(client, admin_token, user_token):
    event_id = make_event(client, admin_token, seats=10).json()["id"]
    booking_id = _book(client, user_token, event_id, 1).json()["id"]
    headers = auth_headers(user_token)
    assert client.post(f"/api/bookings/{booking_id}/cancel",
                       headers=headers).status_code == 200
    assert client.post(f"/api/bookings/{booking_id}/cancel",
                       headers=headers).status_code == 400


def test_cancel_after_event_start_is_rejected(
        client, admin_token, user_token, db_session):
    # A booking on a past event cannot be made through the API (booking a
    # past event is itself rejected), so seed one directly in the DB.
    from datetime import datetime

    from app import models

    user = db_session.query(models.User).filter_by(email="user@example.com").first()
    event = models.Event(
        code="PAST-1",
        name="Past event",
        venue="Hall",
        category="conference",
        start_time=datetime(2020, 1, 1, 10, 0, 0),
        ticket_price=100.0,
        total_seats=10,
    )
    db_session.add(event)
    db_session.commit()
    booking = models.Booking(
        user_id=user.id, event_id=event.id, tickets=2,
        total_price=200.0, status="confirmed",
    )
    db_session.add(booking)
    db_session.commit()

    resp = client.post(f"/api/bookings/{booking.id}/cancel",
                       headers=auth_headers(user_token))
    assert resp.status_code == 400
