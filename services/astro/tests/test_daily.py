"""Daily Kalesh v2 day engine (app/daily.py). Expected values come from first principles (straight pyswisseph calls,
independent of the code under test), the classical weekday tables, and one printed-panchang anchor (Diwali 2025)."""
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

import swisseph as swe
from fastapi.testclient import TestClient

from app.daily import (CHOG, DAY_FIRST, NATURE_OF, chandra_bala, crossings, day_panchang, day_report, people, tara_of,
                       tithi_class)
from app.engine import NAKSHATRAS, RASHIS
from app.main import app

IST = ZoneInfo("Asia/Kolkata")
DELHI = {"name": "New Delhi", "lat": 28.6139, "lon": 77.2090, "tz": "Asia/Kolkata"}
MUMBAI = {"name": "Mumbai", "lat": 19.0760, "lon": 72.8777, "tz": "Asia/Kolkata"}
H = {"x-service-secret": "dev-secret"}


def jd_of(d: date, hhmm: str, tz=IST) -> float:
    h, m = map(int, hhmm.split(":"))
    u = datetime(d.year, d.month, d.day, h, m, tzinfo=tz).astimezone(ZoneInfo("UTC"))
    return swe.julday(u.year, u.month, u.day, u.hour + u.minute / 60, swe.GREG_CAL)


def raw(jd: float) -> tuple[float, float]:
    """Independent sidereal Lahiri Sun and Moon."""
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    f = swe.FLG_MOSEPH | swe.FLG_SIDEREAL
    return swe.calc_ut(jd, swe.SUN, f)[0][0], swe.calc_ut(jd, swe.MOON, f)[0][0]


