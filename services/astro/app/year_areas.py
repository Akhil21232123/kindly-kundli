"""Life areas for the year (engine v6, additive to /v2/year): what 2027 holds for career, money habits, love, study,
travel, home, friends, confidence and inner life, read classically. Pure and deterministic per (chart, year months).

Every area is judged on four classical layers, and every number that moves its label is kept as an evidence item with
the rule behind it, so the writer can cite it and the page can show "why":

 1. Natal promise (what the birth chart allows the area to give). The houses are counted from the lagna when the birth
    time is known, else from Chandra (Chandra lagna, the classical fallback). BPHS bhava rules: a house prospers when
    its lord is strong by dignity (uchcha, moolatrikona, own, friend) and well placed (kendra 1/4/7/10 or trikona 5/9),
    and suffers when the lord is neecha, asta (combust) or sits in a dusthana (6/8/12). Benefics (Guru, Shukra, Budh)
    in the house help; malefics help only in upachaya houses (3/6/10/11). The Sarvashtakavarga of the house's sign
    (BPHS 66: 28+ bindus = a strong house), the natural karaka's dignity and the yogas tied to the area add to it.
 2. Gochar (Phaladeepika 26), counted from Chandra, month by month: every graha occupying the area's houses, good or
    testing for that graha from Chandra, cancelled by vedha, weighted by its Ashtakavarga bindus in that sign (the same
    weighting as the monthly score); Guru's drishti (5th, 7th, 9th) on the area's main house protects it; the area's
    karaka's own gochar result colours it.
 3. Dasha (Vimshottari, BPHS dasha phala): a running Mahadasha, Antardasha or Pratyantardasha lord brings up the houses
    it owns and occupies and the things it signifies (karaka). Its natal dignity sets the tone of what it brings.
 4. Double transit (birth time only; K.N. Rao): a house from the lagna that Guru and Shani both occupy or aspect in a
    month becomes active that month.

For travel and inner life the 12th house is the house of foreign lands and of moksha: the Gochar table judges worldly
comfort, so in those two areas Guru, Shani and Rahu (travel) or Guru, Shani and Ketu (inner life) in the 12th or 9th
count as activation rather than loss. Travel also gets a separate verdict (abroad / long journey / short trips) from
the classical foreign-travel combinations (see `travel`).

Labels are relative: the cut-offs are quantiles of each area's total over sampled charts and years (scripts/
calibrate_areas.py), so "Strong" means the top ~15% of years for that area. No probabilities, no outcome guarantees.
"""
from __future__ import annotations

from .chart2 import SIGN_LORD
from .deep import ASPECTS, house_from

AREAS_VERSION = 1
W = {"Saturn": 3.0, "Jupiter": 3.0, "Rahu": 2.0, "Ketu": 1.5, "Mars": 1.5, "Sun": 1.0, "Venus": 1.0, "Mercury": 1.0}
SLOW = ("Saturn", "Jupiter", "Rahu", "Ketu")
GOOD_HOUSES = {  # Phaladeepika 26 (same table as year.GOOD; repeated here for the rule text)
    "Sun": (3, 6, 10, 11), "Mars": (3, 6, 11), "Mercury": (2, 4, 6, 8, 10, 11), "Jupiter": (2, 5, 7, 9, 11),
    "Venus": (1, 2, 3, 4, 5, 8, 9, 11, 12), "Saturn": (3, 6, 11), "Rahu": (3, 6, 11), "Ketu": (3, 6, 11),
}
CHARA = {0, 3, 6, 9}  # movable rashis: Mesha, Karka, Tula, Makara
BENEFIC = {"Jupiter", "Venus", "Mercury"}
UPACHAYA = {3, 6, 10, 11}
DIG = {"exalted": 1.0, "moolatrikona": 0.9, "own": 0.8, "great friend": 0.5, "friend": 0.3, "neutral": 0.0,
       "enemy": -0.3, "great enemy": -0.5, "debilitated": -0.8}
