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
from .deep import ASPECTS, bindu_strength, pratyantardashas
from .engine import PLANETS, RASHIS, _sidereal, _to_utc_jd
from .year_areas import AREAS_VERSION, life_areas, travel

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


def moon_lon(d: date, hour: int) -> float:
    return _sidereal(_to_utc_jd(datetime.combine(d, time(hour, 0), tzinfo=IST)), PLANETS["Moon"])[0]


# Good days of a month (Muhurta: Chandra bala + Tara bala). Transit Chandra in the 1st, 3rd, 6th, 7th, 10th or 11th from
# the natal Chandra (Muhurta Chintamani), and the day's nakshatra counted from the birth nakshatra a supportive tara
# (Sampat 2, Kshema 4, Sadhaka 6, Mitra 8, Parama Mitra 9). Checked at 06:00 and 18:00 IST, both must hold.
CHANDRA_BALA = {11: 3, 10: 3, 3: 2, 6: 2, 1: 1, 7: 1}
GOOD_TARA = {2: 2, 6: 2, 9: 2, 4: 1, 8: 1}
TARA = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Naidhana", "Mitra", "Parama Mitra"]


def good_day(moon_sign: int, nak: int, lons: tuple[float, float]) -> int:
    """0 when the day fails Chandra bala or Tara bala at either check, else a rank (higher = better)."""
    rank = 99
    for lon in lons:
        h = house_from(moon_sign, int(lon // 30))
        t = ((int(lon // (360 / 27)) - nak) % 27) % 9 + 1
        if h not in CHANDRA_BALA or t not in GOOD_TARA:
            return 0
        rank = min(rank, CHANDRA_BALA[h] + GOOD_TARA[t])
    return rank


def positions(d: date) -> dict[str, tuple[float, float]]:
    """Sidereal longitude and daily speed of the grahas at 06:00 IST on `d` (Ketu = Rahu + 180)."""
    jd = _to_utc_jd(datetime.combine(d, time(6, 0), tzinfo=IST))
    out = {n: _sidereal(jd, b) for n, b in PLANETS.items() if n != "Moon"}
    r = out["Rahu"]
    out["Ketu"] = ((r[0] + 180.0) % 360.0, r[1])
    return out


# Ashtakavarga weighting (engine v5): with the natal BAV, a transit's effect = half the house rule (+-1, 0 under vedha)
# plus the bindu strength of the transited sign for that graha, k = (bindus - par)/par in [-1, 1] (par = 4 of 8).
# Classical basis (BPHS / Phaladeepika ch. 23): a graha in a good house but a sign with < 4 bindus gives little; a
# graha in a bad house but a sign rich in bindus is softened. Rahu/Ketu have no BAV: their house rule stands alone.
AV_HOUSE_SHARE = 0.5
# mean bindu strength per graha over the 12 signs (BAV totals / 12 vs par 4), so scores stay centred
AV_MEAN = {g: (t / 12 - 4) / 4 for g, t in {"Sun": 48, "Mars": 39, "Mercury": 54, "Jupiter": 56, "Venus": 52, "Saturn": 39}.items()}


def gochar(moon_sign: int, pos: dict[str, tuple[float, float]], av: dict | None = None) -> dict:
    """House from the Moon, good/bad, vedha and a weighted score in [-1, 1] for one moment. With `av` (the natal
    ashtakavarga block) each of the 7 grahas also gets its bindus in the transited sign and an AV-weighted effect."""
    signs = {g: int(pos[g][0] // 30) for g in GRAHAS}
    houses = {g: house_from(moon_sign, signs[g]) for g in GRAHAS}
    rows, total, wsum = {}, 0.0, 0.0
    for g in GRAHAS:
        h = houses[g]
        good = h in GOOD[g]
        blocker = None
        if good and h in VEDHA[g]:
            vh = VEDHA[g][h]
            blocker = next((o for o in GRAHAS if o != g and o not in ("Rahu", "Ketu") and houses[o] == vh and frozenset({g, o}) not in NO_VEDHA  # classical vedha: the seven grahas only
                            and frozenset({g, o}) != frozenset({"Rahu", "Ketu"})), None)
        effect = 0 if blocker else (1 if good else -1)
        rows[g] = {"house": h, "rashi": RASHIS[signs[g]], "sign_index": signs[g], "good": good,
                   "vedha_by": blocker, "effect": effect, "retrograde": pos[g][1] < 0 and g not in ("Sun", "Rahu", "Ketu")}
        bav = (av or {}).get("bav", {}).get(g)
        if bav:
            b = bav[signs[g]]
            k = bindu_strength(b, av["par"])
            eff = AV_HOUSE_SHARE * effect + k
            rows[g].update({"bindus": b, "bindu_strength": round(k, 3), "av_effect": round(eff, 3)})
            total += WEIGHT[g] * (eff - (AV_HOUSE_SHARE * BASE[g] + AV_MEAN[g]))
        else:
            total += WEIGHT[g] * (effect - BASE[g])
        wsum += WEIGHT[g]
    return {"grahas": rows, "score": round(total / wsum, 3), "weighting": "ashtakavarga" if av else "house"}


def shani_phase(moon_sign: int, saturn_sign: int) -> str | None:
    h = house_from(moon_sign, saturn_sign)
    return {12: "sade_sati_rising", 1: "sade_sati_peak", 2: "sade_sati_setting", 4: "kantaka_shani", 8: "ashtama_shani"}.get(h)


# Band cut-offs are quantiles measured over every Moon sign x month of 2015–2039 (heavy = bottom 10%,
# testing = next 20%, mixed = 30%, good = 25%, strong = top 15%), so the words mean the same thing every year.
MONTH_CUTS = (-0.512, -0.333, -0.083, 0.167)
YEAR_CUTS = (-0.357, -0.256, -0.104, 0.066)
# Same quantiles for the Ashtakavarga-weighted score, measured over 600 sampled birth charts x 2015-2039
# (scripts: services/astro/scripts/calibrate_av.py). Engine v5.
MONTH_CUTS_AV = (-0.393, -0.225, -0.036, 0.163)
YEAR_CUTS_AV = (-0.291, -0.179, -0.053, 0.084)


def band(score: float, cuts: tuple[float, float, float, float] = MONTH_CUTS) -> str:
    return "heavy" if score < cuts[0] else "testing" if score < cuts[1] else "mixed" if score < cuts[2] else "good" if score < cuts[3] else "strong"


def year_ahead(chart: dict, year: int) -> dict:
    moon_sign = chart["moon"]["sign_index"]
    start, end = date(year, 1, 1), date(year, 12, 31)

    # day-by-day scan for ingresses and retrograde stations (~3,300 ephemeris calls, a few tens of ms)
    ingresses, stations = [], []
    retro_open: dict[str, str] = {}
    nak = chart["moon"].get("nakshatra_index")
    days: dict[int, list[tuple[int, str]]] = {m: [] for m in range(1, 13)}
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
        if nak is not None:
            r = good_day(moon_sign, nak, (moon_lon(d, 6), moon_lon(d, 18)))
            if r:
                days[d.month].append((r, d.isoformat()))
        prev = pos
        d += timedelta(days=1)
    stations += [{"graha": g, "start": s0, "end": None} for g, s0 in retro_open.items()]
    stations.sort(key=lambda x: x["start"])

    av = chart.get("ashtakavarga")
    mcuts, ycuts = (MONTH_CUTS_AV, YEAR_CUTS_AV) if av else (MONTH_CUTS, YEAR_CUTS)
    lagna = (chart.get("lagna") or {}).get("sign_index") if chart.get("time_known") else None
    months = []
    for m in range(1, 13):
        mid = date(year, m, 15)
        pos = positions(mid)
        g = gochar(moon_sign, pos, av)
        sat_sign = g["grahas"]["Saturn"]["sign_index"]
        row = {"month": m, "date": mid.isoformat(), **g, "band": band(g["score"], mcuts),
               "shani": shani_phase(moon_sign, sat_sign)}
        if lagna is not None:
            row["lagna"] = lagna_transit(lagna, g["grahas"])
        if nak is not None:  # up to four best days, in date order
            row["good_days"] = sorted(x[1] for x in sorted(days[m], key=lambda x: (-x[0], x[1]))[:4])
        months.append(row)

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

    # running maha / antar / pratyantar at each mid-month (owner-only detail: it pins the birth Moon)
    if dasha.get("birth_utc"):
        birth = datetime.fromisoformat(dasha["birth_utc"])
        mahas = mahadashas(dasha["moon_lon"], birth, cycles=2)
        for mo in months:
            at = datetime.combine(date.fromisoformat(mo["date"]), time(0, 0), tzinfo=ZoneInfo("UTC"))
            mo["dasha"] = running_dasha(mahas, at)

    scores = [mo["score"] for mo in months]
    best = max(range(12), key=lambda i: (scores[i], -i))
    worst = min(range(12), key=lambda i: (scores[i], i))
    shani = [mo["shani"] for mo in months]
    # where the slow grahas sit for most of the year (house from the Moon)
    def dominant(gr: str) -> dict:
        hs = [mo["grahas"][gr]["house"] for mo in months]
        h = max(set(hs), key=hs.count)
        out = {"house": h, "months": hs.count(h), "good": h in GOOD[gr]}
        row = next(mo["grahas"][gr] for mo in months if mo["grahas"][gr]["house"] == h)
        if "bindus" in row:
            out.update({"bindus": row["bindus"], "rashi": row["rashi"]})
        return out

    return {
        "year": year, "zodiac": "sidereal-lahiri", "reference": "chandra_lagna",
        "moon": {"rashi": chart["moon"]["rashi"], "sign_index": moon_sign, "nakshatra": chart["moon"]["nakshatra"]},
        "approximate_dasha": bool(dasha.get("approximate")),
        "months": months,
        "best_month": best + 1, "toughest_month": worst + 1,
        "year_score": round(sum(scores) / 12, 3), "year_band": band(sum(scores) / 12, ycuts),
        "weighting": "ashtakavarga" if av else "house",
        "dominant": {g: dominant(g) for g in SLOW},
        "lagna": lagna_year(lagna, months) if lagna is not None else None,
        "sade_sati": {"any": any(s and s.startswith("sade_sati") for s in shani),
                      "phases": sorted({s for s in shani if s}), "by_month": shani},
        "ingresses": ingresses, "retrogrades": stations, "dasha": periods,
        # engine v6 (additive): life areas and the travel verdict (year_areas.py); good days per month above
        "areas_version": AREAS_VERSION, "areas": life_areas(chart, months), "travel": travel(chart, months),
        "good_days_rule": "Chandra bala (transit Chandra 1st, 3rd, 6th, 7th, 10th or 11th from the natal Chandra) and "
                          "Tara bala (Sampat, Kshema, Sadhaka, Mitra or Parama Mitra from the birth nakshatra)",
        "approximate_nakshatra": bool((chart["moon"].get("uncertain") or {}).get("nakshatra")),
    }


def running_dasha(mahas: list[dict], at: datetime) -> dict | None:
    for m in mahas:
        if m["start"] <= at < m["end"]:
            for a in antardashas(m["lord"], m["start"]):
                if a["start"] <= at < a["end"]:
                    for p in pratyantardashas(m["lord"], a["lord"], a["start"]):
                        if p["start"] <= at < p["end"]:
                            return {"maha": m["lord"], "antar": a["lord"], "pratyantar": p["lord"],
                                    "pratyantar_start": p["start"].date().isoformat(), "pratyantar_end": p["end"].date().isoformat()}
    return None


def _touches(g: str, from_sign: int, target: int) -> bool:
    """A transiting graha 'activates' a sign it occupies or aspects (graha drishti)."""
    return from_sign == target or house_from(from_sign, target) in ASPECTS[g]


def lagna_transit(lagna: int, grahas: dict) -> dict:
    """Houses from the LAGNA (birth time known) for the slow grahas, and the double transit: houses that Guru AND
    Shani both occupy or aspect this month (K.N. Rao's double-transit rule: an area 'opens' when both touch it)."""
    ju, sa = grahas["Jupiter"]["sign_index"], grahas["Saturn"]["sign_index"]
    double = [h for h in range(1, 13) if _touches("Jupiter", ju, (lagna + h - 1) % 12) and _touches("Saturn", sa, (lagna + h - 1) % 12)]
    return {"houses": {g: house_from(lagna, grahas[g]["sign_index"]) for g in ("Jupiter", "Saturn", "Rahu", "Ketu")},
            "double_transit": double}


def lagna_year(lagna: int, months: list[dict]) -> dict:
    """Year summary from the lagna: which houses get the Guru+Shani double transit and for how many months."""
    count: dict[int, list[int]] = {}
    for mo in months:
        for h in mo["lagna"]["double_transit"]:
            count.setdefault(h, []).append(mo["month"])
    ranked = sorted(count.items(), key=lambda x: (-len(x[1]), x[0]))
    return {"double_transit": [{"house": h, "months": ms} for h, ms in ranked],
            "rule": "Guru and Shani both occupy or aspect the house from the lagna (double transit)"}
