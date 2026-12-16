"""Daily Kalesh v2: one complete classical day for a city, plus what it means from one Chandra rashi.

Everything is computed for the civil date `d` in the city's own time zone, from the city's real SUNRISE to the next
sunrise (the Hindu day, ahoratra), with Swiss Ephemeris (Moshier), sidereal Lahiri, mean nodes. Pure maths, no I/O.

Classical rules used (Muhurta Chintamani / Muhurta Martanda conventions as printed panchangs apply them):
  * Tithi = floor((Chandra - Surya) / 12 deg) + 1; class by number within the paksha: Nanda (1, 6, 11), Bhadra
    (2, 7, 12), Jaya (3, 8, 13), Rikta (4, 9, 14), Purna (5, 10, 15 / Purnima, Amavasya).
  * Nakshatra nature: Dhruva (Rohini, the three Uttaras), Chara (Punarvasu, Swati, Shravana, Dhanishta, Shatabhisha),
    Ugra (Bharani, Magha, the three Purvas), Mishra (Krittika, Vishakha), Kshipra (Ashwini, Pushya, Hasta),
    Mridu (Mrigashira, Chitra, Anuradha, Revati), Tikshna (Ardra, Ashlesha, Jyeshtha, Mula).
  * Vara nature follows its lord: Ravi Sthira, Soma Chara, Mangala Ugra, Budha Mishra, Guru Kshipra, Shukra Mridu,
    Shani Tikshna.
  * Yoga = floor((Surya + Chandra) / 13 deg 20') + 1; karana = half-tithi (6 deg); Vishti karana = Bhadra.
  * Rahu Kaal / Yamaganda / Gulika Kaal: one eighth of the daytime each, by weekday.
  * Abhijit Muhurta: the 8th of the 15 daytime muhurtas (local noon +- daytime/30); not used on Budhavara.
  * Choghadiya: daytime and night each in 8 parts; day starts with the vara lord's choghadiya and steps through
    Udveg (Surya), Char (Shukra), Labh (Budh), Amrit (Chandra), Kaal (Shani), Shubh (Guru), Rog (Mangal); the night
    starts 5 steps on and moves 5 steps each time. Amrit, Shubh, Labh good; Char fine (travel); Rog, Kaal, Udveg avoid.
  * Disha Shool: Somavara and Shanivara east, Mangalavara and Budhavara north, Guruvara south, Shukravara and
    Ravivara west.
  * Chandra Bala: transit Chandra's house from the birth Chandra; 1, 3, 6, 7, 10, 11 good (2, 5, 9 also count in
    Shukla paksha), 4 and 12 weak, 8 = Chandrashtama.
  * Tara Bala: (today's nakshatra - janma nakshatra) mod 27, mod 9: Janma, Sampat, Vipat, Kshema, Pratyari,
    Sadhaka, Naidhana, Mitra, Parama Mitra; Vipat, Pratyari and Naidhana are tense.
"""
from __future__ import annotations

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

import swisseph as swe
from fastapi import APIRouter, HTTPException, Query

from . import geo
from .deep import (BAD_YOGA, DEFAULT_CITY, NAK_LORD, RAHU_KAAL_PART, VARA, YOGA_27, _jd_to_local, _sun_event,
                   karana_of, tithi_of)
from .engine import NAKSHATRAS, RASHIS, _sidereal, _to_utc_jd

NAK_SPAN = 360.0 / 27.0

