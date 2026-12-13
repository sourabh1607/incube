"""Event tests — RED: these fail until routers/events.py is implemented.

Run: pytest -v
"""

from .conftest import auth_headers, make_event, register


def test_admin_can_create_event(client, admin_token):
    resp = make_event(client, admin_token)
    assert resp.status_code == 201
    body = resp.json()
    assert body["code"] == "CONF-2027"
    assert body["available_seats"] == 100


def test_duplicate_event_code_is_rejected(client, admin_token):
    make_event(client, admin_token)
    resp = make_event(client, admin_token)
    assert resp.status_code == 409


def test_non_admin_cannot_create_event(client, user_token):
    resp = make_event(client, user_token)
    assert resp.status_code == 403


def test_list_events_returns_created_events(client, admin_token):
    make_event(client, admin_token, code="A-1")
    make_event(client, admin_token, code="B-2")
    resp = client.get("/events")
    assert resp.status_code == 200
    assert {e["code"] for e in resp.json()} == {"A-1", "B-2"}


def test_search_filters_by_title_or_venue(client, admin_token):
    make_event(client, admin_token, code="MUSIC-1", title="Music Night")
    make_event(client, admin_token, code="TECH-1", title="Tech Talk")
    resp = client.get("/events", params={"q": "music"})
    assert resp.status_code == 200
    assert [e["code"] for e in resp.json()] == ["MUSIC-1"]


def test_get_unknown_event_is_404(client):
    resp = client.get("/events/NOPE-404")
    assert resp.status_code == 404


def test_admin_can_delete_event(client, admin_token):
    make_event(client, admin_token)
    resp = client.delete("/events/CONF-2027", headers=auth_headers(admin_token))
    assert resp.status_code == 204
    assert client.get("/events/CONF-2027").status_code == 404
