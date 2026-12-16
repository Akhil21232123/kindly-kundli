"""Engine v2 tests: tables, rules, published worked examples, yogas, Manglik, synastry findings."""
from datetime import date, datetime, time
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from app import geo
from app.chart2 import (DASHA_ORDER, DASHA_YEARS, SIGN_LORD, YEAR_DAYS, antardashas, aspected_signs,
                        chart_from_longitudes, compound_relation, compute_chart_v2, current_dasha,
                        dasha_balance, dignity, is_combust, mahadashas, manglik, navamsa_sign, yogas)
from app.engine import SIGNS, BirthInput, compute_chart
from app.main import app
from app.match import guna_milan
from app.synastry import chemistry_index, compatibility_v2, dosha_cancellations, finding

UTC = ZoneInfo("UTC")
S = {name: i for i, name in enumerate(SIGNS)}


def lon(sign: str, deg: float) -> float:
    return S[sign] * 30 + deg


def days_apart(iso: str, y: int, m: int, d: int) -> int:
    return abs((date.fromisoformat(iso) - date(y, m, d)).days)


def yoga(chart: dict, name: str, planet: str | None = None) -> dict:
    return next(y for y in chart["yogas"] if y["name"] == name and (planet is None or y.get("planet") == planet))


# A neutral synthetic chart: planets spread so that no yoga/contacts fire unless a test moves them.
BASE = {"Sun": lon("Aries", 15), "Moon": lon("Gemini", 15), "Mars": lon("Leo", 15), "Mercury": lon("Pisces", 20),
        "Jupiter": lon("Libra", 15), "Venus": lon("Taurus", 20), "Saturn": lon("Sagittarius", 15),
        "Rahu": lon("Capricorn", 15)}


def synth(lagna: float | None = lon("Aries", 5), **moves) -> dict:
    lons = dict(BASE)
    lons.update(moves)
    return chart_from_longitudes(lons, lagna)


# ======================================================== dignity tables
@pytest.mark.parametrize("planet,exalt,debil", [
    ("Sun", "Aries", "Libra"), ("Moon", "Taurus", "Scorpio"), ("Mars", "Capricorn", "Cancer"),
    ("Mercury", "Virgo", "Pisces"), ("Jupiter", "Cancer", "Capricorn"), ("Venus", "Pisces", "Virgo"),
    ("Saturn", "Libra", "Aries"), ("Rahu", "Taurus", "Scorpio"), ("Ketu", "Scorpio", "Taurus")])
def test_exaltation_debilitation(planet, exalt, debil):
    signs = {p: 0 for p in ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]}
    assert dignity(planet, lon(exalt, 1), signs) == "exalted"
    assert dignity(planet, lon(debil, 1), signs) == "debilitated"


@pytest.mark.parametrize("planet,sign,deg", [
    ("Sun", "Leo", 10), ("Moon", "Taurus", 10), ("Mars", "Aries", 5), ("Mercury", "Virgo", 17),
    ("Jupiter", "Sagittarius", 5), ("Venus", "Libra", 10), ("Saturn", "Aquarius", 10)])
def test_moolatrikona(planet, sign, deg):
    assert dignity(planet, lon(sign, deg), {}) == "moolatrikona"


@pytest.mark.parametrize("planet,sign,deg", [
    ("Sun", "Leo", 25), ("Moon", "Cancer", 10), ("Mars", "Aries", 20), ("Mars", "Scorpio", 5),
    ("Mercury", "Gemini", 5), ("Mercury", "Virgo", 25), ("Jupiter", "Sagittarius", 20), ("Jupiter", "Pisces", 5),
    ("Venus", "Taurus", 5), ("Venus", "Libra", 20), ("Saturn", "Capricorn", 5), ("Saturn", "Aquarius", 25)])
def test_own_sign(planet, sign, deg):
    assert dignity(planet, lon(sign, deg), {}) == "own"


def test_shared_sign_degree_splits():
    assert dignity("Moon", lon("Taurus", 2), {}) == "exalted"
    assert dignity("Moon", lon("Taurus", 3.5), {}) == "moolatrikona"
    assert dignity("Mercury", lon("Virgo", 14.9), {}) == "exalted"


def test_compound_friendship_panchadha_maitri():
    # Sun in Libra: lord Venus is Sun's natural enemy.
    # Venus 2nd from Sun (Scorpio) -> temporary friend -> enemy+friend = neutral
    assert compound_relation("Sun", "Venus", {"Sun": S["Libra"], "Venus": S["Scorpio"]}) == "neutral"
    # Venus in Libra itself (1st from Sun) -> temporary enemy -> great enemy
    assert compound_relation("Sun", "Venus", {"Sun": S["Libra"], "Venus": S["Libra"]}) == "great enemy"
    # Moon in Leo, Sun (natural friend) 10th from Moon -> great friend
    assert compound_relation("Moon", "Sun", {"Moon": S["Leo"], "Sun": S["Taurus"]}) == "great friend"
    # Mars natural neutral to Saturn; Saturn 5th from Mars -> temp enemy -> enemy
    assert compound_relation("Mars", "Saturn", {"Mars": S["Aries"], "Saturn": S["Leo"]}) == "enemy"
    # neutral + temp friend = friend
    assert compound_relation("Mars", "Saturn", {"Mars": S["Aries"], "Saturn": S["Gemini"]}) == "friend"
    # friend + temp enemy = neutral
    assert compound_relation("Moon", "Mercury", {"Moon": S["Aries"], "Mercury": S["Aries"]}) == "neutral"


