"""Year ahead ("Your 2027"): classical Gochara phala counted from the natal Moon (Chandra lagna), with vedha,
Sade Sati / Dhaiya, sign ingresses and retrograde stations of the slow grahas, and the Vimshottari periods that run
during the year. Pure computation from the sidereal (Lahiri) positions; deterministic per (chart, year).

Sources for the rules: Phaladeepika ch. 26 (gochara good houses and vedha points), standard Sade Sati definition
(Shani in the 12th, 1st, 2nd from the Moon) and Kantaka/Ardhashtama Shani (4th, 8th from the Moon).
"""
from __future__ import annotations

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from .chart2 import antardashas, house_from, mahadashas
from .engine import PLANETS, RASHIS, _sidereal, _to_utc_jd

IST = ZoneInfo("Asia/Kolkata")

# Houses from the Moon in which a transiting graha gives good results (Phaladeepika 26).
GOOD = {
    "Sun": {3, 6, 10, 11}, "Mars": {3, 6, 11}, "Mercury": {2, 4, 6, 8, 10, 11},
    "Jupiter": {2, 5, 7, 9, 11}, "Venus": {1, 2, 3, 4, 5, 8, 9, 11, 12},
    "Saturn": {3, 6, 11}, "Rahu": {3, 6, 11}, "Ketu": {3, 6, 11},
}
# Vedha: good house -> obstructing house. A graha in the obstructing house cancels the good result.
VEDHA = {
    "Sun": {3: 9, 6: 12, 10: 4, 11: 5},
    "Mars": {3: 12, 6: 9, 11: 5}, "Saturn": {3: 12, 6: 9, 11: 5}, "Rahu": {3: 12, 6: 9, 11: 5}, "Ketu": {3: 12, 6: 9, 11: 5},
    "Mercury": {2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12},
    "Jupiter": {2: 12, 5: 4, 7: 3, 9: 10, 11: 8},
    "Venus": {1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3},
}
# Pairs that never obstruct each other (father-son pairs).
NO_VEDHA = {frozenset({"Sun", "Saturn"}), frozenset({"Moon", "Mercury"})}
# Monthly weight: slow grahas set the tone of a month, fast ones colour it.
WEIGHT = {"Saturn": 3.0, "Jupiter": 3.0, "Rahu": 2.0, "Ketu": 1.5, "Mars": 1.5, "Sun": 1.0, "Venus": 1.0, "Mercury": 1.0}
# What a graha gives on average over all 12 houses (good houses are the minority, so raw totals lean negative).
BASE = {g: (2 * len(GOOD[g]) - 12) / 12 for g in GOOD}
GRAHAS = ["Sun", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
SLOW = ["Saturn", "Jupiter", "Rahu", "Ketu"]


def positions(d: date) -> dict[str, tuple[float, float]]:
    """Sidereal longitude and daily speed of the grahas at 06:00 IST on `d` (Ketu = Rahu + 180)."""
    jd = _to_utc_jd(datetime.combine(d, time(6, 0), tzinfo=IST))
    out = {n: _sidereal(jd, b) for n, b in PLANETS.items() if n != "Moon"}
    r = out["Rahu"]
    out["Ketu"] = ((r[0] + 180.0) % 360.0, r[1])
    return out


def gochar(moon_sign: int, pos: dict[str, tuple[float, float]]) -> dict:
    """House from the Moon, good/bad, vedha and a weighted score in [-1, 1] for one moment."""
    signs = {g: int(pos[g][0] // 30) for g in GRAHAS}
    houses = {g: house_from(moon_sign, signs[g]) for g in GRAHAS}
    rows, total, wsum = {}, 0.0, 0.0
    for g in GRAHAS:
        h = houses[g]
        good = h in GOOD[g]
        blocker = None
        if good and h in VEDHA[g]:
            vh = VEDHA[g][h]
            blocker = next((o for o in GRAHAS if o != g and houses[o] == vh and frozenset({g, o}) not in NO_VEDHA
                            and frozenset({g, o}) != frozenset({"Rahu", "Ketu"})), None)
        effect = 0 if blocker else (1 if good else -1)
        rows[g] = {"house": h, "rashi": RASHIS[signs[g]], "sign_index": signs[g], "good": good,
                   "vedha_by": blocker, "effect": effect, "retrograde": pos[g][1] < 0 and g not in ("Sun", "Rahu", "Ketu")}
        total += WEIGHT[g] * (effect - BASE[g])
        wsum += WEIGHT[g]
    return {"grahas": rows, "score": round(total / wsum, 3)}


def shani_phase(moon_sign: int, saturn_sign: int) -> str | None:
    h = house_from(moon_sign, saturn_sign)
    return {12: "sade_sati_rising", 1: "sade_sati_peak", 2: "sade_sati_setting", 4: "kantaka_shani", 8: "ashtama_shani"}.get(h)


# Band cut-offs are quantiles measured over every Moon sign x month of 2015–2039 (heavy = bottom 10%,
# testing = next 20%, mixed = 30%, good = 25%, strong = top 15%), so the words mean the same thing every year.
MONTH_CUTS = (-0.512, -0.333, -0.083, 0.167)
YEAR_CUTS = (-0.357, -0.256, -0.104, 0.066)


def band(score: float, cuts: tuple[float, float, float, float] = MONTH_CUTS) -> str:
    return "heavy" if score < cuts[0] else "testing" if score < cuts[1] else "mixed" if score < cuts[2] else "good" if score < cuts[3] else "strong"


def year_ahead(chart: dict, year: int) -> dict:
    moon_sign = chart["moon"]["sign_index"]
    start, end = date(year, 1, 1), date(year, 12, 31)

    # day-by-day scan for ingresses and retrograde stations (~3,300 ephemeris calls, a few tens of ms)
    ingresses, stations = [], []
    retro_open: dict[str, str] = {}
    prev = positions(start - timedelta(days=1))
    for g in ("Saturn", "Jupiter", "Mercury", "Venus", "Mars"):
        if prev[g][1] < 0:
            retro_open[g] = start.isoformat()
    d = start
    while d <= end:
        pos = positions(d)
        for g in ("Saturn", "Jupiter", "Rahu", "Ketu", "Mars"):
            s0, s1 = int(prev[g][0] // 30), int(pos[g][0] // 30)
            if s0 != s1:
                ingresses.append({"graha": g, "date": d.isoformat(), "from": RASHIS[s0], "to": RASHIS[s1],
                                  "house_from_moon": house_from(moon_sign, s1)})
        for g in ("Saturn", "Jupiter", "Mercury", "Venus", "Mars"):
            r0, r1 = prev[g][1] < 0, pos[g][1] < 0
            if r1 and not r0:
                retro_open[g] = d.isoformat()
            elif r0 and not r1 and g in retro_open:
                stations.append({"graha": g, "start": retro_open.pop(g), "end": d.isoformat()})
        prev = pos
        d += timedelta(days=1)
    stations += [{"graha": g, "start": s0, "end": None} for g, s0 in retro_open.items()]
    stations.sort(key=lambda x: x["start"])

    months = []
    for m in range(1, 13):
        mid = date(year, m, 15)
        pos = positions(mid)
        g = gochar(moon_sign, pos)
        sat_sign = g["grahas"]["Saturn"]["sign_index"]
        months.append({"month": m, "date": mid.isoformat(), **g, "band": band(g["score"]),
                       "shani": shani_phase(moon_sign, sat_sign)})

    # Vimshottari periods overlapping the year
    dasha = chart.get("dasha") or {}
    periods = []
    if dasha.get("birth_utc"):
        birth = datetime.fromisoformat(dasha["birth_utc"])
        y0 = datetime(year, 1, 1, tzinfo=ZoneInfo("UTC"))
        y1 = datetime(year + 1, 1, 1, tzinfo=ZoneInfo("UTC"))
        for maha in mahadashas(dasha["moon_lon"], birth, cycles=2):
            if maha["end"] <= y0 or maha["start"] >= y1:
                continue
            for a in antardashas(maha["lord"], maha["start"]):
                if a["end"] > y0 and a["start"] < y1:
                    periods.append({"maha": maha["lord"], "antar": a["lord"],
                                    "start": a["start"].date().isoformat(), "end": a["end"].date().isoformat()})

    scores = [mo["score"] for mo in months]
    best = max(range(12), key=lambda i: (scores[i], -i))
    worst = min(range(12), key=lambda i: (scores[i], i))
    shani = [mo["shani"] for mo in months]
    # where the slow grahas sit for most of the year (house from the Moon)
    def dominant(gr: str) -> dict:
        hs = [mo["grahas"][gr]["house"] for mo in months]
        h = max(set(hs), key=hs.count)
        return {"house": h, "months": hs.count(h), "good": h in GOOD[gr]}

    return {
        "year": year, "zodiac": "sidereal-lahiri", "reference": "chandra_lagna",
        "moon": {"rashi": chart["moon"]["rashi"], "sign_index": moon_sign, "nakshatra": chart["moon"]["nakshatra"]},
        "approximate_dasha": bool(dasha.get("approximate")),
        "months": months,
        "best_month": best + 1, "toughest_month": worst + 1,
        "year_score": round(sum(scores) / 12, 3), "year_band": band(sum(scores) / 12, YEAR_CUTS),
        "dominant": {g: dominant(g) for g in SLOW},
        "sade_sati": {"any": any(s and s.startswith("sade_sati") for s in shani),
                      "phases": sorted({s for s in shani if s}), "by_month": shani},
        "ingresses": ingresses, "retrogrades": stations, "dasha": periods,
    }
