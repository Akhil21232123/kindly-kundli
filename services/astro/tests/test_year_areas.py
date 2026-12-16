"""Life areas + travel verdict + good days (engine v6, year_areas.py). Synthetic charts and months pin each rule."""
from datetime import date, time

from app.chart2 import chart_from_longitudes, compute_chart_v2
from app.engine import BirthInput
from app.year import gochar, good_day, lagna_transit, year_ahead
from app.year_areas import AREA_KEYS, AREAS, CUTS, _natal, area_scores, label, life_areas, promise, travel

RIYA = BirthInput(date(2003, 4, 14), time(22, 40), 26.9124, 75.7873, "Asia/Kolkata")
NO_TIME = BirthInput(date(1999, 8, 21), None, 19.076, 72.8777, "Asia/Kolkata")
ORDER = ["Sun", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]


def natal(lons: dict, lagna_lon: float | None = 5.0) -> dict:
    """A v2 chart from sidereal longitudes, with the v1 `moon` block year_ahead reads."""
    c = chart_from_longitudes(lons, lagna_lon)
    c["moon"] = {"sign_index": int(lons["Moon"] // 30), "rashi": "x", "nakshatra": "x", "nakshatra_index": int(lons["Moon"] // (360 / 27))}
    return c


def month(c: dict, signs: dict, m: int = 1, dasha: dict | None = None) -> dict:
    """A month row as year_ahead builds it, with every graha at mid-sign of the given sign index."""
    pos = {g: (signs.get(g, 0) * 30 + 15.0, 1.0) for g in ORDER}
    pos["Ketu"] = ((pos["Rahu"][0] + 180) % 360, 1.0)
    g = gochar(c["moon"]["sign_index"], pos, c.get("ashtakavarga"))
    row = {"month": m, **g, "dasha": dasha}
    if c.get("time_known"):
        row["lagna"] = lagna_transit(c["lagna"]["sign_index"], g["grahas"])
    return row


# Mesha lagna (0), Chandra in Karka (3). Houses from the lagna = sign index + 1.
BASE = {"Sun": 10, "Moon": 95, "Mars": 200, "Mercury": 20, "Jupiter": 100, "Venus": 40, "Saturn": 300, "Rahu": 340}
SKY = {"Sun": 7, "Mars": 7, "Mercury": 7, "Jupiter": 7, "Venus": 7, "Saturn": 7, "Rahu": 7}  # all in Vrishchika


def test_areas_are_the_classical_houses():
    by = {a["key"]: a for a in AREAS}
    assert set(AREA_KEYS) == {"career", "money", "love", "study", "travel", "home", "friends", "self", "inner"}
    assert set(by["career"]["houses"]) == {10, 6, 11} and set(by["money"]["houses"]) == {2, 11}
    assert set(by["love"]["houses"]) == {5, 7} and "Venus" in by["love"]["karakas"]
    assert set(by["study"]["houses"]) == {4, 5, 9} and set(by["study"]["karakas"]) == {"Mercury", "Jupiter"}
    assert set(by["travel"]["houses"]) == {3, 9, 12} and "Rahu" in by["travel"]["karakas"]
    assert set(by["home"]["houses"]) == {4, 2} and set(by["friends"]["houses"]) == {11, 3}
    assert set(by["self"]["houses"]) == {1} and "Sun" in by["self"]["karakas"]
    assert set(by["inner"]["houses"]) == {9, 12} and "Ketu" in by["inner"]["karakas"]
    for k in AREA_KEYS:
        c = CUTS[k]["total"]
        assert c[0] < c[1] < c[2]


def test_guru_in_11th_lifts_money_more_than_guru_in_12th():
    c = natal(BASE)
    n = _natal(c)
    money = next(a for a in AREAS if a["key"] == "money")
    # Chandra in Karka (3): 11th from Chandra = Vrishabha (1), 12th = Mithuna (2)
    good = area_scores(money, [month(c, {**SKY, "Jupiter": 1})] * 12, n)
    bad = area_scores(money, [month(c, {**SKY, "Jupiter": 2})] * 12, n)
    assert good["total"] > bad["total"]
    ev = life_areas(c, [month(c, {**SKY, "Jupiter": 1}, m) for m in range(1, 13)])
    m = next(a for a in ev if a["key"] == "money")
    g = next(e for e in m["evidence"] if e["kind"] == "gochar" and e["graha"] == "Jupiter")
    assert g["house"] == 11 and g["from"] == "chandra" and g["classically_good"] and g["effect"] == "supports"
    assert g["months"] == list(range(1, 13)) and "Phaladeepika" in g["rule"] and "bindus" in g


def test_vedha_blocks_and_is_shown():
    c = natal(BASE)
    # Guru 11th from Chandra (Vrishabha) is obstructed by a graha 8th from Chandra (Kumbha, 10): Saturn there
    rows = [month(c, {**SKY, "Jupiter": 1, "Saturn": 10}, m) for m in range(1, 13)]
    assert rows[0]["grahas"]["Jupiter"]["vedha_by"] == "Saturn"
    m = next(a for a in life_areas(c, rows) if a["key"] == "money")
    g = next(e for e in m["evidence"] if e["kind"] == "gochar" and e["graha"] == "Jupiter")
    assert g["vedha_months"] == list(range(1, 13))


def test_dasha_lord_activates_the_houses_it_owns():
    c = natal(BASE)
    # Mesha lagna: the 10th is Makara, lord Saturn
    rows = [month(c, SKY, m, {"maha": "Venus", "antar": "Saturn", "pratyantar": "Moon"}) for m in range(1, 13)]
    career = next(a for a in life_areas(c, rows) if a["key"] == "career")
    d = next(e for e in career["evidence"] if e["kind"] == "dasha" and e["graha"] == "Saturn")
    assert d["level"] == "antar" and any(x.startswith("owns the 10th") for x in d["links"])
    assert d["from"] == "lagna" and "BPHS" in d["rule"]


def test_double_transit_needs_birth_time():
    c = natal(BASE)
    rows = [month(c, {**SKY, "Jupiter": 5, "Saturn": 3}, m) for m in range(1, 13)]  # Guru Simha, Shani Karka
    dt = rows[0]["lagna"]["double_transit"]
    assert dt, "Guru in Simha and Shani in Karka share some house"
    areas = life_areas(c, rows)
    assert any(e["kind"] == "double" and e["from"] == "lagna" for a in areas for e in a["evidence"])
    c2 = natal(BASE, lagna_lon=None)
    rows2 = [month(c2, {**SKY, "Jupiter": 5, "Saturn": 3}, m) for m in range(1, 13)]
    areas2 = life_areas(c2, rows2)
    assert not any(e["kind"] == "double" for a in areas2 for e in a["evidence"])
    assert all(a["reference"] == "chandra" for a in areas2)


def test_natal_promise_reads_lord_dignity():
    # Mesha lagna, 10th lord Saturn: exalted in Tula (sign 6, the 7th, a kendra) vs debilitated in Mesha (the 1st)
    strong = natal({**BASE, "Saturn": 200})
    weak = natal({**BASE, "Saturn": 15})
    career = next(a for a in AREAS if a["key"] == "career")
    ps, evs = promise(career, _natal(strong))
    pw, _ = promise(career, _natal(weak))
    assert ps > pw
    lord = next(e for e in evs if e["kind"] == "lord")
    assert lord["graha"] == "Saturn" and lord["house"] == 10 and lord["dignity"] == "exalted" and "BPHS" in lord["rule"]


def test_label_never_contradicts_the_sign():
    for k in AREA_KEYS:
        assert label(k, 0.05, True) != "demanding"
        assert label(k, -0.05, True) not in ("good", "strong")
        assert label(k, 5.0, False) == "quiet"
    assert label("career", 10.0, True) == "strong" and label("career", -10.0, True) == "demanding"


def test_travel_abroad_needs_promise_dasha_and_transit():
    # Mesha lagna: 12th Meena (lord Jupiter), 9th Dhanu (lord Jupiter). Rahu natal in Meena (12th) and Chandra in Karka
    # (chara) = two promise combinations.
    c = natal({**BASE, "Rahu": 345})
    t_sky = {**SKY, "Rahu": 11}  # Rahu transits Meena: 12th from the lagna
    on = [month(c, t_sky, m, {"maha": "Venus", "antar": "Jupiter", "pratyantar": "Rahu"}) for m in range(1, 13)]
    t = travel(c, on)
    assert t["promise_strong"] and {p["rule"] for p in t["promise"]} >= {"rahu_house", "chandra_chara"}
    assert t["verdict"] == "abroad" and t["abroad_months"] == list(range(1, 13))
    assert t["by_month"][0]["abroad"]["dasha"][0] == {"level": "antar", "graha": "Jupiter"}
    # same sky, antar lord not tied to the 12th → no abroad window
    off = [month(c, t_sky, m, {"maha": "Venus", "antar": "Mercury", "pratyantar": "Rahu"}) for m in range(1, 13)]
    assert travel(c, off)["abroad_months"] == []
    # no natal promise (Chandra in Simha, Rahu in Mithuna, 9th/12th lord Guru in Simha) → no abroad window
    c2 = natal({**BASE, "Moon": 125, "Rahu": 75, "Jupiter": 130})
    assert len(travel(c2, off)["promise"]) < 2
    assert travel(c2, [month(c2, t_sky, m, {"maha": "Venus", "antar": "Jupiter", "pratyantar": "Rahu"}) for m in range(1, 13)])["abroad_months"] == []


def test_travel_long_journey_and_short_trips():
    c = natal({**BASE, "Moon": 125, "Rahu": 75, "Jupiter": 130})  # no abroad promise
    # 9th from the lagna = Dhanu (8), lord Jupiter; Guru transiting Dhanu with a Jupiter antar → long journey
    rows = [month(c, {**SKY, "Jupiter": 8}, m, {"maha": "Jupiter", "antar": "Jupiter", "pratyantar": "Sun"}) for m in range(1, 13)]
    t = travel(c, rows)
    assert t["verdict"] == "long" and t["long_months"] == list(range(1, 13))
    # Mangal 3rd from Chandra (Simha 4 → Tula 6) is good there → short trips
    rows = [month(c, {**SKY, "Mars": 6}, m) for m in range(1, 13)]
    assert travel(c, rows)["short_months"]


def test_good_day_rules():
    # natal Chandra Karka (3), birth nakshatra Pushya (7)
    pushya = 7
    # transit Chandra in Vrishabha (11th) in Rohini (3): tara = (3-7)%27%9+1 = 6 Sadhaka → good
    assert good_day(3, pushya, (45.0, 50.0)) > 0
    # transit Chandra in Kumbha (8th from Karka) = Chandrashtama → never good
    assert good_day(3, pushya, (305.0, 310.0)) == 0
    # one check failing is enough to drop the day
    assert good_day(3, pushya, (45.0, 305.0)) == 0


def test_real_2027_areas_complete_and_deterministic():
    for b in (RIYA, NO_TIME):
        y = year_ahead(compute_chart_v2(b), 2027)
        assert y["areas_version"] >= 1
        assert [a["key"] for a in y["areas"]] == AREA_KEYS
        for a in y["areas"]:
            assert a["strength"] in {"strong", "good", "mixed", "demanding", "quiet"}
            assert all(1 <= m <= 12 for m in a["peak_months"] + a["hard_months"])
            assert not set(a["peak_months"]) & set(a["hard_months"])
            assert len(a["monthly"]) == 12
            for e in a["evidence"]:
                assert e["rule"] and e["months"] and e["effect"] in {"supports", "tests", "mixed", "blocked"}
        assert y["travel"]["verdict"] in {"abroad", "long", "short", "quiet"}
        assert y["travel"]["approximate"] == (b.birth_time is None)
        for mo in y["months"]:
            for d in mo.get("good_days", []):
                assert d.startswith(f"2027-{mo['month']:02d}-")
            assert len(mo.get("good_days", [])) <= 4
    assert year_ahead(compute_chart_v2(RIYA), 2027)["areas"] == year_ahead(compute_chart_v2(RIYA), 2027)["areas"]