def test_dignity_falls_back_to_compound_relation():
    # Mars in Gemini (lord Mercury = natural enemy), Mercury in same sign (temp enemy) -> great enemy
    signs = {"Mars": S["Gemini"], "Mercury": S["Gemini"]}
    assert dignity("Mars", lon("Gemini", 10), signs) == "great enemy"


# ======================================================== combustion
@pytest.mark.parametrize("planet,sep,retro,expected", [
    ("Moon", 11.9, False, True), ("Moon", 12.1, False, False),
    ("Mars", 16.9, False, True), ("Mars", 17.1, False, False),
    ("Mercury", 13.5, False, True), ("Mercury", 13.5, True, False), ("Mercury", 11.5, True, True),
    ("Jupiter", 10.9, False, True), ("Jupiter", 11.1, False, False),
    ("Venus", 9.5, False, True), ("Venus", 9.5, True, False), ("Venus", 7.5, True, True),
    ("Saturn", 14.9, False, True), ("Saturn", 15.1, False, False),
    ("Rahu", 0.5, True, False), ("Ketu", 0.5, True, False)])
def test_combustion_orbs(planet, sep, retro, expected):
    assert is_combust(planet, 100 + sep, 100, retro) is expected
    assert is_combust(planet, 100 - sep, 100, retro) is expected


def test_combustion_wraps_0_aries():
    assert is_combust("Mercury", 355.0, 3.0, False)


# ======================================================== aspects
def test_aspect_rules():
    a = S["Aries"]
    assert [SIGNS[x] for x in aspected_signs("Sun", a)] == ["Libra"]
    assert [SIGNS[x] for x in aspected_signs("Mars", a)] == ["Cancer", "Libra", "Scorpio"]
    assert [SIGNS[x] for x in aspected_signs("Jupiter", a)] == ["Leo", "Libra", "Sagittarius"]
    assert [SIGNS[x] for x in aspected_signs("Saturn", a)] == ["Gemini", "Libra", "Capricorn"]
    assert [SIGNS[x] for x in aspected_signs("Saturn", S["Pisces"])] == ["Taurus", "Virgo", "Sagittarius"]


def test_chart_aspect_output_lists_planets_and_houses():
    c = synth(Saturn=lon("Aries", 1), Moon=lon("Capricorn", 10), Jupiter=lon("Libra", 3))
    sat = next(p for p in c["planets"] if p["planet"] == "Saturn")
    assert sat["aspects"]["houses"] == [3, 7, 10]  # lagna Aries
    assert set(sat["aspects"]["planets"]) >= {"Moon", "Jupiter"}


# ======================================================== navamsa
@pytest.mark.parametrize("sign,deg,d9", [
    ("Aries", 0.0, "Aries"), ("Aries", 3.3, "Aries"), ("Aries", 10 / 3, "Taurus"), ("Aries", 6.6, "Taurus"),
    ("Aries", 29.9, "Sagittarius"), ("Taurus", 0.0, "Capricorn"), ("Taurus", 29.9, "Virgo"),
    ("Gemini", 0.1, "Libra"), ("Cancer", 0.1, "Cancer"), ("Leo", 0.1, "Aries"), ("Sagittarius", 0.1, "Aries"),
    ("Pisces", 29.99, "Pisces")])
def test_navamsa_boundaries(sign, deg, d9):
    assert SIGNS[navamsa_sign(lon(sign, deg))] == d9


@pytest.mark.parametrize("sign,deg,d9", [("Leo", 17 + 45 / 60, "Virgo"), ("Scorpio", 2 + 10 / 60, "Cancer"),
                                         ("Aquarius", 25.0, "Taurus")])
def test_navamsa_published_examples(sign, deg, d9):
    """Source: https://hindutone.com/astrology/navamsa-chart-d9-explained/ (worked examples:
    Simha 17°45' -> Kanya, Vrishchika 2°10' -> Karka, Kumbha 25° -> Vrishabha)."""
    assert SIGNS[navamsa_sign(lon(sign, deg))] == d9


def test_vargottama_ranges_published():
    """Same source: Mesha 0-3°20', Vrishabha 13°20'-16°40', Mithuna 26°40'-30° are vargottama."""
    for sign, deg in (("Aries", 1), ("Taurus", 15), ("Gemini", 28)):
        assert navamsa_sign(lon(sign, deg)) == S[sign]


# ======================================================== Vimshottari
def test_dasha_order_and_120_years():
    assert DASHA_ORDER == ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
    assert sum(DASHA_YEARS.values()) == 120
    birth = datetime(2000, 1, 1, tzinfo=UTC)
    m = mahadashas(0.0, birth)  # Moon at 0 Aries = start of Ashwini -> full Ketu
    assert [x["lord"] for x in m] == DASHA_ORDER
    assert m[0]["start"] == birth
    assert abs((m[-1]["end"] - birth).days - 120 * YEAR_DAYS) < 1


def test_dasha_balance_hand_computed():
    """Source: https://jagannathhora.com/vimshottari-mahadasha-calculation-step-by-step/
    Moon 14°27'15" Cancer (104.454167°) -> Pushya (Saturn), 83.4062% elapsed, balance 3.152813 y (3y 1m 25d)."""
    b = dasha_balance(104.454167)
    assert b["lord"] == "Saturn"
    assert b["elapsed_fraction"] == pytest.approx(0.834062, abs=1e-5)
    assert b["balance_years"] == pytest.approx(3.152813, abs=1e-4)


