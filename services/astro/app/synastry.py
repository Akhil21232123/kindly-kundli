"""Engine v2 synastry: evidence-backed FINDINGS for a pair of v2 charts.

Pure, deterministic. Input charts come from chart2.compute_chart_v2 (or chart_from_longitudes
plus a `moon` block, for tests). The Guna Milan /36 is computed by match.guna_milan and is
never changed here; dosha cancellations produce a separate "adjusted reading".

Finding schema (contract for the AI writer, see docs/engine-v2.md):
  {id, topic, polarity (-2..+2), weight (0..1), title (<=12 words), evidence [str],
   needs_birth_time (bool), confidence ("high"|"medium"|"low")}
"""
from __future__ import annotations

from datetime import date

from .chart2 import (ELEMENT, MODALITY, NAT_ENEMIES, NAT_FRIENDS, SIGN_LORD,
                     aspected_signs, current_dasha, house_from)
from .engine import SIGNS
from .match import guna_milan

TOPICS = ("chemistry", "communication", "emotions", "fights", "money", "long_term",
          "family", "timing", "red_flag", "strength")
CONF_FACTOR = {"high": 1.0, "medium": 0.8, "low": 0.5}
INDEX_DAMPING = 4.0  # K in the chemistry-index formula



def _p(chart: dict, planet: str) -> dict:
    return next(x for x in chart["planets"] if x["planet"] == planet)


def _sign(chart: dict, planet: str) -> int:
    return _p(chart, planet)["sign_index"]


def _deg(chart: dict, planet: str) -> str:
    p = _p(chart, planet)
    return f"{planet} {p['degree']:.2f}° {p['sign']}"


def _moon_conf(chart: dict) -> str:
    """Moon sign may be uncertain without birth time."""
    u = chart.get("moon", {}).get("uncertain", {})
    return "low" if u.get("rashi") else "high"


def finding(fid: str, topic: str, polarity: int, weight: float, title: str, evidence: list[str],
            needs_birth_time: bool, confidence: str) -> dict:
    assert topic in TOPICS and -2 <= polarity <= 2 and 0 <= weight <= 1, fid
    assert len(title.split()) <= 12, title
    return {"id": fid, "topic": topic, "polarity": polarity, "weight": round(weight, 3), "title": title,
            "evidence": evidence, "needs_birth_time": needs_birth_time, "confidence": confidence}


def _worse(*confs: str) -> str:
    order = ["high", "medium", "low"]
    return max(confs, key=order.index)


# ---------------------------------------------------------------- dosha cancellation
def are_mutual_friends(p: str, q: str) -> bool:
    return p == q or (q in NAT_FRIENDS.get(p, set()) and p in NAT_FRIENDS.get(q, set()))


def dosha_cancellations(gm: dict, ma: dict, mb: dict) -> dict:
    """ma/mb: {"rashi": int, "nak": int, "pada": int}. Classical exceptions (common North Indian list):
    Nadi cancelled if: same rashi + different nakshatra; same nakshatra + different rashi;
      same nakshatra + same rashi + different pada.
    Bhakoot cancelled if: both rashi lords are the same planet; or the lords are natural mutual friends.
    The /36 total is NOT changed; `adjusted_total` adds back cancelled dosha points."""
    out = {}
    if gm["doshas"]["nadi"]:
        reason = None
        if ma["rashi"] == mb["rashi"] and ma["nak"] != mb["nak"]:
            reason = "same rashi, different nakshatra"
        elif ma["nak"] == mb["nak"] and ma["rashi"] != mb["rashi"]:
            reason = "same nakshatra, different rashi"
        elif ma["nak"] == mb["nak"] and ma.get("pada") and mb.get("pada") and ma["pada"] != mb["pada"]:
            reason = "same nakshatra and rashi, different pada"
        out["nadi"] = {"present": True, "cancelled": reason is not None, "reason": reason}
    else:
        out["nadi"] = {"present": False, "cancelled": False, "reason": None}
    if gm["doshas"]["bhakoot"]:
        la, lb = SIGN_LORD[ma["rashi"]], SIGN_LORD[mb["rashi"]]
        reason = None
        if la == lb:
            reason = f"same rashi lord ({la})"
        elif are_mutual_friends(la, lb):
            reason = f"rashi lords {la} and {lb} are mutual friends"
        out["bhakoot"] = {"present": True, "cancelled": reason is not None, "reason": reason,
                          "lords": [la, lb]}
    else:
        out["bhakoot"] = {"present": False, "cancelled": False, "reason": None}
    adj = gm["total"] + (8 if out["nadi"]["cancelled"] else 0) + (7 if out["bhakoot"]["cancelled"] else 0)
    out["adjusted_total"] = adj
    out["note"] = "Guna Milan total unchanged; adjusted_total re-adds points of cancelled doshas"
    return out