LEVEL_W = {"maha": 0.6, "antar": 1.0, "pratyantar": 0.4}

# key, title, houses from the reference (weight), main houses (natal promise), karakas, yogas that belong to the area
AREAS: list[dict] = [
    {"key": "career", "title": "Career & work", "houses": {10: 1.0, 6: 0.6, 11: 0.6}, "main": (10,),
     "karakas": ("Sun", "Saturn"), "yogas": {"Raja", "Yogakaraka", "Viparita Raja", "Shasha"}},
    {"key": "money", "title": "Money habits & earning", "houses": {2: 1.0, 11: 1.0}, "main": (2, 11),
     "karakas": ("Jupiter",), "yogas": {"Dhana"}},
    {"key": "love", "title": "Love & relationships", "houses": {5: 1.0, 7: 1.0}, "main": (5, 7),
     "karakas": ("Venus",), "yogas": {"Malavya"}},
    {"key": "study", "title": "Study & exams", "houses": {5: 1.0, 4: 0.6, 9: 0.8}, "main": (4, 5),
     "karakas": ("Mercury", "Jupiter"), "yogas": {"Budhaditya", "Bhadra"}},
    {"key": "travel", "title": "Travel & abroad", "houses": {12: 1.0, 9: 0.8, 3: 0.6}, "main": (9, 12),
     "karakas": ("Rahu",), "yogas": set(), "inward": {"Rahu", "Jupiter", "Saturn"}},
    {"key": "home", "title": "Home & family", "houses": {4: 1.0, 2: 0.6}, "main": (4,),
     "karakas": (), "natal_karaka": ("Moon",), "yogas": set()},
    {"key": "friends", "title": "Friends & network", "houses": {11: 1.0, 3: 0.6}, "main": (11,),
     "karakas": ("Jupiter",), "yogas": set()},
    {"key": "self", "title": "Confidence & self", "houses": {1: 1.0}, "main": (1,),
     "karakas": ("Sun",), "yogas": {"Gajakesari", "Ruchaka", "Adhi"}},
    {"key": "inner", "title": "Inner life & spirituality", "houses": {12: 1.0, 9: 0.8}, "main": (9, 12),
     "karakas": ("Ketu", "Jupiter"), "yogas": {"Hamsa"}, "inward": {"Ketu", "Jupiter", "Saturn"}},
]
AREA_KEYS = [a["key"] for a in AREAS]

# Calibrated (scripts/calibrate_areas.py: 800 charts x 2020-2034, half without birth time). Per area: total cuts at the
# 15/45/85 % quantiles (demanding < c0 <= mixed < c1 <= good < c2 <= strong) and month cuts at 20/80 % (hard / peak).
# Labels are relative to the area, but never against the sign of the evidence: a net-positive year is never
# "demanding", a net-negative one never "good"; a hard month must be net negative, a peak month clearly positive.
CUTS: dict[str, dict] = {
    "career": {"total": (-1.23, 0.1, 1.77), "hard": -1.65, "peak": 1.34},
    "money": {"total": (-0.16, 1.12, 2.72), "hard": -0.6, "peak": 2.5},
    "love": {"total": (-1.2, 0.07, 1.41), "hard": -1.52, "peak": 1.52},
    "study": {"total": (-1.61, -0.28, 1.22), "hard": -1.97, "peak": 1.23},
    "travel": {"total": (-0.23, 0.76, 2.42), "hard": -0.45, "peak": 2.33},
    "home": {"total": (-1.35, -0.11, 1.1), "hard": -1.45, "peak": 0.95},
    "friends": {"total": (0.63, 1.52, 2.87), "hard": -0.11, "peak": 2.76},
    "self": {"total": (-1.09, 0.06, 0.98), "hard": -1.38, "peak": 0.72},
    "inner": {"total": (-0.41, 0.57, 2.1), "hard": -0.74, "peak": 2.05},
}
HARD_MAX, PEAK_MIN = -0.3, 0.5
PROMISE_W = 0.8