def test_antardasha_proportions():
    """Same source: Saturn MD bhuktis: Sat 3y0m3d (3.0083y), Mer 2y8m9d, Ketu 1y1m9d, Ven 3y2m ..."""
    start = datetime(2000, 1, 1, tzinfo=UTC)
    subs = antardashas("Saturn", start)
    years = [(s["end"] - s["start"]).total_seconds() / 86400 / YEAR_DAYS for s in subs]
    assert [s["lord"] for s in subs][:3] == ["Saturn", "Mercury", "Ketu"]
    assert years[0] == pytest.approx(19 * 19 / 120, abs=1e-6)  # 3.0083
    assert years[3] == pytest.approx(19 * 20 / 120, abs=1e-6)  # Venus 3.1667
    assert sum(years) == pytest.approx(19, abs=1e-6)
    for maha in DASHA_ORDER:
        tot = sum((a["end"] - a["start"]).total_seconds() for a in antardashas(maha, start)) / 86400 / YEAR_DAYS
        assert tot == pytest.approx(DASHA_YEARS[maha], abs=1e-6)


def test_current_dasha_boundaries():
    c = chart_from_longitudes(dict(BASE, Moon=0.0), lon("Aries", 1), birth_utc=datetime(2000, 1, 1, tzinfo=UTC))
    assert current_dasha(c, date(2000, 1, 2))["maha"] == "Ketu"
    assert current_dasha(c, date(2000, 1, 2))["antar"] == "Ketu"
    assert current_dasha(c, date(2007, 1, 10))["maha"] == "Venus"
    assert current_dasha(c, date(1999, 1, 1)) is None
    assert current_dasha(c, date(2125, 1, 1)) is not None  # second cycle


def test_published_dasha_saravali_1935():
    """Source: https://saravali.github.io/astrology/dasa_balance.html — male, 6 Jul 1935, 05:38:16 UT,
    91°41'E 29°43'N. Moon 20°37' Leo (Lahiri), Purvaphalguni (Venus). Sun mahadasa begins 1 Aug 1944
    (longitude method 04:52 UT; the page notes the two methods differ by 2-3 days). We get 1944-08-04:
    our Moshier Moon is 140.612° vs 140.617° published, i.e. ~0.3 day of dasha, plus 365.25-day years.
    Tolerance 4 days."""
    c = compute_chart_v2(BirthInput(date(1935, 7, 6), time(5, 38, 16), 29.7167, 91.6833, "UTC"))
    moon = next(p for p in c["planets"] if p["planet"] == "Moon")
    assert moon["sidereal_lon"] == pytest.approx(140 + 37 / 60, abs=0.02)
    assert moon["nakshatra"] == "Purva Phalguni"
    m = c["dasha"]["mahadashas"]
    assert m[0]["lord"] == "Venus" and m[1]["lord"] == "Sun"
    assert days_apart(m[1]["start"], 1944, 8, 1) <= 4


MODI_ASTROSAGE = BirthInput(date(1950, 9, 17), time(11, 0), 23 + 37 / 60, 72 + 28 / 60, "Asia/Kolkata")
MODI_DRIK = BirthInput(date(1950, 9, 17), time(9, 35), 23.7844, 72.6392, "Asia/Kolkata")


def test_published_chart_astrosage_modi():
    """Source: https://astrosage.com/celebrity-Horoscope/narendra-modi-birth-chart.asp (17 Sep 1950 11:00,
    Mehsana 72E28 23N37, +5.5). Published: Asc Scorpio 1°09'24"; Moon Scorpio 8°48'22" Anuradha-2;
    Venus Leo 15°41'; Mercury combust+retro; Saturn combust; Jupiter retro. Dasha balance Saturn 11y2m12d,
    Saturn ends 30/11/61, Moon 30/11/11 - 30/11/21, Mars ends 30/11/28."""
    c = compute_chart_v2(MODI_ASTROSAGE)
    p = {x["planet"]: x for x in c["planets"]}
    assert c["lagna"]["sign"] == "Scorpio" and c["lagna"]["lon"] == pytest.approx(lon("Scorpio", 1 + 9.4 / 60), abs=0.05)
    assert p["Moon"]["degree"] == pytest.approx(8 + 48.37 / 60, abs=0.02)
    assert (p["Moon"]["nakshatra"], p["Moon"]["pada"]) == ("Anuradha", 2)
    assert p["Venus"]["degree"] == pytest.approx(15 + 41.8 / 60, abs=0.05)
    assert p["Mercury"]["combust"] and p["Mercury"]["retrograde"]
    assert p["Saturn"]["combust"] and p["Jupiter"]["retrograde"]
    assert not p["Venus"]["combust"] and not p["Mars"]["combust"]
    assert c["dasha"]["balance"]["lord"] == "Saturn"
    assert c["dasha"]["balance"]["years"] == pytest.approx(11 + 2 / 12 + 12 / 365.25, abs=0.02)
    m = {x["lord"]: x for x in c["dasha"]["mahadashas"]}
    assert days_apart(m["Saturn"]["end"], 1961, 11, 30) <= 3
    assert days_apart(m["Moon"]["start"], 2011, 11, 30) <= 3 and days_apart(m["Moon"]["end"], 2021, 11, 30) <= 3
    assert days_apart(m["Mars"]["end"], 2028, 11, 30) <= 3