# ---------------------------------------------------------------- overlays
# (planet, house) -> (topic, polarity, weight, title)
OVERLAY_RULES = {
    ("Venus", 1): ("chemistry", 2, 0.8, "{g} is visibly charmed by {h}"),
    ("Venus", 5): ("chemistry", 2, 0.9, "Romance and play come easily between you"),
    ("Venus", 7): ("long_term", 2, 0.9, "{g}'s Venus sits in {h}'s partnership house"),
    ("Venus", 8): ("chemistry", 1, 0.6, "Private, intense attraction"),
    ("Venus", 11): ("strength", 1, 0.5, "Friends first: easy affection"),
    ("Mars", 1): ("chemistry", 1, 0.6, "{g} energises {h}, sometimes pushes too hard"),
    ("Mars", 5): ("chemistry", 2, 0.8, "Strong physical spark"),
    ("Mars", 7): ("fights", -1, 0.7, "Passion with a competitive edge"),
    ("Mars", 8): ("chemistry", 1, 0.6, "Intense, all-or-nothing pull"),
    ("Mars", 11): ("strength", 1, 0.4, "{g} pushes {h}'s goals forward"),
    ("Moon", 1): ("emotions", 2, 0.8, "{g} instantly feels {h}'s moods"),
    ("Moon", 5): ("emotions", 1, 0.6, "Playful emotional comfort"),
    ("Moon", 7): ("long_term", 1, 0.7, "{g} feels at home as {h}'s partner"),
    ("Moon", 8): ("emotions", -1, 0.6, "Deep feelings that can turn insecure"),
    ("Moon", 11): ("strength", 1, 0.5, "Emotional friendship that lasts"),
    ("Saturn", 1): ("red_flag", -1, 0.7, "{g} can feel critical or heavy to {h}"),
    ("Saturn", 5): ("chemistry", -1, 0.6, "{g} dampens {h}'s fun side"),
    ("Saturn", 7): ("long_term", 1, 0.6, "Serious commitment energy, slow to warm"),
    ("Saturn", 8): ("fights", -1, 0.6, "Control and trust issues can build"),
    ("Saturn", 11): ("long_term", 1, 0.4, "Steady, loyal friendship"),
    ("Jupiter", 1): ("strength", 1, 0.5, "{g} brings optimism into {h}'s life"),
    ("Jupiter", 5): ("strength", 1, 0.5, "Generous, encouraging romance"),
    ("Jupiter", 7): ("long_term", 2, 0.7, "{g}'s Jupiter blesses {h}'s partnership house"),
    ("Jupiter", 11): ("money", 1, 0.4, "Good for shared plans and gains"),
    ("Sun", 1): ("strength", 1, 0.4, "{g} boosts {h}'s confidence"),
    ("Sun", 5): ("chemistry", 1, 0.5, "Warm, admiring romance"),
    ("Sun", 7): ("long_term", 1, 0.6, "{g} reads as partner material to {h}"),
    ("Rahu", 1): ("red_flag", -1, 0.5, "Magnetic but unsettling fascination"),
    ("Rahu", 5): ("red_flag", -1, 0.5, "Obsessive crush energy"),
    ("Rahu", 7): ("red_flag", -1, 0.6, "Unconventional, obsessive partnership pull"),
}


def _ref(chart: dict) -> tuple[int, str, bool]:
    """Reference sign for houses: lagna if time known else Chandra lagna (Moon sign)."""
    if chart.get("time_known") and chart.get("lagna"):
        return chart["lagna"]["sign_index"], "lagna", True
    return _sign(chart, "Moon"), "Chandra lagna (Moon sign; birth time unknown)", False


