"""Engine v5 depth: Ashtakavarga, extra yogas, nakshatra lore, dispositors, pratyantardasha, panchang.

Pure functions on sidereal (Lahiri) longitudes; no I/O except the panchang sunrise call to Swiss Ephemeris.
Conventions (documented here and in docs/engine-v2.md):
  * Nodes are MEAN nodes everywhere (engine.PLANETS uses swe.MEAN_NODE): natal chart, dasha, gochar and daily.
    Vimshottari only depends on the Moon, so the node choice never changes a dasha.
  * Houses are whole-sign. "House n from X" counts X's sign as 1.
  * Sambandha (connection) between two grahas = conjunction in one sign, sign exchange (parivartana) or mutual
    graha drishti. One-way aspects are NOT counted (strict classical reading; fewer, truer yogas).
"""
from __future__ import annotations

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

import swisseph as swe

from .engine import NAKSHATRAS, RASHIS, SIGNS, _sidereal, _to_utc_jd

SEVEN = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
SIGN_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
             "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
ASPECTS = {"Sun": (7,), "Moon": (7,), "Mercury": (7,), "Venus": (7,), "Mars": (4, 7, 8),
           "Jupiter": (5, 7, 9), "Saturn": (3, 7, 10), "Rahu": (7,), "Ketu": (7,)}


def house_from(ref: int, s: int) -> int:
    return ((s - ref) % 12) + 1


def aspects_sign(p: str, from_sign: int, target: int) -> bool:
    return house_from(from_sign, target) in ASPECTS[p]


# ======================================================================== Ashtakavarga (BPHS ch. 66)
# For each graha's Bhinnashtakavarga: the houses, counted from each contributor (7 grahas + lagna),
# where that contributor gives a bindu. Totals: Sun 48, Moon 49, Mars 39, Mercury 54, Jupiter 56,
# Venus 52, Saturn 39 = 337 (Sarvashtakavarga). Tests assert the totals.
BAV_RULES: dict[str, dict[str, tuple[int, ...]]] = {
    "Sun": {"Sun": (1, 2, 4, 7, 8, 9, 10, 11), "Moon": (3, 6, 10, 11), "Mars": (1, 2, 4, 7, 8, 9, 10, 11),
            "Mercury": (3, 5, 6, 9, 10, 11, 12), "Jupiter": (5, 6, 9, 11), "Venus": (6, 7, 12),
            "Saturn": (1, 2, 4, 7, 8, 9, 10, 11), "Lagna": (3, 4, 6, 10, 11, 12)},
    "Moon": {"Sun": (3, 6, 7, 8, 10, 11), "Moon": (1, 3, 6, 7, 10, 11), "Mars": (2, 3, 5, 6, 9, 10, 11),
             "Mercury": (1, 3, 4, 5, 7, 8, 10, 11), "Jupiter": (1, 4, 7, 8, 10, 11, 12), "Venus": (3, 4, 5, 7, 9, 10, 11),
             "Saturn": (3, 5, 6, 11), "Lagna": (3, 6, 10, 11)},
    "Mars": {"Sun": (3, 5, 6, 10, 11), "Moon": (3, 6, 11), "Mars": (1, 2, 4, 7, 8, 10, 11),
             "Mercury": (3, 5, 6, 11), "Jupiter": (6, 10, 11, 12), "Venus": (6, 8, 11, 12),
             "Saturn": (1, 4, 7, 8, 9, 10, 11), "Lagna": (1, 3, 6, 10, 11)},
    "Mercury": {"Sun": (5, 6, 9, 11, 12), "Moon": (2, 4, 6, 8, 10, 11), "Mars": (1, 2, 4, 7, 8, 9, 10, 11),
                "Mercury": (1, 3, 5, 6, 9, 10, 11, 12), "Jupiter": (6, 8, 11, 12), "Venus": (1, 2, 3, 4, 5, 8, 9, 11),
                "Saturn": (1, 2, 4, 7, 8, 9, 10, 11), "Lagna": (1, 2, 4, 6, 8, 10, 11)},
    "Jupiter": {"Sun": (1, 2, 3, 4, 7, 8, 9, 10, 11), "Moon": (2, 5, 7, 9, 11), "Mars": (1, 2, 4, 7, 8, 10, 11),
                "Mercury": (1, 2, 4, 5, 6, 9, 10, 11), "Jupiter": (1, 2, 3, 4, 7, 8, 10, 11), "Venus": (2, 5, 6, 9, 10, 11),
                "Saturn": (3, 5, 6, 12), "Lagna": (1, 2, 4, 5, 6, 7, 9, 10, 11)},
    "Venus": {"Sun": (8, 11, 12), "Moon": (1, 2, 3, 4, 5, 8, 9, 11, 12), "Mars": (3, 5, 6, 9, 11, 12),
              "Mercury": (3, 5, 6, 9, 11), "Jupiter": (5, 8, 9, 10, 11), "Venus": (1, 2, 3, 4, 5, 8, 9, 10, 11),
              "Saturn": (3, 4, 5, 8, 9, 10, 11), "Lagna": (1, 2, 3, 4, 5, 8, 9, 11)},
    "Saturn": {"Sun": (1, 2, 4, 7, 8, 10, 11), "Moon": (3, 6, 11), "Mars": (3, 5, 6, 10, 11, 12),
               "Mercury": (6, 8, 9, 10, 11, 12), "Jupiter": (5, 6, 11, 12), "Venus": (6, 11, 12),
               "Saturn": (3, 5, 6, 11), "Lagna": (1, 3, 4, 6, 10, 11)},
}
BAV_TOTAL = {"Sun": 48, "Moon": 49, "Mars": 39, "Mercury": 54, "Jupiter": 56, "Venus": 52, "Saturn": 39}


