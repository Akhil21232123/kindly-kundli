"""Ask one question and the Big Decisions report (engine v7, additive). Pure and deterministic per (chart, window).

Both read a rolling window of months (12 for a question, 24 for the report) starting at a given month, with the same
classical layers as the life areas of "Your 2027" (year_areas.py), so every label and month has the same meaning:

 1. Natal promise: the topic's house lords (dignity and placement), benefics / malefics in the houses, the houses'
    Sarvashtakavarga, the karaka's dignity and the yogas that belong to the topic (BPHS bhava rules).
 2. Gochar from Chandra month by month (Phaladeepika 26) with vedha and Ashtakavarga bindus; Guru's drishti on the
    topic's main house; the karaka's own Gochar.
 3. Vimshottari dasha: the running Maha / Antar / Pratyantar lords and how each is tied to the topic's houses (owns,
    occupies, is the karaka), with every Antardasha change inside the window.
 4. Double transit (K.N. Rao), birth time only: months when Guru and Shani both touch one of the topic's houses from
    the lagna.
 Plus, by topic: Navamsa (D9) dignity of Shukra, Guru and the 7th lord for love and marriage; Dashamsha (D10) dignity
 of the 10th lord, Surya, Shani and Budh for career and business (birth time only); a job-vs-business tilt from
 classical signals (6th / 10th / Shani for service; 7th / 3rd / Budh / Rahu / Mangal for enterprise); the foreign-travel
 verdict (year_areas.travel) for travel and studies; Sade Sati / Dhaiya months.
Big Decisions adds the best months for big moves (the Ashtakavarga-weighted monthly Gochar score), and simple
classical remedies (mantra, charity, colour) for the grahas the window leans on. No gemstones.

Labels are tendencies relative to the topic (calibrated quantiles, see TOPIC_CUTS), never probabilities or outcomes.
"""
from __future__ import annotations

from datetime import date, datetime
from zoneinfo import ZoneInfo

from .chart2 import DEBIL, EXALT, OWN, SIGN_LORD, antardashas, mahadashas, navamsa_sign
from .deep import house_from
from .engine import RASHIS
from .year import MONTH_CUTS, MONTH_CUTS_AV, band, gochar, lagna_transit, positions, running_dasha, shani_phase
from .year_areas import AREAS, CUTS, HARD_MAX, PEAK_MIN, PROMISE_W, _dig, _group, _links, _month, _natal, lord_of, natal_house, promise, travel

ASK_VERSION = 1
UTC = ZoneInfo("UTC")
_AREA = {a["key"]: a for a in AREAS}

# Two topics that are not life areas of the year: marriage (7th, with the 2nd of family and the 11th of wishes
# fulfilled; Shukra and Guru as karakas, BPHS / Phaladeepika on marriage timing) and a business idea (7th of trade and
# partners, 10th of work, 11th of gains, 3rd of initiative; Budh the karaka of trade).
MARRIAGE = {"key": "marriage", "title": "Marriage timing", "houses": {7: 1.0, 2: 0.6, 11: 0.6}, "main": (7,),
            "karakas": ("Venus", "Jupiter"), "yogas": {"Malavya"}}
BUSINESS = {"key": "business", "title": "Business idea", "houses": {7: 1.0, 10: 0.8, 11: 0.8, 3: 0.6}, "main": (7, 10),
            "karakas": ("Mercury",), "yogas": {"Dhana", "Raja", "Bhadra", "Yogakaraka"}}

TOPICS: dict[str, dict] = {
    "career": {"title": "Career & work", "area": _AREA["career"], "d10": True, "tilt": True},
    "study": {"title": "Studies & exams", "area": _AREA["study"], "travel": True},
    "love": {"title": "Love & relationships", "area": _AREA["love"], "navamsa": True},
    "marriage": {"title": "Marriage timing", "area": MARRIAGE, "navamsa": True},
    "money": {"title": "Money habits", "area": _AREA["money"]},
    "business": {"title": "Business idea", "area": BUSINESS, "d10": True, "tilt": True},
    "travel": {"title": "Travel & abroad", "area": _AREA["travel"], "travel": True},
    "family": {"title": "Family", "area": _AREA["home"]},
    "self": {"title": "Self", "area": _AREA["self"]},
}
TOPIC_KEYS = list(TOPICS)