def overlays(host: dict, guest: dict, h: str, g: str) -> tuple[list[dict], list[dict]]:
    ref, ref_name, by_lagna = _ref(host)
    table, found = [], []
    for p in guest["planets"]:
        house = house_from(ref, p["sign_index"])
        table.append({"planet": p["planet"], "sign": p["sign"], "house": house})
        rule = OVERLAY_RULES.get((p["planet"], house))
        if not rule:
            continue
        topic, pol, w, title = rule
        conf = "high" if by_lagna else "medium"
        if p["planet"] == "Moon":
            conf = _worse(conf, _moon_conf(guest))
        if not by_lagna:
            conf = _worse(conf, _moon_conf(host))
        found.append(finding(
            f"overlay.{g}_{p['planet'].lower()}_in_{h}_{house}", topic, pol, w,
            title.format(g=g.upper(), h=h.upper()),
            [f"{g.upper()}'s {_deg(guest, p['planet'])}",
             f"falls in {h.upper()}'s house {house} counted from {h.upper()}'s {ref_name} ({SIGNS[ref]})",
             "rule: whole-sign house overlay"],
            by_lagna, conf))
    return table, found


# ---------------------------------------------------------------- inter-chart contacts
def _rel(s1: int, s2: int) -> int:
    """house of s2 counted from s1 (1..12)."""
    return house_from(s1, s2)


def contacts(a: dict, b: dict) -> list[dict]:
    out = []
    conf_ab = _worse(_moon_conf(a), _moon_conf(b))
    people = {"a": a, "b": b}

    # Venus-Mars both directions
    for x, y in (("a", "b"), ("b", "a")):
        v, m = _sign(people[x], "Venus"), _sign(people[y], "Mars")
        h = _rel(m, v)  # Venus counted from Mars
        ev = [f"{x.upper()}'s {_deg(people[x], 'Venus')}", f"{y.upper()}'s {_deg(people[y], 'Mars')}"]
        if h == 1:
            out.append(finding(f"contact.{x}_venus_conj_{y}_mars", "chemistry", 2, 0.9,
                               "Classic Venus-Mars spark: same sign", ev + ["rule: conjunction by sign"], False, "high"))
        elif h == 7:
            out.append(finding(f"contact.{x}_venus_opp_{y}_mars", "chemistry", 2, 0.85,
                               "Opposites attract: Venus faces Mars", ev + ["rule: opposition (7th)"], False, "high"))
        elif h in (5, 9):
            out.append(finding(f"contact.{x}_venus_trine_{y}_mars", "chemistry", 1, 0.6,
                               "Easy, flowing attraction", ev + [f"rule: trine ({h}th from Mars)"], False, "high"))
        elif h in (4, 8):
            out.append(finding(f"contact.{y}_mars_aspects_{x}_venus", "chemistry", 1, 0.6,
                               "Heated attraction with some friction", ev + [f"rule: Mars {h}th-house drishti"], False, "high"))
        elif h == 6:
            out.append(finding(f"contact.{x}_venus_6_8_{y}_mars", "fights", -1, 0.5,
                               "Desire and irritation get mixed up", ev + ["rule: 6/8 (shadashtaka)"], False, "high"))

    # Moon-Moon element / modality
    ma, mb = _sign(a, "Moon"), _sign(b, "Moon")
    ea, eb = ELEMENT[ma], ELEMENT[mb]
    ev = [f"A's {_deg(a, 'Moon')} ({ea}, {MODALITY[ma]})", f"B's {_deg(b, 'Moon')} ({eb}, {MODALITY[mb]})"]
    if ea == eb:
        out.append(finding("contact.moon_moon_same_element", "emotions", 2, 0.8,
                           "Same emotional language", ev + ["rule: Moons in same element"], False, conf_ab))
    elif {ea, eb} in ({"fire", "air"}, {"earth", "water"}):
        out.append(finding("contact.moon_moon_compatible_element", "emotions", 1, 0.6,
                           "Emotional styles support each other", ev + ["rule: compatible elements"], False, conf_ab))
    else:
        out.append(finding("contact.moon_moon_clashing_element", "emotions", -1, 0.6,
                           "You process feelings very differently", ev + ["rule: incompatible elements"], False, conf_ab))
    if MODALITY[ma] == MODALITY[mb] == "movable":
        out.append(finding("contact.moon_moon_both_movable", "fights", -1, 0.4,
                           "Both want to lead emotionally", ev + ["rule: both Moons in movable signs"], False, conf_ab))
    elif MODALITY[ma] == MODALITY[mb] == "fixed":
        out.append(finding("contact.moon_moon_both_fixed", "fights", -1, 0.4,
                           "Two stubborn hearts: slow to back down", ev + ["rule: both Moons in fixed signs"], False, conf_ab))

    # Sun-Moon both directions
    for x, y in (("a", "b"), ("b", "a")):
        s, mo = _sign(people[x], "Sun"), _sign(people[y], "Moon")
        h = _rel(s, mo)
        ev = [f"{x.upper()}'s {_deg(people[x], 'Sun')}", f"{y.upper()}'s {_deg(people[y], 'Moon')}"]
        c = _moon_conf(people[y])
        if h == 1:
            out.append(finding(f"contact.{x}_sun_conj_{y}_moon", "strength", 2, 0.8,
                               "Sun-Moon match: a classic couple signature", ev + ["rule: conjunction by sign"], False, c))
        elif h == 7:
            out.append(finding(f"contact.{x}_sun_opp_{y}_moon", "long_term", 1, 0.6,
                               "Sun-Moon opposition: complementary partners", ev + ["rule: opposition (7th)"], False, c))
        elif h in (5, 9):
            out.append(finding(f"contact.{x}_sun_trine_{y}_moon", "strength", 1, 0.5,
                               "Ego and feelings flow together", ev + [f"rule: trine ({h}th)"], False, c))
        elif h in (6, 8):
            out.append(finding(f"contact.{x}_sun_6_8_{y}_moon", "fights", -1, 0.5,
                               "Ego bruises feelings without meaning to", ev + ["rule: 6/8 (shadashtaka)"], False, c))

    # Aspects / conjunctions of X's Saturn, Jupiter, Rahu, Mars onto Y's Moon/Venus
    spec = [("Saturn", "Moon", "emotions", -1, "{y} can feel weighed down by {x}"),
            ("Saturn", "Venus", "chemistry", -1, "{x} cools {y}'s affection: heavy, dutiful love"),
            ("Jupiter", "Moon", "emotions", 1, "{x} protects and reassures {y}"),
            ("Jupiter", "Venus", "long_term", 1, "{x} blesses {y}'s love life"),
            ("Mars", "Moon", "fights", -1, "{x} triggers {y}'s temper"),
            ("Rahu", "Moon", "red_flag", -1, "Obsessive emotional pull"),
            ("Rahu", "Venus", "red_flag", -1, "Obsessive, hard-to-quit attraction")]
    for x, y in (("a", "b"), ("b", "a")):
        for src, tgt, topic, pol, title in spec:
            s, t = _sign(people[x], src), _sign(people[y], tgt)
            conj = s == t
            # Rahu: conjunction only (node drishti not used for synastry)
            asp = (t in aspected_signs(src, s)) if src != "Rahu" else False
            if not (conj or asp):
                continue
            kind = "conj" if conj else "aspect"
            rule = "conjunction by sign" if conj else f"{src} {_rel(s, t)}th-house drishti"
            w = 0.7 if conj else 0.55
            c = _moon_conf(people[y]) if tgt == "Moon" else "high"
            out.append(finding(f"contact.{x}_{src.lower()}_{kind}_{y}_{tgt.lower()}", topic, pol, w,
                               title.format(x=x.upper(), y=y.upper()),
                               [f"{x.upper()}'s {_deg(people[x], src)}", f"{y.upper()}'s {_deg(people[y], tgt)}",
                                f"rule: {rule}"], False, c))
    return out