# ------------------------------------------------------------------ classical tables
TITHI_CLASS = ["Nanda", "Bhadra", "Jaya", "Rikta", "Purna"]
TITHI_CLASS_INFO = {
    "Nanda": {"meaning": "joy", "good_for": ["celebrations", "music, art and creative starts", "meeting friends", "planning something fun"],
              "avoid": ["heavy confrontations"]},
    "Bhadra": {"meaning": "wellbeing", "good_for": ["steady practical work", "buying things meant to last", "paperwork and admin", "starting a routine"],
               "avoid": ["impulsive drama"]},
    "Jaya": {"meaning": "victory", "good_for": ["competition and sport", "tough negotiations", "debates and pitching", "beating a backlog"],
             "avoid": ["soft, delicate beginnings"]},
    "Rikta": {"meaning": "empty", "good_for": ["clearing and cleaning", "ending what is finished", "deleting, decluttering, cutting off"],
              "avoid": ["new beginnings", "launches and first meetings", "big purchases"]},
    "Purna": {"meaning": "full", "good_for": ["finishing and completing", "auspicious starts", "family time"],
              "avoid": ["leaving things half done"]},
}

NAK_NATURE = {
    "Dhruva": [3, 11, 20, 25],
    "Chara": [6, 14, 21, 22, 23],
    "Ugra": [1, 9, 10, 19, 24],
    "Mishra": [2, 15],
    "Kshipra": [0, 7, 12],
    "Mridu": [4, 13, 16, 26],
    "Tikshna": [5, 8, 17, 18],
}
NATURE_OF = {n: k for k, v in NAK_NATURE.items() for n in v}
NATURE_INFO = {
    "Dhruva": {"label": "Dhruva (fixed)", "good_for": ["foundations and long-term commitments", "starting a habit", "planting, building, settling in"],
               "avoid": ["travel and quick changes"]},
    "Chara": {"label": "Chara (movable)", "good_for": ["travel and errands", "change and moving things", "vehicles and new routes"],
              "avoid": ["locking in permanent decisions"]},
    "Ugra": {"label": "Ugra (fierce)", "good_for": ["bold, hard tasks", "confronting a problem head-on", "competition"],
             "avoid": ["gentle beginnings", "new friendships and romance", "signing up for anything long"]},
    "Mishra": {"label": "Mishra (mixed)", "good_for": ["routine work", "cooking and fire-related work", "daily chores"],
               "avoid": ["major new ventures"]},
    "Kshipra": {"label": "Kshipra (swift)", "good_for": ["learning and study", "trade and quick deals", "short trips", "starting small tasks fast"],
                "avoid": ["slow, permanent commitments"]},
    "Mridu": {"label": "Mridu (soft)", "good_for": ["friendship and romance", "art, music, clothes", "gentle beginnings"],
              "avoid": ["harsh words and fights"]},
    "Tikshna": {"label": "Tikshna (sharp)", "good_for": ["ending things", "research and getting to the root", "hard truths"],
                "avoid": ["new partnerships", "launches", "big promises"]},
}
VARA_NATURE = {"Sun": "Dhruva", "Moon": "Chara", "Mars": "Ugra", "Mercury": "Mishra", "Jupiter": "Kshipra",
               "Venus": "Mridu", "Saturn": "Tikshna"}
VARA_FOCUS = {
    "Sun": "authority, government work, father figures, self-respect",
    "Moon": "mother, home, travel, feelings, social plans",
    "Mars": "courage, sport, property, machines, standing your ground",
    "Mercury": "study, writing, trade, calls and messages",
    "Jupiter": "teachers, learning, advice, faith, long-range plans",
    "Venus": "art, beauty, romance, clothes, comfort",
    "Saturn": "hard work, discipline, service, finishing pending chores",
}

