"""Offline place search: GeoNames cities (pop >= 15k, ~34k cities, 3.7k in India)
with IANA timezone per city. No external API calls, no cost, no PII leaves the server.
Historical offsets (e.g. India +6:30 in 1942-45) come from the tz database.
Small villages are not in the list: users pick the nearest town (fine for a
moon-sign app; lagna shifts ~1 deg per 4 min of longitude)."""
from __future__ import annotations

import unicodedata
from functools import lru_cache

import geonamescache

_COUNTRY_NAMES = None


def _norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    return "".join(ch for ch in s if not unicodedata.combining(ch)).lower().strip()


@lru_cache(maxsize=1)
def _index() -> list[dict]:
    gc = geonamescache.GeonamesCache()
    countries = {code: c["name"] for code, c in gc.get_countries().items()}
    rows = []
    for c in gc.get_cities().values():
        names = {_norm(c["name"])}
        for alt in c.get("alternatenames", []):
            n = _norm(alt)
            if n and n.isascii():
                names.add(n)
        rows.append({
            "id": c["geonameid"],
            "name": unicodedata.normalize("NFKD", c["name"]).encode("ascii", "ignore").decode() or c["name"],
            "country": countries.get(c["countrycode"], c["countrycode"]),
            "cc": c["countrycode"],
            "lat": c["latitude"], "lon": c["longitude"],
            "tz": c["timezone"], "pop": c["population"],
            "_names": names,
        })
    return rows


def search(q: str, limit: int = 8) -> list[dict]:
    q = _norm(q)
    if len(q) < 2:
        return []
    exact, prefix = [], []
    for r in _index():
        if q in r["_names"]:
            exact.append(r)
        elif any(n.startswith(q) for n in r["_names"]):
            prefix.append(r)
    # India first (home market), then by population
    key = lambda r: (r["cc"] != "IN", -r["pop"])
    out = sorted(exact, key=key) + sorted(prefix, key=key)
    return [{k: v for k, v in r.items() if k != "_names"} for r in out[:limit]]


def by_id(place_id: int) -> dict | None:
    for r in _index():
        if r["id"] == place_id:
            return {k: v for k, v in r.items() if k != "_names"}
    return None