# ---------------------------------------------------------------- 7th lord, D9
def seventh_lord(a: dict, b: dict) -> list[dict]:
    out = []
    people = {"a": a, "b": b}
    for x, y in (("a", "b"), ("b", "a")):
        X, Y = people[x], people[y]
        if not X.get("time_known"):
            continue
        s7 = (X["lagna"]["sign_index"] + 6) % 12
        lord = SIGN_LORD[s7]
        ref, ref_name, by_lagna = _ref(Y)
        # (1) Y's lagna (or Moon) sign equals X's 7th house sign
        if ref == s7:
            out.append(finding(f"seventh.{y}_{'lagna' if by_lagna else 'moon'}_is_{x}_7th", "long_term", 2, 0.85,
                               f"{y.upper()} embodies {x.upper()}'s partner house",
                               [f"{x.upper()}'s 7th house = {SIGNS[s7]}", f"{y.upper()}'s {ref_name} = {SIGNS[ref]}",
                                "rule: partner's ascendant in own 7th sign"], True, "high" if by_lagna else "medium"))
        # (2) X's 7th lord (its sign in X's chart) counted in Y's houses
        ls = _sign(X, lord)
        h = house_from(ref, ls)
        ev = [f"{x.upper()}'s 7th lord {lord} ({SIGNS[s7]} ruler) in {SIGNS[ls]}",
              f"= house {h} from {y.upper()}'s {ref_name} ({SIGNS[ref]})"]
        conf = "high" if by_lagna else "medium"
        if h in (1, 5, 7, 11):
            out.append(finding(f"seventh.{x}_7th_lord_in_{y}_{h}", "long_term", 1, 0.6,
                               f"{x.upper()}'s marriage ruler lands well in {y.upper()}'s chart",
                               ev + ["rule: 7th lord in 1/5/7/11 of partner"], True, conf))
        elif h in (6, 8, 12):
            out.append(finding(f"seventh.{x}_7th_lord_in_{y}_{h}", "long_term", -1, 0.5,
                               f"{x.upper()}'s marriage ruler sits awkwardly for {y.upper()}",
                               ev + ["rule: 7th lord in 6/8/12 of partner"], True, conf))
    return out


