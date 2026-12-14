"""Generate apps/web/public/city-geo.json: coordinates + IANA timezone for every id in public/cities.json.

Same source as gen-cities.py / services/astro/app/geo.py (geonamescache, geonameid ids == engine place_id), so the
check form's compute log prints the exact coordinates the engine uses. Kept separate from cities.json so the city
combobox's first fetch stays small; the check form loads this file lazily.
Output: {"tz": [zone, ...], "c": {"<id>": [lat, lon, tzIndex], ...}}   lat/lon rounded to 4 dp.
Run after gen-cities.py: python3 scripts/gen-city-geo.py
"""
import json
import os

import geonamescache

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, "..", "public")


def main() -> None:
    ids = [row[0] for row in json.load(open(os.path.join(PUB, "cities.json")))]
    by_id = {c["geonameid"]: c for c in geonamescache.GeonamesCache().get_cities().values()}
    tz: list[str] = []
    out: dict[str, list] = {}
    for i in ids:
        c = by_id.get(i)
        if not c:
            continue
        if c["timezone"] not in tz:
            tz.append(c["timezone"])
        out[str(i)] = [round(c["latitude"], 4), round(c["longitude"], 4), tz.index(c["timezone"])]
    with open(os.path.join(PUB, "city-geo.json"), "w") as f:
        json.dump({"tz": tz, "c": out}, f, separators=(",", ":"))
    print(f"{len(out)}/{len(ids)} cities, {len(tz)} zones")


if __name__ == "__main__":
    main()
