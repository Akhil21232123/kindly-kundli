"""Astro service API. Stateless, pure computation. Called only by the Next.js server
(protected by a shared secret), never by the browser directly."""
from __future__ import annotations

import os
from datetime import date, time
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field

from . import geo
from .engine import BirthInput, compute_chart, current_transits
from .match import band, guna_milan
from .chart2 import compute_chart_v2
from .synastry import compatibility_v2
from . import extra
from . import numerology

app = FastAPI(title="Kindly Kundli Astro", version="1.0.0")


@app.on_event("startup")
def _warm() -> None:
    # Build the ~34k-city search index and touch the ephemeris at boot, not on the first user request (was ~6s).
    geo.search("delhi")
    from datetime import datetime as _dt
    from zoneinfo import ZoneInfo as _Z
    current_transits(_dt.now(_Z("Asia/Kolkata")))
SECRET = os.environ.get("ASTRO_SERVICE_SECRET", "")
if not SECRET and not os.environ.get("RAILWAY_ENVIRONMENT"):
    SECRET = "dev-secret"  # local dev only
# The service is stateless pure maths (no database, no personal data stored). If no secret is configured in
# production it runs OPEN but rate-limited per client IP; set ASTRO_SERVICE_SECRET on both Railway and Vercel to lock it.
_hits: dict[str, list[float]] = {}


def _rate_ok(ip: str, limit: int = 1500, window: float = 60.0) -> bool:
    import time as _t
    now = _t.monotonic()
    q = [t for t in _hits.get(ip, []) if now - t < window]
    q.append(now)
    _hits[ip] = q
    if len(_hits) > 50_000:
        _hits.clear()
    return len(q) <= limit


def auth(request: Request, x_service_secret: str = Header(default="")):
    if SECRET:
        if x_service_secret != SECRET:
            raise HTTPException(401, "bad service secret")
        return
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "?")).split(",")[0].strip()
    if not _rate_ok(ip):
        raise HTTPException(429, "slow down")


class Person(BaseModel):
    birth_date: date
    birth_time: time | None = None
    place_id: int | None = None
    lat: float | None = Field(None, ge=-90, le=90)
    lon: float | None = Field(None, ge=-180, le=180)
    tz: str | None = None


class MatchReq(BaseModel):
    a: Person
    b: Person
    symmetric: bool = True  # False => a is groom, b is bride (Parents mode)


def _to_input(p: Person) -> BirthInput:
    if p.place_id is not None:
        place = geo.by_id(p.place_id)
        if not place:
            raise HTTPException(422, "unknown place_id")
        lat, lon, tz = place["lat"], place["lon"], place["tz"]
    elif p.lat is not None and p.lon is not None and p.tz:
        lat, lon, tz = p.lat, p.lon, p.tz
    else:
        raise HTTPException(422, "give place_id or lat/lon/tz")
    if not (date(1900, 1, 1) <= p.birth_date <= date.today()):
        raise HTTPException(422, "birth_date out of range")
    return BirthInput(p.birth_date, p.birth_time, lat, lon, tz)


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/places", dependencies=[Depends(auth)])
def places(q: str):
    return geo.search(q)


class NumerologyReq(BaseModel):
    domain: Literal["life", "love", "business"]
    full_name: str = Field(min_length=1, max_length=80)
    birth_date: date
    year: int = Field(ge=1900, le=2200)
    partner_name: str | None = Field(None, max_length=80)
    partner_date: date | None = None
    business_name: str | None = Field(None, max_length=80)


@app.post("/numerology", dependencies=[Depends(auth)])
def numerology_route(r: NumerologyReq):
    return numerology.reading(r.domain, r.full_name, r.birth_date, r.year, r.partner_name, r.partner_date, r.business_name)


@app.get("/place/{place_id}", dependencies=[Depends(auth)])
def place(place_id: int):
    """One place with its coordinates and IANA time zone (the birth form shows the zone it will use)."""
    p = geo.by_id(place_id)
    if not p:
        raise HTTPException(404, "unknown place_id")
    return {"id": p["id"], "name": p.get("name"), "country": p.get("country"), "lat": p["lat"], "lon": p["lon"], "tz": p["tz"]}


@app.post("/chart", dependencies=[Depends(auth)])
def chart(p: Person):
    return compute_chart(_to_input(p))