def d9_relation(a: dict, b: dict) -> list[dict]:
    if not (a.get("time_known") and b.get("time_known")):
        return []
    from .engine import SIGNS as S
    sa, sb = S.index(a["navamsa"]["lagna"]), S.index(b["navamsa"]["lagna"])
    la, lb = SIGN_LORD[sa], SIGN_LORD[sb]
    h = house_from(sa, sb)
    ev = [f"A's D9 lagna {S[sa]} (lord {la})", f"B's D9 lagna {S[sb]} (lord {lb})"]
    if h in (6, 8):
        return [finding("d9.lagna_6_8", "long_term", -1, 0.5, "Navamsa ascendants clash (6/8)",
                        ev + ["rule: D9 lagnas in 6/8"], True, "medium")]
    same_el = ELEMENT[sa] == ELEMENT[sb]
    friendly = are_mutual_friends(la, lb)
    if same_el or friendly:
        why = [r for r, ok in (("same element", same_el), ("lords mutual friends or same lord", friendly)) if ok]
        return [finding("d9.lagna_harmony", "long_term", 2 if (same_el and friendly) else 1, 0.6,
                        "Marriage charts (D9) are in harmony", ev + [f"rule: {', '.join(why)}"], True, "medium")]
    if la in NAT_ENEMIES.get(lb, set()) and lb in NAT_ENEMIES.get(la, set()):
        return [finding("d9.lagna_lords_enemies", "long_term", -1, 0.4, "Marriage charts (D9) pull different ways",
                        ev + ["rule: D9 lagna lords mutual enemies"], True, "medium")]
    return []


# ---------------------------------------------------------------- Manglik
def mutual_manglik(a: dict, b: dict) -> tuple[dict, list[dict]]:
    ma, mb = a["manglik"], b["manglik"]
    res = {"a": {"flag": ma["flag"], "effective": ma["effective"]},
           "b": {"flag": mb["flag"], "effective": mb["effective"]},
           "mutual_cancellation": bool(ma["flag"] and mb["flag"])}
    nbt = not (a.get("time_known") and b.get("time_known"))
    conf = "medium" if nbt else "high"
    ev = [f"A Mars house from {'lagna' if a.get('time_known') else 'Moon'}: "
          f"{ma['houses']['lagna'] if a.get('time_known') else ma['houses']['moon']}",
          f"B Mars house from {'lagna' if b.get('time_known') else 'Moon'}: "
          f"{mb['houses']['lagna'] if b.get('time_known') else mb['houses']['moon']}"]
    f = []
    if res["mutual_cancellation"]:
        f.append(finding("manglik.mutual_cancel", "strength", 1, 0.6, "Both Manglik: the dosha cancels out",
                         ev + ["rule: both partners Manglik"], nbt, conf))
    elif ma["effective"] or mb["effective"]:
        who = "a" if ma["effective"] else "b"
        f.append(finding(f"manglik.one_sided_{who}", "red_flag", -1, 0.5, "One-sided Manglik: hot tempers need care",
                         ev + ["rule: Mars in 1/2/4/7/8/12, uncancelled, partner not Manglik"], nbt, conf))
    elif ma["flag"] or mb["flag"]:
        who = "a" if ma["flag"] else "b"
        rules = [c["rule"] for c in (ma if who == "a" else mb)["cancellations"]]
        f.append(finding(f"manglik.cancelled_{who}", "strength", 0, 0.3, "Manglik present but cancelled",
                         ev + [f"cancellation: {r}" for r in rules], nbt, conf))
    return res, f