RULES = {
    "gochar": "Gochar from Chandra (Phaladeepika 26): {g} gives good results in the {good} from Chandra and tests the "
              "other houses; a graha in its vedha house cancels a good result; the sign's Ashtakavarga bindus (BPHS 66) "
              "strengthen or weaken it",
    "inward": "In this area the 12th and 9th are the houses of {what}: {g} there turns the year towards it",
    "drishti": "Guru's drishti (5th, 7th, 9th from where it stands) protects the house it looks at",
    "karaka": "{g} is the natural karaka (significator) of this area; its own Gochar from Chandra colours it",
    "dasha": "Vimshottari dasha phala (BPHS): a running period lord brings up the houses it owns and occupies and what "
             "it signifies, well or badly by its natal dignity",
    "double": "Double transit (K.N. Rao): when Guru and Shani both occupy or aspect a house from the lagna, that area "
              "becomes active",
    "lord": "BPHS bhava rule: a house prospers when its lord is strong by dignity and sits in a kendra or trikona; it "
            "struggles when the lord is neecha, asta or in the 6th, 8th or 12th",
    "occupant": "Benefics (Guru, Shukra, Budh) in a house support it; malefics help only in the 3rd, 6th, 10th or 11th",
    "sav": "Sarvashtakavarga (BPHS 66): a house whose sign has more than the average bindus gives fuller results",
    "yoga": "Yoga present in the birth chart that belongs to this area",
}


def _ord(h: int) -> str:
    return f"{h}{'st' if h == 1 else 'nd' if h == 2 else 'rd' if h == 3 else 'th'}"


def _house_list(hs) -> str:
    hs = [_ord(h) for h in sorted(hs)]
    return ", ".join(hs[:-1]) + f" and {hs[-1]}" if len(hs) > 1 else hs[0]


def _natal(chart: dict) -> dict:
    """Reference sign, sign of every graha, dignities, combustion and Neecha Bhanga from the v2 chart."""
    lagna = (chart.get("lagna") or {}).get("sign_index") if chart.get("time_known") else None
    ref = lagna if lagna is not None else chart["moon"]["sign_index"]
    pl = {p["planet"]: p for p in chart.get("planets", [])}
    signs = {g: p["sign_index"] for g, p in pl.items()}
    digs = {g: p.get("dignity", "neutral") for g, p in pl.items()}
    combust = {g: bool(p.get("combust")) for g, p in pl.items()}
    nb = {y.get("planet") for y in chart.get("yogas", []) if y.get("name") == "Neecha Bhanga" and y.get("present")}
    yogas = [y for y in chart.get("yogas", []) if y.get("present")]
    return {"lagna": lagna, "ref": ref, "ref_name": "lagna" if lagna is not None else "chandra", "signs": signs,
            "digs": digs, "combust": combust, "nb": nb, "yogas": yogas, "av": chart.get("ashtakavarga")}


def _dig(n: dict, g: str) -> float:
    d = DIG.get(n["digs"].get(g, "neutral"), 0.0)
    if n["digs"].get(g) == "debilitated" and g in n["nb"]:
        d = 0.2  # Neecha Bhanga: the weakness is cancelled, the comeback arc
    return d - (0.3 if n["combust"].get(g) else 0.0)


def lord_of(n: dict, h: int) -> str:
    return SIGN_LORD[(n["ref"] + h - 1) % 12]


def natal_house(n: dict, g: str) -> int:
    return house_from(n["ref"], n["signs"][g])