def test_published_yogas_modi():
    """Yogas widely published for this chart: Ruchaka (Mars own sign in lagna), Chandra-Mangal (Moon+Mars),
    Neecha Bhanga of the debilitated Moon (Mars, lord of Scorpio, in kendra), Gajakesari (Jupiter 4th from
    Moon) and Budhaditya (Sun+Mercury in Virgo). Drik Panchang lists Gajakesari, Neechabhang Rajyoga and
    Budhaditya: https://www.drikpanchang.com/astrology/horoscope/politician/narendra-modi/2019/narendra-modi-kundali-analysis.html
    Also Manglik by placement (Mars in 1st) but cancelled by Mars in own sign."""
    c = compute_chart_v2(MODI_ASTROSAGE)
    for name in ("Ruchaka", "Chandra-Mangal", "Gajakesari"):
        assert yoga(c, name)["present"], name
    # Drik lists Budhaditya here, but Mercury is 0.2 deg from the Sun (deeply combust). Our documented convention
    # (owner/lead, 15 Dec 2026) is the stricter classical one: a combust Budh gives no Budhaditya.
    b = yoga(c, "Budhaditya")
    assert not b["present"] and "Mercury combust: yoga void" in b["evidence"]
    assert yoga(c, "Neecha Bhanga", "Moon")["present"]
    for name in ("Hamsa", "Malavya", "Shasha", "Bhadra"):
        assert not yoga(c, name)["present"], name
    k = yoga(c, "Kemadruma")
    assert k["present"] and k["cancelled"]
    assert c["manglik"]["flag"] and not c["manglik"]["effective"]
    assert c["manglik"]["cancellations"][0]["rule"] == "mars_own_or_exalted_sign"
    assert "Venus" in c["navamsa"]["vargottama"]


def test_published_dasha_drik_modi():
    """Source: Drik Panchang (URL above), birth 17 Sep 1950 09:35 Vadnagar 23°47'04"N 72°38'21"E.
    Published: Libra lagna; Moon Mahadasha 12 Feb 2013 - 12 Feb 2023; Mercury Antardasha
    13 Dec 2018 - 14 May 2020; Venus vargottama; Moon debilitated in 2nd with Mars."""
    c = compute_chart_v2(MODI_DRIK)
    assert c["lagna"]["sign"] == "Libra"
    p = {x["planet"]: x for x in c["planets"]}
    assert p["Moon"]["house"] == 2 and p["Moon"]["dignity"] == "debilitated" and p["Mars"]["dignity"] == "own"
    assert p["Mercury"]["dignity"] == "exalted" and p["Mercury"]["house"] == 12
    assert "Venus" in c["navamsa"]["vargottama"]
    cur = current_dasha(c, date(2019, 6, 1))
    assert (cur["maha"], cur["antar"]) == ("Moon", "Mercury")
    assert days_apart(cur["maha_start"], 2013, 2, 12) <= 3 and days_apart(cur["maha_end"], 2023, 2, 12) <= 3
    assert days_apart(cur["start"], 2018, 12, 13) <= 3 and days_apart(cur["end"], 2020, 5, 14) <= 3
    d = compute_chart_v2(MODI_DRIK, on_date=date(2019, 6, 1))["dasha"]
    assert d["current"] == cur and [x["maha"] for x in d["antardashas"]] == ["Moon", "Mars"]
    assert [a["lord"] for a in d["antardashas"][0]["antardashas"]][:4] == ["Moon", "Mars", "Rahu", "Jupiter"]
    assert compute_chart_v2(MODI_DRIK)["dasha"].get("current") is None  # cache not mutated


# ======================================================== chart structure / time unknown
def test_house_lords_and_lord_placement():
    c = synth(lagna=lon("Aries", 5))
    hl = {h["house"]: h for h in c["house_lords"]}
    assert hl[1]["lord"] == "Mars" and hl[1]["lord_in_house"] == 5  # Mars in Leo
    assert hl[7]["sign"] == "Libra" and hl[7]["lord"] == "Venus" and hl[7]["lord_in_house"] == 2
    assert [h["lord"] for h in c["house_lords"]] == SIGN_LORD


def test_d9_lagna_when_time_known():
    c = synth(lagna=lon("Taurus", 1))
    assert c["navamsa"]["lagna"] == "Capricorn" and c["lagna"]["navamsa_sign"] == "Capricorn"


def test_time_unknown_never_claims_houses():
    c = compute_chart_v2(BirthInput(date(2001, 7, 21), None, 12.97, 77.59, "Asia/Kolkata"))
    assert c["lagna"] is None and c["house_lords"] is None and c["navamsa"]["lagna"] is None
    assert all(p["house"] is None and p["aspects"]["houses"] is None for p in c["planets"])
    for name in ("Ruchaka", "Bhadra", "Hamsa", "Malavya", "Shasha"):
        assert yoga(c, name)["evaluated"] is False and yoga(c, name)["present"] is False
    assert c["dasha"]["approximate"] is True
    assert c["manglik"]["from_lagna"] is None


def test_v2_chart_keeps_v1_fields():
    b = BirthInput(date(2002, 4, 10), time(14, 20), 12.97, 77.59, "Asia/Kolkata")
    v1, v2 = compute_chart(b), compute_chart_v2(b)
    for k in ("time_known", "ayanamsa", "sun_sign_western", "sun_sign_vedic", "moon", "mangal_dosh"):
        assert v2[k] == v1[k]
    assert v2["lagna"]["sign"] == v1["lagna"]["sign"] and v2["lagna"]["rashi"] == v1["lagna"]["rashi"]
    v2["planets"].clear()  # mutating the returned copy must not poison the cache
    assert len(compute_chart_v2(b)["planets"]) == 9


# ======================================================== yogas: positive + negative
def test_gajakesari():
    assert yoga(synth(Jupiter=lon("Virgo", 5)), "Gajakesari")["present"]       # 4th from Gemini Moon
    assert not yoga(synth(Jupiter=lon("Leo", 5)), "Gajakesari")["present"]     # 3rd