# ---------------------------------------------------------------- dasha overlap
HEAVY = {"Saturn", "Rahu", "Ketu"}
SUPPORTIVE = {"Jupiter", "Venus", "Mercury", "Moon"}


def dasha_overlap(a: dict, b: dict, on_date: date) -> tuple[dict, list[dict]]:
    da, db = current_dasha(a, on_date), current_dasha(b, on_date)
    res = {"date": on_date.isoformat(), "a": da, "b": db, "phase": None}
    if not (da and db):
        return res, []
    heavy = [x for x, d in (("a", da), ("b", db)) if d["maha"] in HEAVY]
    supp = [x for x, d in (("a", da), ("b", db)) if d["maha"] in SUPPORTIVE]
    nxt = min(da["end"], db["end"])
    ev = [f"A: {da['maha']}-{da['antar']} ({da['start']} to {da['end']})",
          f"B: {db['maha']}-{db['antar']} ({db['start']} to {db['end']})", f"next sub-period change: {nxt}",
          "rule: Vimshottari maha lords; heavy = Saturn/Rahu/Ketu, supportive = Jupiter/Venus/Mercury/Moon"]
    approx = da["approximate"] or db["approximate"]
    conf = "low" if approx else "high"
    f = []
    if len(heavy) == 2:
        res["phase"] = "heavy"
        f.append(finding("timing.both_heavy_dasha", "timing", -2, 0.7, "Both of you are in heavy life phases",
                         ev, True, conf))
    elif len(heavy) == 1:
        res["phase"] = "mixed"
        f.append(finding(f"timing.{heavy[0]}_heavy_dasha", "timing", -1, 0.5,
                         f"{heavy[0].upper()} is in a heavy phase right now", ev, True, conf))
    elif len(supp) == 2:
        res["phase"] = "supportive"
        f.append(finding("timing.both_supportive_dasha", "timing", 1, 0.6, "Both in supportive phases: good timing",
                         ev, True, conf))
    else:
        res["phase"] = "neutral"
    if "Venus" in (da["maha"], db["maha"], da["antar"], db["antar"]):
        f.append(finding("timing.venus_period_active", "timing", 1, 0.4, "A Venus period is running: love is a theme",
                         ev, True, conf))
    return res, f


# ---------------------------------------------------------------- Guna-derived findings
def guna_findings(gm: dict, canc: dict, conf: str) -> list[dict]:
    k = {x["name"]: x for x in gm["kootas"]}
    f = []
    def ev(name: str) -> list[str]:  # Varna is never surfaced (internal only)
        d = k[name]["detail"]
        return [f"{name} koota {k[name]['score']}/{k[name]['max']}",
                f"A vs B: {' vs '.join(d) if isinstance(d, list) else d}"]

    if k["yoni"]["score"] >= 3:
        f.append(finding("guna.yoni_high", "chemistry", 1, 0.6, "Physical instincts match (Yoni)", ev("yoni"), False, conf))
    elif k["yoni"]["score"] <= 1:
        f.append(finding("guna.yoni_low", "chemistry", -1, 0.6, "Physical instincts clash (Yoni)", ev("yoni"), False, conf))
    if k["graha_maitri"]["score"] >= 4:
        f.append(finding("guna.maitri_high", "communication", 1, 0.6, "Moon-sign rulers are friends: easy talk",
                         ev("graha_maitri"), False, conf))
    elif k["graha_maitri"]["score"] <= 1:
        f.append(finding("guna.maitri_low", "communication", -1, 0.6, "Moon-sign rulers don't get along",
                         ev("graha_maitri"), False, conf))
    if k["gana"]["score"] >= 5:
        f.append(finding("guna.gana_high", "fights", 1, 0.5, "Temperaments match (Gana)", ev("gana"), False, conf))
    elif k["gana"]["score"] <= 1:
        f.append(finding("guna.gana_low", "fights", -1, 0.6, "Temperaments clash (Gana)", ev("gana"), False, conf))
    for name, pts, topic in (("nadi", 8, "family"), ("bhakoot", 7, "red_flag")):
        c = canc[name]
        if not c["present"]:
            continue
        if c["cancelled"]:
            f.append(finding(f"guna.{name}_dosha_cancelled", "strength", 1, 0.5,
                             f"{name.capitalize()} dosha present but cancelled",
                             ev(name) + [f"cancellation: {c['reason']}"], False, conf))
        else:
            f.append(finding(f"guna.{name}_dosha", topic, -2 if name == "nadi" else -1, 0.8 if name == "nadi" else 0.7,
                             f"{name.capitalize()} dosha: a classic compatibility warning",
                             ev(name) + ["no classical cancellation applies"], False, conf))
    if gm["total"] >= 25:
        f.append(finding("guna.total_good", "strength", 2 if gm["total"] >= 32 else 1, 0.7,
                         "Strong traditional match score", [f"Guna Milan {gm['total']}/36"], False, conf))
    elif gm["total"] < 18:
        f.append(finding("guna.total_low", "red_flag", -1, 0.6, "Traditional match score is low",
                         [f"Guna Milan {gm['total']}/36"], False, conf))
    return f


