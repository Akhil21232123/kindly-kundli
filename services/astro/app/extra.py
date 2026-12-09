"""Extra endpoints for paid features: Kalesh Decoder and Squad Report.

Pure computation, same rules as main.py: all astrology maths lives here, the web app only
turns these facts into copy. Uses the same chart engine and Guna Milan tables.

Sign relations use whole-sign distance d = (sign2 - sign1) % 12, which is symmetric for the
categories we use:
  d in {5, 7}  shadashtaka (6/8)     classic "can't stand each other" position
  d == 6       samasaptaka (1/7)     opposition, push-pull
  d in {3, 9}  kendra square (4/10)  friction, ego
  d in {1, 11} dwirdwadasha (2/12)   low-grade irritation
  d == 0       conjunction           intense only for malefics on Moon/Venus
  d in {4, 8}  trikona (5/9)         harmony (negative tension)
"""
from __future__ import annotations

from datetime import datetime
from itertools import combinations, permutations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .engine import compute_chart, current_transits
from .match import band, guna_milan

router = APIRouter()

WEIGHT = {"Mars": 1.3, "Saturn": 1.2, "Moon": 1.1, "Rahu": 1.1, "Mercury": 1.0, "Venus": 0.9, "Sun": 0.9}
MALEFIC = {"Mars", "Saturn", "Rahu"}
MAX_TENSION = 3.0 * max(WEIGHT.values())
ELEMENTS = ["fire", "earth", "air", "water"]


def relation(s1: int, s2: int) -> str:
    d = (s2 - s1) % 12
    if d in (5, 7):
        return "six_eight"
    if d == 6:
        return "opposition"
    if d in (3, 9):
        return "square"
    if d in (1, 11):
        return "two_twelve"
    if d in (4, 8):
        return "trine"
    if d == 0:
        return "conjunction"
    return "sextile"  # d in (2, 10)


REL_BASE = {"six_eight": 3.0, "opposition": 2.5, "square": 2.0, "two_twelve": 1.0, "trine": -1.0, "sextile": 0.0}


def tension(p1: str, s1: int, p2: str, s2: int) -> tuple[str, float]:
    rel = relation(s1, s2)
    if rel == "conjunction":
        pair = {p1, p2}
        base = 2.5 if (pair & MALEFIC and pair & {"Moon", "Venus"}) else 0.5
    else:
        base = REL_BASE[rel]
    return rel, round(base * (WEIGHT[p1] + WEIGHT[p2]) / 2, 3)


def _sign(chart: dict, planet: str) -> int:
    return next(p["sign_index"] for p in chart["planets"] if p["planet"] == planet)


NATAL_PAIRS = [("a", "Mars", "b", "Moon"), ("b", "Mars", "a", "Moon"), ("a", "Mercury", "b", "Mercury"),
               ("a", "Venus", "b", "Mars"), ("b", "Venus", "a", "Mars"), ("a", "Moon", "b", "Moon"),
               ("a", "Sun", "b", "Sun"), ("a", "Saturn", "b", "Moon"), ("b", "Saturn", "a", "Moon")]
TRANSIT_PAIRS = [("t", "Mars", "a", "Moon"), ("t", "Mars", "b", "Moon"), ("t", "Saturn", "a", "Moon"),
                 ("t", "Saturn", "b", "Moon"), ("t", "Moon", "b", "Moon"), ("t", "Moon", "a", "Moon"),
                 ("t", "Rahu", "b", "Moon")]
TRANSIT_SCALE = 0.9  # today's sky matters, but the natal clash is the base story


def kalesh(ca: dict, cb: dict, tr: dict) -> dict:
    def sign_of(who: str, planet: str) -> int:
        if who == "t":
            return tr[planet]["sign_index"]
        return _sign(ca if who == "a" else cb, planet)

    clashes = []
    for kind, pairs, scale in (("natal", NATAL_PAIRS, 1.0), ("transit", TRANSIT_PAIRS, TRANSIT_SCALE)):
        for w1, p1, w2, p2 in pairs:
            s1, s2 = sign_of(w1, p1), sign_of(w2, p2)
            rel, t = tension(p1, s1, p2, s2)
            clashes.append({"kind": kind, "relation": rel, "tension": round(t * scale, 3),
                            "p1": {"who": w1, "planet": p1, "sign_index": s1},
                            "p2": {"who": w2, "planet": p2, "sign_index": s2}})
    # stable sort: highest tension first, ties keep list order (deterministic)
    clashes.sort(key=lambda c: -c["tension"])
    top = [c for c in clashes if c["tension"] > 0][:3]
    raw = sum(c["tension"] for c in top) / (3 * MAX_TENSION)
    flags = {"mercury_rx": tr["Mercury"]["retrograde"], "venus_rx": tr["Venus"]["retrograde"],
             "mars_rx": tr["Mars"]["retrograde"]}
    level = round(1 + 9 * raw) + (1 if flags["mercury_rx"] else 0)
    level = max(1, min(10, level))
    return {"cause": top[0] if top else None, "top": top, "level": level, "flags": flags}


class P(BaseModel):
    birth_date: str
    birth_time: str | None = None
    place_id: int


class KaleshReq(BaseModel):
    a: P
    b: P
    at: datetime | None = None  # for tests; default = now in IST


class SquadReq(BaseModel):
    members: list[P] = Field(min_length=3, max_length=6)