# Area cut-offs: the life areas reuse year_areas.CUTS (same scoring over twelve months). Marriage and business were
# measured the same way (scripts/calibrate_ask.py: 400 charts x 2020-2034, half without birth time; 15/45/85 % totals,
# 20/80 % month pushes).
TOPIC_CUTS = {
    "career": CUTS["career"], "study": CUTS["study"], "love": CUTS["love"], "money": CUTS["money"],
    "travel": CUTS["travel"], "family": CUTS["home"], "self": CUTS["self"],
    "marriage": {"total": (-1.01, 0.3, 1.87), "hard": -1.32, "peak": 1.87},
    "business": {"total": (-0.59, 0.85, 2.67), "hard": -1.03, "peak": 2.4},
}


def start_month(today: date) -> date:
    """The window starts this month until the 15th (its mid-month is still ahead), else next month."""
    if today.day <= 15:
        return date(today.year, today.month, 1)
    return date(today.year + (today.month == 12), today.month % 12 + 1, 1)


def window(chart: dict, start: date, n: int) -> list[dict]:
    """n mid-month rows from `start`, built like year_ahead's months: Gochar from Chandra (Ashtakavarga-weighted),
    band, Shani phase, lagna double transit (birth time known) and the running dasha. `month` is the 1-based index."""
    moon = chart["moon"]["sign_index"]
    av = chart.get("ashtakavarga")
    lagna = (chart.get("lagna") or {}).get("sign_index") if chart.get("time_known") else None
    d = chart.get("dasha") or {}
    mahas = mahadashas(d["moon_lon"], datetime.fromisoformat(d["birth_utc"]), cycles=2) if d.get("birth_utc") else None
    rows, y, m = [], start.year, start.month
    for i in range(n):
        mid = date(y, m, 15)
        g = gochar(moon, positions(mid), av)
        row = {"month": i + 1, "ym": f"{y:04d}-{m:02d}", "date": mid.isoformat(), **g,
               "band": band(g["score"], MONTH_CUTS_AV if av else MONTH_CUTS),
               "shani": shani_phase(moon, g["grahas"]["Saturn"]["sign_index"])}
        if lagna is not None:
            row["lagna"] = lagna_transit(lagna, g["grahas"])
        if mahas:
            row["dasha"] = running_dasha(mahas, datetime(y, m, 15, tzinfo=UTC))
        rows.append(row)
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return rows


def _label(total: float, slow: bool, cuts: tuple[float, float, float]) -> str:
    if not slow:
        return "quiet"
    out = "demanding" if total < cuts[0] else "mixed" if total < cuts[1] else "good" if total < cuts[2] else "strong"
    if total > 0 and out == "demanding":
        return "mixed"
    if total < 0 and out in ("good", "strong"):
        return "mixed"
    return out


def _pick(push: list[float], cut: float, high: bool, k: int) -> list[int]:
    idx = sorted(range(len(push)), key=lambda i: (-push[i] if high else push[i], i))
    return sorted(i for i in idx[:k] if (push[i] >= cut if high else push[i] <= cut))


def _sign_dignity(g: str, s: int) -> str | None:
    """Dignity of a graha by sign alone (used for the vargas: D9, D10)."""
    if g in EXALT and EXALT[g][0] == s:
        return "exalted"
    if g in DEBIL and DEBIL[g][0] == s:
        return "debilitated"
    if s in OWN.get(g, set()):
        return "own"
    return None