def test_budhaditya_variants():
    y = yoga(synth(Sun=lon("Aries", 2), Mercury=lon("Aries", 25)), "Budhaditya")
    assert y["present"] and y["strength"] == "strong"   # 23 deg apart: not combust
    y = yoga(synth(Sun=lon("Aries", 10), Mercury=lon("Aries", 15)), "Budhaditya")
    assert not y["present"] and y["strength"] is None   # combust Mercury: void (documented convention)
    y = yoga(synth(Sun=lon("Pisces", 1), Mercury=lon("Pisces", 25)), "Budhaditya")
    assert y["present"] and y["strength"] == "weak"     # debilitated Mercury, not combust
    assert not yoga(synth(), "Budhaditya")["present"]


def test_chandra_mangal():
    assert yoga(synth(Mars=lon("Gemini", 1)), "Chandra-Mangal")["present"]
    assert yoga(synth(Mars=lon("Sagittarius", 1)), "Chandra-Mangal")["present"]  # mutual 7th
    assert not yoga(synth(), "Chandra-Mangal")["present"]


@pytest.mark.parametrize("planet,name,good,bad", [
    ("Mars", "Ruchaka", ("Capricorn", 10), ("Leo", 10)),
    ("Mercury", "Bhadra", ("Gemini", 10), ("Leo", 10)),
    ("Jupiter", "Hamsa", ("Cancer", 10), ("Leo", 10)),
    ("Venus", "Malavya", ("Libra", 10), ("Leo", 10)),
    ("Saturn", "Shasha", ("Capricorn", 10), ("Leo", 10))])
def test_panch_mahapurusha(planet, name, good, bad):
    # lagna Aries: Capricorn = 10th, Cancer = 4th, Libra = 7th, Gemini = 3rd (not kendra)
    if planet == "Mercury":
        assert yoga(synth(lagna=lon("Gemini", 1), **{planet: lon(*good)}), name)["present"]
        assert not yoga(synth(lagna=lon("Aries", 1), **{planet: lon(*good)}), name)["present"]  # own sign, 3rd
    else:
        assert yoga(synth(**{planet: lon(*good)}), name)["present"]
    assert not yoga(synth(**{planet: lon(*bad)}), name)["present"]  # Leo 5th, not own


def test_neecha_bhanga_positive_and_negative():
    # Sun debilitated in Libra; lord Venus in Cancer = 4th from Aries lagna -> cancelled
    c = synth(Sun=lon("Libra", 10), Venus=lon("Cancer", 5), Moon=lon("Taurus", 5), Mars=lon("Gemini", 5),
              Saturn=lon("Pisces", 5), Mercury=lon("Scorpio", 5))
    y = yoga(c, "Neecha Bhanga", "Sun")
    assert y["present"] and any("Venus" in e and "lagna" in e for e in y["evidence"])
    # Move every candidate out of kendras from lagna (Aries) and Moon (Taurus): Venus, Mars (exalt lord: Aries),
    # Saturn (exalted in Libra). Kendras from Aries: Ar Cn Li Cp; from Taurus: Ta Le Sc Aq.
    c = synth(Sun=lon("Libra", 10), Venus=lon("Gemini", 5), Moon=lon("Taurus", 5), Mars=lon("Virgo", 5),
              Saturn=lon("Pisces", 5), Mercury=lon("Scorpio", 5))
    y = yoga(c, "Neecha Bhanga", "Sun")
    assert not y["present"]


def test_neecha_bhanga_without_time_uses_moon_only():
    c = chart_from_longitudes(dict(BASE, Sun=lon("Libra", 10), Venus=lon("Cancer", 5), Moon=lon("Taurus", 5),
                                   Mars=lon("Gemini", 5), Saturn=lon("Pisces", 5)), None)
    assert not yoga(c, "Neecha Bhanga", "Sun")["present"]  # Venus 3rd from Moon; lagna unknown


def test_kemadruma_and_cancellation():
    # Moon Gemini; Venus moved off Taurus -> Taurus/Cancer empty -> Kemadruma. Saturn Sagittarius = 7th -> cancelled
    k = yoga(synth(Venus=lon("Aquarius", 20)), "Kemadruma")
    assert k["present"] and k["cancelled"]
    # Put all of Mars..Saturn off kendras from Moon (Gemini) and lagna (Aries)
    k = yoga(synth(Mars=lon("Leo", 1), Mercury=lon("Aquarius", 1), Jupiter=lon("Leo", 2),
                   Venus=lon("Aquarius", 2), Saturn=lon("Scorpio", 1)), "Kemadruma")
    assert k["present"] and not k["cancelled"]
    # Sun/Rahu next to Moon do not prevent it; Venus in Taurus does
    assert yoga(synth(Venus=lon("Aquarius", 20), Sun=lon("Taurus", 1), Rahu=lon("Cancer", 1)), "Kemadruma")["present"]
    assert not yoga(synth(Venus=lon("Taurus", 25)), "Kemadruma")["present"]


def test_adhi_yoga():
    # Moon Gemini: 6/7/8 = Scorpio, Sagittarius, Capricorn
    y = yoga(synth(Mercury=lon("Scorpio", 1), Jupiter=lon("Sagittarius", 1), Venus=lon("Capricorn", 1)), "Adhi")
    assert y["present"] and y["strength"] == "full"
    y = yoga(synth(Mercury=lon("Scorpio", 1), Jupiter=lon("Sagittarius", 1)), "Adhi")
    assert y["present"] and y["strength"] == "partial"
    assert not yoga(synth(Jupiter=lon("Sagittarius", 1)), "Adhi")["present"]


# ======================================================== Manglik
def _signs(**kw):
    base = {"Mars": S["Leo"], "Moon": S["Gemini"], "Venus": S["Taurus"], "Jupiter": S["Libra"]}
    base.update({k: S[v] for k, v in kw.items()})
    return base