# Remedy kit (simple and classical): the vara lord's colour, naam mantra, daana item and direction.
GRAHA_KIT = {
    "Sun": {"colour": "saffron or red", "hex": "#E2722C", "mantra": "Om Suryaya Namah", "daana": "wheat and jaggery", "dik": "East"},
    "Moon": {"colour": "white", "hex": "#EDE9E1", "mantra": "Om Somaya Namah", "daana": "rice and milk", "dik": "North-West"},
    "Mars": {"colour": "red", "hex": "#C8372D", "mantra": "Om Angarakaya Namah", "daana": "red masoor dal", "dik": "South"},
    "Mercury": {"colour": "green", "hex": "#3E9B5A", "mantra": "Om Budhaya Namah", "daana": "green moong dal", "dik": "North"},
    "Jupiter": {"colour": "yellow", "hex": "#E8C547", "mantra": "Om Gurave Namah", "daana": "chana dal and turmeric", "dik": "North-East"},
    "Venus": {"colour": "white or pastel", "hex": "#F3D9E3", "mantra": "Om Shukraya Namah", "daana": "rice, sugar or curd", "dik": "South-East"},
    "Saturn": {"colour": "black or dark blue", "hex": "#2B3A67", "mantra": "Om Shanaischaraya Namah", "daana": "black til and mustard oil", "dik": "West"},
}
# Python weekday(): Monday = 0
DISHA_SHOOL = ["East", "North", "North", "South", "West", "East", "West"]
# Folk remedy before setting out towards the Disha Shool ("Ravi paan, Som darpan, Mangal gud, Budh dhaniya, Guru dahi,
# Shukra jau, Shani adrak").
SHOOL_REMEDY = ["look in a mirror (darpan)", "eat a little jaggery (gud)", "chew a few coriander seeds (dhaniya)",
                "eat a spoon of curd (dahi)", "eat a little barley (jau)", "eat a sliver of ginger (adrak)", "chew a betel leaf (paan)"]
DIRECTIONS = ["East", "South", "West", "North"]
YAMAGANDA_PART = [4, 3, 2, 1, 7, 6, 5]
GULIKA_PART = [6, 5, 4, 3, 2, 1, 7]

CHOG = ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog"]
CHOG_LORD = ["Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"]
CHOG_QUALITY = {"Amrit": "best", "Shubh": "good", "Labh": "good", "Char": "fine", "Udveg": "avoid", "Kaal": "avoid", "Rog": "avoid"}
CHOG_USE = {
    "Amrit": "anything important: starts, asks, launches",
    "Shubh": "auspicious starts, learning, family and friends",
    "Labh": "work, trade, study, deals",
    "Char": "travel, errands, moving around",
    "Udveg": "only routine work; skip new starts",
    "Kaal": "pending chores only; skip new starts",
    "Rog": "no new starts, no arguments",
}
CHOG_RANK = {"Amrit": 3, "Shubh": 2, "Labh": 2, "Char": 1}
DAY_FIRST = [3, 6, 2, 5, 1, 4, 0]  # Monday Amrit, Tuesday Rog, Wednesday Labh, Thursday Shubh, Friday Char, Saturday Kaal, Sunday Udveg

TARA = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Naidhana", "Mitra", "Parama Mitra"]
TARA_QUALITY = ["mixed", "good", "tense", "good", "tense", "good", "tense", "good", "best"]
TARA_MEANING = ["your own star: sensitive, go gently", "wealth star: supportive", "danger star: double-check, slow down",
                "wellbeing star: supportive", "obstacle star: friction with people", "achievement star: effort pays",
                "the toughest tara: rest, no big starts", "friend star: easy with people", "best friend star: very supportive"]
CHANDRA_GOOD = {1, 3, 6, 7, 10, 11}
CHANDRA_SHUKLA_OK = {2, 5, 9}

FIXED_KARANA = {"Shakuni", "Chatushpada", "Naga"}


# ------------------------------------------------------------------ helpers
def _moon(jd: float) -> float:
    return _sidereal(jd, swe.MOON)[0]


def _sun(jd: float) -> float:
    return _sidereal(jd, swe.SUN)[0]


def _elong(jd: float) -> float:
    return (_moon(jd) - _sun(jd)) % 360.0


def _yoga_lon(jd: float) -> float:
    return (_moon(jd) + _sun(jd)) % 360.0


