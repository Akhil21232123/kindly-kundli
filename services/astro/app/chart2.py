"""Engine v2: full natal chart facts (dignity, combustion, aspects, D9, Vimshottari, yogas, Manglik).

Pure functions, no I/O. Ephemeris positions come from engine.compute_chart (Swiss Ephemeris,
Moshier, sidereal Lahiri, whole-sign houses). Everything else here is table lookups and
arithmetic on those longitudes, so it can be tested with synthetic longitudes via
`chart_from_longitudes`. Every rule and its convention is documented in docs/engine-v2.md.

Indices: signs 0=Aries..11=Pisces. "House n from X" counts X's sign as 1 (whole sign).
"""
from __future__ import annotations

import copy
from datetime import date, datetime, time, timedelta
from functools import lru_cache
from zoneinfo import ZoneInfo

import swisseph as swe

from .engine import NAKSHATRAS, RASHIS, SIGNS, BirthInput, _sidereal, _to_utc_jd, compute_chart, nakshatra_of
from . import deep

GRAHAS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
SEVEN = GRAHAS[:7]
NAK_SPAN = 360.0 / 27.0
NAV_SPAN = 30.0 / 9.0

SIGN_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
             "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
ELEMENT = ["fire", "earth", "air", "water"] * 3          # by sign index
MODALITY = ["movable", "fixed", "dual"] * 4              # a.k.a. cardinal / fixed / mutable

# ---- Dignity tables (BPHS). Exaltation sign (0-based) and exact degree within the sign.
EXALT = {"Sun": (0, 10), "Moon": (1, 3), "Mars": (9, 28), "Mercury": (5, 15),
         "Jupiter": (3, 5), "Venus": (11, 27), "Saturn": (6, 20),
         # Nodes: Taurus/Scorpio convention (BPHS-derived, also Jagannatha Hora default).
         # Some schools use Gemini/Sagittarius instead.
         "Rahu": (1, 20), "Ketu": (7, 20)}
DEBIL = {p: ((s + 6) % 12, d) for p, (s, d) in EXALT.items()}
OWN = {"Sun": {4}, "Moon": {3}, "Mars": {0, 7}, "Mercury": {2, 5}, "Jupiter": {8, 11},
       "Venus": {1, 6}, "Saturn": {9, 10}}
# Moolatrikona: (sign, start deg, end deg), end exclusive.
MOOLA = {"Sun": (4, 0, 20), "Moon": (1, 3, 30), "Mars": (0, 0, 12), "Mercury": (5, 15, 20),
         "Jupiter": (8, 0, 10), "Venus": (6, 0, 15), "Saturn": (10, 0, 20)}

# ---- Natural friendship (Naisargika Maitri, BPHS ch.3). Anything not listed = neutral.
NAT_FRIENDS = {"Sun": {"Moon", "Mars", "Jupiter"}, "Moon": {"Sun", "Mercury"},
               "Mars": {"Sun", "Moon", "Jupiter"}, "Mercury": {"Sun", "Venus"},
               "Jupiter": {"Sun", "Moon", "Mars"}, "Venus": {"Mercury", "Saturn"},
               "Saturn": {"Mercury", "Venus"}}
NAT_ENEMIES = {"Sun": {"Venus", "Saturn"}, "Moon": set(), "Mars": {"Mercury"},
               "Mercury": {"Moon"}, "Jupiter": {"Mercury", "Venus"}, "Venus": {"Sun", "Moon"},
               "Saturn": {"Sun", "Moon", "Mars"}}
TEMP_FRIEND_HOUSES = {2, 3, 4, 10, 11, 12}

# ---- Combustion orbs in degrees of longitude from the Sun (Surya Siddhanta values).
COMBUST_ORB = {"Moon": 12, "Mars": 17, "Mercury": 14, "Jupiter": 11, "Venus": 10, "Saturn": 15}
COMBUST_ORB_RETRO = {"Mercury": 12, "Venus": 8}

# ---- Graha drishti: houses counted from the planet's own sign (7th = opposite sign).
ASPECT_HOUSES = {"Sun": (7,), "Moon": (7,), "Mercury": (7,), "Venus": (7,),
                 "Mars": (4, 7, 8), "Jupiter": (5, 7, 9), "Saturn": (3, 7, 10),
                 # Nodes: only the 7th (some schools add 5th/9th like Jupiter; we don't).
                 "Rahu": (7,), "Ketu": (7,)}

