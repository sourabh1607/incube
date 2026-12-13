"""Test setup: fresh in-memory database per test, plus auth helpers."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(bind=engine)
    session = sessionmaker(bind=engine)()
    yield session
    session.close()


@pytest.fixture()
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


def register(client, email, password="password123", is_admin=False):
    return client.post(
        "/auth/register", json={"email": email, "password": password, "is_admin": is_admin}
    )


def login(client, email, password="password123"):
    resp = client.post("/auth/login", json={"email": email, "password": password})
    return resp.json()["access_token"]


def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def user_token(client):
    register(client, "user@example.com")
    return login(client, "user@example.com")


@pytest.fixture()
def admin_token(client):
    register(client, "admin@example.com", is_admin=True)
    return login(client, "admin@example.com")


def make_event(client, token, code="CONF-2027", seats=100, start="2030-06-01T10:00:00",
               title="Test Conference", venue="Main Hall"):
    return client.post(
        "/events",
        json={
            "code": code,
            "title": title,
            "description": "A test event",
            "venue": venue,
            "start_time": start,
            "total_seats": seats,
        },
        headers=auth_headers(token),
    )