def test_manglik_reference_points():
    m = manglik(_signs(Mars="Taurus"), lagna=S["Aries"])  # 2nd from lagna, 12th from Moon, 1st from Venus
    assert m["from_lagna"] and m["from_moon"] and m["from_venus"] and m["count"] == 3
    assert m["flag"] and m["effective"] and m["cancellations"] == []
    m = manglik(_signs(Mars="Leo"), lagna=S["Aries"])  # 5th, 3rd, 4th
    assert not m["flag"] and not m["from_moon"] and m["from_venus"]


def test_manglik_without_time_uses_moon():
    m = manglik(_signs(Mars="Virgo"), lagna=None)  # 4th from Gemini Moon
    assert m["from_lagna"] is None and m["flag"]


@pytest.mark.parametrize("mars", ["Aries", "Scorpio", "Capricorn"])
def test_manglik_cancel_own_or_exalted(mars):
    lag = {"Aries": "Aries", "Scorpio": "Scorpio", "Capricorn": "Libra"}[mars]  # 1st,1st,4th
    m = manglik(_signs(Mars=mars, Jupiter="Gemini"), lagna=S[lag])
    assert m["flag"] and not m["effective"]
    assert [c["rule"] for c in m["cancellations"]] == ["mars_own_or_exalted_sign"]


def test_manglik_cancel_by_jupiter():
    m = manglik(_signs(Mars="Cancer", Jupiter="Cancer"), lagna=S["Aries"])  # Mars 4th, Jupiter conjunct
    assert m["flag"] and [c["rule"] for c in m["cancellations"]] == ["mars_conjunct_jupiter"]
    m = manglik(_signs(Mars="Cancer", Jupiter="Scorpio"), lagna=S["Aries"])  # Cancer is 9th from Scorpio
    assert [c["rule"] for c in m["cancellations"]] == ["mars_aspected_by_jupiter"]
    m = manglik(_signs(Mars="Cancer", Jupiter="Gemini"), lagna=S["Aries"])  # 2nd from Jupiter: no aspect
    assert m["effective"] and m["cancellations"] == []


# ======================================================== dosha cancellation
def test_nadi_cancellation_rules():
    gm = {"doshas": {"nadi": True, "bhakoot": False}, "total": 20}
    # Krittika (2) spans Aries/Taurus: same nakshatra different rashi
    r = dosha_cancellations(gm, {"rashi": 0, "nak": 2, "pada": 1}, {"rashi": 1, "nak": 2, "pada": 2})
    assert r["nadi"]["cancelled"] and r["nadi"]["reason"] == "same nakshatra, different rashi"
    assert r["adjusted_total"] == 28
    r = dosha_cancellations(gm, {"rashi": 0, "nak": 0, "pada": 1}, {"rashi": 0, "nak": 5, "pada": 1})
    assert r["nadi"]["reason"] == "same rashi, different nakshatra"
    r = dosha_cancellations(gm, {"rashi": 0, "nak": 0, "pada": 1}, {"rashi": 0, "nak": 0, "pada": 3})
    assert r["nadi"]["reason"] == "same nakshatra and rashi, different pada"
    r = dosha_cancellations(gm, {"rashi": 0, "nak": 0, "pada": 1}, {"rashi": 4, "nak": 9, "pada": 1})
    assert not r["nadi"]["cancelled"] and r["adjusted_total"] == 20


def test_bhakoot_cancellation_rules():
    gm = {"doshas": {"nadi": False, "bhakoot": True}, "total": 15}
    r = dosha_cancellations(gm, {"rashi": 0, "nak": 0}, {"rashi": 7, "nak": 16})  # Aries/Scorpio 6/8, both Mars
    assert r["bhakoot"]["cancelled"] and "same rashi lord" in r["bhakoot"]["reason"] and r["adjusted_total"] == 22
    r = dosha_cancellations(gm, {"rashi": 0, "nak": 0}, {"rashi": 8, "nak": 18})  # Aries/Sag 5/9: Mars & Jupiter friends
    assert r["bhakoot"]["cancelled"] and "mutual friends" in r["bhakoot"]["reason"]
    r = dosha_cancellations(gm, {"rashi": 0, "nak": 0}, {"rashi": 5, "nak": 11})  # Aries/Virgo 6/8: Mars vs Mercury
    assert not r["bhakoot"]["cancelled"]


# ======================================================== synastry (synthetic)
def ids(comp):
    return {f["id"]: f for f in comp["findings"]}


ON = date(2026, 1, 1)


def test_overlay_findings_with_lagna():
    a = synth(lagna=lon("Aries", 5))
    b = synth(lagna=lon("Cancer", 5), Venus=lon("Libra", 3), Mars=lon("Leo", 3))  # B Venus in A's 7th, Mars in 5th
    f = ids(compatibility_v2(a, b, ON))
    assert f["overlay.b_venus_in_a_7"]["polarity"] == 2 and f["overlay.b_venus_in_a_7"]["topic"] == "long_term"
    assert f["overlay.b_venus_in_a_7"]["needs_birth_time"] and f["overlay.b_venus_in_a_7"]["confidence"] == "high"
    assert f["overlay.b_mars_in_a_5"]["polarity"] == 2
    assert any("lagna (Aries)" in e for e in f["overlay.b_venus_in_a_7"]["evidence"])


def test_overlay_uses_chandra_lagna_without_time():
    a = synth(lagna=None)  # Moon Gemini
    b = synth(lagna=None, Saturn=lon("Gemini", 2))  # B's Saturn on A's Chandra lagna
    f = ids(compatibility_v2(a, b, ON))
    s = f["overlay.b_saturn_in_a_1"]
    assert s["polarity"] < 0 and not s["needs_birth_time"] and s["confidence"] == "medium"
    assert any("Chandra lagna" in e for e in s["evidence"])
    assert not any(x["id"].startswith(("seventh.", "d9.")) for x in compatibility_v2(a, b, ON)["findings"])