# ---- Vimshottari (BPHS ch.46). Nakshatra n (0-based) is ruled by DASHA_ORDER[n % 9].
DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
DASHA_YEARS = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7, "Rahu": 18,
               "Jupiter": 16, "Saturn": 19, "Mercury": 17}
# CONVENTION: one dasha year = 365.25 days (Julian year), the default of Jagannatha Hora and
# most Indian software. Savana (360-day) years are NOT used. Over 60 years the difference
# between 365.25 and the tropical 365.2422 is ~0.5 day, inside any published-table tolerance.
YEAR_DAYS = 365.25

KENDRA = {1, 4, 7, 10}
BENEFICS = ("Mercury", "Jupiter", "Venus")
MANGLIK_HOUSES = {1, 2, 4, 7, 8, 12}


def house_from(ref_sign: int, sign: int) -> int:
    """Whole-sign house number (1..12) of `sign` counted from `ref_sign`."""
    return ((sign - ref_sign) % 12) + 1


def sign_of(lon: float) -> int:
    return int((lon % 360.0) // 30)


def navamsa_sign(lon: float) -> int:
    """D9 sign. Movable signs start from themselves, fixed from the 9th, dual from the 5th.
    That is identical to floor(lon / 3deg20') mod 12 (Aries 0..3°20' -> Aries, Taurus 0° -> Capricorn)."""
    return int(((lon % 360.0) / NAV_SPAN) + 1e-9) % 12


def natural_relation(p: str, other: str) -> str:
    if other in NAT_FRIENDS[p]:
        return "friend"
    if other in NAT_ENEMIES[p]:
        return "enemy"
    return "neutral"


def compound_relation(p: str, other: str, signs: dict[str, int]) -> str:
    """Panchadha Maitri = natural + temporary. Temporary friend if `other` sits in the
    2,3,4,10,11,12th sign from `p`."""
    nat = natural_relation(p, other)
    temp_friend = house_from(signs[p], signs[other]) in TEMP_FRIEND_HOUSES
    table = {("friend", True): "great friend", ("neutral", True): "friend", ("enemy", True): "neutral",
             ("friend", False): "neutral", ("neutral", False): "enemy", ("enemy", False): "great enemy"}
    return table[(nat, temp_friend)]


def dignity(planet: str, lon: float, signs: dict[str, int]) -> str:
    """Precedence: exalted > debilitated > moolatrikona > own > compound relation to sign lord.
    Degree splits where exaltation/MT/own share a sign: Moon in Taurus 0-3 exalted, 3-30 MT;
    Mercury in Virgo 0-15 exalted, 15-20 MT, 20-30 own. Nodes: exalted/debilitated or 'neutral'."""
    s, deg = sign_of(lon), lon % 30
    if planet in ("Rahu", "Ketu"):
        if s == EXALT[planet][0]:
            return "exalted"
        if s == DEBIL[planet][0]:
            return "debilitated"
        return "neutral"
    if s == EXALT[planet][0]:
        if planet == "Moon" and deg >= 3:
            return "moolatrikona"
        if planet == "Mercury" and deg >= 15:
            return "moolatrikona" if deg < 20 else "own"
        return "exalted"
    if s == DEBIL[planet][0]:
        return "debilitated"
    ms, a, b = MOOLA[planet]
    if s == ms and a <= deg < b:
        return "moolatrikona"
    if s in OWN[planet]:
        return "own"
    return compound_relation(planet, SIGN_LORD[s], signs)


def is_combust(planet: str, lon: float, sun_lon: float, retro: bool) -> bool:
    if planet not in COMBUST_ORB:
        return False
    orb = COMBUST_ORB_RETRO.get(planet, COMBUST_ORB[planet]) if retro else COMBUST_ORB[planet]
    d = abs((lon - sun_lon + 180) % 360 - 180)
    return d < orb


def aspected_signs(planet: str, sign: int) -> list[int]:
    return [(sign + h - 1) % 12 for h in ASPECT_HOUSES[planet]]


# ---------------------------------------------------------------- Vimshottari
def dasha_balance(moon_lon: float) -> dict:
    """Lord of the Moon's nakshatra, fraction elapsed, and years remaining at birth."""
    n = int((moon_lon % 360) / NAK_SPAN)
    lord = DASHA_ORDER[n % 9]
    frac = ((moon_lon % 360) - n * NAK_SPAN) / NAK_SPAN
    return {"lord": lord, "nakshatra_index": n, "elapsed_fraction": frac,
            "balance_years": DASHA_YEARS[lord] * (1 - frac)}


def _add_years(t: datetime, years: float) -> datetime:
    return t + timedelta(days=years * YEAR_DAYS)


def antardashas(maha: str, start: datetime) -> list[dict]:
    """Bhuktis of a full mahadasha: start with the maha lord, then in Vimshottari order;
    each lasts maha_years * sub_years / 120."""
    i0 = DASHA_ORDER.index(maha)
    out, t = [], start
    for k in range(9):
        sub = DASHA_ORDER[(i0 + k) % 9]
        end = _add_years(t, DASHA_YEARS[maha] * DASHA_YEARS[sub] / 120)
        out.append({"lord": sub, "start": t, "end": end})
        t = end
    return out


def mahadashas(moon_lon: float, birth_utc: datetime, cycles: int = 1) -> list[dict]:
    """First entry starts BEFORE birth (the virtual start of the birth dasha), so antardashas
    of the first period line up with the full period. 9 entries = 120 years per cycle."""
    b = dasha_balance(moon_lon)
    i0 = DASHA_ORDER.index(b["lord"])
    t = _add_years(birth_utc, -DASHA_YEARS[b["lord"]] * b["elapsed_fraction"])
    out = []
    for k in range(9 * cycles):
        lord = DASHA_ORDER[(i0 + k) % 9]
        end = _add_years(t, DASHA_YEARS[lord])
        out.append({"lord": lord, "start": t, "end": end})
        t = end
    return out


def _iso(t: datetime) -> str:
    return t.date().isoformat()


def current_dasha(chart: dict, on_date: date | datetime) -> dict | None:
    """Running maha + antar on a date (00:00 UTC of that date). Returns ISO dates."""
    d = chart["dasha"]
    birth = datetime.fromisoformat(d["birth_utc"])
    at = on_date if isinstance(on_date, datetime) else datetime.combine(on_date, time(0, 0), tzinfo=ZoneInfo("UTC"))
    if at < birth:
        return None
    for m in mahadashas(d["moon_lon"], birth, cycles=2):
        if m["start"] <= at < m["end"]:
            for a in antardashas(m["lord"], m["start"]):
                if a["start"] <= at < a["end"]:
                    return {"maha": m["lord"], "antar": a["lord"], "maha_start": _iso(m["start"]),
                            "maha_end": _iso(m["end"]), "start": _iso(a["start"]), "end": _iso(a["end"]),
                            "approximate": d["approximate"]}
    return None


def antardasha_detail(moon_lon: float, birth_utc: datetime, on_date: date | None = None) -> list[dict]:
    """Antardashas of the mahadasha running on `on_date` (default: at birth) and of the next one."""
    mahas = mahadashas(moon_lon, birth_utc, cycles=2)
    ref = datetime.combine(on_date, time(0, 0), tzinfo=ZoneInfo("UTC")) if on_date else birth_utc
    idx = next((i for i, m in enumerate(mahas) if m["start"] <= ref < m["end"]), 0)
    return [{"maha": m["lord"], "start": _iso(m["start"]), "end": _iso(m["end"]), "antardashas": [
        {"lord": a["lord"], "start": _iso(a["start"]), "end": _iso(a["end"])} for a in antardashas(m["lord"], m["start"])]}
        for m in mahas[idx: idx + 2]]


def dasha_block(moon_lon: float, birth_utc: datetime, approximate: bool) -> dict:
    mahas = mahadashas(moon_lon, birth_utc)
    bal = dasha_balance(moon_lon)
    detail = antardasha_detail(moon_lon, birth_utc)
    return {
        "system": "vimshottari", "year_days": YEAR_DAYS, "approximate": approximate,
        "birth_utc": birth_utc.isoformat(), "moon_lon": round(moon_lon, 6),
        "balance": {"lord": bal["lord"], "years": round(bal["balance_years"], 4)},
        "mahadashas": [{"lord": m["lord"], "start": _iso(m["start"]), "end": _iso(m["end"])} for m in mahas],
        "antardashas": detail,
    }


# ---------------------------------------------------------------- Yogas
def _kendra_from(ref: int | None, s: int) -> bool:
    return ref is not None and house_from(ref, s) in KENDRA


def yogas(signs: dict[str, int], lons: dict[str, float], lagna: int | None, combust: dict[str, bool]) -> list[dict]:
    """Curated yogas. Each entry: {name, present, evaluated, rule, evidence, ...}.
    Yogas needing lagna are returned with evaluated=False when birth time is unknown."""
    out = []
    moon = signs["Moon"]

    # Gajakesari: Jupiter in a kendra (1,4,7,10) from the Moon. Classical condition (Phaladeepika 6): Jupiter must
    # not be debilitated or combust, otherwise the yoga is void. 'strong' when Jupiter is also in own/exaltation/
    # moolatrikona or a friend's sign.
    h = house_from(moon, signs["Jupiter"])
    jdig = dignity("Jupiter", lons["Jupiter"], signs)
    void = [r for r, ok in (("Jupiter debilitated", jdig == "debilitated"), ("Jupiter combust", combust["Jupiter"])) if ok]
    out.append({"name": "Gajakesari", "present": h in KENDRA and not void, "evaluated": True,
                "rule": "Jupiter in 1/4/7/10 from Moon, not debilitated or combust",
                "strength": (("strong" if jdig in ("exalted", "moolatrikona", "own", "great friend", "friend") else "moderate")
                             if h in KENDRA and not void else None),
                "evidence": [f"Jupiter in house {h} from Moon", f"Jupiter dignity: {jdig}"] + void})

    # Budhaditya: Sun and Mercury in the same sign. Mercury is never more than ~28 deg from the Sun, so the bare
    # conjunction is common; CONVENTION: the yoga counts only when Mercury is NOT combust (outside the Sun's orb,
    # 14 deg / 12 deg retrograde). 'strong' when Mercury is also not debilitated.
    conj = signs["Sun"] == signs["Mercury"]
    present = conj and not combust["Mercury"]
    mdig = dignity("Mercury", lons["Mercury"], signs)
    out.append({"name": "Budhaditya", "present": present, "evaluated": True,
                "rule": "Sun and Mercury in the same sign with Mercury not combust",
                "strength": (("weak" if mdig == "debilitated" else "strong") if present else None),
                "evidence": [f"Sun in {SIGNS[signs['Sun']]}", f"Mercury in {SIGNS[signs['Mercury']]}"]
                + (["Mercury combust: yoga void"] if conj and combust["Mercury"] else [])})

    # Chandra-Mangal: Moon and Mars in the same sign OR in mutual 7th (opposition).
    hm = house_from(moon, signs["Mars"])
    out.append({"name": "Chandra-Mangal", "present": hm in (1, 7), "evaluated": True,
                "rule": "Moon and Mars conjunct by sign or mutually 7th",
                "evidence": [f"Mars in house {hm} from Moon"]})

    # Panch Mahapurusha: planet in own or exaltation SIGN and in a kendra from lagna.
    for planet, name in (("Mars", "Ruchaka"), ("Mercury", "Bhadra"), ("Jupiter", "Hamsa"),
                         ("Venus", "Malavya"), ("Saturn", "Shasha")):
        s = signs[planet]
        strong_sign = s in OWN[planet] or s == EXALT[planet][0]
        if lagna is None:
            out.append({"name": name, "present": False, "evaluated": False, "needs_birth_time": True,
                        "rule": f"{planet} in own/exaltation sign in 1/4/7/10 from lagna",
                        "evidence": [f"{planet} in {SIGNS[s]}" + (" (own/exaltation sign)" if strong_sign else "")]})
            continue
        hl = house_from(lagna, s)
        out.append({"name": name, "present": strong_sign and hl in KENDRA, "evaluated": True,
                    "needs_birth_time": True,
                    "rule": f"{planet} in own/exaltation sign in 1/4/7/10 from lagna",
                    "evidence": [f"{planet} in {SIGNS[s]}", f"house {hl} from lagna",
                                 "own/exaltation sign" if strong_sign else "not own/exaltation sign"]})

    # Neecha Bhanga (BPHS conditions) for each debilitated planet (sign-based debilitation):
    #  (a) lord of the debilitation sign in kendra from lagna or Moon
    #  (b) lord of the planet's exaltation sign in kendra from lagna or Moon
    #  (c) the planet that gets exalted in the debilitation sign in kendra from lagna or Moon
    for planet in SEVEN:
        s = signs[planet]
        if s != DEBIL[planet][0]:
            continue
        reasons = []
        checks = [("debilitation sign lord", SIGN_LORD[s]),
                  ("exaltation sign lord", SIGN_LORD[EXALT[planet][0]])]
        exalted_here = next((p for p in SEVEN if EXALT[p][0] == s), None)
        if exalted_here:
            checks.append(("planet exalted in that sign", exalted_here))
        for label, other in checks:
            for ref_name, ref in (("lagna", lagna), ("Moon", moon)):
                if _kendra_from(ref, signs[other]):
                    reasons.append(f"{label} {other} in house {house_from(ref, signs[other])} from {ref_name}")
        # (d) the debilitation-sign lord aspects the debilitated planet (BPHS / Phaladeepika)
        dl = SIGN_LORD[s]
        if dl != planet and s in aspected_signs(dl, signs[dl]):
            reasons.append(f"debilitation sign lord {dl} aspects {planet}")
        # (e) the planet is exalted in the navamsa
        if navamsa_sign(lons[planet]) == EXALT[planet][0]:
            reasons.append(f"{planet} exalted in navamsa ({SIGNS[EXALT[planet][0]]})")
        out.append({"name": "Neecha Bhanga", "planet": planet, "present": bool(reasons), "evaluated": True,
                    "raja": bool(reasons),
                    "rule": "Neecha Bhanga (Raja) yoga: a debilitated planet whose debilitation-sign lord, exaltation-sign "
                            "lord or the planet exalted there is in 1/4/7/10 from lagna or Moon; or the sign lord aspects it; "
                            "or it is exalted in navamsa",
                    "evidence": [f"{planet} debilitated in {SIGNS[s]}"] + reasons})

    # Kemadruma: no planet other than Sun/Rahu/Ketu in the 2nd or 12th from Moon.
    # Cancellation: any of Mars..Saturn in a kendra from the Moon (incl. conjunct Moon) or from lagna.
    others = ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
    flank = [p for p in others if house_from(moon, signs[p]) in (2, 12)]
    kema = not flank
    cancel = []
    if kema:
        for p in others:
            if _kendra_from(moon, signs[p]):
                cancel.append(f"{p} in house {house_from(moon, signs[p])} from Moon")
            if _kendra_from(lagna, signs[p]):
                cancel.append(f"{p} in house {house_from(lagna, signs[p])} from lagna")
        if moon in aspected_signs("Jupiter", signs["Jupiter"]) and not _kendra_from(moon, signs["Jupiter"]):
            cancel.append("Jupiter aspects the Moon")
    out.append({"name": "Kemadruma", "present": kema, "cancelled": bool(cancel) if kema else None,
                "evaluated": True,
                "rule": "no Mars/Mercury/Jupiter/Venus/Saturn in 2nd or 12th from Moon; cancelled if any of "
                        "them is in 1/4/7/10 from Moon or lagna, or Jupiter aspects the Moon",
                "evidence": ([f"{p} in house {house_from(moon, signs[p])} from Moon" for p in flank] or
                             ["2nd and 12th from Moon empty of Mars..Saturn"]) + cancel})

    # Adhi yoga: natural benefics (Mercury, Jupiter, Venus) in 6/7/8 from Moon.
    # VARIANT: present if at least 2 of the 3 are there ('partial'); all 3 = 'full'.
    inside = [p for p in BENEFICS if house_from(moon, signs[p]) in (6, 7, 8)]
    out.append({"name": "Adhi", "present": len(inside) >= 2, "evaluated": True,
                "strength": ("full" if len(inside) == 3 else "partial") if len(inside) >= 2 else None,
                "rule": "at least two of Mercury/Jupiter/Venus in 6/7/8 from Moon",
                "evidence": [f"{p} in house {house_from(moon, signs[p])} from Moon" for p in inside]})
    return out


# ---------------------------------------------------------------- Manglik
def manglik(signs: dict[str, int], lagna: int | None) -> dict:
    """Mars in 1,2,4,7,8,12 counted from lagna, Moon and Venus (each reported separately).
    `flag` (primary) = from lagna when time known, else from Moon (same as engine v1).
    Chart-level cancellations: Mars in own/exaltation sign (Aries, Scorpio, Capricorn);
    Mars conjunct Jupiter, or aspected by Jupiter (5th/7th/9th from Jupiter).
    Mutual cancellation (both partners manglik) is handled in synastry."""
    mars = signs["Mars"]
    h_l = house_from(lagna, mars) if lagna is not None else None
    h_m = house_from(signs["Moon"], mars)
    h_v = house_from(signs["Venus"], mars)
    from_l = (h_l in MANGLIK_HOUSES) if h_l else None
    from_m, from_v = h_m in MANGLIK_HOUSES, h_v in MANGLIK_HOUSES
    flag = bool(from_l) if lagna is not None else from_m
    cancels = []
    if mars in (0, 7, 9):
        cancels.append({"rule": "mars_own_or_exalted_sign", "evidence": f"Mars in {SIGNS[mars]}"})
    if signs["Jupiter"] == mars:
        cancels.append({"rule": "mars_conjunct_jupiter", "evidence": f"Jupiter and Mars in {SIGNS[mars]}"})
    elif mars in aspected_signs("Jupiter", signs["Jupiter"]):
        cancels.append({"rule": "mars_aspected_by_jupiter",
                        "evidence": f"Jupiter in {SIGNS[signs['Jupiter']]} aspects Mars in {SIGNS[mars]} "
                                    f"(house {house_from(signs['Jupiter'], mars)} from Jupiter)"})
    return {"from_lagna": from_l, "from_moon": from_m, "from_venus": from_v,
            "houses": {"lagna": h_l, "moon": h_m, "venus": h_v},
            "flag": flag, "count": sum(bool(x) for x in (from_l, from_m, from_v)),
            "cancellations": cancels, "effective": flag and not cancels}


# ---------------------------------------------------------------- assembly
def chart_from_longitudes(lons: dict[str, float], lagna_lon: float | None = None,
                          retro: dict[str, bool] | None = None, birth_utc: datetime | None = None,
                          moon_uncertain: dict | None = None) -> dict:
    """Build the v2 analysis from sidereal longitudes (Sun..Saturn, Rahu; Ketu derived if absent).
    Used by compute_chart_v2 and directly by tests with synthetic placements."""
    lons = dict(lons)
    lons.setdefault("Ketu", (lons["Rahu"] + 180) % 360)
    retro = dict(retro or {})
    retro["Rahu"] = retro["Ketu"] = True  # mean nodes always move backwards
    birth_utc = birth_utc or datetime(2000, 1, 1, tzinfo=ZoneInfo("UTC"))
    time_known = lagna_lon is not None
    lagna = sign_of(lagna_lon) if time_known else None
    signs = {p: sign_of(lons[p]) for p in GRAHAS}
    combust = {p: is_combust(p, lons[p], lons["Sun"], retro.get(p, False)) for p in GRAHAS}

    planets = []
    for p in GRAHAS:
        lon, s = lons[p], signs[p]
        ni, pada = nakshatra_of(lon)
        asp = aspected_signs(p, s)
        planets.append({
            "planet": p, "sidereal_lon": round(lon, 4), "sign": SIGNS[s], "rashi": RASHIS[s], "sign_index": s,
            "degree": round(lon % 30, 4),
            "nakshatra": NAKSHATRAS[ni], "nakshatra_index": ni, "pada": pada, "nakshatra_lord": DASHA_ORDER[ni % 9],
            "house": house_from(lagna, s) if time_known else None,
            "dignity": dignity(p, lon, signs), "retrograde": bool(retro.get(p, False)), "combust": combust[p],
            "aspects": {"signs": [SIGNS[x] for x in asp],
                        "houses": [house_from(lagna, x) for x in asp] if time_known else None,
                        "planets": [q for q in GRAHAS if q != p and signs[q] in asp]},
            "navamsa_sign": SIGNS[navamsa_sign(lon)],
        })

    house_lords = None
    if time_known:
        house_lords = []
        for h in range(1, 13):
            s = (lagna + h - 1) % 12
            lord = SIGN_LORD[s]
            house_lords.append({"house": h, "sign": SIGNS[s], "lord": lord,
                                "lord_in_house": house_from(lagna, signs[lord])})

    d9_moon_uncertain = bool(moon_uncertain and moon_uncertain.get("navamsa"))
    digs = {p["planet"]: p["dignity"] for p in planets}
    lagna_lord = None
    if time_known:
        ll = SIGN_LORD[lagna]
        lagna_lord = {"planet": ll, "sign": SIGNS[signs[ll]], "rashi": RASHIS[signs[ll]],
                      "house": house_from(lagna, signs[ll]), "dignity": digs[ll]}
    return {
        "time_known": time_known,
        "lagna": ({"sign": SIGNS[lagna], "rashi": RASHIS[lagna], "sign_index": lagna, "lon": round(lagna_lon, 4),
                   "navamsa_sign": SIGNS[navamsa_sign(lagna_lon)]} if time_known else None),
        "planets": planets,
        "house_lords": house_lords,
        "navamsa": {"lagna": SIGNS[navamsa_sign(lagna_lon)] if time_known else None,
                    "planets": {p: SIGNS[navamsa_sign(lons[p])] for p in GRAHAS},
                    "vargottama": [p for p in GRAHAS if navamsa_sign(lons[p]) == signs[p]],
                    "moon_uncertain": d9_moon_uncertain},
        "dasha": dasha_block(lons["Moon"], birth_utc, approximate=not time_known),
        "yogas": yogas(signs, lons, lagna, combust) + deep.extra_yogas(signs, lagna, digs),
        "manglik": manglik(signs, lagna),
        # engine v5 (additive): Ashtakavarga, nakshatra lore, dispositor, lagna lord
        "ashtakavarga": deep.ashtakavarga(signs, lagna),
        "moon_nakshatra": deep.nakshatra_info(lons["Moon"]),
        "lagna_nakshatra": deep.nakshatra_info(lagna_lon) if time_known else None,
        "moon_dispositor": deep.dispositor("Moon", signs, lagna, digs),
        "lagna_lord": lagna_lord,
        "conventions": {"ayanamsa": "Lahiri (Chitrapaksha)", "nodes": "mean", "houses": "whole sign",
                        "dasha_year_days": YEAR_DAYS, "ephemeris": "Moshier"},
    }


def _key(b: BirthInput) -> tuple:
    return (b.birth_date.isoformat(), b.birth_time.isoformat() if b.birth_time else None,
            round(b.lat, 4), round(b.lon, 4), b.tz)


@lru_cache(maxsize=4096)
def _chart_v2_cached(key: tuple) -> dict:
    d, t, lat, lon, tz = key
    b = BirthInput(date.fromisoformat(d), time.fromisoformat(t) if t else None, lat, lon, tz)
    base = compute_chart(b)
    lons = {p["planet"]: p["sidereal_lon"] for p in base["planets"]}
    retro = {p["planet"]: p["retrograde"] for p in base["planets"]}
    tt = b.birth_time or time(12, 0)
    birth_utc = datetime.combine(b.birth_date, tt, tzinfo=ZoneInfo(tz)).astimezone(ZoneInfo("UTC"))
    mu = dict(base["moon"]["uncertain"])
    if not base["time_known"]:
        lo = _sidereal(_to_utc_jd(datetime.combine(b.birth_date, time(0, 0), tzinfo=ZoneInfo(tz))), swe.MOON)[0]
        hi = _sidereal(_to_utc_jd(datetime.combine(b.birth_date, time(23, 59), tzinfo=ZoneInfo(tz))), swe.MOON)[0]
        mu["navamsa"] = navamsa_sign(lo) != navamsa_sign(hi)
    v2 = chart_from_longitudes(lons, base["lagna"]["lon"] if base["lagna"] else None, retro, birth_utc, mu)
    out = dict(base)  # v1 fields (moon, mangal_dosh, ...) kept for compatibility
    out.update(v2)    # planets and lagna are replaced by their v2 supersets
    return out


def compute_chart_v2(b: BirthInput, on_date: date | None = None) -> dict:
    """compute_chart + v2 facts. Cached by birth inputs (LRU); returns a private copy.
    With `on_date`, adds dasha.current and lists antardashas of the maha running on that date and the next."""
    c = copy.deepcopy(_chart_v2_cached(_key(b)))
    if on_date is not None:
        d = c["dasha"]
        birth = datetime.fromisoformat(d["birth_utc"])
        d["antardashas"] = antardasha_detail(d["moon_lon"], birth, on_date)
        d["current"] = current_dasha(c, on_date)
        d["as_of"] = on_date.isoformat()
    return c
