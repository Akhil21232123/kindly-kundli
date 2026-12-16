"""Chart engine. The ONLY place astronomy happens. The LLM never computes astrology.

Uses Swiss Ephemeris (pyswisseph) with the built-in Moshier ephemeris, so no data
files are needed. Sidereal zodiac with Lahiri ayanamsa for Vedic values; tropical
sun sign is also returned because that is the sign Gen Z knows from Instagram.

LICENSE NOTE: pyswisseph / Swiss Ephemeris is AGPL or commercial. Running it in a
closed-source paid web service needs the commercial license or publishing source.
Everything ephemeris-specific lives in this file so it can be swapped.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

import swisseph as swe

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
         "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
          "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"]
NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
              "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
              "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha",
              "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana",
              "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"]
PLANETS = {"Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS, "Mercury": swe.MERCURY,
           "Jupiter": swe.JUPITER, "Venus": swe.VENUS, "Saturn": swe.SATURN,
           "Rahu": swe.MEAN_NODE}

NAK_SPAN = 360.0 / 27.0
FLAGS = swe.FLG_MOSEPH | swe.FLG_SPEED

swe.set_sid_mode(swe.SIDM_LAHIRI)


@dataclass
class BirthInput:
    birth_date: date
    birth_time: time | None  # None = unknown
    lat: float
    lon: float
    tz: str  # IANA, e.g. Asia/Kolkata (handles historical +6:30 war time etc.)


@dataclass
class Placement:
    planet: str
    sidereal_lon: float
    sign: str
    rashi: str
    sign_index: int
    house: int | None  # whole-sign house from lagna; None without birth time
    retrograde: bool


def _to_utc_jd(local_dt: datetime) -> float:
    utc = local_dt.astimezone(ZoneInfo("UTC"))
    hour = utc.hour + utc.minute / 60 + utc.second / 3600
    return swe.julday(utc.year, utc.month, utc.day, hour, swe.GREG_CAL)


def utc_offset_hours(b: BirthInput) -> float:
    t = b.birth_time or time(12, 0)
    dt = datetime.combine(b.birth_date, t, tzinfo=ZoneInfo(b.tz))
    return dt.utcoffset().total_seconds() / 3600


def _lahiri() -> None:
    """Swiss Ephemeris keeps its sidereal mode per THREAD, and FastAPI runs sync endpoints in a thread pool, so the
    import-time set_sid_mode above only covers the main thread. Set it before every sidereal calculation."""
    swe.set_sid_mode(swe.SIDM_LAHIRI)


def _sidereal(jd: float, body: int) -> tuple[float, float]:
    _lahiri()
    pos, _ = swe.calc_ut(jd, body, FLAGS | swe.FLG_SIDEREAL)
    return pos[0] % 360.0, pos[3]


def _tropical(jd: float, body: int) -> float:
    pos, _ = swe.calc_ut(jd, body, FLAGS)
    return pos[0] % 360.0


def nakshatra_of(lon: float) -> tuple[int, int]:
    """0-based nakshatra index and 1-based pada (1..4)."""
    idx = int(lon // NAK_SPAN)
    pada = int((lon % NAK_SPAN) // (NAK_SPAN / 4)) + 1
    return idx, pada


def compute_chart(b: BirthInput) -> dict:
    time_known = b.birth_time is not None
    t = b.birth_time or time(12, 0)
    local = datetime.combine(b.birth_date, t, tzinfo=ZoneInfo(b.tz))
    jd = _to_utc_jd(local)

    lagna_idx = None
    lagna_lon = None
    if time_known:
        _lahiri()
        _, ascmc = swe.houses_ex(jd, b.lat, b.lon, b"W", swe.FLG_SIDEREAL)
        lagna_lon = ascmc[0] % 360.0
        lagna_idx = int(lagna_lon // 30)

    placements: list[Placement] = []
    for name, body in PLANETS.items():
        lon, speed = _sidereal(jd, body)
        lon = round(lon, 4) % 360.0  # sign/house from the SAME rounded value v2 re-reads (no 29.99996 -> 30 split)
        si = int(lon // 30)
        house = ((si - lagna_idx) % 12) + 1 if lagna_idx is not None else None
        placements.append(Placement(name, lon, SIGNS[si], RASHIS[si], si, house,
                                    speed < 0 and name not in ("Sun", "Moon")))
    ketu_lon = round((placements[-1].sidereal_lon + 180) % 360, 4)
    ki = int(ketu_lon // 30)
    placements.append(Placement("Ketu", round(ketu_lon, 4), SIGNS[ki], RASHIS[ki], ki,
                                ((ki - lagna_idx) % 12) + 1 if lagna_idx is not None else None, False))
    by = {p.planet: p for p in placements}

    moon = by["Moon"]
    nak_idx, pada = nakshatra_of(moon.sidereal_lon)

    # Unknown birth time: Moon moves ~13 deg/day, so it can change nakshatra or sign
    # during the day. Check the day's extremes and report uncertainty honestly.
    moon_uncertain = {"nakshatra": False, "rashi": False}
    if not time_known:
        lo = _sidereal(_to_utc_jd(datetime.combine(b.birth_date, time(0, 0), tzinfo=ZoneInfo(b.tz))), swe.MOON)[0]
        hi = _sidereal(_to_utc_jd(datetime.combine(b.birth_date, time(23, 59), tzinfo=ZoneInfo(b.tz))), swe.MOON)[0]
        moon_uncertain["nakshatra"] = nakshatra_of(lo)[0] != nakshatra_of(hi)[0]
        moon_uncertain["rashi"] = int(lo // 30) != int(hi // 30)

    sun_trop = _tropical(jd, swe.SUN)

    mars = by["Mars"]
    mars_from_moon = ((mars.sign_index - moon.sign_index) % 12) + 1
    dosha_houses = {1, 2, 4, 7, 8, 12}
    mangal = {
        "from_lagna": (mars.house in dosha_houses) if mars.house else None,
        "from_moon": mars_from_moon in dosha_houses,
    }
    mangal["flag"] = bool(mangal["from_lagna"]) if time_known else mangal["from_moon"]

    return {
        "time_known": time_known,
        "utc_offset_hours": utc_offset_hours(b),
        "ayanamsa": (_lahiri(), round(swe.get_ayanamsa_ut(jd), 4))[1],
        "sun_sign_western": SIGNS[int(sun_trop // 30)],
        "sun_sign_vedic": by["Sun"].sign,
        "moon": {
            "rashi": moon.rashi, "sign": moon.sign, "sign_index": moon.sign_index,
            "nakshatra": NAKSHATRAS[nak_idx], "nakshatra_index": nak_idx, "pada": pada,
            "uncertain": moon_uncertain,
            "yoni": _yoni_gana(nak_idx)[0], "gana": _yoni_gana(nak_idx)[1],
        },
        "lagna": ({"sign": SIGNS[lagna_idx], "rashi": RASHIS[lagna_idx], "sign_index": lagna_idx,
                   "lon": round(lagna_lon, 4)} if time_known else None),
        "planets": [asdict(p) for p in placements],
        "mangal_dosh": mangal,
        "sky": {**sky_positions(jd), "lst": round((swe.sidtime(jd) * 15 + b.lon) % 360, 3), "lat": round(b.lat, 1)},
    }


def sky_positions(jd: float) -> dict:
    """Apparent equatorial RA/Dec (degrees) of the visible grahas at `jd`, for drawing the real sky.
    Display only: nothing astrological reads this."""
    bodies = {}
    for name, body in PLANETS.items():
        if name == "Rahu":
            continue
        pos, _ = swe.calc_ut(jd, body, swe.FLG_MOSEPH | swe.FLG_EQUATORIAL)
        bodies[name] = [round(pos[0] % 360.0, 3), round(pos[1], 3)]
    return {"jd": round(jd, 6), "bodies": bodies}


def _yoni_gana(nak_idx: int) -> tuple[str, str]:
    from .match import GANA_BY_NAK, GANA_NAMES, YONI_BY_NAK, YONI_NAMES  # local import: match imports engine
    return YONI_NAMES[YONI_BY_NAK[nak_idx]], GANA_NAMES[GANA_BY_NAK[nak_idx]]


def current_transits(at: datetime | None = None) -> dict:
    """Sidereal sign of each planet right now + retrogrades. Used for daily forecast / Kalesh."""
    at = at or datetime.now(ZoneInfo("Asia/Kolkata"))
    jd = _to_utc_jd(at)
    out = {}
    for name, body in PLANETS.items():
        lon, speed = _sidereal(jd, body)
        out[name] = {"sign": SIGNS[int(lon // 30)], "sign_index": int(lon // 30),
                     "retrograde": speed < 0 and name not in ("Sun", "Moon", "Rahu")}
    return out
