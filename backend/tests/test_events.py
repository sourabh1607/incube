"""Event tests: admin CRUD, unique codes, upcoming list, and search."""

from .conftest import auth_headers, event_payload, make_event


def test_admin_can_create_event(client, admin_token):
    resp = make_event(client, admin_token)
    assert resp.status_code == 201
    body = resp.json()
    assert body["id"]
    assert body["code"] == "CONF-2027"
    assert body["name"] == "Test Conference"
    assert body["category"] == "conference"
    assert body["ticket_price"] == 499.0
    assert body["available_seats"] == 100


def test_duplicate_event_code_is_rejected(client, admin_token):
    make_event(client, admin_token)
    resp = make_event(client, admin_token)
    assert resp.status_code == 409


def test_non_admin_cannot_create_event(client, user_token):
    resp = make_event(client, user_token)
    assert resp.status_code == 403


def test_list_events_returns_upcoming_events_only(client, admin_token, user_token):
    make_event(client, admin_token, code="A-1")
    make_event(client, admin_token, code="B-2")
    make_event(client, admin_token, code="OLD-1", start="2020-01-01T10:00:00")
    resp = client.get("/api/events", headers=auth_headers(user_token))
    assert resp.status_code == 200
    assert {e["code"] for e in resp.json()} == {"A-1", "B-2"}


def test_search_by_name_or_venue(client, admin_token, user_token):
    make_event(client, admin_token, code="MUSIC-1", name="Music Night", venue="Arena")
    make_event(client, admin_token, code="TECH-1", name="Tech Talk", venue="Hub")
    headers = auth_headers(user_token)
    by_name = client.get("/api/events/search", params={"q": "music"}, headers=headers)
    by_venue = client.get("/api/events/search", params={"q": "hub"}, headers=headers)
    assert [e["code"] for e in by_name.json()] == ["MUSIC-1"]
    assert [e["code"] for e in by_venue.json()] == ["TECH-1"]


def test_search_by_category_date_and_price(client, admin_token, user_token):
    make_event(client, admin_token, code="GIG-1", category="concert",
               price=999.0, start="2030-06-01T10:00:00")
    make_event(client, admin_token, code="CONF-1", category="conference",
               price=199.0, start="2030-07-01T10:00:00")
    headers = auth_headers(user_token)

    resp = client.get("/api/events/search", params={"category": "concert"},
                      headers=headers)
    assert [e["code"] for e in resp.json()] == ["GIG-1"]

    resp = client.get("/api/events/search", params={"max_price": 500},
                      headers=headers)
    assert [e["code"] for e in resp.json()] == ["CONF-1"]

    resp = client.get(
        "/api/events/search",
        params={"date_from": "2030-06-15T00:00:00",
                "date_to": "2030-07-15T00:00:00"},
        headers=headers,
    )
    assert [e["code"] for e in resp.json()] == ["CONF-1"]


def test_get_unknown_event_is_404(client, user_token):
    resp = client.get("/api/events/99999", headers=auth_headers(user_token))
    assert resp.status_code == 404


def test_admin_can_update_event(client, admin_token):
    event_id = make_event(client, admin_token).json()["id"]
    payload = event_payload(name="Renamed Conference", price=599.0)
    resp = client.put(f"/api/events/{event_id}", json=payload,
                      headers=auth_headers(admin_token))
    assert resp.status_code == 200
    assert resp.json()["name"] == "Renamed Conference"
    assert resp.json()["ticket_price"] == 599.0


def test_update_to_duplicate_code_is_rejected(client, admin_token):
    make_event(client, admin_token, code="A-1")
    event_id = make_event(client, admin_token, code="B-2").json()["id"]
    resp = client.put(f"/api/events/{event_id}",
                      json=event_payload(code="A-1"),
                      headers=auth_headers(admin_token))
    assert resp.status_code == 409


def test_non_admin_cannot_update_or_delete_event(client, admin_token, user_token):
    event_id = make_event(client, admin_token).json()["id"]
    headers = auth_headers(user_token)
    assert client.put(f"/api/events/{event_id}", json=event_payload(),
                      headers=headers).status_code == 403
    assert client.delete(f"/api/events/{event_id}",
                         headers=headers).status_code == 403


def test_admin_can_delete_event(client, admin_token, user_token):
    event_id = make_event(client, admin_token).json()["id"]
    resp = client.delete(f"/api/events/{event_id}",
                         headers=auth_headers(admin_token))
    assert resp.status_code == 204
    resp = client.get(f"/api/events/{event_id}", headers=auth_headers(user_token))
    assert resp.status_code == 404


def test_admin_can_add_seats(client, admin_token):
    event_id = make_event(client, admin_token, seats=10).json()["id"]
    resp = client.post(f"/api/events/{event_id}/add-seats", json={"seats": 50},
                       headers=auth_headers(admin_token))
    assert resp.status_code == 200
    assert resp.json()["total_seats"] == 60
    assert resp.json()["available_seats"] == 60


def test_non_admin_cannot_add_seats(client, admin_token, user_token):
    event_id = make_event(client, admin_token).json()["id"]
    resp = client.post(f"/api/events/{event_id}/add-seats", json={"seats": 5},
                       headers=auth_headers(user_token))
    assert resp.status_code == 403


def test_cannot_delete_event_with_confirmed_bookings(
        client, admin_token, user_token):
    event_id = make_event(client, admin_token, seats=10).json()["id"]
    booked = client.post(f"/api/events/{event_id}/book",
                         json={"tickets": 2},
                         headers=auth_headers(user_token))
    assert booked.status_code == 201
    resp = client.delete(f"/api/events/{event_id}",
                         headers=auth_headers(admin_token))
    assert resp.status_code == 400
