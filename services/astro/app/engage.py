"""Engagement endpoints (daily forecast, Kalesh Quest). Pure computation, no state.

Transits for a given calendar date are taken at 06:00 IST (roughly sunrise in India),
so the same date always gives the same positions: the forecast and quest are
deterministic per (rashi, date).
"""
from __future__ import annotations

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query

from .deep import panchang
from .engine import NAKSHATRAS, PLANETS, RASHIS, SIGNS, _sidereal, _to_utc_jd, nakshatra_of

IST = ZoneInfo("Asia/Kolkata")


def _raw(d: date) -> dict[str, tuple[float, float]]:
    jd = _to_utc_jd(datetime.combine(d, time(6, 0), tzinfo=IST))
    return {name: _sidereal(jd, body) for name, body in PLANETS.items()}


def transits_on(d: date) -> dict:
    """Sidereal positions at 06:00 IST on `d` + (engine v5, additive) degree/nakshatra/pada for every graha, the
    panchang of that moment, Rahu Kaal for New Delhi, and the sign changes / retro stations since the previous day."""
    raw, prev = _raw(d), _raw(d - timedelta(days=1))
    planets = {}
    for name, (lon, speed) in raw.items():
        si = int(lon // 30)
        ni, pada = nakshatra_of(lon)
        planets[name] = {"sign": SIGNS[si], "rashi": RASHIS[si], "sign_index": si,
                         # mean node is always retrograde, so it is not flagged
                         "retrograde": speed < 0 and name not in ("Sun", "Moon", "Rahu"),
                         "degree": round(lon % 30, 2), "nakshatra": NAKSHATRAS[ni], "pada": pada}
    rahu = raw["Rahu"][0]
    klon = (rahu + 180.0) % 360.0
    ki = int(klon // 30)
    kn, kp = nakshatra_of(klon)
    planets["Ketu"] = {"sign": SIGNS[ki], "rashi": RASHIS[ki], "sign_index": ki, "retrograde": False,
                       "degree": round(klon % 30, 2), "nakshatra": NAKSHATRAS[kn], "pada": kp}
    ingress, stations = [], []
    for name in ("Sun", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu"):
        s0, s1 = int(prev[name][0] // 30), int(raw[name][0] // 30)
        if s0 != s1:
            ingress.append({"graha": name, "from": RASHIS[s0], "to": RASHIS[s1], "sign_index": s1})
            if name == "Rahu":
                ingress.append({"graha": "Ketu", "from": RASHIS[(s0 + 6) % 12], "to": RASHIS[(s1 + 6) % 12], "sign_index": (s1 + 6) % 12})
        if name in ("Mars", "Mercury", "Jupiter", "Venus", "Saturn") and (prev[name][1] < 0) != (raw[name][1] < 0):
            stations.append({"graha": name, "turns": "retrograde" if raw[name][1] < 0 else "direct"})
    return {"date": d.isoformat(), "at": "06:00 Asia/Kolkata", "zodiac": "sidereal-lahiri", "nodes": "mean",
            "planets": planets, "panchang": panchang(d), "ingress": ingress, "stations": stations}


def make_router(auth) -> APIRouter:
    r = APIRouter(prefix="/engage", dependencies=[Depends(auth)])

    @r.get("/transits")
    def transits(d: str = Query(alias="date")):
        try:
            day = date.fromisoformat(d)
        except ValueError:
            raise HTTPException(422, "date must be YYYY-MM-DD")
        if not (date(1950, 1, 1) <= day <= date(2100, 12, 31)):
            raise HTTPException(422, "date out of range")
        return transits_on(day)

    return r
