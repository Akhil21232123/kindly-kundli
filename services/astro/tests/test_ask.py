"""Ask one question + Big Decisions (engine v7, app/ask.py): window, vargas, tilt, labels, remedies, API."""
from datetime import date, time

from fastapi.testclient import TestClient

from app.ask import (REMEDY, TOPIC_CUTS, TOPIC_KEYS, _natal, ask, dasamsa, dasamsa_sign, decide, navamsa, start_month,
                     window, work_tilt)
from app.chart2 import chart_from_longitudes, compute_chart_v2
from app.engine import BirthInput
from app.main import app

RIYA = BirthInput(date(2003, 4, 14), time(22, 40), 26.9124, 75.7873, "Asia/Kolkata")
NO_TIME = BirthInput(date(1999, 8, 21), None, 19.076, 72.8777, "Asia/Kolkata")
LABELS = {"strong", "good", "mixed", "demanding", "quiet"}
client = TestClient(app)


def natal(lons: dict, lagna_lon: float | None = 5.0) -> dict:
    c = chart_from_longitudes(lons, lagna_lon)
    c["moon"] = {"sign_index": int(lons["Moon"] // 30), "rashi": "x", "nakshatra": "x", "nakshatra_index": int(lons["Moon"] // (360 / 27))}
    return c


def test_dashamsha_is_bphs():
    assert dasamsa_sign(0.0) == 0           # Mesha 0 deg: first part, odd rashi counts from itself
    assert dasamsa_sign(3.5) == 1           # Mesha second part: Vrishabha
    assert dasamsa_sign(30.0) == 9          # Vrishabha (even) starts from its 9th: Makara
    assert dasamsa_sign(59.0) == 6          # Vrishabha last part: 9 + 9 = Tula
    assert dasamsa_sign(359.9) == 4         # Meena (even) starts from Vrishchika; last part: Simha


def test_window_starts_and_rolls_over_the_year():
    assert start_month(date(2026, 12, 16)) == date(2027, 1, 1)
    assert start_month(date(2026, 12, 10)) == date(2026, 12, 1)
    c = compute_chart_v2(RIYA)
    rows = window(c, date(2026, 11, 1), 14)
    assert [r["ym"] for r in rows][:3] == ["2026-11", "2026-12", "2027-01"] and rows[-1]["ym"] == "2027-12"
    assert [r["month"] for r in rows] == list(range(1, 15))
    assert all(r["dasha"] and r["lagna"] for r in rows)


def test_every_topic_reads_within_its_window():
    c = compute_chart_v2(RIYA)
    for k in TOPIC_KEYS:
        r = ask(c, k, date(2027, 1, 1))["reading"]
        win = {f"2027-{m:02d}" for m in range(1, 13)}
        assert r["strength"] in LABELS and k in TOPIC_CUTS
        assert set(r["peak"]) <= win and set(r["hard"]) <= win and not set(r["peak"]) & set(r["hard"])
        assert all(set(e["months"]) <= win for e in r["evidence"])
        assert r["dasha"]["now"][0]["level"] == "maha" and len(r["dasha"]["now"]) == 3
        assert r["hook"] is None or r["hook"]["of"] == 12
    m = ask(c, "marriage", date(2027, 1, 1))["reading"]
    assert {g["graha"] for g in m["navamsa"]["grahas"]} >= {"Venus", "Jupiter"}
    assert ask(c, "career", date(2027, 1, 1))["reading"]["d10"]["grahas"][0]["role"].startswith("10th lord")
    assert ask(c, "travel", date(2027, 1, 1))["reading"]["travel"]["verdict"] in ("abroad", "long", "short", "quiet")


def test_no_birth_time_reads_from_chandra_and_skips_d10():
    c = compute_chart_v2(NO_TIME)
    r = ask(c, "career", date(2027, 1, 1))["reading"]
    assert r["reference"] == "chandra" and r["d10"] is None and r["double_transit"] == []
    assert navamsa(c, _natal(c))["reference"] == "chandra"


def test_navamsa_dignity_and_dashamsha_need_the_lagna():
    # Shukra at 357 deg: Meena navamsa part 9 = Meena (D9 exalted, and vargottama)
    c = natal({"Sun": 10, "Moon": 95, "Mars": 200, "Mercury": 20, "Jupiter": 100, "Venus": 357, "Saturn": 300, "Rahu": 340})
    rows = {r["graha"]: r for r in navamsa(c, _natal(c))["grahas"]}
    assert rows["Venus"]["rashi"] == "Meena" and rows["Venus"]["dignity"] == "exalted" and rows["Venus"]["vargottama"]
    no_time = natal({"Sun": 10, "Moon": 95, "Mars": 200, "Mercury": 20, "Jupiter": 100, "Venus": 40, "Saturn": 300, "Rahu": 340}, None)
    assert dasamsa(no_time, _natal(no_time)) is None
    assert dasamsa(c, _natal(c))["grahas"][0]["role"].startswith("10th lord")


def test_work_tilt_counts_classical_signals():
    # Mesha lagna (0). 7th Tula lord Shukra in Tula (own, 7th = kendra), Budh in Kanya (exalted), Rahu in the 10th
    # (Makara), Mangal in the 11th (Kumbha): enterprise signals. Shani in Mesha (debilitated, 1st): no service signal.
    biz = natal({"Sun": 150, "Moon": 95, "Mars": 310, "Mercury": 165, "Jupiter": 100, "Venus": 190, "Saturn": 15, "Rahu": 280})
    t = work_tilt(_natal(biz))
    assert t["tilt"] == "business" and {s["signal"] for s in t["business"]} >= {"lord7", "budh_strong", "rahu_house", "mangal_house"}
    # Vrishabha lagna: Shani (10th lord) in Kumbha, its own rashi and the 10th, with the 6th lord Shukra: service
    # signals. 7th lord Mangal uneasy in the 2nd, Budh uneasy, 3rd lord Chandra neecha: nothing for enterprise.
    job = natal({"Sun": 250, "Moon": 215, "Mars": 65, "Mercury": 95, "Jupiter": 100, "Venus": 310, "Saturn": 305, "Rahu": 50}, 35.0)
    t = work_tilt(_natal(job))
    assert t["tilt"] == "job" and {s["signal"] for s in t["job"]} >= {"shani_strong", "shani_house", "lords_10_6"}


def test_decide_sections_moves_and_remedies():
    c = compute_chart_v2(RIYA)
    d = decide(c, date(2027, 1, 1))
    assert d["months"] == 24 and len(d["window"]) == 24
    assert set(d["sections"]) == {"career", "business", "study", "love", "marriage", "money", "travel", "family"}
    assert all(m["band"] in ("good", "strong") for m in d["moves"]["best"]) and len(d["moves"]["bands"]) == 24
    assert 1 <= len(d["remedies"]) <= 3 and len({r["graha"] for r in d["remedies"]}) == len(d["remedies"])
    for r in d["remedies"]:
        assert set(r) >= {"graha", "why", "day", "mantra", "charity", "colour"}
    text = " ".join(" ".join(v.values()) for v in REMEDY.values()).lower()
    assert "gem" not in text and "stone" not in text and "ring" not in text


def test_api():
    p = {"birth_date": "2003-04-14", "birth_time": "22:40", "lat": 26.9124, "lon": 75.7873, "tz": "Asia/Kolkata"}
    r = client.post("/v2/ask", json={"person": p, "topic": "love", "start": "2027-01"}, headers={"x-service-secret": "dev-secret"})
    assert r.status_code == 200 and r.json()["reading"]["key"] == "love" and r.json()["start"] == "2027-01"
    assert client.post("/v2/ask", json={"person": p, "topic": "lottery"}, headers={"x-service-secret": "dev-secret"}).status_code == 422
    assert client.post("/v2/ask", json={"person": p, "topic": "love", "start": "2027-13"}, headers={"x-service-secret": "dev-secret"}).status_code == 422
    r = client.post("/v2/decide", json={"person": p, "start": "2027-01"}, headers={"x-service-secret": "dev-secret"})
    assert r.status_code == 200 and r.json()["months"] == 24
