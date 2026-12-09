from datetime import date

from fastapi.testclient import TestClient

from app.engage import transits_on
from app.main import app

H = {"x-service-secret": "dev-secret"}


def test_transits_deterministic_and_complete():
    a, b = transits_on(date(2026, 12, 9)), transits_on(date(2026, 12, 9))
    assert a == b
    assert set(a["planets"]) == {"Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"}
    p = a["planets"]
    assert (p["Ketu"]["sign_index"] - p["Rahu"]["sign_index"]) % 12 == 6
    assert not p["Rahu"]["retrograde"] and not p["Sun"]["retrograde"]
    assert "nakshatra" in p["Moon"]


def test_sidereal_sun_mid_january_is_capricorn_after_makar_sankranti():
    # Makar Sankranti (sidereal Sun enters Capricorn) is ~14-15 Jan.
    assert transits_on(date(2026, 1, 20))["planets"]["Sun"]["sign"] == "Capricorn"
    assert transits_on(date(2026, 1, 5))["planets"]["Sun"]["sign"] == "Sagittarius"


def test_moon_moves_signs_within_three_days():
    s = {transits_on(date(2026, 3, d))["planets"]["Moon"]["sign_index"] for d in (1, 4)}
    assert len(s) == 2


def test_endpoint_auth_and_validation():
    c = TestClient(app)
    assert c.get("/engage/transits?date=2026-12-09").status_code == 401
    assert c.get("/engage/transits?date=nope", headers=H).status_code == 422
    r = c.get("/engage/transits?date=2026-12-09", headers=H)
    assert r.status_code == 200 and r.json()["date"] == "2026-12-09"