def promise(area: dict, n: dict) -> tuple[float, list[dict]]:
    """Natal promise of an area in [-1, 1] with its evidence (house lords, occupants, SAV, karaka, yogas)."""
    inward = "inward" in area
    ev, parts = [], []
    for h in area["main"]:
        lord = lord_of(n, h)
        lh = natal_house(n, lord)
        d = _dig(n, lord)
        place = 0.4 if lh in (1, 4, 5, 7, 9, 10) else 0.2 if lh in (2, 11) else 0.0 if lh == 3 else -0.4
        if inward and lh in (3, 9, 12):
            place = 0.3  # a travel / moksha house lord placed in a travel / moksha house
        if lh == h:
            place += 0.2  # lord in its own house
        s = d + place
        ev.append({"kind": "lord", "graha": lord, "house": h, "lord_in": lh, "dignity": n["digs"].get(lord, "neutral"),
                   "combust": n["combust"].get(lord, False), "neecha_bhanga": lord in n["nb"],
                   "effect": _word(s), "rule": RULES["lord"]})
        for g, sg in n["signs"].items():
            if g == "Moon" or house_from(n["ref"], sg) != h:
                continue
            if g in BENEFIC or (inward and g in ("Rahu", "Ketu", "Saturn") and h == 12):
                o = 0.3
            else:
                o = 0.2 if h in UPACHAYA else -0.2
            s += o
            ev.append({"kind": "occupant", "graha": g, "house": h, "effect": _word(o), "rule": RULES["occupant"]})
        av = n["av"]
        if av and av.get("sav"):
            b = av["sav"][(n["ref"] + h - 1) % 12]
            par = av.get("sav_par", 28.0)
            k = max(-0.5, min(0.5, (b - par) / 8))
            s += k
            if abs(k) >= 0.25:
                ev.append({"kind": "sav", "house": h, "bindus": b, "effect": _word(k), "rule": RULES["sav"]})
        parts.append(s)
    total = 0.5 * sum(parts) / len(parts)  # a house's own score spans about -2..2: halve it into -1..1
    for k in area.get("natal_karaka", area["karakas"]):
        if k in n["digs"] and k not in ("Rahu", "Ketu"):
            d = _dig(n, k)
            total += 0.25 * d
            if abs(d) >= 0.5:
                ev.append({"kind": "karaka_natal", "graha": k, "dignity": n["digs"][k], "effect": _word(d),
                           "rule": "The natural karaka's own dignity in the birth chart"})
    hits = list({y["name"]: y for y in n["yogas"] if y.get("name") in area["yogas"]}.values())  # one per yoga name
    for y in hits[:2]:
        total += 0.25
        ev.append({"kind": "yoga", "name": y["name"], "planets": y.get("planets") or ([y["planet"]] if y.get("planet") else []),
                   "effect": "supports", "rule": y.get("rule") or RULES["yoga"]})
    return max(-1.0, min(1.0, total)), ev


def _word(x: float) -> str:
    return "supports" if x > 0.12 else "tests" if x < -0.12 else "mixed"


def _links(area: dict, n: dict, lord: str) -> list[str]:
    """How a dasha lord is tied to an area: owns / occupies one of its houses (from the reference), or is its karaka."""
    out = []
    owned = [h for h in area["houses"] if lord_of(n, h) == lord]
    if owned:
        out.append("owns the " + _house_list(owned))
    if lord in n["signs"] and natal_house(n, lord) in area["houses"]:
        out.append(f"sits in the {_ord(natal_house(n, lord))}")
    if lord in area["karakas"] or lord in area.get("natal_karaka", ()):
        out.append("is the karaka")
    return out


