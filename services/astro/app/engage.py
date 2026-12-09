"""Engagement endpoints (daily forecast, Kalesh Quest). Pure computation, no state.

Transits for a given calendar date are taken at 06:00 IST (roughly sunrise in India),
so the same date always gives the same positions: the forecast and quest are
deterministic per (rashi, date).
"""
from __future__ import annotations

from datetime import date, datetime, time
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query

from .engine import NAKSHATRAS, PLANETS, RASHIS, SIGNS, _sidereal, _to_utc_jd, nakshatra_of

IST = ZoneInfo("Asia/Kolkata")


def transits_on(d: date) -> dict:
    jd = _to_utc_jd(datetime.combine(d, time(6, 0), tzinfo=IST))
    planets = {}
    for name, body in PLANETS.items():
        lon, speed = _sidereal(jd, body)
        si = int(lon // 30)
        planets[name] = {"sign": SIGNS[si], "rashi": RASHIS[si], "sign_index": si,
                         # mean node is always retrograde, so it is not flagged
                         "retrograde": speed < 0 and name not in ("Sun", "Moon", "Rahu")}
        if name == "Moon":
            planets[name]["nakshatra"] = NAKSHATRAS[nakshatra_of(lon)[0]]
    rahu = planets["Rahu"]["sign_index"]
    ki = (rahu + 6) % 12
    planets["Ketu"] = {"sign": SIGNS[ki], "rashi": RASHIS[ki], "sign_index": ki, "retrograde": False}
    return {"date": d.isoformat(), "at": "06:00 Asia/Kolkata", "zodiac": "sidereal-lahiri", "planets": planets}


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