def test_venus_mars_contacts():
    a = synth(Venus=lon("Scorpio", 3))
    f = ids(compatibility_v2(a, synth(Mars=lon("Scorpio", 20)), ON))
    assert f["contact.a_venus_conj_b_mars"]["polarity"] == 2 and f["contact.a_venus_conj_b_mars"]["topic"] == "chemistry"
    f = ids(compatibility_v2(a, synth(Mars=lon("Taurus", 20)), ON))
    assert "contact.a_venus_opp_b_mars" in f
    f = ids(compatibility_v2(a, synth(Mars=lon("Gemini", 20)), ON))  # Scorpio is 6th from Gemini
    assert f["contact.a_venus_6_8_b_mars"]["polarity"] == -1


def test_moon_moon_element():
    f = ids(compatibility_v2(synth(Moon=lon("Aries", 5)), synth(Moon=lon("Leo", 5)), ON))
    assert f["contact.moon_moon_same_element"]["polarity"] == 2
    f = ids(compatibility_v2(synth(Moon=lon("Aries", 5)), synth(Moon=lon("Cancer", 5)), ON))
    assert f["contact.moon_moon_clashing_element"]["polarity"] == -1
    assert "contact.moon_moon_both_movable" in f


def test_saturn_jupiter_rahu_on_moon_venus():
    a = synth(Saturn=lon("Pisces", 1), Jupiter=lon("Aries", 1), Rahu=lon("Capricorn", 1))
    b = synth(Moon=lon("Virgo", 5), Venus=lon("Leo", 5))  # Saturn Pisces 7th -> Virgo; Jupiter Aries 5th -> Leo
    f = ids(compatibility_v2(a, b, ON))
    assert f["contact.a_saturn_aspect_b_moon"]["polarity"] == -1
    assert f["contact.a_jupiter_aspect_b_venus"]["polarity"] == 1
    b2 = synth(Venus=lon("Capricorn", 10))
    assert ids(compatibility_v2(a, b2, ON))["contact.a_rahu_conj_b_venus"]["topic"] == "red_flag"


def test_sun_moon_conjunction():
    f = ids(compatibility_v2(synth(Sun=lon("Virgo", 1)), synth(Moon=lon("Virgo", 20)), ON))
    assert f["contact.a_sun_conj_b_moon"]["polarity"] == 2


def test_seventh_lord_and_lagna_in_7th():
    a = synth(lagna=lon("Aries", 1))  # 7th = Libra, lord Venus in Taurus
    b = synth(lagna=lon("Libra", 1))  # B lagna = A's 7th sign; Venus(Taurus) is 8th from Libra
    f = ids(compatibility_v2(a, b, ON))
    assert f["seventh.b_lagna_is_a_7th"]["polarity"] == 2
    assert f["seventh.a_7th_lord_in_b_8"]["polarity"] == -1


def test_d9_lagna_relation():
    # Aries 1 -> D9 Aries; Leo 1 -> D9 Aries (same) ; Taurus 1 -> D9 Capricorn
    f = ids(compatibility_v2(synth(lagna=lon("Aries", 1)), synth(lagna=lon("Leo", 1)), ON))
    assert f["d9.lagna_harmony"]["polarity"] == 2
    f = ids(compatibility_v2(synth(lagna=lon("Aries", 1)), synth(lagna=lon("Aries", 18)), ON))  # D9 Aries vs Virgo: 6/8
    assert "d9.lagna_6_8" in f


def test_mutual_manglik():
    # lagna Aries; Mars in Cancer (4th), Jupiter Libra (Cancer is 10th from Libra: no aspect)
    a = synth(Mars=lon("Cancer", 5))
    b = synth(Mars=lon("Cancer", 9))
    comp = compatibility_v2(a, b, ON)
    assert comp["manglik"]["mutual_cancellation"] and "manglik.mutual_cancel" in ids(comp)
    comp = compatibility_v2(a, synth(), ON)  # BASE Mars in Leo = 5th: not manglik
    assert ids(comp)["manglik.one_sided_a"]["polarity"] == -1


def test_dasha_overlap_phases():
    birth = datetime(2000, 1, 1, tzinfo=UTC)
    # Moon at start of Pushya (Saturn) and start of Ardra (Rahu) -> both heavy at birth
    a = chart_from_longitudes(dict(BASE, Moon=7 * 360 / 27), lon("Aries", 1), birth_utc=birth)
    b = chart_from_longitudes(dict(BASE, Moon=5 * 360 / 27), lon("Aries", 1), birth_utc=birth)
    comp = compatibility_v2(a, b, date(2001, 1, 1))
    assert comp["dasha_overlap"]["phase"] == "heavy"
    f = ids(comp)["timing.both_heavy_dasha"]
    assert f["polarity"] == -2 and f["topic"] == "timing" and f["confidence"] == "high"
    # Punarvasu (Jupiter) + Bharani (Venus) -> supportive
    a = chart_from_longitudes(dict(BASE, Moon=6 * 360 / 27), lon("Aries", 1), birth_utc=birth)
    b = chart_from_longitudes(dict(BASE, Moon=1 * 360 / 27), lon("Aries", 1), birth_utc=birth)
    comp = compatibility_v2(a, b, date(2001, 1, 1))
    assert comp["dasha_overlap"]["phase"] == "supportive" and "timing.venus_period_active" in ids(comp)


