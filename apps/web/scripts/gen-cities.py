"""Generate apps/web/public/cities.json for the CityCombobox (PRD 01 §3.5.2).

Source: geonamescache (same dataset + geonameid ids as services/astro/app/geo.py, so ids == engine place_id).
Output: compact JSON array of [id, label, searchKey, lat, lon] (coords to 3 dp, shown in the combobox and the
compute log), ordered by rank:
  8 popular Indian cities first, then all India (pop >= 15k) by population, then world cities (pop >= 300k).
searchKey = space-separated lowercase ASCII names (official + short ASCII alternates + known renames).
Run: python3 scripts/gen-cities.py
"""
from __future__ import annotations

import gzip
import json
import os
import re
import unicodedata

import geonamescache

# GeoNames admin1 codes for India (geonamescache ships no admin1 names outside the US).
IN_STATES = {
    "01": "Andaman and Nicobar", "02": "Andhra Pradesh", "03": "Assam", "05": "Chandigarh",
    "07": "Delhi", "09": "Gujarat", "10": "Haryana", "11": "Himachal Pradesh", "12": "Jammu and Kashmir",
    "13": "Kerala", "14": "Lakshadweep", "16": "Maharashtra", "17": "Manipur", "18": "Meghalaya",
    "19": "Karnataka", "20": "Nagaland", "21": "Odisha", "22": "Puducherry", "23": "Punjab",
    "24": "Rajasthan", "25": "Tamil Nadu", "26": "Tripura", "28": "West Bengal", "29": "Sikkim",
    "30": "Arunachal Pradesh", "31": "Mizoram", "33": "Goa", "34": "Bihar", "35": "Madhya Pradesh",
    "36": "Uttar Pradesh", "37": "Chhattisgarh", "38": "Jharkhand", "39": "Uttarakhand",
    "40": "Telangana", "41": "Ladakh", "52": "Dadra and Nagar Haveli and Daman and Diu",
}
POPULAR = ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad"]
# Renames people still type (old <-> new). Added to searchKey of the matching Indian city.
ALIASES = {
    "Bengaluru": ["bangalore", "bengalooru", "blr"], "Mumbai": ["bombay"], "Kolkata": ["calcutta"],
    "Chennai": ["madras"], "Gurugram": ["gurgaon"], "Delhi": ["new delhi", "dilli"],
    "Pune": ["poona"], "Thiruvananthapuram": ["trivandrum"], "Kochi": ["cochin", "ernakulam"],
    "Mysuru": ["mysore"], "Vadodara": ["baroda"], "Puducherry": ["pondicherry", "pondy"],
    "Prayagraj": ["allahabad"], "Varanasi": ["benares", "banaras", "kashi"], "Kozhikode": ["calicut"],
    "Mangaluru": ["mangalore"], "Belagavi": ["belgaum"], "Hubballi": ["hubli"], "Kalaburagi": ["gulbarga"],
    "Shivamogga": ["shimoga"], "Tiruchirappalli": ["trichy", "tiruchi"], "Panjim": ["panaji"],
    "Visakhapatnam": ["vizag", "vishakhapatnam"], "Kanpur": ["cawnpore"], "Odisha": ["orissa"],
    "Thane": ["thana"], "Navi Mumbai": ["new bombay"], "Vasai-Virar": ["vasai", "virar"],
}
WORLD_MIN_POP = 300_000


def fold(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    return "".join(ch for ch in s if not unicodedata.combining(ch))


def key(s: str) -> str:
    return re.sub(r"[^a-z0-9 ]+", " ", fold(s).lower()).strip()


def main() -> None:
    gc = geonamescache.GeonamesCache()
    countries = {code: c["name"] for code, c in gc.get_countries().items()}
    cities = list(gc.get_cities().values())
    india = sorted((c for c in cities if c["countrycode"] == "IN"), key=lambda c: -c["population"])
    world = sorted((c for c in cities if c["countrycode"] != "IN" and c["population"] >= WORLD_MIN_POP),
                   key=lambda c: -c["population"])

    def row(c: dict) -> list:
        name = fold(c["name"])
        if c["countrycode"] == "IN":
            region = IN_STATES.get(c.get("admin1code", ""), "India")
            label = f"{name}, {region}" if region != name else f"{name}, India"
        else:
            label = f"{name}, {countries.get(c['countrycode'], c['countrycode'])}"
        names: list[str] = [key(c["name"])]
        alts = [key(a) for a in c.get("alternatenames", []) if a.isascii()]
        # keep short, distinct ASCII alternates (spellings people actually type); more for India
        cap = 4 if c["countrycode"] == "IN" else 2
        for a in alts:
            if a and a not in names and len(a) <= 18 and " " not in a.strip() or a in ("new delhi", "new bombay"):
                if a and a not in names:
                    names.append(a)
            if len(names) > cap:
                break
        for a in ALIASES.get(name, []):
            if a not in names:
                names.append(a)
        return [c["geonameid"], label, " ".join(names), round(float(c["latitude"]), 3), round(float(c["longitude"]), 3)]

    pop_ids = []
    for p in POPULAR:
        match = next(c for c in india if fold(c["name"]) == p)
        pop_ids.append(match["geonameid"])
    by_id = {c["geonameid"]: c for c in india}
    ordered = [by_id[i] for i in pop_ids] + [c for c in india if c["geonameid"] not in pop_ids] + world
    out = [row(c) for c in ordered]
    path = os.path.join(os.path.dirname(__file__), "..", "public", "cities.json")
    data = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    with open(path, "w", encoding="utf-8") as f:
        f.write(data)
    print(f"{len(out)} cities ({len(india)} India, {len(world)} world) · {len(data)/1024:.0f} KB raw · "
          f"{len(gzip.compress(data.encode()))/1024:.0f} KB gzip")


if __name__ == "__main__":
    main()
