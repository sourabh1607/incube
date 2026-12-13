"""Seed demo data: an admin, a regular user, and sample events.

Run from the backend folder:
    python seed.py

Safe to run more than once — existing users/events are left alone.
Demo logins: admin@example.com / admin123, user@example.com / user12345
"""

from datetime import timedelta

from app import models
from app.auth import get_password_hash
from app.database import Base, SessionLocal, engine
from app.models import utcnow

USERS = [
    ("admin@example.com", "admin123", True),
    ("user@example.com", "user12345", False),
]


def sample_events():
    now = utcnow()
    return [
        dict(code="GIG-2027", name="Indie Music Night",
             description="Four indie bands, one rooftop, under the stars.",
             venue="Skyline Rooftop, Bengaluru", category="concert",
             start_time=now + timedelta(days=7, hours=3),
             ticket_price=799.0, total_seats=120),
        dict(code="CONF-AI27", name="AI Builders Conference",
             description="Talks and demos on shipping LLM products.",
             venue="Tech Park Convention Centre", category="conference",
             start_time=now + timedelta(days=14, hours=2),
             ticket_price=1499.0, total_seats=300),
        dict(code="DERBY-27", name="City Football Derby",
             description="The home side hosts their oldest rivals.",
             venue="City Stadium", category="sports",
             start_time=now + timedelta(days=10, hours=5),
             ticket_price=499.0, total_seats=5000),
        dict(code="HAMLET-27", name="Hamlet — Live on Stage",
             description="A modern staging of Shakespeare's tragedy.",
             venue="Grand Theatre", category="theatre",
             start_time=now + timedelta(days=5, hours=4),
             ticket_price=999.0, total_seats=8),
        dict(code="WS-FASTAPI", name="FastAPI Hands-on Workshop",
             description="Build and test a REST API in one afternoon.",
             venue="Innovation Hub, Room 3", category="workshop",
             start_time=now + timedelta(days=21, hours=1),
             ticket_price=0.0, total_seats=40),
    ]


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        for email, password, is_admin in USERS:
            if not db.query(models.User).filter_by(email=email).first():
                db.add(models.User(
                    email=email,
                    hashed_password=get_password_hash(password),
                    is_admin=is_admin,
                ))
                print(f"created user {email} (admin={is_admin})")
        for data in sample_events():
            if not db.query(models.Event).filter_by(code=data["code"]).first():
                db.add(models.Event(**data))
                print(f"created event {data['code']}")
        db.commit()
        print("Seed complete. Logins: admin@example.com/admin123, "
              "user@example.com/user12345")
    finally:
        db.close()


if __name__ == "__main__":
    main()
