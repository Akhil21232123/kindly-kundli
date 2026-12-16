"""Engine v5 audit (15 Dec 2026): first-principles checks on real births + the new depth (Ashtakavarga, yogas,
pratyantardasha, panchang, AV-weighted gochar, double transit). Expected values are derived by hand or straight
from pyswisseph, independent of the code under test."""
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

import pytest
import swisseph as swe

from app.chart2 import DASHA_ORDER, DASHA_YEARS, YEAR_DAYS, antardashas, chart_from_longitudes, compute_chart_v2, mahadashas
from app.deep import (BAV_TOTAL, ashtakavarga, connection, extra_yogas, karana_of, nakshatra_info, panchang,
                      pratyantardashas, tithi_of)
from app.engine import SIGNS, BirthInput, compute_chart
from app.match import YONI_BY_NAK, YONI_NAMES, YONI_TABLE, guna_milan
from app.year import gochar, lagna_transit, positions, year_ahead

UTC = ZoneInfo("UTC")
S = {n: i for i, n in enumerate(SIGNS)}
lon = lambda sign, deg: S[sign] * 30 + deg  # noqa: E731

# Five test births: ordinary, unknown time, Moon near a sign boundary, Moon near a nakshatra boundary, southern.
BIRTHS = {
    "jaipur_2003": BirthInput(date(2003, 4, 14), time(22, 40), 26.9124, 75.7873, "Asia/Kolkata"),
    "unknown_time": BirthInput(date(1999, 8, 21), None, 19.0760, 72.8777, "Asia/Kolkata"),
    "delhi_1995": BirthInput(date(1995, 1, 5), time(5, 50), 28.6139, 77.2090, "Asia/Kolkata"),
    "blr_2001": BirthInput(date(2001, 11, 30), time(13, 5), 12.9716, 77.5946, "Asia/Kolkata"),
    "kolkata_1988": BirthInput(date(1988, 3, 2), time(0, 15), 22.5726, 88.3639, "Asia/Kolkata"),
}


def _jd(b: BirthInput) -> float:
    t = b.birth_time or time(12, 0)
    u = datetime.combine(b.birth_date, t, tzinfo=ZoneInfo(b.tz)).astimezone(UTC)
    return swe.julday(u.year, u.month, u.day, u.hour + u.minute / 60, swe.GREG_CAL)


def _moon_sidereal(jd: float) -> float:
    """Independent: apparent tropical Moon minus the TRUE Lahiri ayanamsa (mean ayanamsa + nutation), which is what
    FLG_SIDEREAL does. (Subtracting the mean ayanamsa instead leaves the nutation, up to ~0.005 deg.)"""
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    trop = swe.calc_ut(jd, swe.MOON, swe.FLG_MOSEPH)[0][0]
    return (trop - swe.get_ayanamsa_ex_ut(jd, swe.FLG_MOSEPH)[1]) % 360