@app.post("/match", dependencies=[Depends(auth)])
def match(req: MatchReq):
    ca, cb = compute_chart(_to_input(req.a)), compute_chart(_to_input(req.b))
    return {"a": ca, "b": cb, "guna_milan": _guna(ca, cb, req.symmetric)}


def _guna(ca: dict, cb: dict, symmetric: bool) -> dict:
    moon_lon = lambda c: next(x["sidereal_lon"] for x in c["planets"] if x["planet"] == "Moon")
    gm = guna_milan(
        {"rashi": ca["moon"]["sign_index"], "nak": ca["moon"]["nakshatra_index"], "lon": moon_lon(ca)},
        {"rashi": cb["moon"]["sign_index"], "nak": cb["moon"]["nakshatra_index"], "lon": moon_lon(cb)},
        symmetric=symmetric,
    )
    gm["band"] = band(gm["total"])
    gm["score_100"] = round(gm["total"] / 36 * 100)
    gm["mangal"] = {"a": ca["mangal_dosh"]["flag"], "b": cb["mangal_dosh"]["flag"]}
    gm["uncertain"] = ca["moon"]["uncertain"]["nakshatra"] or cb["moon"]["uncertain"]["nakshatra"]
    return gm


# ---------- Engine v2 (docs/engine-v2.md) ----------
def _v2(p: Person) -> dict:
    return compute_chart_v2(_to_input(p), on_date=date.today())


@app.post("/v2/chart", dependencies=[Depends(auth)])
def chart_v2(p: Person):
    return _v2(p)


@app.post("/v2/match", dependencies=[Depends(auth)])
def match_v2(req: MatchReq):
    ca, cb = _v2(req.a), _v2(req.b)
    gm = _guna(ca, cb, req.symmetric)
    comp = compatibility_v2(ca, cb, date.today(), symmetric=req.symmetric, gm=gm)
    return {"a": ca, "b": cb, "guna_milan": gm,
            "compatibility": {k: comp[k] for k in ("findings", "summary", "dosha_cancellations", "dasha_overlap",
                                                   "manglik", "overlays")}}


class YearReq(BaseModel):
    person: Person
    year: int = Field(ge=1950, le=2100)


@app.post("/v2/year", dependencies=[Depends(auth)])
def year_v2(req: YearReq):
    """Year ahead from the natal Moon: gochar with vedha, Sade Sati / Dhaiya, ingresses, retrogrades, dashas."""
    c = _v2(req.person)
    return {"chart": c, "year": year_ahead(c, req.year)}


class AskReq(BaseModel):
    person: Person
    topic: str
    start: str | None = Field(None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")  # first month of the window, default: ask.start_month(today)
    months: int = Field(12, ge=6, le=24)


class DecideReq(BaseModel):
    person: Person
    start: str | None = Field(None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    months: int = Field(24, ge=12, le=24)


def _start(s: str | None) -> date:
    from datetime import datetime as _dt
    from zoneinfo import ZoneInfo as _Z
    if s:
        return date(int(s[:4]), int(s[5:7]), 1)
    return start_month(_dt.now(_Z("Asia/Kolkata")).date())


@app.post("/v2/ask", dependencies=[Depends(auth)])
def ask_v2(req: AskReq):
    """Ask one question: one topic over the next months (engine v7, app/ask.py)."""
    if req.topic not in TOPICS:
        raise HTTPException(422, "unknown topic")
    return ask(_v2(req.person), req.topic, _start(req.start), req.months)


@app.post("/v2/decide", dependencies=[Depends(auth)])
def decide_v2(req: DecideReq):
    """Big Decisions: every life-choice topic over 12-24 months, best months for big moves, remedies (app/ask.py)."""
    return decide(_v2(req.person), _start(req.start), req.months)


@app.get("/transits", dependencies=[Depends(auth)])
def transits():
    return current_transits()

from .engage import make_router as _engage_router  # noqa: E402
from .year import year_ahead  # noqa: E402
from .ask import TOPICS, ask, decide, start_month  # noqa: E402
app.include_router(_engage_router(auth))


app.include_router(extra.router, dependencies=[Depends(auth)])

from .daily import router as _daily_router  # noqa: E402
app.include_router(_daily_router, dependencies=[Depends(auth)])