def dasamsa_sign(lon: float) -> int:
    """D10 (Dashamsha, BPHS 6): ten parts of 3 deg; odd rashis (Mesha, Mithuna...) count from the same rashi, even
    rashis from the 9th from it."""
    s, part = int((lon % 360) // 30), int(((lon % 360) % 30) // 3)
    return (s + part) % 12 if s % 2 == 0 else (s + 8 + part) % 12


def _lons(chart: dict) -> dict[str, float]:
    return {p["planet"]: p["sidereal_lon"] for p in chart.get("planets", [])}


def navamsa(chart: dict, n: dict) -> dict:
    """D9 facts for relationships: Shukra (karaka of love), Guru (karaka of the spouse and of blessings) and the 7th
    lord (from the lagna, or Chandra without birth time): their D9 rashi and dignity there, and vargottama."""
    lons = _lons(chart)
    varg = set((chart.get("navamsa") or {}).get("vargottama", []))
    lord7 = lord_of(n, 7)
    rows = []
    for role, g in (("karaka of love", "Venus"), ("karaka of blessings", "Jupiter"), ("7th lord", lord7)):
        if any(r["graha"] == g for r in rows):
            next(r for r in rows if r["graha"] == g)["role"] += f" and {role}"
            continue
        s = navamsa_sign(lons[g])
        rows.append({"graha": g, "role": role, "rashi": RASHIS[s], "dignity": _sign_dignity(g, s), "vargottama": g in varg})
    return {"grahas": rows, "reference": n["ref_name"],
            "rule": "Navamsa (D9) shows the strength behind marriage and partnership: a graha exalted or in its own "
                    "rashi in D9, or vargottama (same rashi in D1 and D9), gives steadier results"}


def dasamsa(chart: dict, n: dict) -> dict | None:
    """D10 facts for work (birth time only: the 10th lord needs the lagna): the 10th lord, Surya (authority), Shani
    (service and discipline) and Budh (trade, skill), their D10 rashi and dignity there."""
    if n["lagna"] is None:
        return None
    lons = _lons(chart)
    lord10 = lord_of(n, 10)
    rows = []
    for role, g in (("10th lord", lord10), ("karaka of authority", "Sun"), ("karaka of service", "Saturn"), ("karaka of trade", "Mercury")):
        if any(r["graha"] == g for r in rows):
            next(r for r in rows if r["graha"] == g)["role"] += f" and {role}"
            continue
        s = dasamsa_sign(lons[g])
        rows.append({"graha": g, "role": role, "rashi": RASHIS[s], "dignity": _sign_dignity(g, s)})
    return {"grahas": rows, "rule": "Dashamsha (D10, BPHS 6) is the career chart: a graha exalted or in its own rashi "
                                    "there works well for career, a debilitated one needs more effort"}


def work_tilt(n: dict) -> dict:
    """Job (service) or business (enterprise): classical signals counted from the reference (lagna or Chandra).
    Service: the 6th (daily work, service) lord strong or in a kendra/trikona; the 10th and 6th lords linked; Shani
    (karaka of service) strong or in the 6th / 10th. Enterprise: the 7th (trade, partners) lord strong or in a kendra;
    the 10th and 7th lords linked; Budh (karaka of trade) strong; Rahu in the 3rd, 7th, 10th or 11th; the 3rd
    (initiative) lord strong; Mangal in the 3rd, 10th or 11th; a Dhana yoga. A tilt needs a lead of two signals."""
    strong = lambda g: _dig(n, g) >= 0.3  # noqa: E731  own, exalted, moolatrikona, great friend, friend
    h = lambda g: natal_house(n, g)  # noqa: E731
    l3, l6, l7, l10 = lord_of(n, 3), lord_of(n, 6), lord_of(n, 7), lord_of(n, 10)
    job, biz = [], []
    if strong(l6) or h(l6) in (1, 4, 5, 9, 10):
        job.append({"signal": "lord6", "graha": l6, "house": h(l6), "dignity": n["digs"].get(l6)})
    if h(l10) == 6 or h(l6) == 10:
        job.append({"signal": "lords_10_6", "graha": l10 if h(l10) == 6 else l6})
    if strong("Saturn"):
        job.append({"signal": "shani_strong", "graha": "Saturn", "dignity": n["digs"].get("Saturn")})
    if h("Saturn") in (6, 10):
        job.append({"signal": "shani_house", "graha": "Saturn", "house": h("Saturn")})
    if strong(l7) or h(l7) in (1, 4, 7, 10):
        biz.append({"signal": "lord7", "graha": l7, "house": h(l7), "dignity": n["digs"].get(l7)})
    if h(l10) == 7 or h(l7) == 10:
        biz.append({"signal": "lords_10_7", "graha": l10 if h(l10) == 7 else l7})
    if strong("Mercury"):
        biz.append({"signal": "budh_strong", "graha": "Mercury", "dignity": n["digs"].get("Mercury")})
    if h("Rahu") in (3, 7, 10, 11):
        biz.append({"signal": "rahu_house", "graha": "Rahu", "house": h("Rahu")})
    if strong(l3) or h(l3) in (1, 10, 11):
        biz.append({"signal": "lord3", "graha": l3, "house": h(l3), "dignity": n["digs"].get(l3)})
    if h("Mars") in (3, 10, 11):
        biz.append({"signal": "mangal_house", "graha": "Mars", "house": h("Mars")})
    if any(y.get("name") == "Dhana" for y in n["yogas"]):
        biz.append({"signal": "dhana_yoga", "graha": None})
    lead = len(biz) - len(job)
    return {"tilt": "business" if lead >= 2 else "job" if lead <= -2 else "both", "job": job, "business": biz,
            "reference": n["ref_name"]}


def _dasha(area: dict, n: dict, months: list[dict]) -> dict | None:
    if not months or not months[0].get("dasha"):
        return None
    d0 = months[0]["dasha"]
    now = [{"level": lv, "graha": d0[lv], "links": _links(area, n, d0[lv]), "dignity": n["digs"].get(d0[lv], "neutral")}
           for lv in ("maha", "antar", "pratyantar")]
    changes, prev = [], (d0["maha"], d0["antar"])
    for mo in months[1:]:
        d = mo.get("dasha")
        if d and (d["maha"], d["antar"]) != prev:
            prev = (d["maha"], d["antar"])
            changes.append({"ym": mo["ym"], "maha": d["maha"], "antar": d["antar"], "links": _links(area, n, d["antar"]),
                            "dignity": n["digs"].get(d["antar"], "neutral")})
    linked = [mo["ym"] for mo in months if mo.get("dasha") and _links(area, n, mo["dasha"]["pratyantar"])]
    return {"now": now, "antar_changes": changes, "pratyantar_linked": linked}


def _ym(months: list[dict], idx: list[int]) -> list[str]:
    return [months[i - 1]["ym"] for i in idx]


def _hook(ev: list[dict], months: int) -> dict | None:
    """One true line for the free view: the heaviest slow-graha transit, double transit or dasha tie of the topic,
    without which months (the paid part)."""
    for e in ev:
        if e["kind"] in ("gochar", "inward", "drishti") and e["graha"] in ("Jupiter", "Saturn", "Rahu", "Ketu"):
            return {"kind": e["kind"], "graha": e["graha"], "house": e["house"], "from": e["from"],
                    "count": len(e["months"]), "of": months, "effect": e["effect"]}
        if e["kind"] == "double":
            return {"kind": "double", "house": e["house"], "from": "lagna", "count": len(e["months"]), "of": months}
        if e["kind"] == "dasha" and e["level"] in ("maha", "antar"):
            return {"kind": "dasha", "graha": e["graha"], "level": e["level"], "links": e["links"], "of": months}
    return None


def topic_reading(key: str, chart: dict, months: list[dict], n: dict | None = None) -> dict:
    """One topic over the window: label, peak / hard months (as YYYY-MM), evidence, natal promise, dasha ties,
    double transit, Shani phase months, yogas and the topic's extra layers (D9, D10, tilt, travel)."""
    t = TOPICS[key]
    area = t["area"]
    n = n or _natal(chart)
    per = [_month(area, mo, n) for mo in months]
    push = [sum(x[1] for x in items) for items in per]
    slow = any(x[3] for items in per for x in items)
    pr, natal_ev = promise(area, n)
    total = sum(push) / len(push) + PROMISE_W * pr
    cuts = TOPIC_CUTS[key]
    k = 3 if len(months) <= 12 else 5
    ev = [e for e in _group(per, area["key"]) if e["weight"] >= 0.3 or e["kind"] in ("double", "dasha")][:8]
    for e in ev:
        e["months"] = _ym(months, e["months"])
        if "vedha_months" in e:
            e["vedha_months"] = _ym(months, e["vedha_months"])
    dt: dict[int, list[str]] = {}
    for mo in months:
        for h in (mo.get("lagna") or {}).get("double_transit", []):
            if h in area["houses"]:
                dt.setdefault(h, []).append(mo["ym"])
    shani: dict[str, list[str]] = {}
    for mo in months:
        if mo["shani"]:
            shani.setdefault(mo["shani"], []).append(mo["ym"])
    out = {
        "key": key, "title": t["title"], "houses": sorted(area["houses"]), "main": list(area["main"]),
        "karakas": list(area.get("natal_karaka", area["karakas"])), "reference": n["ref_name"],
        "strength": _label(total, slow, cuts["total"]), "score": round(total, 3), "promise": round(pr, 3),
        "promise_word": "strong" if pr >= 0.55 else "steady" if pr >= -0.1 else "needs effort",
        "peak": _ym(months, [i + 1 for i in _pick(push, max(cuts["peak"], PEAK_MIN), True, k)]),
        "hard": _ym(months, [i + 1 for i in _pick(push, min(cuts["hard"], HARD_MAX), False, k)]),
        "monthly": [round(x, 2) for x in push], "evidence": ev, "natal": natal_ev[:6],
        "dasha": _dasha(area, n, months),
        "double_transit": [{"house": h, "months": ms} for h, ms in sorted(dt.items(), key=lambda x: (-len(x[1]), x[0]))],
        "shani_phase": [{"phase": p, "months": ms} for p, ms in shani.items()],
        "yogas": [{"name": y["name"], "planets": y.get("planets") or ([y["planet"]] if y.get("planet") else []),
                   "rule": y.get("rule")} for y in {y["name"]: y for y in n["yogas"] if y.get("name") in area["yogas"]}.values()],
        "hook": _hook(ev, len(months)),
    }
    if t.get("navamsa"):
        out["navamsa"] = navamsa(chart, n)
    if t.get("d10"):
        out["d10"] = dasamsa(chart, n)
    if t.get("tilt"):
        out["tilt"] = work_tilt(n)
    if t.get("travel"):
        tr = travel(chart, months)
        out["travel"] = {"verdict": tr["verdict"], "abroad": _ym(months, tr["abroad_months"]), "long": _ym(months, tr["long_months"]),
                         "short": _ym(months, tr["short_months"]), "promise_strong": tr["promise_strong"],
                         "promise": tr["promise"], "lord12": tr["lord12"], "lord9": tr["lord9"],
                         "approximate": tr["approximate"], "rule": tr["rule"]}
    return out


def _base(chart: dict, months: list[dict]) -> dict:
    return {"version": ASK_VERSION, "zodiac": "sidereal-lahiri", "start": months[0]["ym"], "months": len(months),
            "window": [mo["ym"] for mo in months], "time_known": bool(chart.get("time_known")),
            "moon": {"rashi": chart["moon"]["rashi"], "nakshatra": chart["moon"]["nakshatra"]},
            "lagna": (chart.get("lagna") or {}).get("rashi") if chart.get("time_known") else None,
            "approximate_dasha": bool((chart.get("dasha") or {}).get("approximate"))}


def ask(chart: dict, topic: str, start: date, n: int = 12) -> dict:
    """One topic over the next `n` months (default 12)."""
    months = window(chart, start, n)
    return {**_base(chart, months), "topic": topic, "reading": topic_reading(topic, chart, months)}


# ------------------------------------------------------------------------------------------- Big Decisions
# Simple classical upayas, by graha (weekday of the graha, its short naam mantra, a charity of its grains or things,
# its colour). No gemstones, nothing to buy from anyone, nothing fearful.
REMEDY = {
    "Sun": {"day": "Sunday", "mantra": "Om Suryaya Namah", "charity": "wheat or jaggery", "colour": "saffron",
            "habit": "offer water to the rising Surya"},
    "Moon": {"day": "Monday", "mantra": "Om Somaya Namah", "charity": "rice or milk", "colour": "white",
             "habit": "keep a calm, regular sleep time"},
    "Mars": {"day": "Tuesday", "mantra": "Om Angarakaya Namah", "charity": "red lentils (masoor dal)", "colour": "red",
             "habit": "move your body hard once a day"},
    "Mercury": {"day": "Wednesday", "mantra": "Om Budhaya Namah", "charity": "green moong dal", "colour": "green",
                "habit": "write things down and read before you sign"},
    "Jupiter": {"day": "Thursday", "mantra": "Om Gurave Namah", "charity": "chana dal or turmeric", "colour": "yellow",
                "habit": "thank and help a teacher or an elder"},
    "Venus": {"day": "Friday", "mantra": "Om Shukraya Namah", "charity": "rice or white sweets", "colour": "white or pastel",
              "habit": "keep your space clean and make something beautiful"},
    "Saturn": {"day": "Saturday", "mantra": "Om Shanaischaraya Namah", "charity": "black sesame or mustard oil",
               "colour": "dark blue", "habit": "help an elderly worker and keep your word"},
    "Rahu": {"day": "Saturday", "mantra": "Om Rahave Namah", "charity": "a blanket to someone in need", "colour": "smoky grey",
             "habit": "cut one distraction for good"},
    "Ketu": {"day": "Tuesday", "mantra": "Om Ketave Namah", "charity": "food for street dogs", "colour": "grey",
             "habit": "sit in silence for ten minutes"},
}
WEAK = {"debilitated", "enemy", "great enemy"}


def remedies(n: dict, months: list[dict], sections: dict[str, dict]) -> list[dict]:
    """Up to three grahas to strengthen, each with the classical reason: Shani during Sade Sati / Dhaiya in the
    window; the running Maha / Antardasha lord when weak by dignity or combust (dasha upaya); the karaka of the most
    demanding section. Always at least the running Antardasha lord (it sets the tone of the window)."""
    out: list[dict] = []

    def add(g: str, why: str) -> None:
        if g and g not in {r["graha"] for r in out} and len(out) < 3:
            out.append({"graha": g, "why": why, **REMEDY[g]})

    phases = {mo["shani"] for mo in months if mo["shani"]}
    if phases:
        add("Saturn", "sade_sati" if any(p.startswith("sade_sati") for p in phases) else "dhaiya")
    d0 = months[0].get("dasha") if months else None
    if d0:
        for lv in ("maha", "antar"):
            g = d0[lv]
            if n["digs"].get(g) in WEAK or n["combust"].get(g):
                add(g, f"weak_{lv}")
    worst = min(sections.values(), key=lambda s: s["score"], default=None)
    if worst and worst["strength"] in ("demanding", "mixed") and worst["karakas"]:
        add(worst["karakas"][0], f"karaka_{worst['key']}")
    if d0:
        add(d0["antar"], "antar")
    return out


def best_months(months: list[dict], sections: dict[str, dict]) -> dict:
    """Months for big moves: the Ashtakavarga-weighted Gochar score of every month (the same monthly score as Your
    2027), the top four that are good or strong, the two quietest to keep light, and which sections peak when."""
    order = sorted(range(len(months)), key=lambda i: (-months[i]["score"], i))
    best = sorted(i for i in order[:4] if months[i]["band"] in ("good", "strong"))
    low = sorted(i for i in order[::-1][:2] if months[i]["band"] in ("heavy", "testing"))
    peaks = {mo["ym"]: [k for k, s in sections.items() if mo["ym"] in s["peak"]] for mo in months}
    return {"best": [{"ym": months[i]["ym"], "band": months[i]["band"], "peaks": peaks[months[i]["ym"]]} for i in best],
            "light": [{"ym": months[i]["ym"], "band": months[i]["band"]} for i in low],
            "bands": [mo["band"] for mo in months],
            "rule": "Gochar from Chandra for all grahas, weighted by Ashtakavarga bindus and vedha (Phaladeepika 26, BPHS 66)"}


DECIDE_SECTIONS = ("career", "business", "study", "love", "marriage", "money", "travel", "family")


def decide(chart: dict, start: date, n: int = 24) -> dict:
    """Big Decisions: every life-choice topic over `n` months (default 24), the best months for big moves and remedies."""
    months = window(chart, start, n)
    nat = _natal(chart)
    sections = {k: topic_reading(k, chart, months, nat) for k in DECIDE_SECTIONS}
    return {**_base(chart, months), "sections": sections, "moves": best_months(months, sections),
            "remedies": remedies(nat, months, sections)}
