"""Astro service API. Stateless, pure computation. Called only by the Next.js server
(protected by a shared secret), never by the browser directly."""
from __future__ import annotations

import os
from datetime import date, time

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from . import geo
from .engine import BirthInput, compute_chart, current_transits
from .match import band, guna_milan

app = FastAPI(title="Kindly Kundli Astro", version="1.0.0")
SECRET = os.environ.get("ASTRO_SERVICE_SECRET", "dev-secret")


def auth(x_service_secret: str = Header(default="")):
    if x_service_secret != SECRET:
        raise HTTPException(401, "bad service secret")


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


@app.post("/chart", dependencies=[Depends(auth)])
def chart(p: Person):
    return compute_chart(_to_input(p))


@app.post("/match", dependencies=[Depends(auth)])
def match(req: MatchReq):
    ca, cb = compute_chart(_to_input(req.a)), compute_chart(_to_input(req.b))
    moon_lon = lambda c: next(x["sidereal_lon"] for x in c["planets"] if x["planet"] == "Moon")
    gm = guna_milan(
        {"rashi": ca["moon"]["sign_index"], "nak": ca["moon"]["nakshatra_index"], "lon": moon_lon(ca)},
        {"rashi": cb["moon"]["sign_index"], "nak": cb["moon"]["nakshatra_index"], "lon": moon_lon(cb)},
        symmetric=req.symmetric,
    )
    gm["band"] = band(gm["total"])
    gm["score_100"] = round(gm["total"] / 36 * 100)
    gm["mangal"] = {"a": ca["mangal_dosh"]["flag"], "b": cb["mangal_dosh"]["flag"]}
    gm["uncertain"] = ca["moon"]["uncertain"]["nakshatra"] or cb["moon"]["uncertain"]["nakshatra"]
    return {"a": ca, "b": cb, "guna_milan": gm}


@app.get("/transits", dependencies=[Depends(auth)])
def transits():
    return current_transits()
