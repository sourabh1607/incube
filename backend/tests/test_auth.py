"""Auth tests: registration, login, and protected routes."""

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


def test_register_short_password_is_rejected(client):
    resp = register(client, "short@example.com", password="abc")
    assert resp.status_code == 422


def test_login_returns_jwt(client):
    register(client, "login@example.com")
    resp = client.post(
        "/api/auth/login",
        json={"email": "login@example.com", "password": "password123"},
    )
    assert resp.status_code == 200
    assert resp.json()["token_type"] == "bearer"
    assert resp.json()["access_token"]


def test_login_wrong_password_is_rejected(client):
    register(client, "wrong@example.com")
    resp = client.post(
        "/api/auth/login",
        json={"email": "wrong@example.com", "password": "nope-nope-nope"},
    )
    assert resp.status_code == 401


def test_protected_routes_without_token_are_rejected(client):
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/bookings/me").status_code == 401
    assert client.get("/api/auth/me").status_code == 401


def test_cannot_self_register_as_admin(client):
    resp = register(client, "sneaky@example.com", is_admin=True)
    assert resp.status_code == 201
    assert resp.json()["is_admin"] is False


def test_me_returns_current_user_and_role(client, user_token, admin_token):
    me = client.get("/api/auth/me", headers=auth_headers(user_token))
    assert me.status_code == 200
    assert me.json()["email"] == "user@example.com"
    assert me.json()["is_admin"] is False

    me = client.get("/api/auth/me", headers=auth_headers(admin_token))
    assert me.json()["email"] == "admin@example.com"
    assert me.json()["is_admin"] is True
