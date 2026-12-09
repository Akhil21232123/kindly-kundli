from datetime import date, time

import pytest
from fastapi.testclient import TestClient

from app import geo
from app.engine import BirthInput, compute_chart, nakshatra_of
from app.main import app
from app.match import GANA_BY_NAK, NADI_BY_NAK, YONI_BY_NAK, guna_milan

BLR = dict(lat=12.9716, lon=77.5946, tz="Asia/Kolkata")


def chart(d, t=None, **place):
    return compute_chart(BirthInput(d, t, **(place or BLR)))


# ---------- engine ----------
def test_lahiri_ayanamsa_j2000():
    c = chart(date(2000, 1, 1), time(17, 30))  # 12:00 UT
    assert 23.80 < c["ayanamsa"] < 23.90  # Lahiri ~23deg51' at J2000


def test_sun_signs_tropical_vs_sidereal():
    c = chart(date(2000, 1, 1), time(17, 30))
    assert c["sun_sign_western"] == "Capricorn"
    assert c["sun_sign_vedic"] == "Sagittarius"


def test_wartime_ist_offset_1943():
    c = chart(date(1943, 6, 1), time(10, 0))
    assert c["utc_offset_hours"] == 6.5
    assert chart(date(1990, 6, 1), time(10, 0))["utc_offset_hours"] == 5.5


def test_midnight_birth_is_previous_utc_day_but_valid():
    c = chart(date(1999, 3, 1), time(0, 0))
    assert c["lagna"] is not None and c["time_known"]


def test_unknown_time_omits_lagna_and_houses():
    c = chart(date(2001, 7, 21))
    assert c["lagna"] is None and not c["time_known"]
    assert all(p["house"] is None for p in c["planets"])
    assert c["mangal_dosh"]["from_lagna"] is None


def test_rahu_ketu_opposite():
    c = chart(date(2003, 2, 2), time(8, 15))
    p = {x["planet"]: x["sidereal_lon"] for x in c["planets"]}
    assert abs(((p["Rahu"] - p["Ketu"]) % 360) - 180) < 1e-3


def test_nakshatra_boundaries():
    assert nakshatra_of(0.0) == (0, 1)
    assert nakshatra_of(13.3333) == (0, 4)
    assert nakshatra_of(13.34) == (1, 1)
    assert nakshatra_of(359.99) == (26, 4)


def test_foreign_timezone():
    c = chart(date(1995, 12, 25), time(9, 0), lat=40.71, lon=-74.0, tz="America/New_York")
    assert c["utc_offset_hours"] == -5.0


# ---------- tables ----------
def test_table_shapes():
    assert len(GANA_BY_NAK) == len(NADI_BY_NAK) == len(YONI_BY_NAK) == 27
    assert sorted(GANA_BY_NAK.count(i) for i in range(3)) == [9, 9, 9]
    assert sorted(NADI_BY_NAK.count(i) for i in range(3)) == [9, 9, 9]


# ---------- guna milan (hand-computed) ----------
def test_same_nakshatra_ashwini():
    r = guna_milan({"rashi": 0, "nak": 0}, {"rashi": 0, "nak": 0})
    # varna1 vashya2 tara3 yoni4 maitri5 gana6 bhakoot7 nadi0
    assert r["total"] == 28 and r["doshas"]["nadi"]


def test_ashwini_bharani_symmetric_and_directional():
    a, b = {"rashi": 0, "nak": 0}, {"rashi": 0, "nak": 1}
    assert guna_milan(a, b)["total"] == 33.5  # gana averages 6 and 5
    assert guna_milan(a, b, symmetric=False)["total"] == 34


def test_bhakoot_6_8_dosha():
    # Mesha (0) vs Kanya (5): 6/8 relationship
    r = guna_milan({"rashi": 0, "nak": 0}, {"rashi": 5, "nak": 11})
    assert r["doshas"]["bhakoot"]


@pytest.mark.parametrize("ra,na,rb,nb", [(r, r * 2 % 27, (r * 5) % 12, (r * 7) % 27) for r in range(12)])
def test_total_bounds(ra, na, rb, nb):
    t = guna_milan({"rashi": ra, "nak": na}, {"rashi": rb, "nak": nb})["total"]
    assert 0 <= t <= 36


# ---------- geo + API ----------
def test_geo_search_india_first():
    res = geo.search("bangalore")
    assert res and res[0]["cc"] == "IN" and res[0]["tz"] == "Asia/Kolkata"


def test_api_match():
    client = TestClient(app)
    blr = geo.search("bengaluru")[0]["id"]
    body = {"a": {"birth_date": "2002-04-10", "birth_time": "14:20", "place_id": blr},
            "b": {"birth_date": "2003-11-02", "place_id": blr}}
    r = client.post("/match", json=body, headers={"x-service-secret": "dev-secret"})
    assert r.status_code == 200
    gm = r.json()["guna_milan"]
    assert 0 <= gm["score_100"] <= 100 and len(gm["kootas"]) == 8
    assert client.post("/match", json=body).status_code == 401


# ---------- reference validation (PRD 5.1) ----------
def test_reference_onlinejyotish_mrigashira_chitra():
    """Outlook India example couple: boy 07-05-1989 22:01 Pune, girl 09-01-1991 01:45 Patna.
    Our charts: boy Taurus/Mrigashira-1 (Sagittarius lagna), girl Libra/Chitra-4 (Libra lagna) — matches article.
    OnlineJyotish star-match result: 11.5/36 = 1 + 0.5 + 3 + 2 + 5 + 0 + 0 + 0."""
    b = compute_chart(BirthInput(date(1989, 5, 7), time(22, 1), 18.52, 73.86, "Asia/Kolkata"))
    g = compute_chart(BirthInput(date(1991, 1, 9), time(1, 45), 25.59, 85.14, "Asia/Kolkata"))
    assert (b["moon"]["sign"], b["moon"]["nakshatra"], b["lagna"]["sign"]) == ("Taurus", "Mrigashira", "Sagittarius")
    assert (g["moon"]["sign"], g["moon"]["nakshatra"], g["lagna"]["sign"]) == ("Libra", "Chitra", "Libra")
    r = guna_milan({"rashi": b["moon"]["sign_index"], "nak": b["moon"]["nakshatra_index"]},
                   {"rashi": g["moon"]["sign_index"], "nak": g["moon"]["nakshatra_index"]}, symmetric=False)
    assert [k["score"] for k in r["kootas"]] == [1, 0.5, 3, 2, 5, 0, 0, 0]
    assert r["total"] == 11.5


def test_reference_onlinejyotish_jyeshtha_pushya():
    """OnlineJyotish: boy Scorpio/Jyeshtha-1, girl Cancer/Pushya-1 → 21/36
    (varna 1, vashya 2 [Keeta groom, Jalachara bride], tara 3, yoni 2, maitri 4, gana 1, bhakoot 0, nadi 8)."""
    r = guna_milan({"rashi": 7, "nak": 17, "lon": 7 * 30 + 17.0}, {"rashi": 3, "nak": 7, "lon": 3 * 30 + 4.0}, symmetric=False)
    assert [k["score"] for k in r["kootas"]] == [1, 2, 3, 2, 4, 1, 0, 8]
    assert r["total"] == 21