def _month(area: dict, mo: dict, n: dict) -> list[tuple]:
    """Evidence items of one month: (key, push, activity, slow?, detail)."""
    items = []
    inward = area.get("inward", set())
    counted = set()
    for g, r in mo["grahas"].items():
        hw = area["houses"].get(r["house"])
        if not hw:
            continue
        e = r.get("av_effect", r["effect"])
        kind = "gochar"
        if g in inward and r["house"] in (9, 12):
            e, kind = max(e, 0.6), "inward"
        counted.add(g)
        det = {"rashi": r["rashi"], "bindus": r.get("bindus"), "vedha_by": r.get("vedha_by"), "good": r["good"],
               "retrograde": r.get("retrograde", False)}
        items.append(((kind, g, r["house"], "chandra"), hw * W[g] * e, hw * W[g], g in SLOW, det))
    # Guru's drishti on a main house it doesn't occupy
    ju = mo["grahas"]["Jupiter"]["house"]
    for h in area["main"]:
        if ju != h and house_from(ju, h) in ASPECTS["Jupiter"]:
            items.append((("drishti", "Jupiter", h, "chandra"), 0.75 * area["houses"][h], 0.75 * area["houses"][h], False, {}))
    for k in area["karakas"]:
        if k in counted:
            continue
        r = mo["grahas"][k]
        e = r.get("av_effect", r["effect"])
        items.append((("karaka", k, r["house"], "chandra"), 0.5 * W[k] * e, 0.5 * W[k], False,
                      {"rashi": r["rashi"], "good": r["good"], "vedha_by": r.get("vedha_by")}))
    for level in ("maha", "antar", "pratyantar"):
        lord = (mo.get("dasha") or {}).get(level)
        if not lord:
            continue
        links = _links(area, n, lord)
        if not links:
            continue
        d = max(-1.0, min(1.0, 0.25 + _dig(n, lord))) if lord in n["digs"] else 0.25
        items.append((("dasha", lord, level, n["ref_name"]), LEVEL_W[level] * d, LEVEL_W[level], level != "pratyantar",
                      {"links": links, "dignity": n["digs"].get(lord, "neutral")}))
    for h in (mo.get("lagna") or {}).get("double_transit", []):
        hw = area["houses"].get(h)
        if hw:
            items.append((("double", None, h, "lagna"), 1.5 * hw, 1.5 * hw, True, {}))
    return items


def _group(per_month: list[list[tuple]], area_key: str) -> list[dict]:
    """Merge the same evidence across months: months it holds, total push, and a readable effect word."""
    g: dict[tuple, dict] = {}
    for i, items in enumerate(per_month):
        for key, push, act, _slow, det in items:
            e = g.setdefault(key, {"key": key, "months": [], "push": 0.0, "act": 0.0, "det": det, "vedha": []})
            e["months"].append(i + 1)
            e["push"] += push
            e["act"] += act
            if det.get("vedha_by"):
                e["vedha"].append(i + 1)
    out = []
    for e in g.values():
        kind, graha, h, ref = e["key"]
        n = len(e["months"])
        mean = e["push"] / n
        item = {"kind": kind, "graha": graha, "months": e["months"], "weight": round(abs(e["push"]), 2),
                "effect": "blocked" if e["vedha"] and len(e["vedha"]) == n else _word(mean / max(1e-9, e["act"] / n))}
        if kind == "dasha":
            item.update({"level": h, "from": ref, "links": e["det"]["links"], "dignity": e["det"]["dignity"],
                         "rule": RULES["dasha"]})
        else:
            item.update({"house": h, "from": ref})
            if kind in ("gochar", "inward", "karaka"):
                item.update({"rashi": e["det"].get("rashi"), "classically_good": e["det"].get("good")})
                if e["det"].get("bindus") is not None:
                    item["bindus"] = e["det"]["bindus"]
                if e["vedha"]:
                    item["vedha_months"] = e["vedha"]
            item["rule"] = (RULES["gochar"].format(g=graha, good=_house_list(GOOD_HOUSES[graha])) if kind == "gochar"
                            else RULES["inward"].format(g=graha, what="foreign lands and long journeys" if area_key == "travel" else "letting go and inner growth")
                            if kind == "inward" else RULES["karaka"].format(g=graha) if kind == "karaka" else RULES[kind])
        out.append(item)
    out.sort(key=lambda x: (-x["weight"], x["months"][0]))
    return out