def crossings(f, step: float, a: float, b: float) -> list[tuple[float, int]]:
    """Moments in (a, b] where the ever-increasing angle f(jd) (mod 360) crosses a multiple of `step` degrees, each with
    the index of the new segment (floor(f / step) just after). Bisection to ~0.1 s; valid while f moves < 360 deg."""
    v0 = f(a)
    total = (f(b) - v0) % 360.0
    out = []
    k = int(v0 // step) + 1
    while True:
        target = (k * step) % 360.0
        delta = (target - v0) % 360.0
        if delta == 0 or delta > total:
            break
        lo, hi = a, b
        for _ in range(36):
            mid = (lo + hi) / 2
            if (f(mid) - v0) % 360.0 >= delta:
                hi = mid
            else:
                lo = mid
        out.append((hi, int(round(target / step)) % int(round(360 / step))))
        k += 1
    return out


class _Clock:
    def __init__(self, d: date, tz: str):
        self.d, self.tz = d, tz

    def at(self, jd: float) -> dict:
        t = _jd_to_local(jd, self.tz)
        return {"time": t.strftime("%H:%M"), **({"next_day": True} if t.date() > self.d else {})}

    def span(self, a: float, b: float) -> dict:
        s, e = self.at(a), self.at(b)
        return {"start": s["time"], "end": e["time"], **({"next_day": True} if e.get("next_day") else {}),
                **({"starts_next_day": True} if s.get("next_day") else {}), "_a": a, "_b": b}


def _strip(o):
    """Drop internal Julian-day keys before the JSON goes out."""
    if isinstance(o, dict):
        return {k: _strip(v) for k, v in o.items() if not k.startswith("_")}
    if isinstance(o, list):
        return [_strip(x) for x in o]
    return o


def tithi_class(index: int) -> str:
    """index 1..30 (Shukla 1-15, Krishna 16-30)."""
    return TITHI_CLASS[((index - 1) % 15) % 5]


def chandra_bala(natal: int, transit: int, paksha: str) -> dict:
    h = ((transit - natal) % 12) + 1
    if h == 8:
        q = "chandrashtama"
    elif h in CHANDRA_GOOD:
        q = "good"
    elif h in CHANDRA_SHUKLA_OK:
        q = "good" if paksha == "Shukla" else "neutral"
    else:
        q = "weak"
    return {"house": h, "quality": q}


def tara_of(janma: int, today: int) -> dict:
    n = (today - janma) % 27
    k = n % 9
    return {"tara": TARA[k], "index": k, "count": n + 1, "quality": TARA_QUALITY[k], "meaning": TARA_MEANING[k]}


def _parts(a: float, b: float, n: int) -> list[tuple[float, float]]:
    w = (b - a) / n
    return [(a + i * w, a + (i + 1) * w) for i in range(n)]


def _minus(win: tuple[float, float], bad: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """win minus the union of bad windows."""
    pieces = [win]
    for x0, x1 in bad:
        nxt = []
        for p0, p1 in pieces:
            if x1 <= p0 or x0 >= p1:
                nxt.append((p0, p1))
                continue
            if x0 > p0:
                nxt.append((p0, x0))
            if x1 < p1:
                nxt.append((x1, p1))
        pieces = nxt
    return pieces


# ------------------------------------------------------------------ the day
def day_panchang(d: date, city: dict | None = None) -> dict:
    """The complete panchang and muhurta table of civil date `d` in `city` (default New Delhi), sunrise to sunrise."""
    city = city or DEFAULT_CITY
    tz = city["tz"]
    clock = _Clock(d, tz)
    jd0 = _to_utc_jd(datetime.combine(d, time(0, 0), tzinfo=ZoneInfo(tz)))
    rise = _sun_event(jd0, city["lat"], city["lon"], swe.CALC_RISE)
    if rise is None:  # polar day/night: no classical day; fall back to 06:00-18:00 local
        rise = _to_utc_jd(datetime.combine(d, time(6, 0), tzinfo=ZoneInfo(tz)))
        sset, rise2 = rise + 0.5, rise + 1.0
        approx = True
    else:
        sset = _sun_event(rise, city["lat"], city["lon"], swe.CALC_SET) or rise + 0.5
        rise2 = _sun_event(sset, city["lat"], city["lon"], swe.CALC_RISE) or rise + 1.0
        approx = False
    wd = d.weekday()
    vname, vlord = VARA[wd]
    sun, moon = _sun(rise), _moon(rise)

    # tithi
    t = tithi_of(sun, moon)
    t_cross = crossings(_elong, 12.0, rise, rise2)
    tithi = {**{k: t[k] for k in ("index", "name", "paksha")}, "class": tithi_class(t["index"]),
             **TITHI_CLASS_INFO[tithi_class(t["index"])]}
    if t_cross:
        nt = tithi_of(0.0, t_cross[0][1] * 12.0 + 0.5)
        tithi["ends"] = clock.at(t_cross[0][0])
        tithi["next"] = {"index": nt["index"], "name": nt["name"], "paksha": nt["paksha"], "class": tithi_class(nt["index"])}

    # nakshatra
    ni = int(moon // NAK_SPAN)
    nak = {"name": NAKSHATRAS[ni], "index": ni, "pada": int((moon % NAK_SPAN) // (NAK_SPAN / 4)) + 1, "lord": NAK_LORD[ni % 9],
           "nature": NATURE_OF[ni], **NATURE_INFO[NATURE_OF[ni]]}
    n_cross = crossings(_moon, NAK_SPAN, rise, rise2)
    if n_cross:
        nn = n_cross[0][1]
        nak["ends"] = clock.at(n_cross[0][0])
        nak["next"] = {"name": NAKSHATRAS[nn], "index": nn, "lord": NAK_LORD[nn % 9], "nature": NATURE_OF[nn],
                       **NATURE_INFO[NATURE_OF[nn]]}

    # yoga
    yi = int(((sun + moon) % 360.0) // NAK_SPAN)
    yoga = {"name": YOGA_27[yi], "index": yi + 1, "inauspicious": YOGA_27[yi] in BAD_YOGA}
    y_cross = crossings(_yoga_lon, NAK_SPAN, rise, rise2)
    if y_cross:
        yn = YOGA_27[y_cross[0][1]]
        yoga["ends"] = clock.at(y_cross[0][0])
        yoga["next"] = {"name": yn, "inauspicious": yn in BAD_YOGA}

    # karanas through the day; Vishti (Bhadra) windows
    k_cross = crossings(_elong, 6.0, rise, rise2)
    edges = [rise] + [x[0] for x in k_cross] + [rise2]
    names = [karana_of(sun, moon)] + [karana_of(0.0, k * 6.0 + 0.5) for _, k in k_cross]
    karanas = []
    for i, nm in enumerate(names):
        karanas.append({"name": nm, **clock.span(edges[i], edges[i + 1]), "vishti": nm == "Vishti",
                        "fixed": nm in FIXED_KARANA})
    karana = {"name": names[0], "vishti": names[0] == "Vishti", "fixed": names[0] in FIXED_KARANA}
    bhadra = [k for k in karanas if k["vishti"]]

    # Chandra's rashi through the day
    msi = int(moon // 30)
    s_cross = crossings(_moon, 30.0, rise, rise2)
    moon_sign = {"rashi": RASHIS[msi], "sign_index": msi}
    if s_cross:
        moon_sign["changes"] = clock.at(s_cross[0][0])
        moon_sign["next"] = {"rashi": RASHIS[s_cross[0][1]], "sign_index": s_cross[0][1]}
        moon_sign["_at"] = s_cross[0][0]

    # muhurta windows
    day8 = _parts(rise, sset, 8)
    night8 = _parts(sset, rise2, 8)
    rk = day8[RAHU_KAAL_PART[wd] - 1]
    yg = day8[YAMAGANDA_PART[wd] - 1]
    gk = day8[GULIKA_PART[wd] - 1]
    mid, m = (rise + sset) / 2, (sset - rise) / 30
    abhijit = {**clock.span(mid - m, mid + m), "valid": wd != 2}
    if wd == 2:
        abhijit["note"] = "Not used on Budhavara (Wednesday) by tradition."
    kaal = {"rahu_kaal": clock.span(*rk), "yamaganda": clock.span(*yg), "gulika": clock.span(*gk)}

    blocked = [("Rahu Kaal", rk), ("Yamaganda", yg), ("Gulika Kaal", gk)] + [("Bhadra", (k["_a"], k["_b"])) for k in bhadra]

    def chog(parts, first, step):
        out = []
        for i, (a, b) in enumerate(parts):
            c = CHOG[(first + i * step) % 7]
            over = [n for n, (x0, x1) in blocked if x0 < b - 1e-6 and x1 > a + 1e-6]
            out.append({"name": c, "lord": CHOG_LORD[CHOG.index(c)], "quality": CHOG_QUALITY[c], "use": CHOG_USE[c],
                        **({"overlaps": over} if over else {}), **clock.span(a, b)})
        return out
    day_c = chog(day8, DAY_FIRST[wd], 1)
    night_c = chog(night8, (DAY_FIRST[wd] + 5) % 7, 5)

    # best window to start something: the highest-ranked daytime choghadiya, minus Rahu Kaal, Yamaganda, Gulika and
    # Bhadra, with at least 30 clean minutes; earliest among equals
    bad = [rk, yg, gk] + [(k["_a"], k["_b"]) for k in bhadra]
    best = None
    for c in day_c:
        if c["name"] not in CHOG_RANK:
            continue
        for a, b in _minus((c["_a"], c["_b"]), bad):
            if (b - a) * 1440 < 30:
                continue
            cand = (CHOG_RANK[c["name"]], -a)
            if best is None or cand > best[0]:
                best = (cand, {"name": c["name"], "quality": c["quality"], **clock.span(a, b)})
    good_windows = [{"name": c["name"], **clock.span(a, b)} for c in day_c if c["name"] in CHOG_RANK
                    for a, b in _minus((c["_a"], c["_b"]), bad) if (b - a) * 1440 >= 20]

    kit = GRAHA_KIT[vlord]
    shool = DISHA_SHOOL[wd]
    out = {
        "date": d.isoformat(),
        "city": {"name": city["name"], "tz": tz},
        "approx": approx,
        "sunrise": clock.at(rise)["time"], "sunset": clock.at(sset)["time"], "next_sunrise": clock.at(rise2)["time"],
        "day_length_min": round((sset - rise) * 1440),
        "vara": {"name": vname, "lord": vlord, "nature": VARA_NATURE[vlord], "focus": VARA_FOCUS[vlord],
                 "colour": kit["colour"], "hex": kit["hex"], "mantra": kit["mantra"], "daana": kit["daana"]},
        "tithi": tithi, "nakshatra": nak, "yoga": yoga, "karana": karana, "karanas": karanas, "bhadra": bhadra,
        "moon_sign": moon_sign, "kaal": kaal, "abhijit": abhijit,
        "choghadiya": {"day": day_c, "night": night_c},
        "best_window": best[1] if best else None, "good_windows": good_windows,
        "disha_shool": {"direction": shool, "remedy": SHOOL_REMEDY[wd],
                        "free": [x for x in DIRECTIONS if x != shool],
                        **({"lord_direction": kit["dik"]} if shool not in kit["dik"] else {})},
    }
    return out


def people(p: dict) -> dict:
    """Who is touchy and who is easy today, by Chandra rashi (and birth nakshatra), from today's Chandra."""
    ms = p["moon_sign"]
    segs = [(ms["sign_index"], None)] + ([(ms["next"]["sign_index"], ms["changes"])] if "next" in ms else [])
    rashi = []
    for si, since in segs:
        rashi.append({
            **({"from": since} if since else {}),
            "moon_rashi": RASHIS[si],
            "chandrashtama": RASHIS[(si - 7) % 12],   # today's Chandra is 8th from theirs
            "allies": RASHIS[(si - 10) % 12],         # today's Chandra is 11th from theirs (labha)
            "easy": [RASHIS[(si - h + 1) % 12] for h in sorted(CHANDRA_GOOD) if h != 11],
            "weak": [RASHIS[(si - h + 1) % 12] for h in (4, 12)],
        })
    nk = p["nakshatra"]
    taras = {}
    for j in range(27):
        t = tara_of(j, nk["index"])
        taras.setdefault(t["tara"], []).append(NAKSHATRAS[j])
    return {"by_rashi": rashi, "by_nakshatra": {"today": nk["name"], "tense": {k: taras[k] for k in ("Vipat", "Pratyari", "Naidhana")},
                                                "supportive": {k: taras[k] for k in ("Sampat", "Sadhaka", "Mitra", "Parama Mitra")}}}


def personal(p: dict, moon: int, nak: int | None) -> dict:
    """Chandra Bala (+ Chandrashtama) from the birth Chandra rashi, and Tara Bala from the janma nakshatra, with the
    moment either changes during the day."""
    ms, paksha = p["moon_sign"], p["tithi"]["paksha"]
    cb = chandra_bala(moon, ms["sign_index"], paksha)
    out = {"moon_rashi": RASHIS[moon], "chandra_bala": cb}
    if "next" in ms:
        out["chandra_bala_later"] = {**chandra_bala(moon, ms["next"]["sign_index"], paksha), "from": ms["changes"],
                                     "transit_rashi": ms["next"]["rashi"]}
    hs = [cb["house"]] + ([out["chandra_bala_later"]["house"]] if "chandra_bala_later" in out else [])
    out["chandrashtama"] = {"today": 8 in hs, **({"ends": ms["changes"]} if hs[0] == 8 and len(hs) > 1 else {}),
                            **({"starts": ms["changes"]} if hs[0] != 8 and 8 in hs else {})}
    if nak is not None:
        nk = p["nakshatra"]
        out["janma_nakshatra"] = NAKSHATRAS[nak]
        out["tara_bala"] = tara_of(nak, nk["index"])
        if "next" in nk:
            out["tara_bala_later"] = {**tara_of(nak, nk["next"]["index"]), "from": nk["ends"]}
    return out


def day_report(d: date, city: dict | None = None, moon: int | None = None, nak: int | None = None) -> dict:
    from .engage import transits_on  # local import: engage imports deep, not this module
    p = day_panchang(d, city)
    t = transits_on(d)
    out = {**p, "people": people(p), "ingress": t["ingress"], "stations": t["stations"]}
    if moon is not None:
        out["personal"] = personal(p, moon, nak)
    return _strip(out)


# ------------------------------------------------------------------ API
router = APIRouter(prefix="/engage")


@router.get("/day")
def day_ep(d: str = Query(alias="date"), place_id: int | None = None, moon: int | None = Query(None, ge=0, le=11),
           nak: int | None = Query(None, ge=0, le=26)):
    try:
        day = date.fromisoformat(d)
    except ValueError:
        raise HTTPException(422, "date must be YYYY-MM-DD")
    if not (date(1950, 1, 1) <= day <= date(2100, 12, 31)):
        raise HTTPException(422, "date out of range")
    city = None
    if place_id is not None:
        pl = geo.by_id(place_id)
        if not pl:
            raise HTTPException(422, "unknown place_id")
        city = {"name": pl["name"], "lat": pl["lat"], "lon": pl["lon"], "tz": pl["tz"]}
    return day_report(day, city, moon, nak)