# ======================================================== findings contract + index
def test_findings_schema_sorted_and_deterministic():
    a = compute_chart_v2(MODI_DRIK)
    b = compute_chart_v2(BirthInput(date(1991, 1, 9), time(1, 45), 25.59, 85.14, "Asia/Kolkata"))
    c1 = compatibility_v2(a, b, ON)
    c2 = compatibility_v2(a, b, ON)
    assert c1 == c2
    keys = {"id", "topic", "polarity", "weight", "title", "evidence", "needs_birth_time", "confidence"}
    scores = []
    for f in c1["findings"]:
        assert set(f) == keys and f["evidence"] and len(f["title"].split()) <= 12
        assert "Varna" not in str(f) and "varna" not in f["id"]
        for word in ("Brahmin", "Kshatriya", "Vaishya", "Shudra"):
            assert word not in str(f)
        scores.append(f["weight"] * abs(f["polarity"]))
    assert scores == sorted(scores, reverse=True)
    assert len({f["id"] for f in c1["findings"]}) == len(c1["findings"])
    assert sum(sum(v.values()) for v in c1["summary"]["counts"].values()) == len(c1["findings"])


def test_chemistry_index_monotonic_and_bounded():
    def f(i, pol, w=0.5, topic="chemistry", conf="high"):
        return finding(f"t.{i}", topic, pol, w, "t", ["x"], False, conf)
    assert chemistry_index([]) == 50
    base = [f(1, 1), f(2, -1)]
    assert chemistry_index(base + [f(3, 2)]) > chemistry_index(base)
    assert chemistry_index(base + [f(3, -2)]) < chemistry_index(base)
    assert chemistry_index(base + [f(3, 2, topic="timing")]) == chemistry_index(base)
    assert chemistry_index([f(i, 2, 1.0) for i in range(100)]) < 100
    assert chemistry_index([f(i, -2, 1.0) for i in range(100)]) > 0
    prev = -1
    for n in range(10):
        v = chemistry_index([f(i, 1) for i in range(n)])
        assert v >= prev
        prev = v


def test_time_unknown_pair_has_no_birth_time_claims_with_high_confidence():
    a = compute_chart_v2(BirthInput(date(2002, 4, 10), None, 12.97, 77.59, "Asia/Kolkata"))
    b = compute_chart_v2(BirthInput(date(2003, 11, 2), None, 12.97, 77.59, "Asia/Kolkata"))
    comp = compatibility_v2(a, b, ON)
    for f in comp["findings"]:
        assert "lagna (" not in " ".join(f["evidence"]) or "Chandra lagna" in " ".join(f["evidence"])
        if f["topic"] == "timing":
            assert f["confidence"] == "low"


# ======================================================== regression: Guna Milan unchanged
def _gm_from(c):
    return {"rashi": c["moon"]["sign_index"], "nak": c["moon"]["nakshatra_index"]}


def test_regression_reference_couples_unchanged():
    boy = compute_chart_v2(BirthInput(date(1989, 5, 7), time(22, 1), 18.52, 73.86, "Asia/Kolkata"))
    girl = compute_chart_v2(BirthInput(date(1991, 1, 9), time(1, 45), 25.59, 85.14, "Asia/Kolkata"))
    gm = guna_milan(_gm_from(boy), _gm_from(girl), symmetric=False)
    assert gm["total"] == 11.5
    comp = compatibility_v2(boy, girl, ON, symmetric=False, gm=gm)
    assert gm["total"] == 11.5  # untouched by synastry
    assert comp["dosha_cancellations"]["adjusted_total"] >= 11.5
    r = guna_milan({"rashi": 7, "nak": 17, "lon": 7 * 30 + 17.0}, {"rashi": 3, "nak": 7, "lon": 3 * 30 + 4.0},
                   symmetric=False)
    assert r["total"] == 21


# ======================================================== API
def test_api_v2_match_and_chart():
    client = TestClient(app)
    h = {"x-service-secret": "dev-secret"}
    blr = geo.search("bengaluru")[0]["id"]
    body = {"a": {"birth_date": "2002-04-10", "birth_time": "14:20", "place_id": blr},
            "b": {"birth_date": "2003-11-02", "place_id": blr}}
    r = client.post("/v2/match", json=body, headers=h)
    assert r.status_code == 200
    j = r.json()
    old = client.post("/match", json=body, headers=h).json()
    assert j["guna_milan"] == old["guna_milan"]
    comp = j["compatibility"]
    assert {"findings", "summary", "dosha_cancellations", "dasha_overlap"} <= set(comp)
    assert 0 <= comp["summary"]["chemistry_index"] <= 100
    assert j["a"]["dasha"]["current"] is not None and j["b"]["lagna"] is None
    assert client.post("/v2/match", json=body).status_code == 401
    r = client.post("/v2/chart", json=body["a"], headers=h)
    assert r.status_code == 200 and len(r.json()["planets"]) == 9
    assert client.post("/v2/chart", json=body["a"]).status_code == 401


def test_api_v2_latency_under_150ms():
    import time as _t
    client = TestClient(app)
    h = {"x-service-secret": "dev-secret"}
    body = {"a": {"birth_date": "1994-02-03", "birth_time": "06:10", "lat": 19.07, "lon": 72.88, "tz": "Asia/Kolkata"},
            "b": {"birth_date": "1995-08-19", "birth_time": "21:45", "lat": 28.61, "lon": 77.21, "tz": "Asia/Kolkata"}}
    t0 = _t.perf_counter()
    assert client.post("/v2/match", json=body, headers=h).status_code == 200
    assert (_t.perf_counter() - t0) < 0.150  # cold (no cache hit for these inputs)