def ashtakavarga(signs: dict[str, int], lagna: int | None) -> dict:
    """BAV per graha (12 bindu counts indexed by sign 0=Mesha) and SAV. Without birth time the lagna's
    contributions are left out (7 contributors instead of 8): `lagna_included` says which, and `par` is the
    'average' bindu count per sign a graha would get (4 with lagna, 3.5 without), used to judge strong/weak."""
    bav: dict[str, list[int]] = {}
    for g, rules in BAV_RULES.items():
        row = [0] * 12
        for contrib, houses in rules.items():
            if contrib == "Lagna":
                if lagna is None:
                    continue
                ref = lagna
            else:
                ref = signs[contrib]
            for h in houses:
                row[(ref + h - 1) % 12] += 1
        bav[g] = row
    sav = [sum(bav[g][s] for g in bav) for s in range(12)]
    return {"bav": bav, "sav": sav, "lagna_included": lagna is not None, "par": 4.0 if lagna is not None else 3.5,
            "sav_par": 28.0 if lagna is not None else round(sum(sav) / 12, 2),
            "rule": "BPHS Bhinnashtakavarga bindu tables; 4+ bindus (of 8) = strong sign for that graha"}


def bindu_strength(b: int, par: float) -> float:
    """Classical: 4+ bindus = a graha's transit there does well, fewer = weak. Returns (b - par)/par in [-1, 1]."""
    return max(-1.0, min(1.0, (b - par) / par))