def area_scores(area: dict, months: list[dict], n: dict) -> dict:
    per = [_month(area, mo, n) for mo in months]
    push = [sum(x[1] for x in items) for items in per]
    slow = any(x[3] for items in per for x in items)
    pr, natal_ev = promise(area, n)
    total = sum(push) / 12 + PROMISE_W * pr
    return {"per": per, "push": push, "slow": slow, "promise": pr, "natal": natal_ev, "total": total}


def label(key: str, total: float, slow: bool) -> str:
    c = CUTS[key]["total"]
    if not slow:
        return "quiet"  # no slow graha, dasha lord or double transit touches the area all year
    out = "demanding" if total < c[0] else "mixed" if total < c[1] else "good" if total < c[2] else "strong"
    if total > 0 and out == "demanding":
        return "mixed"
    if total < 0 and out in ("good", "strong"):
        return "mixed"
    return out


def _pick(push: list[float], cut: float, high: bool, n: int = 3) -> list[int]:
    idx = sorted(range(12), key=lambda i: (-push[i] if high else push[i], i))
    return sorted(i + 1 for i in idx[:n] if (push[i] >= cut if high else push[i] <= cut))


def life_areas(chart: dict, months: list[dict]) -> list[dict]:
    """The nine life areas for the year, each with a label, peak and hard months, and evidence (see module doc)."""
    n = _natal(chart)
    out = []
    for area in AREAS:
        s = area_scores(area, months, n)
        ev = [e for e in _group(s["per"], area["key"]) if e["weight"] >= 0.3 or e["kind"] in ("double", "dasha")][:8]
        cut = CUTS[area["key"]]
        out.append({
            "key": area["key"], "title": area["title"], "houses": sorted(area["houses"]), "main": list(area["main"]),
            "reference": n["ref_name"],
            "strength": label(area["key"], s["total"], s["slow"]),
            "score": round(s["total"], 3), "promise": round(s["promise"], 3),
            "promise_word": "strong" if s["promise"] >= 0.55 else "steady" if s["promise"] >= -0.1 else "needs effort",
            "peak_months": _pick(s["push"], max(cut["peak"], PEAK_MIN), True),
            "hard_months": _pick(s["push"], min(cut["hard"], HARD_MAX), False),
            "monthly": [round(x, 2) for x in s["push"]],
            "evidence": ev, "natal": s["natal"][:6],
        })
    return out