# ---------------------------------------------------------------- summary
def chemistry_index(findings: list[dict]) -> int:
    """index = round(50 + 50 * (P - N) / (P + N + K)), K = 4.
    P = sum(weight * polarity * conf) over positive findings, N = same for |negative| ones,
    conf = 1.0/0.8/0.5 for high/medium/low. `timing` findings are excluded (they are temporary).
    Strictly increasing in P and decreasing in N, bounded in (0, 100); no findings -> 50."""
    P = sum(f["weight"] * f["polarity"] * CONF_FACTOR[f["confidence"]]
            for f in findings if f["polarity"] > 0 and f["topic"] != "timing")
    N = sum(f["weight"] * -f["polarity"] * CONF_FACTOR[f["confidence"]]
            for f in findings if f["polarity"] < 0 and f["topic"] != "timing")
    return round(50 + 50 * (P - N) / (P + N + INDEX_DAMPING))


def summarize(findings: list[dict]) -> dict:
    counts = {t: {"positive": 0, "negative": 0, "neutral": 0} for t in TOPICS}
    for f in findings:
        k = "positive" if f["polarity"] > 0 else "negative" if f["polarity"] < 0 else "neutral"
        counts[f["topic"]][k] += 1
    return {"counts": counts, "total": len(findings), "chemistry_index": chemistry_index(findings),
            "chemistry_index_formula": "round(50 + 50*(P-N)/(P+N+4)), P/N = sum weight*|polarity|*conf, timing excluded"}


def _moon_input(c: dict) -> dict:
    m = _p(c, "Moon")
    return {"rashi": m["sign_index"], "nak": m["nakshatra_index"], "lon": m["sidereal_lon"], "pada": m["pada"]}


def compatibility_v2(chart_a: dict, chart_b: dict, on_date: date, symmetric: bool = True,
                     gm: dict | None = None) -> dict:
    ma, mb = _moon_input(chart_a), _moon_input(chart_b)
    gm = gm or guna_milan(ma, mb, symmetric=symmetric)
    canc = dosha_cancellations(gm, ma, mb)
    gconf = _worse(_moon_conf(chart_a), _moon_conf(chart_b))
    if chart_a.get("moon", {}).get("uncertain", {}).get("nakshatra") or \
            chart_b.get("moon", {}).get("uncertain", {}).get("nakshatra"):
        gconf = _worse(gconf, "medium")

    findings = guna_findings(gm, canc, gconf)
    ov_ab, f1 = overlays(chart_a, chart_b, "a", "b")  # B's planets in A's houses
    ov_ba, f2 = overlays(chart_b, chart_a, "b", "a")
    findings += f1 + f2 + contacts(chart_a, chart_b) + seventh_lord(chart_a, chart_b) + d9_relation(chart_a, chart_b)
    mm, f3 = mutual_manglik(chart_a, chart_b)
    dov, f4 = dasha_overlap(chart_a, chart_b, on_date)
    findings += f3 + f4
    # dedupe ids (deterministic: keep first)
    seen, uniq = set(), []
    for f in findings:
        if f["id"] not in seen:
            seen.add(f["id"])
            uniq.append(f)
    uniq.sort(key=lambda f: (-f["weight"] * abs(f["polarity"]), f["id"]))
    return {
        "findings": uniq,
        "summary": summarize(uniq),
        "dosha_cancellations": canc,
        "dasha_overlap": dov,
        "manglik": mm,
        "overlays": {"b_in_a": {"reference": _ref(chart_a)[1], "placements": ov_ab},
                     "a_in_b": {"reference": _ref(chart_b)[1], "placements": ov_ba}},
    }