# ======================================================================== nakshatra lore
NAK_LORD = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
# (deity, symbol, one-line shakti / keyword) for each nakshatra. Standard classical attributions.
NAK_LORE = [
    ("Ashwini Kumaras", "a horse's head", "quick healing and fast starts"),
    ("Yama", "a vessel", "carrying things through to the end"),
    ("Agni", "a razor's flame", "cutting through and purifying"),
    ("Brahma", "an ox-cart", "growth and creation"),
    ("Soma", "a deer's head", "seeking and curiosity"),
    ("Rudra", "a teardrop", "effort through storms"),
    ("Aditi", "a quiver of arrows", "returning and renewal"),
    ("Brihaspati", "a cow's udder", "nourishing others"),
    ("the Nagas", "a coiled serpent", "grip and hypnotic focus"),
    ("the Pitrs (ancestors)", "a royal throne", "legacy and leadership"),
    ("Bhaga", "the front legs of a bed", "pleasure and rest"),
    ("Aryaman", "the back legs of a bed", "loyal partnerships and contracts"),
    ("Savitr", "an open hand", "skill with the hands"),
    ("Vishwakarma", "a bright jewel", "design and making things beautiful"),
    ("Vayu", "a young shoot in the wind", "independence and flexibility"),
    ("Indra-Agni", "a triumphal arch", "single-minded goals"),
    ("Mitra", "a lotus", "friendship and devotion"),
    ("Indra", "a round amulet", "seniority and protecting others"),
    ("Nirriti", "a bunch of roots", "getting to the root of things"),
    ("Apas (the waters)", "a winnowing fan", "invincible conviction"),
    ("the Vishvadevas", "an elephant's tusk", "victory that lasts"),
    ("Vishnu", "an ear", "listening and learning"),
    ("the eight Vasus", "a drum", "rhythm, music and abundance"),
    ("Varuna", "an empty circle", "healing and secrets"),
    ("Aja Ekapada", "a sword", "fiery intensity and transformation"),
    ("Ahir Budhnya", "the back legs of a cot", "depth and calm wisdom"),
    ("Pushan", "a fish", "safe journeys and nurturing"),
]
GANA = ["Deva", "Manushya", "Rakshasa", "Manushya", "Deva", "Manushya", "Deva", "Deva", "Rakshasa", "Rakshasa",
        "Manushya", "Manushya", "Deva", "Rakshasa", "Deva", "Rakshasa", "Deva", "Rakshasa", "Rakshasa", "Manushya",
        "Manushya", "Deva", "Rakshasa", "Rakshasa", "Manushya", "Manushya", "Deva"]
NAK_SPAN = 360.0 / 27.0