# ---------------------------------------------------------------------------------------------------- travel
def travel(chart: dict, months: list[dict]) -> dict:
    """Abroad, long journey or short trips, and when. Classical foreign-travel combinations (B.V. Raman, "Three
    Hundred Important Combinations"; K.N. Rao on foreign travel): the 12th is foreign lands, the 9th long journeys, the
    3rd short trips; Rahu is the foreign graha; movable (chara) rashis on the 9th / 12th lords move you.
    Houses from the lagna when the birth time is known, else from Chandra.
      Promise (natal, any 2+): 12th lord in a chara rashi; 9th lord in a chara rashi; 12th lord in the 9th or 9th lord
      in the 12th; Rahu in the 12th, 9th or 7th; lagna lord in the 12th; Chandra in a chara rashi.
      Abroad, in a month: promise, AND an Antardasha lord tied to the 12th (its lord, a graha sitting there, or Rahu;
      the Maha alone runs for years, Pratyantars change every few weeks), AND a transit trigger (Rahu in the 12th or
      9th, Guru or Shani in the 12th, from Chandra or the lagna) or the double transit on the 12th or 9th.
      Long journey: a Maha or Antardasha lord tied to the 9th (its lord or a graha sitting there) plus Guru or Rahu in
      the 9th from Chandra or the lagna, or the double transit on the 9th.
      Short trips: a graha the Gochar table calls good in the 3rd from Chandra (no vedha), or the double transit on
      the 3rd."""
    n = _natal(chart)
    lord12, lord9 = lord_of(n, 12), lord_of(n, 9)
    promise_ev = []
    if n["signs"][lord12] in CHARA:
        promise_ev.append({"rule": "lord12_chara", "graha": lord12})
    if n["signs"][lord9] in CHARA:
        promise_ev.append({"rule": "lord9_chara", "graha": lord9})
    if natal_house(n, lord12) == 9 or natal_house(n, lord9) == 12:
        promise_ev.append({"rule": "lords_9_12_linked", "graha": lord12 if natal_house(n, lord12) == 9 else lord9})
    if natal_house(n, "Rahu") in (12, 9, 7):
        promise_ev.append({"rule": "rahu_house", "graha": "Rahu", "house": natal_house(n, "Rahu")})
    if n["lagna"] is not None and natal_house(n, SIGN_LORD[n["lagna"]]) == 12:
        promise_ev.append({"rule": "lagna_lord_12", "graha": SIGN_LORD[n["lagna"]]})
    if chart["moon"]["sign_index"] in CHARA:
        promise_ev.append({"rule": "chandra_chara", "graha": "Moon"})
    in12 = {lord12, "Rahu"} | {g for g in n["signs"] if g != "Moon" and natal_house(n, g) == 12}
    in9 = {lord9} | {g for g in n["signs"] if g != "Moon" and natal_house(n, g) == 9}

    abroad, long_, short, rows = [], [], [], []
    for mo in months:
        gr = mo["grahas"]
        lg = (mo.get("lagna") or {}).get("houses", {})
        dt = set((mo.get("lagna") or {}).get("double_transit", []))
        da = mo.get("dasha") or {}
        a_dasha = [{"level": lv, "graha": da[lv]} for lv in ("antar", "pratyantar")
                   if da.get(lv) in in12] if da.get("antar") in in12 else []
        a_move = [{"graha": g, "house": h, "from": ref} for g in ("Rahu", "Jupiter", "Saturn")
                  for h, ref in ((gr[g]["house"], "chandra"), (lg.get(g), "lagna"))
                  if h in ((12, 9) if g == "Rahu" else (12,))]
        a_move += [{"double": h} for h in sorted(dt & {12, 9})]
        if len(promise_ev) >= 2 and a_dasha and a_move:
            abroad.append(mo["month"])
        l_dasha = [{"level": lv, "graha": da[lv]} for lv in ("maha", "antar") if da.get(lv) in in9]
        l_move = [{"graha": g, "house": 9, "from": ref} for g in ("Jupiter", "Rahu")
                  for h, ref in ((gr[g]["house"], "chandra"), (lg.get(g), "lagna")) if h == 9]
        l_move += [{"double": 9}] if 9 in dt else []
        if l_dasha and l_move:
            long_.append(mo["month"])
        s3 = [g for g, r in gr.items() if r["house"] == 3 and r["good"] and not r.get("vedha_by")]
        if s3 or 3 in dt:
            short.append(mo["month"])
        rows.append({"month": mo["month"], "abroad": {"dasha": a_dasha, "transit": a_move},
                     "long": {"dasha": l_dasha, "transit": l_move}, "short": s3 + (["double"] if 3 in dt else [])})
    verdict = "abroad" if abroad else "long" if long_ else "short" if short else "quiet"
    return {"verdict": verdict, "abroad_months": abroad, "long_months": long_, "short_months": short,
            "promise": promise_ev, "promise_strong": len(promise_ev) >= 2, "reference": n["ref_name"],
            "lord12": lord12, "lord9": lord9, "approximate": n["lagna"] is None, "by_month": rows,
            "rule": "Abroad: 2+ natal combinations, an Antardasha lord tied to the 12th (or Rahu) and a transit or "
                    "double-transit trigger in the same month. Long journey: a Maha or Antardasha lord tied to the 9th "
                    "with Guru or Rahu in the 9th (or the double transit on it). Short trips: a graha good in the 3rd "
                    "from Chandra."}
