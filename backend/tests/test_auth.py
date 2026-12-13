"""Auth tests — these pass against the implemented auth routes."""

from .conftest import auth_headers, login, register


def test_register_returns_created_user(client):
    resp = register(client, "new@example.com")
    assert resp.status_code == 201
    assert resp.json()["email"] == "new@example.com"
    assert resp.json()["is_admin"] is False


def test_register_duplicate_email_is_rejected(client):
    register(client, "dup@example.com")
    resp = register(client, "dup@example.com")
    assert resp.status_code == 400


def test_login_returns_jwt(client):
    register(client, "login@example.com")
    resp = client.post("/auth/login", json={"email": "login@example.com", "password": "password123"})
    assert resp.status_code == 200
    assert resp.json()["token_type"] == "bearer"
    assert resp.json()["access_token"]


def test_login_wrong_password_is_rejected(client):
    register(client, "wrong@example.com")
    resp = client.post("/auth/login", json={"email": "wrong@example.com", "password": "nope-nope-nope"})
    assert resp.status_code == 401


def test_protected_route_without_token_is_rejected(client):
    resp = client.get("/bookings/me")
    assert resp.status_code == 401
