# Test report

Command: `cd backend && pytest -v --cov=app --cov-report=term`

Run on 13 Dec 2026, Python 3.12.3, Linux. Result: **32 passed, 0 failed; backend coverage 95%.**

Frontend verified separately: `npm run build` succeeds, and the full
flow (login as user → no Admin link → book via review modal → my
bookings → login as admin → Admin link + admin page) was exercised in
a headless browser; screenshots are in `screenshots/`.

```text
============================= test session starts ==============================
platform linux -- Python 3.12.3, pytest-9.2.0, pluggy-1.7.0 -- /home/hatch/workspace/your_files/incubyte-assignment/.venv/bin/python
cachedir: .pytest_cache
rootdir: backend
configfile: pytest.ini
testpaths: tests
plugins: anyio-4.16.0, cov-7.1.0
collecting ... collected 32 items

tests/test_auth.py::test_register_returns_created_user PASSED            [  3%]
tests/test_auth.py::test_register_duplicate_email_is_rejected PASSED     [  6%]
tests/test_auth.py::test_register_short_password_is_rejected PASSED      [  9%]
tests/test_auth.py::test_login_returns_jwt PASSED                        [ 12%]
tests/test_auth.py::test_login_wrong_password_is_rejected PASSED         [ 15%]
tests/test_auth.py::test_protected_routes_without_token_are_rejected PASSED [ 18%]
tests/test_auth.py::test_cannot_self_register_as_admin PASSED            [ 21%]
tests/test_auth.py::test_me_returns_current_user_and_role PASSED         [ 25%]
tests/test_bookings.py::test_booking_reduces_available_seats_and_records_total_price PASSED [ 28%]
tests/test_bookings.py::test_overbooking_is_rejected_and_seats_unchanged PASSED [ 31%]
tests/test_bookings.py::test_booking_zero_or_fractional_tickets_is_rejected PASSED [ 34%]
tests/test_bookings.py::test_booking_past_event_is_rejected PASSED       [ 37%]
tests/test_bookings.py::test_booking_unknown_event_is_404 PASSED         [ 40%]
tests/test_bookings.py::test_my_bookings_lists_only_own_bookings PASSED  [ 43%]
tests/test_bookings.py::test_only_booker_can_cancel PASSED               [ 46%]
tests/test_bookings.py::test_cancelling_frees_seats PASSED               [ 50%]
tests/test_bookings.py::test_booking_cannot_be_cancelled_twice PASSED    [ 53%]
tests/test_bookings.py::test_cancel_after_event_start_is_rejected PASSED [ 56%]
tests/test_events.py::test_admin_can_create_event PASSED                 [ 59%]
tests/test_events.py::test_duplicate_event_code_is_rejected PASSED       [ 62%]
tests/test_events.py::test_non_admin_cannot_create_event PASSED          [ 65%]
tests/test_events.py::test_list_events_returns_upcoming_events_only PASSED [ 68%]
tests/test_events.py::test_search_by_name_or_venue PASSED                [ 71%]
tests/test_events.py::test_search_by_category_date_and_price PASSED      [ 75%]
tests/test_events.py::test_get_unknown_event_is_404 PASSED               [ 78%]
tests/test_events.py::test_admin_can_update_event PASSED                 [ 81%]
tests/test_events.py::test_update_to_duplicate_code_is_rejected PASSED   [ 84%]
tests/test_events.py::test_non_admin_cannot_update_or_delete_event PASSED [ 87%]
tests/test_events.py::test_admin_can_delete_event PASSED                 [ 90%]
tests/test_events.py::test_admin_can_add_seats PASSED                    [ 93%]
tests/test_events.py::test_non_admin_cannot_add_seats PASSED             [ 96%]
tests/test_events.py::test_cannot_delete_event_with_confirmed_bookings PASSED [100%]

================================ tests coverage ================================
_______________ coverage: platform linux, python 3.12.3-final-0 ________________

Name                      Stmts   Miss  Cover
---------------------------------------------
app/__init__.py               0      0   100%
app/auth.py                  45      4    91%
app/database.py              13      4    69%
app/main.py                  15      1    93%
app/models.py                56      0   100%
app/routers/__init__.py       0      0   100%
app/routers/auth.py          25      0   100%
app/routers/bookings.py      37      1    97%
app/routers/events.py        90      7    92%
app/schemas.py               77      1    99%
---------------------------------------------
TOTAL                       358     18    95%
============================= 32 passed in 45.53s ==============================
```