def nakshatra_info(lon: float) -> dict:
    """Nakshatra of a longitude with its lord, deity, symbol, gana, pada and the pada's navamsa sign."""
    lon %= 360.0
    n = int(lon // NAK_SPAN)
    pada = int((lon % NAK_SPAN) // (NAK_SPAN / 4)) + 1
    nav = int(lon // (30.0 / 9.0)) % 12
    deity, symbol, theme = NAK_LORE[n]
    return {"nakshatra": NAKSHATRAS[n], "index": n, "pada": pada, "lord": NAK_LORD[n % 9], "deity": deity,
            "symbol": symbol, "theme": theme, "gana": GANA[n], "pada_navamsa": SIGNS[nav], "pada_navamsa_rashi": RASHIS[nav]}


# ======================================================================== connections and lords
def connection(p: str, q: str, signs: dict[str, int]) -> str | None:
    """Classical sambandha between two grahas: conjunction, exchange or mutual aspect. None if unconnected."""
    sp, sq = signs[p], signs[q]
    if sp == sq:
        return f"{p} and {q} together in {SIGNS[sp]}"
    if SIGN_LORD[sp] == q and SIGN_LORD[sq] == p:
        return f"{p} and {q} exchange signs ({SIGNS[sp]} and {SIGNS[sq]})"
    if aspects_sign(p, sp, sq) and aspects_sign(q, sq, sp):
        return f"{p} in {SIGNS[sp]} and {q} in {SIGNS[sq]} aspect each other"
    return None


def lords_of(lagna: int, houses: tuple[int, ...]) -> dict[str, list[int]]:
    out: dict[str, list[int]] = {}
    for h in houses:
        out.setdefault(SIGN_LORD[(lagna + h - 1) % 12], []).append(h)
    return out


def _ord(h: int) -> str:
    return f"{h}{'st' if h == 1 else 'nd' if h == 2 else 'rd' if h == 3 else 'th'}"


def _lord_label(p: str, hs: list[int]) -> str:
    return f"{p} ({'/'.join(_ord(h) for h in sorted(hs))} lord)"


def _pair_yogas(name: str, lagna: int, signs: dict[str, int], set_a: tuple[int, ...], set_b: tuple[int, ...], rule: str) -> list[dict]:
    la, lb = lords_of(lagna, set_a), lords_of(lagna, set_b)
    out, seen = [], set()
    for p, ha in la.items():
        for q, hb in lb.items():
            key = frozenset({p, q})
            if p == q or key in seen:
                continue
            c = connection(p, q, signs)
            if not c:
                continue
            seen.add(key)
            out.append({"name": name, "present": True, "evaluated": True, "needs_birth_time": True, "planets": sorted(key),
                        "rule": rule, "evidence": [f"{_lord_label(p, ha)} and {_lord_label(q, hb)}", c,
                                                   f"{p} in house {house_from(lagna, signs[p])}, {q} in house {house_from(lagna, signs[q])} from lagna"]})
    return out


def extra_yogas(signs: dict[str, int], lagna: int | None, dignities: dict[str, str]) -> list[dict]:
    """Raja, Yogakaraka, Dhana, Viparita Raja, Parivartana. Lagna-based ones are returned with evaluated=False
    (and present=False) when birth time is unknown. Each yoga carries its rule and evidence."""
    out: list[dict] = []
    # Parivartana: any two of the seven grahas in each other's signs. With lagna: Maha / Khala / Dainya.
    pairs = []
    for i, p in enumerate(SEVEN):
        for q in SEVEN[i + 1:]:
            if SIGN_LORD[signs[p]] == q and SIGN_LORD[signs[q]] == p:
                pairs.append((p, q))
    for p, q in pairs:
        ev = [f"{p} in {SIGNS[signs[p]]} ({q}'s sign)", f"{q} in {SIGNS[signs[q]]} ({p}'s sign)"]
        kind = None
        if lagna is not None:
            hp, hq = house_from(lagna, signs[p]), house_from(lagna, signs[q])
            ev.append(f"houses {hp} and {hq} from lagna")
            kind = "Dainya" if {hp, hq} & {6, 8, 12} else "Khala" if 3 in (hp, hq) else "Maha"
        out.append({"name": "Parivartana", "present": True, "evaluated": True, "planets": [p, q],
                    "strength": kind.lower() if kind else None,
                    "rule": "two grahas in each other's signs (Maha: kendra/trikona/2/11 houses; Khala: 3rd; Dainya: 6/8/12)",
                    "evidence": ev})

    lagna_rules = ("Raja", "Yogakaraka", "Dhana", "Viparita Raja")
    if lagna is None:
        for n in lagna_rules:
            out.append({"name": n, "present": False, "evaluated": False, "needs_birth_time": True,
                        "rule": "needs house lordships from the lagna (birth time)", "evidence": []})
        return out

    raja = _pair_yogas("Raja", lagna, signs, (1, 4, 7, 10), (5, 9),
                       "lord of a kendra (1/4/7/10) connected with lord of a trikona (5/9) by conjunction, exchange or mutual aspect")
    out += raja or [{"name": "Raja", "present": False, "evaluated": True, "needs_birth_time": True,
                     "rule": "kendra lord connected with trikona lord", "evidence": ["no kendra-trikona lord connection"]}]

    # Yogakaraka: one graha owning both a kendra (4/7/10) and a trikona (5/9) from this lagna.
    yk = [p for p, hs in lords_of(lagna, tuple(range(1, 13))).items()
          if set(hs) & {4, 7, 10} and set(hs) & {5, 9}]
    for p in yk:
        hs = lords_of(lagna, tuple(range(1, 13)))[p]
        good = dignities.get(p) in ("exalted", "moolatrikona", "own", "great friend", "friend")
        weak = dignities.get(p) == "debilitated"
        out.append({"name": "Yogakaraka", "planet": p, "present": True, "evaluated": True, "needs_birth_time": True,
                    "strength": "strong" if good else "weak" if weak else None,
                    "rule": "one graha lords both a kendra (4/7/10) and a trikona (5/9) from the lagna",
                    "evidence": [_lord_label(p, hs), f"{p} in {SIGNS[signs[p]]}, house {house_from(lagna, signs[p])}",
                                 f"dignity: {dignities.get(p, 'neutral')}"]})

    dhana = _pair_yogas("Dhana", lagna, signs, (2, 11), (1, 5, 9),
                        "lord of the 2nd or 11th connected with lord of the 1st, 5th or 9th")
    out += dhana or [{"name": "Dhana", "present": False, "evaluated": True, "needs_birth_time": True,
                      "rule": "2nd/11th lord connected with 1st/5th/9th lord", "evidence": ["no wealth-lord connection"]}]

    # Viparita Raja: lord of 6 / 8 / 12 placed in 6, 8 or 12 (Harsha / Sarala / Vimala). Skipped when that lord
    # also owns the lagna (its dusthana placement then hurts the self more than it helps).
    lagna_lord = SIGN_LORD[lagna]
    found = False
    for h, sub in ((6, "Harsha"), (8, "Sarala"), (12, "Vimala")):
        p = SIGN_LORD[(lagna + h - 1) % 12]
        hp = house_from(lagna, signs[p])
        if hp in (6, 8, 12) and p != lagna_lord:
            found = True
            out.append({"name": "Viparita Raja", "planet": p, "strength": sub.lower(), "present": True, "evaluated": True,
                        "needs_birth_time": True, "rule": "lord of the 6th, 8th or 12th placed in the 6th, 8th or 12th (Harsha/Sarala/Vimala)",
                        "evidence": [f"{p} lords the {_ord(h)} house", f"{p} sits in the {_ord(hp)} house", f"{sub} type"]})
    if not found:
        out.append({"name": "Viparita Raja", "present": False, "evaluated": True, "needs_birth_time": True,
                    "rule": "dusthana lord in a dusthana", "evidence": []})
    return out


def dispositor(planet: str, signs: dict[str, int], lagna: int | None, dignities: dict[str, str]) -> dict:
    """The lord of the sign a planet sits in, and where that lord sits (classically 'the planet's landlord')."""
    lord = SIGN_LORD[signs[planet]]
    return {"of": planet, "lord": lord, "sign": SIGNS[signs[lord]], "rashi": RASHIS[signs[lord]],
            "house_from_moon": house_from(signs["Moon"], signs[lord]),
            "house": house_from(lagna, signs[lord]) if lagna is not None else None,
            "dignity": dignities.get(lord), "own_sign": lord == planet}


# ======================================================================== pratyantardasha
DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
DASHA_YEARS = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7, "Rahu": 18,
               "Jupiter": 16, "Saturn": 19, "Mercury": 17}
YEAR_DAYS = 365.25


def pratyantardashas(maha: str, antar: str, start: datetime) -> list[dict]:
    """Sub-sub periods of one antardasha: start with the antar lord, Vimshottari order,
    each = maha_years * antar_years * sub_years / 120 / 120 years."""
    i0 = DASHA_ORDER.index(antar)
    out, t = [], start
    for k in range(9):
        sub = DASHA_ORDER[(i0 + k) % 9]
        end = t + timedelta(days=DASHA_YEARS[maha] * DASHA_YEARS[antar] * DASHA_YEARS[sub] / 14400 * YEAR_DAYS)
        out.append({"lord": sub, "start": t, "end": end})
        t = end
    return out


# ======================================================================== panchang
TITHI = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami",
         "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"]
YOGA_27 = ["Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula",
           "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana", "Parigha",
           "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti"]
# Traditionally inauspicious nitya yogas (Muhurta texts).
BAD_YOGA = {"Vishkambha", "Atiganda", "Shula", "Ganda", "Vyaghata", "Vajra", "Vyatipata", "Parigha", "Vaidhriti"}
KARANA_MOVABLE = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti"]
VARA = [("Somavara", "Moon"), ("Mangalavara", "Mars"), ("Budhavara", "Mercury"), ("Guruvara", "Jupiter"),
        ("Shukravara", "Venus"), ("Shanivara", "Saturn"), ("Ravivara", "Sun")]  # Python weekday(): Monday = 0
# Rahu Kaal: which eighth of the daytime (1-based) by weekday, Monday first.
RAHU_KAAL_PART = [2, 7, 5, 6, 4, 3, 8]
DEFAULT_CITY = {"name": "New Delhi", "lat": 28.6139, "lon": 77.2090, "tz": "Asia/Kolkata"}


def tithi_of(sun: float, moon: float) -> dict:
    d = (moon - sun) % 360.0
    n = int(d // 12)  # 0..29
    paksha = "Shukla" if n < 15 else "Krishna"
    k = n % 15
    name = "Purnima" if n == 14 else "Amavasya" if n == 29 else TITHI[k]
    return {"index": n + 1, "name": name, "paksha": paksha, "elongation": round(d, 3)}


def karana_of(sun: float, moon: float) -> str:
    k = int(((moon - sun) % 360.0) // 6)  # 0..59
    if k == 0:
        return "Kimstughna"
    if k >= 57:
        return ["Shakuni", "Chatushpada", "Naga"][k - 57]
    return KARANA_MOVABLE[(k - 1) % 7]


def _sun_event(jd0: float, lat: float, lon: float, flag: int) -> float | None:
    try:
        res, tret = swe.rise_trans(jd0, swe.SUN, flag, (lon, lat, 0.0), 0.0, 0.0, swe.FLG_MOSEPH)
    except Exception:  # pragma: no cover - circumpolar / library errors
        return None
    return tret[0] if res == 0 else None


def _jd_to_local(jd: float, tz: str) -> datetime:
    y, m, d, h = swe.revjul(jd, swe.GREG_CAL)
    base = datetime(y, m, d, tzinfo=ZoneInfo("UTC")) + timedelta(hours=h)
    return base.astimezone(ZoneInfo(tz))


def panchang(d: date, at: datetime | None = None, city: dict | None = None) -> dict:
    """Tithi, vara, nakshatra, yoga and karana at SUNRISE in `city` (default New Delhi) on the civil date `d`, as a
    printed panchang gives them (falls back to `at` / 06:00 local if there is no sunrise), plus sunset and Rahu Kaal."""
    city = city or DEFAULT_CITY
    tz = ZoneInfo(city["tz"])
    jd0 = _to_utc_jd(datetime.combine(d, time(0, 0), tzinfo=tz))
    rise = _sun_event(jd0, city["lat"], city["lon"], swe.CALC_RISE)
    sset = _sun_event(rise or jd0, city["lat"], city["lon"], swe.CALC_SET)
    jd = rise or _to_utc_jd(at or datetime.combine(d, time(6, 0), tzinfo=tz))
    sun, _ = _sidereal(jd, swe.SUN)
    moon, _ = _sidereal(jd, swe.MOON)
    ni = int(moon // NAK_SPAN)
    vname, vlord = VARA[d.weekday()]
    yname = YOGA_27[int(((sun + moon) % 360.0) // NAK_SPAN)]
    f = lambda j: _jd_to_local(j, city["tz"]).strftime("%H:%M")  # noqa: E731
    out = {"tithi": tithi_of(sun, moon), "vara": {"name": vname, "lord": vlord},
           "nakshatra": {"name": NAKSHATRAS[ni], "index": ni, "pada": int((moon % NAK_SPAN) // (NAK_SPAN / 4)) + 1,
                         "lord": NAK_LORD[ni % 9]},
           "yoga": {"name": yname, "inauspicious": yname in BAD_YOGA}, "karana": karana_of(sun, moon),
           "at": "sunrise" if rise else "06:00", "city": city["name"]}
    if rise and sset:
        part = RAHU_KAAL_PART[d.weekday()]
        span = (sset - rise) / 8
        out.update({"sunrise": f(rise), "sunset": f(sset),
                    "rahu_kaal": {"start": f(rise + (part - 1) * span), "end": f(rise + part * span)}})
    return out