def _chart(p: P) -> dict:
    # Reuse main.py's validation (place lookup, date range) without importing main (avoids a cycle).
    from datetime import date, time
    from . import geo
    from .engine import BirthInput
    place = geo.by_id(p.place_id)
    if not place:
        raise HTTPException(422, "unknown place_id")
    try:
        d = date.fromisoformat(p.birth_date)
        t = time.fromisoformat(p.birth_time) if p.birth_time else None
    except ValueError:
        raise HTTPException(422, "bad date/time")
    if not (date(1900, 1, 1) <= d <= date.today()):
        raise HTTPException(422, "birth_date out of range")
    return compute_chart(BirthInput(d, t, place["lat"], place["lon"], place["tz"]))


def _moon(c: dict) -> dict:
    lon = next(x["sidereal_lon"] for x in c["planets"] if x["planet"] == "Moon")
    return {"rashi": c["moon"]["sign_index"], "nak": c["moon"]["nakshatra_index"], "lon": lon}


# ---------- squad roles: deterministic scores from chart facts ----------
def _el(i: int) -> str:
    return ELEMENTS[i % 4]


def role_scores(c: dict) -> dict:
    moon, sun_v = c["moon"]["sign_index"], _sign(c, "Sun")
    mars, ven, sat, merc, rahu = (_sign(c, p) for p in ("Mars", "Venus", "Saturn", "Mercury", "Rahu"))
    merc_rx = next(p["retrograde"] for p in c["planets"] if p["planet"] == "Mercury")
    lagna = c["lagna"]["sign_index"] if c["lagna"] else None
    return {
        "drama": 2 * (_el(mars) == "fire") + (_el(moon) == "fire") + c["mangal_dosh"]["flag"] + (mars in (0, 7)) + (sun_v == 4),
        "peace": 2 * (moon in (6, 11, 3)) + 2 * (ven in (1, 6, 11)) + (_el(moon) == "water") + (_el(ven) == "earth"),
        "planner": 2 * (moon in (1, 5, 9)) + (_el(sat) == "earth") + (merc in (2, 5)) + (sun_v in (5, 9)),
        "chaos": 2 * (moon in (2, 8, 10)) + 2 * (rahu == moon or rahu == lagna) + merc_rx + (_el(mars) == "air"),
    }


ROLE_ORDER = [("drama", "drama_starter"), ("peace", "peacemaker"), ("planner", "planner"), ("chaos", "chaos_agent")]


def squad(charts: list[dict]) -> dict:
    n = len(charts)
    moons = [_moon(c) for c in charts]
    pairs, mat = [], [[None] * n for _ in range(n)]
    for i, j in combinations(range(n), 2):
        gm = guna_milan(moons[i], moons[j], symmetric=True)
        s100 = round(gm["total"] / 36 * 100)
        pairs.append({"i": i, "j": j, "total": gm["total"], "score_100": s100,
                      "nadi": gm["doshas"]["nadi"], "bhakoot": gm["doshas"]["bhakoot"]})
        mat[i][j] = mat[j][i] = s100
    group = round(sum(p["score_100"] for p in pairs) / len(pairs))
    group36 = round(sum(p["total"] for p in pairs) / len(pairs), 2)

    # Glue = highest mean pairwise score; ties -> lowest index
    means = [sum(mat[i][j] for j in range(n) if j != i) / (n - 1) for i in range(n)]
    glue = max(range(n), key=lambda i: (means[i], -i))
    roles: list[str | None] = [None] * n
    roles[glue] = "glue"
    scores = [role_scores(c) for c in charts]
    rest = [i for i in range(n) if i != glue]
    # Best-fit assignment of the 4 other roles (exhaustive; n <= 6). First maximum wins, so
    # ties resolve by member order: deterministic.
    best, best_sum = None, -1
    if len(rest) <= len(ROLE_ORDER):
        for perm in permutations(ROLE_ORDER, len(rest)):
            tot = sum(scores[i][k] for i, (k, _) in zip(rest, perm))
            if tot > best_sum:
                best, best_sum = list(zip(rest, perm)), tot
    else:
        for perm in permutations(rest, len(ROLE_ORDER)):
            tot = sum(scores[i][k] for i, (k, _) in zip(perm, ROLE_ORDER))
            if tot > best_sum:
                best, best_sum = list(zip(perm, ROLE_ORDER)), tot
    for i, (_, role) in best:
        roles[i] = role
    for i in range(n):  # 6th member: their strongest role, shared
        if roles[i] is None:
            roles[i] = max(ROLE_ORDER, key=lambda kr: scores[i][kr[0]])[1]

    counts = {e: 0 for e in ELEMENTS}
    for c in charts:
        counts[_el(c["moon"]["sign_index"])] += 1
    dominant = max(ELEMENTS, key=lambda e: (counts[e], -ELEMENTS.index(e)))
    mixed = max(counts.values()) == 1 or (n >= 4 and max(counts.values()) <= n // 3)
    return {"n": n, "pairs": pairs, "matrix": mat, "group_score_100": group, "group_total_36": group36,
            "band": band(group36), "roles": roles, "role_scores": scores, "means": [round(m, 1) for m in means],
            "elements": counts, "dominant_element": "mixed" if mixed else dominant}


# Auth: main.py includes this router with dependencies=[Depends(auth)].
@router.post("/kalesh")
def kalesh_ep(req: KaleshReq):
    ca, cb = _chart(req.a), _chart(req.b)
    tr = current_transits(req.at) if req.at else current_transits()
    out = kalesh(ca, cb, tr)
    return {"a": ca, "b": cb, "transits": tr, **out}


@router.post("/squad")
def squad_ep(req: SquadReq):
    charts = [_chart(m) for m in req.members]
    return {"charts": charts, **squad(charts)}