def mins(a: str, b: str) -> int:
    return int((datetime.strptime(b, "%H:%M") - datetime.strptime(a, "%H:%M")).total_seconds() // 60)


# ------------------------------------------------------------------ tithi / nakshatra from first principles
def test_tithi_and_nakshatra_at_sunrise_match_first_principles():
    for d in (date(2026, 12, 16), date(2027, 3, 4), date(2027, 8, 21)):
        p = day_panchang(d, DELHI)
        s, m = raw(jd_of(d, p["sunrise"]) + 30 / 86400)  # sunrise is rounded to the minute
        assert p["tithi"]["index"] == int(((m - s) % 360) // 12) + 1
        assert p["nakshatra"]["index"] == int(m // (360 / 27))
        assert p["yoga"]["index"] == int(((s + m) % 360) // (360 / 27)) + 1
        assert p["moon_sign"]["sign_index"] == int(m // 30)


def test_tithi_and_nakshatra_end_times_are_the_real_boundaries():
    d = date(2026, 12, 16)
    p = day_panchang(d, DELHI)
    for key, f, span in (("tithi", lambda s, m: int(((m - s) % 360) // 12) + 1, None),
                         ("nakshatra", lambda s, m: int(m // (360 / 27)), None)):
        end = p[key]["ends"]["time"]
        before = f(*raw(jd_of(d, end) - 90 / 86400))
        after = f(*raw(jd_of(d, end) + 90 / 86400))
        assert before != after, key


def test_diwali_2025_amavasya_matches_printed_panchang():
    # Drik Panchang (New Delhi): Amavasya begins 15:44 on 20 Oct 2025 and ends 17:54 on 21 Oct 2025.
    # Tithi depends only on the Surya-Chandra elongation, so ayanamsa choice cannot move it.
    p20 = day_panchang(date(2025, 10, 20), DELHI)
    assert p20["tithi"]["name"] == "Chaturdashi" and p20["tithi"]["paksha"] == "Krishna"
    assert abs(mins("15:44", p20["tithi"]["ends"]["time"])) <= 10 and p20["tithi"]["next"]["name"] == "Amavasya"
    p21 = day_panchang(date(2025, 10, 21), DELHI)
    assert p21["tithi"]["name"] == "Amavasya" and p21["tithi"]["class"] == "Purna"
    assert abs(mins("17:54", p21["tithi"]["ends"]["time"])) <= 10


def test_crossings_find_every_boundary_once():
    a = jd_of(date(2027, 1, 1), "06:00")
    moon = lambda j: raw(j)[1]  # noqa: E731
    xs = crossings(moon, 360 / 27, a, a + 3)
    assert 2 <= len(xs) <= 5
    for jd, idx in xs:
        assert int(moon(jd + 1e-4) // (360 / 27)) == idx
        assert int(moon(jd - 1e-4) // (360 / 27)) == (idx - 1) % 27


# ------------------------------------------------------------------ classical tables
def test_tithi_classes():
    assert [tithi_class(i) for i in (1, 6, 11, 16)] == ["Nanda"] * 4
    assert [tithi_class(i) for i in (4, 9, 14, 19, 29)] == ["Rikta"] * 5
    assert tithi_class(15) == "Purna" and tithi_class(30) == "Purna" and tithi_class(8) == "Jaya" and tithi_class(12) == "Bhadra"


def test_nakshatra_natures_cover_all_27_classically():
    assert len(NATURE_OF) == 27
    N = {NAKSHATRAS[i]: k for i, k in NATURE_OF.items()}
    assert {n for n, k in N.items() if k == "Dhruva"} == {"Rohini", "Uttara Phalguni", "Uttara Ashadha", "Uttara Bhadrapada"}
    assert {n for n, k in N.items() if k == "Tikshna"} == {"Ardra", "Ashlesha", "Jyeshtha", "Mula"}
    assert {n for n, k in N.items() if k == "Kshipra"} == {"Ashwini", "Pushya", "Hasta"}
    assert {n for n, k in N.items() if k == "Mishra"} == {"Krittika", "Vishakha"}


def week():
    """Seven consecutive days starting Monday 14 Dec 2026."""
    return [(date(2026, 12, 14) + timedelta(days=i)) for i in range(7)]


def test_rahu_yamaganda_gulika_by_weekday():
    # eighth of the daytime (1-based), Monday first
    rahu, yama, guli = [2, 7, 5, 6, 4, 3, 8], [4, 3, 2, 1, 7, 6, 5], [6, 5, 4, 3, 2, 1, 7]
    for i, d in enumerate(week()):
        p = day_panchang(d, DELHI)
        part = (p["day_length_min"]) / 8
        for key, tbl in (("rahu_kaal", rahu), ("yamaganda", yama), ("gulika", guli)):
            k = p["kaal"][key]
            assert abs(mins(p["sunrise"], k["start"]) - (tbl[i] - 1) * part) <= 1.5, (d, key)
            assert abs(mins(k["start"], k["end"]) - part) <= 1.5
    sun = day_panchang(date(2026, 12, 20), DELHI)
    assert sun["vara"]["name"] == "Ravivara" and sun["kaal"]["rahu_kaal"]["end"] == sun["sunset"]


def test_choghadiya_sequences_match_the_printed_tables():
    # Drik Panchang tables: Sunday day / night and Monday day / night
    sun = day_panchang(date(2026, 12, 20), DELHI)["choghadiya"]
    assert [c["name"] for c in sun["day"]] == ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog", "Udveg"]
    assert [c["name"] for c in sun["night"]] == ["Shubh", "Amrit", "Char", "Rog", "Kaal", "Labh", "Udveg", "Shubh"]
    mon = day_panchang(date(2026, 12, 14), DELHI)["choghadiya"]
    assert [c["name"] for c in mon["day"]] == ["Amrit", "Kaal", "Shubh", "Rog", "Udveg", "Char", "Labh", "Amrit"]
    assert [c["name"] for c in mon["night"]] == ["Char", "Rog", "Kaal", "Labh", "Udveg", "Shubh", "Amrit", "Char"]
    # every weekday: day starts with the vara lord's choghadiya, the last day slot repeats the first
    for i, d in enumerate(week()):
        c = day_panchang(d, DELHI)["choghadiya"]
        assert c["day"][0]["name"] == CHOG[DAY_FIRST[i]] == c["day"][7]["name"]
        assert c["day"][0]["start"] == day_panchang(d, DELHI)["sunrise"] and c["night"][7]["next_day"]


def test_abhijit_and_disha_shool():
    for i, d in enumerate(week()):
        p = day_panchang(d, DELHI)
        a = p["abhijit"]
        assert abs(mins(a["start"], a["end"]) - p["day_length_min"] / 15) <= 1.5   # one muhurta
        noon = datetime.strptime(p["sunrise"], "%H:%M") + timedelta(minutes=p["day_length_min"] / 2)
        assert abs((datetime.strptime(a["start"], "%H:%M") - noon).total_seconds() / 60 + p["day_length_min"] / 30) <= 1.5
        assert a["valid"] == (d.weekday() != 2)
        assert p["disha_shool"]["direction"] == ["East", "North", "North", "South", "West", "East", "West"][i]
        assert p["disha_shool"]["direction"] not in p["disha_shool"]["free"] and len(p["disha_shool"]["free"]) == 3
    assert day_panchang(date(2026, 12, 17), DELHI)["vara"]["colour"] == "yellow"  # Guruvara


def test_best_window_avoids_rahu_yamaganda_gulika_and_bhadra():
    for d in week():
        p = day_panchang(d, MUMBAI)
        b = p["best_window"]
        assert b and b["name"] in ("Amrit", "Shubh", "Labh", "Char")
        bad = [p["kaal"][k] for k in ("rahu_kaal", "yamaganda", "gulika")] + [k for k in p["bhadra"] if not k.get("starts_next_day")]
        for w in bad:
            if w.get("next_day"):
                continue
            assert b["end"] <= w["start"] or b["start"] >= w["end"], (d, b, w)


def test_karanas_tile_the_day_and_flag_vishti():
    p = day_panchang(date(2026, 12, 16), DELHI)
    ks = p["karanas"]
    assert ks[0]["start"] == p["sunrise"] and ks[-1]["end"] == p["next_sunrise"]
    for x, y in zip(ks, ks[1:]):
        assert x["end"] == y["start"]
    assert all(k["vishti"] == (k["name"] == "Vishti") for k in ks)
    assert p["bhadra"] == [k for k in ks if k["vishti"]]


# ------------------------------------------------------------------ personal + people
def test_chandra_bala_and_tara_bala_rules():
    assert chandra_bala(0, 7, "Shukla") == {"house": 8, "quality": "chandrashtama"}
    assert chandra_bala(0, 10, "Krishna")["quality"] == "good"           # 11th
    assert chandra_bala(0, 4, "Shukla")["quality"] == "good" and chandra_bala(0, 4, "Krishna")["quality"] == "neutral"  # 5th
    assert chandra_bala(0, 3, "Shukla")["quality"] == "weak"             # 4th
    assert tara_of(9, 9)["tara"] == "Janma" and tara_of(9, 11)["tara"] == "Vipat" and tara_of(9, 15)["tara"] == "Naidhana"
    assert tara_of(26, 0)["tara"] == "Sampat" and tara_of(0, 26)["tara"] == "Parama Mitra" and tara_of(0, 26)["count"] == 27


def test_people_follow_chandrashtama_and_labha():
    p = day_panchang(date(2026, 12, 16), DELHI)
    si = p["moon_sign"]["sign_index"]
    r = people(p)["by_rashi"][0]
    assert ((si - RASHIS.index(r["chandrashtama"])) % 12) + 1 == 8
    assert ((si - RASHIS.index(r["allies"])) % 12) + 1 == 11
    for x in r["easy"]:
        assert ((si - RASHIS.index(x)) % 12) + 1 in (1, 3, 6, 7, 10)
    n = people(p)["by_nakshatra"]
    tense = sum(n["tense"].values(), [])
    assert len(tense) == 9 and len(set(tense)) == 9
    for name in n["tense"]["Naidhana"]:
        assert tara_of(NAKSHATRAS.index(name), p["nakshatra"]["index"])["tara"] == "Naidhana"


def test_personal_report_and_moon_sign_change():
    # find a day in Jan 2027 where Chandra changes rashi during the Delhi day, then check the later Chandra Bala
    for i in range(10):
        d = date(2027, 1, 1) + timedelta(days=i)
        r = day_report(d, DELHI, moon=0, nak=0)
        if "next" in r["moon_sign"]:
            later = r["personal"]["chandra_bala_later"]
            assert later["house"] == ((r["moon_sign"]["next"]["sign_index"] - 0) % 12) + 1
            assert later["from"] == r["moon_sign"]["changes"]
            assert len(r["people"]["by_rashi"]) == 2
            break
    else:
        raise AssertionError("Chandra always changes rashi within ~2.5 days")
    assert r["personal"]["tara_bala"]["tara"] == tara_of(0, r["nakshatra"]["index"])["tara"]
    assert "_a" not in str(r)


def test_city_changes_sunrise_not_the_rules():
    d = date(2026, 12, 16)
    a, b = day_panchang(d, DELHI), day_panchang(d, MUMBAI)
    assert a["sunrise"] != b["sunrise"] and "07:00" <= b["sunrise"] <= "07:20"
    assert a["vara"] == b["vara"]


def test_day_endpoint():
    c = TestClient(app)
    assert c.get("/engage/day?date=2026-12-16").status_code == 401
    assert c.get("/engage/day?date=2026-12-16&place_id=1", headers=H).status_code == 422
    assert c.get("/engage/day?date=2026-12-16&moon=12", headers=H).status_code == 422
    r = c.get("/engage/day?date=2026-12-16&place_id=1275339&moon=4&nak=9", headers=H)
    assert r.status_code == 200
    j = r.json()
    assert j["city"]["name"] == "Mumbai" and j["personal"]["moon_rashi"] == "Simha" and "tara_bala" in j["personal"]
    assert c.get("/engage/day?date=2026-12-16", headers=H).json()["city"]["name"] == "New Delhi"