@pytest.mark.parametrize("key", list(BIRTHS))
def test_moon_and_dasha_balance_first_principles(key):
    b = BIRTHS[key]
    c = compute_chart_v2(b)
    m = _moon_sidereal(_jd(b))
    moon = next(p for p in c["planets"] if p["planet"] == "Moon")
    assert abs(moon["sidereal_lon"] - m) < 1e-3
    span = 360 / 27
    n = int(m // span)
    assert moon["nakshatra_index"] == n and moon["sign_index"] == int(m // 30)
    lord = DASHA_ORDER[n % 9]
    bal = DASHA_YEARS[lord] * (1 - (m - n * span) / span)
    assert c["dasha"]["balance"]["lord"] == lord
    assert abs(c["dasha"]["balance"]["years"] - bal) < 2e-3  # engine rounds the longitude to 1e-4 deg
    # first mahadasha ends `bal` years after birth (365.25-day years)
    birth = datetime.fromisoformat(c["dasha"]["birth_utc"])
    end = birth + timedelta(days=bal * YEAR_DAYS)
    assert abs((date.fromisoformat(c["dasha"]["mahadashas"][0]["end"]) - end.date()).days) <= 1


def test_antar_and_pratyantar_partition_their_parent():
    start = datetime(2000, 1, 1, tzinfo=UTC)
    for maha in DASHA_ORDER:
        ant = antardashas(maha, start)
        assert ant[0]["lord"] == maha
        assert abs((ant[-1]["end"] - start).total_seconds() / 86400 - DASHA_YEARS[maha] * YEAR_DAYS) < 1e-6
        a = ant[3]
        pr = pratyantardashas(maha, a["lord"], a["start"])
        assert pr[0]["lord"] == a["lord"] and len(pr) == 9
        assert abs((pr[-1]["end"] - a["end"]).total_seconds()) < 1


def test_sign_boundary_consistency_v1_v2():
    """v1 and v2 must put every graha in the same sign (rounding used to be able to split them)."""
    for b in BIRTHS.values():
        v1 = {p["planet"]: p["sign_index"] for p in compute_chart(b)["planets"]}
        v2 = {p["planet"]: p["sign_index"] for p in compute_chart_v2(b)["planets"]}
        assert v1 == v2


def test_unknown_time_flags_nakshatra_change_honestly():
    # find a day where the Moon changes nakshatra: Moon moves > 11 deg/day, so scan a few days
    for k in range(10):
        d = date(2000, 1, 1) + timedelta(days=k)
        lo = _moon_sidereal(swe.julday(d.year, d.month, d.day, 0 - 5.5))
        hi = _moon_sidereal(swe.julday(d.year, d.month, d.day, 23.98 - 5.5))
        c = compute_chart(BirthInput(d, None, 28.6, 77.2, "Asia/Kolkata"))
        assert c["moon"]["uncertain"]["nakshatra"] == (int(lo // (360 / 27)) != int(hi // (360 / 27)))
        assert c["lagna"] is None and all(p["house"] is None for p in c["planets"])


# ============================================================== koota tables
def test_yoni_table_symmetric_and_horse_deer_fixed():
    for i in range(14):
        for j in range(14):
            assert YONI_TABLE[i][j] == YONI_TABLE[j][i], (YONI_NAMES[i], YONI_NAMES[j])
    assert YONI_TABLE[YONI_NAMES.index("Horse")][YONI_NAMES.index("Deer")] == 3
    # Ashwini (Horse) x Anuradha (Deer): 3 points
    assert YONI_NAMES[YONI_BY_NAK[0]] == "Horse" and YONI_NAMES[YONI_BY_NAK[16]] == "Deer"
    g = guna_milan({"rashi": 0, "nak": 0}, {"rashi": 7, "nak": 16})
    assert next(k for k in g["kootas"] if k["name"] == "yoni")["score"] == 3
    # the 7 classical enemy pairs are 0
    for a, b in [("Horse", "Buffalo"), ("Elephant", "Lion"), ("Sheep", "Monkey"), ("Serpent", "Mongoose"),
                 ("Dog", "Deer"), ("Cat", "Rat"), ("Cow", "Tiger")]:
        assert YONI_TABLE[YONI_NAMES.index(a)][YONI_NAMES.index(b)] == 0


# ============================================================== Ashtakavarga
@pytest.mark.parametrize("key", list(BIRTHS))
def test_bav_totals_are_classical(key):
    av = compute_chart_v2(BIRTHS[key])["ashtakavarga"]
    if av["lagna_included"]:
        assert {g: sum(r) for g, r in av["bav"].items()} == BAV_TOTAL
        assert sum(av["sav"]) == 337
    else:
        # without the lagna's bindus: 337 - (6+4+5+7+9+8+6) = 292
        assert sum(av["sav"]) == 292 and av["par"] == 3.5
    assert all(0 <= x <= 8 for r in av["bav"].values() for x in r)


def test_bav_hand_computed_sun_row():
    # All seven grahas and the lagna in Mesha: Sun's BAV = count of contributors listing each house.
    signs = {g: 0 for g in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn")}
    row = ashtakavarga(signs, 0)["bav"]["Sun"]
    # house 11 from Mesha (Kumbha): Sun, Moon, Mars, Mercury, Jupiter, Saturn, Lagna = 7 (Venus gives 6,7,12 only)
    assert row[10] == 7
    # house 12 (Meena): Mercury, Venus, Lagna = 3
    assert row[11] == 3


def test_gochar_av_weighting():
    pos = positions(date(2027, 3, 15))
    c = compute_chart_v2(BIRTHS["jaipur_2003"])
    g = gochar(c["moon"]["sign_index"], pos, c["ashtakavarga"])
    for name in ("Sun", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"):
        r = g["grahas"][name]
        assert r["bindus"] == c["ashtakavarga"]["bav"][name][r["sign_index"]]
        assert abs(r["av_effect"] - (0.5 * r["effect"] + (r["bindus"] - 4) / 4)) < 1e-3
    assert "bindus" not in g["grahas"]["Rahu"]
    assert g["weighting"] == "ashtakavarga"
    # without AV the score is the plain house rule (backward compatible)
    assert gochar(c["moon"]["sign_index"], pos)["weighting"] == "house"


def test_year_v5_fields_additive():
    y = year_ahead(compute_chart_v2(BIRTHS["jaipur_2003"]), 2027)
    m = y["months"][0]
    for k in ("month", "score", "band", "shani", "grahas"):
        assert k in m
    assert m["dasha"]["pratyantar"] in DASHA_ORDER
    assert y["lagna"]["double_transit"] and "double_transit" in m["lagna"]
    assert compute_chart_v2(BIRTHS["unknown_time"]) and year_ahead(compute_chart_v2(BIRTHS["unknown_time"]), 2027)["lagna"] is None


def test_double_transit_rule():
    # lagna Mesha; Jupiter in Simha (5th, aspects 9th Dhanu, 11th Mithuna, 1st Mesha), Saturn in Kumbha
    # (11th, aspects 1st Mesha, 5th Simha, 8th Vrishchika). Both touch 1 (Mesha), 5 (Simha) and 11 (Kumbha/Mithuna?)
    grahas = {"Jupiter": {"sign_index": 4}, "Saturn": {"sign_index": 10}, "Rahu": {"sign_index": 0}, "Ketu": {"sign_index": 6}}
    lt = lagna_transit(0, grahas)
    # Jupiter touches Simha(5), Dhanu(9), Kumbha(11), Mesha(1); Saturn touches Kumbha(11), Mesha(1), Simha(5), Vrishchika(8)
    assert lt["double_transit"] == [1, 5, 11]


# ============================================================== yogas
def _chart(lagna, **lons):
    base = {"Sun": lon("Aries", 15), "Moon": lon("Gemini", 15), "Mars": lon("Leo", 15), "Mercury": lon("Pisces", 20),
            "Jupiter": lon("Libra", 15), "Venus": lon("Taurus", 20), "Saturn": lon("Sagittarius", 15), "Rahu": lon("Capricorn", 15)}
    base.update(lons)
    return chart_from_longitudes(base, lagna)


def _y(c, name):
    return [y for y in c["yogas"] if y["name"] == name and y["present"]]


def test_yogakaraka_for_vrishabha_lagna_is_saturn():
    c = _chart(lon("Taurus", 5))
    yk = _y(c, "Yogakaraka")
    assert [y["planet"] for y in yk] == ["Saturn"]   # Shani lords 9 (Makara) and 10 (Kumbha)


def test_raja_yoga_kendra_trikona_conjunction():
    # Lagna Mesha: 10th lord Saturn, 9th lord Jupiter. Put both in Makara -> Raja yoga.
    c = _chart(lon("Aries", 5), Saturn=lon("Capricorn", 10), Jupiter=lon("Capricorn", 20))
    r = _y(c, "Raja")
    assert any(set(y["planets"]) == {"Jupiter", "Saturn"} for y in r)
    assert any("together in Capricorn" in e for y in r for e in y["evidence"])


def test_dhana_yoga_and_connection_kinds():
    # Lagna Mesha: 2nd lord Venus, 9th lord Jupiter; Venus in Sagittarius (Jupiter's) and Jupiter in Taurus (Venus's)
    c = _chart(lon("Aries", 5), Venus=lon("Sagittarius", 3), Jupiter=lon("Taurus", 3))
    assert any(set(y["planets"]) == {"Jupiter", "Venus"} for y in _y(c, "Dhana"))
    assert "exchange signs" in connection("Venus", "Jupiter", {"Venus": 8, "Jupiter": 1})
    assert "aspect each other" in connection("Mars", "Saturn", {"Mars": 0, "Saturn": 6})
    assert connection("Mars", "Saturn", {"Mars": 0, "Saturn": 1}) is None


def test_parivartana_and_kind():
    c = _chart(lon("Aries", 5), Venus=lon("Sagittarius", 3), Jupiter=lon("Taurus", 3))
    p = _y(c, "Parivartana")
    assert p and p[0]["strength"] == "maha"  # 9th and 2nd houses


def test_viparita_raja():
    # Lagna Mesha: 6th lord Mercury (Kanya), placed in the 8th (Vrishchika) -> Harsha
    c = _chart(lon("Aries", 5), Mercury=lon("Scorpio", 3))
    v = _y(c, "Viparita Raja")
    assert any(y["planet"] == "Mercury" and y["strength"] == "harsha" for y in v)


def test_lagna_yogas_not_claimed_without_time():
    c = _chart(None)
    for n in ("Raja", "Dhana", "Viparita Raja", "Yogakaraka"):
        assert not _y(c, n)
        assert any(y["name"] == n and not y["evaluated"] for y in c["yogas"])


def test_gajakesari_void_when_jupiter_debilitated():
    c = _chart(lon("Aries", 5), Moon=lon("Aries", 10), Jupiter=lon("Capricorn", 10))  # 10th from Moon, debilitated
    g = next(y for y in c["yogas"] if y["name"] == "Gajakesari")
    assert not g["present"] and "Jupiter debilitated" in g["evidence"]


def test_neecha_bhanga_navamsa_exaltation():
    # Sun debilitated at Libra 21 deg (7th navamsa of a movable sign from Libra = Aries, Sun's exaltation)
    c = _chart(None, Sun=lon("Libra", 21), Venus=lon("Gemini", 5), Moon=lon("Taurus", 5), Mars=lon("Virgo", 5), Saturn=lon("Pisces", 5))
    nb = next(y for y in c["yogas"] if y["name"] == "Neecha Bhanga" and y.get("planet") == "Sun")
    assert nb["present"] and any("navamsa" in e for e in nb["evidence"])


# ============================================================== nakshatra lore, panchang
def test_nakshatra_info():
    i = nakshatra_info(lon("Scorpio", 4))  # Anuradha pada 1 (3deg20' - 6deg40' Scorpio)
    assert i["nakshatra"] == "Anuradha" and i["lord"] == "Saturn" and i["deity"] == "Mitra" and i["pada"] == 1
    assert i["pada_navamsa"] == "Leo" and i["gana"] == "Deva"
    c = compute_chart_v2(BIRTHS["blr_2001"])
    assert c["moon_nakshatra"]["nakshatra"] == c["moon"]["nakshatra"]
    assert c["moon_dispositor"]["lord"] in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn")


def test_tithi_karana_rules():
    assert tithi_of(0, 5)["name"] == "Pratipada" and tithi_of(0, 5)["paksha"] == "Shukla"
    assert tithi_of(0, 179)["name"] == "Purnima" and tithi_of(0, 359)["name"] == "Amavasya"
    assert tithi_of(100, 100 + 12 * 20 + 1)["name"] == "Shashthi" and tithi_of(0, 241)["paksha"] == "Krishna"
    assert karana_of(0, 1) == "Kimstughna" and karana_of(0, 7) == "Bava" and karana_of(0, 355) == "Naga"
    assert karana_of(0, 6 * 7 + 1) == "Vishti" and karana_of(0, 6 * 8 + 1) == "Bava"  # 7-karana cycle


def test_panchang_rahu_kaal_weekday_rule():
    p = panchang(date(2026, 12, 15))  # Tuesday: 7th eighth of the day
    assert p["vara"]["name"] == "Mangalavara" and p["at"] == "sunrise"
    rise = datetime.strptime(p["sunrise"], "%H:%M")
    sset = datetime.strptime(p["sunset"], "%H:%M")
    start = datetime.strptime(p["rahu_kaal"]["start"], "%H:%M")
    assert abs((start - (rise + (sset - rise) * 6 / 8)).total_seconds()) <= 120
    assert "06:50" <= p["sunrise"] <= "07:20"   # Delhi mid-December
    s = panchang(date(2026, 12, 13))  # Sunday: last eighth, ends at sunset
    assert s["rahu_kaal"]["end"] == s["sunset"]
