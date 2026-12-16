"""Ashtakoota / Guna Milan (36 points), North Indian system.

All inputs are 0-based: rashi 0=Mesha(Aries)..11=Meena(Pisces);
nakshatra 0=Ashwini..26=Revati. "groom" and "bride" are the classical roles.
For non-romantic or gender-unspecified modes use `symmetric=True`, which averages
both orientations (only Varna, Vashya, Gana and Yoni differ by direction).

Tables follow the widely used North Indian convention (AstroSage / Drik style).
Traditions disagree on a few cells (Vashya, Gana). Every table is here, in one
place, so it can be checked against a reference tool (PRD 5.1 acceptance).
Dosha cancellation rules are intentionally NOT applied in v1; we flag doshas.
"""
from __future__ import annotations

# ---- 1. Varna (1) — by moon rashi. Rank: Brahmin 4 > Kshatriya 3 > Vaishya 2 > Shudra 1
VARNA_NAMES = {4: "Brahmin", 3: "Kshatriya", 2: "Vaishya", 1: "Shudra"}
VARNA_BY_RASHI = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4]

# ---- 2. Vashya (2)
CHATUSH, MANAVA, JALA, VANA, KEETA = range(5)
VASHYA_NAMES = ["Chatushpada (quadruped)", "Manava (human)", "Jalachara (water)",
                "Vanachara (wild)", "Keeta (insect)"]
# BRIDE row, GROOM col. Saravali tradition (matches OnlineJyotish; verified in tests)
VASHYA_TABLE = [
    [2.0, 0.5, 1.0, 0.0, 2.0],
    [0.5, 2.0, 0.0, 0.0, 0.0],
    [1.0, 0.0, 2.0, 2.0, 2.0],
    [0.0, 0.0, 2.0, 2.0, 0.0],
    [1.0, 0.0, 1.0, 0.0, 2.0],
]


def vashya_class(rashi: int, moon_lon: float | None = None) -> int:
    deg = (moon_lon % 30) if moon_lon is not None else 0.0
    if rashi in (0, 1):
        return CHATUSH
    if rashi in (2, 5, 6, 10):
        return MANAVA
    if rashi in (3, 11):
        return JALA
    if rashi == 4:
        return VANA
    if rashi == 7:
        return KEETA
    if rashi == 8:  # Dhanu: first half human, second half quadruped
        return MANAVA if deg < 15 else CHATUSH
    if rashi == 9:  # Makara: first half quadruped, second half water
        return CHATUSH if deg < 15 else JALA
    raise ValueError(rashi)


# ---- 3. Tara / Dina (3)
TARA_NAMES = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Vadha", "Mitra", "Ati-Mitra"]
BAD_TARA = {3, 5, 7}  # 1-based remainder: Vipat, Pratyari, Vadha

# ---- 4. Yoni (4)
YONI_NAMES = ["Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat", "Cow",
              "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion"]
YONI_BY_NAK = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1]
# Standard North Indian yoni matrix (AstroSage / Drik). Audit 15 Dec 2026: Horse-Deer is 3 (friendly), was 1.
YONI_TABLE = [
    [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
    [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
    [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
    [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
    [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
    [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
    [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
    [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
    [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
    [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
    [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
    [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
    [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
    [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
]

# ---- 5. Graha Maitri (5) — lords: 0 Sun,1 Moon,2 Mars,3 Mercury,4 Jupiter,5 Venus,6 Saturn
LORD_NAMES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
LORD_BY_RASHI = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4]
MAITRI_TABLE = [
    [5.0, 5.0, 5.0, 4.0, 5.0, 0.0, 0.0],
    [5.0, 5.0, 4.0, 1.0, 4.0, 0.5, 0.5],
    [5.0, 4.0, 5.0, 0.5, 5.0, 3.0, 0.5],
    [4.0, 1.0, 0.5, 5.0, 0.5, 5.0, 4.0],
    [5.0, 4.0, 5.0, 0.5, 5.0, 0.5, 3.0],
    [0.0, 0.5, 3.0, 5.0, 0.5, 5.0, 5.0],
    [0.0, 0.5, 0.5, 4.0, 3.0, 5.0, 5.0],
]

# ---- 6. Gana (6)
DEVA, MANUSHYA, RAKSHASA = 0, 1, 2
GANA_NAMES = ["Deva", "Manushya", "Rakshasa"]
GANA_BY_NAK = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0]
GANA_TABLE = [  # groom row, bride col (Saravali; Deva groom + Rakshasa bride = 0)
    [6, 6, 0],
    [5, 6, 0],
    [1, 0, 6],
]

# ---- 7. Bhakoot (7): 2/12, 5/9, 6/8 positions are dosha
BAD_BHAKOOT = {2, 12, 5, 9, 6, 8}

# ---- 8. Nadi (8)
NADI_NAMES = ["Aadi (Vata)", "Madhya (Pitta)", "Antya (Kapha)"]
NADI_BY_NAK = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2]

MAX = {"varna": 1, "vashya": 2, "tara": 3, "yoni": 4, "graha_maitri": 5,
       "gana": 6, "bhakoot": 7, "nadi": 8}


def _count(from_idx: int, to_idx: int, n: int) -> int:
    """Inclusive count from one index to another (1..n)."""
    return ((to_idx - from_idx) % n) + 1


def _directional(groom: dict, bride: dict) -> dict:
    g_r, b_r = groom["rashi"], bride["rashi"]
    g_n, b_n = groom["nak"], bride["nak"]

    varna = 1.0 if VARNA_BY_RASHI[g_r] >= VARNA_BY_RASHI[b_r] else 0.0
    vashya = VASHYA_TABLE[vashya_class(b_r, bride.get("lon"))][vashya_class(g_r, groom.get("lon"))]
    gana = float(GANA_TABLE[GANA_BY_NAK[g_n]][GANA_BY_NAK[b_n]])
    return {"varna": varna, "vashya": vashya, "gana": gana}


def guna_milan(a: dict, b: dict, symmetric: bool = True) -> dict:
    """a, b: {"rashi": int, "nak": int, "lon": moon sidereal lon (optional)}.
    If not symmetric, a = groom, b = bride."""
    d1 = _directional(a, b)
    if symmetric:
        d2 = _directional(b, a)
        d = {k: (d1[k] + d2[k]) / 2 for k in d1}
    else:
        d = d1

    # Tara: count both ways, each auspicious direction = 1.5
    t_ab = _count(b["nak"], a["nak"], 27) % 9 or 9  # bride -> groom
    t_ba = _count(a["nak"], b["nak"], 27) % 9 or 9
    tara = (0 if t_ab in BAD_TARA else 1.5) + (0 if t_ba in BAD_TARA else 1.5)

    yoni = float(YONI_TABLE[YONI_BY_NAK[a["nak"]]][YONI_BY_NAK[b["nak"]]])
    maitri = MAITRI_TABLE[LORD_BY_RASHI[a["rashi"]]][LORD_BY_RASHI[b["rashi"]]]

    pos = _count(b["rashi"], a["rashi"], 12)
    bhakoot_dosha = pos in BAD_BHAKOOT
    bhakoot = 0.0 if bhakoot_dosha else 7.0

    nadi_dosha = NADI_BY_NAK[a["nak"]] == NADI_BY_NAK[b["nak"]]
    nadi = 0.0 if nadi_dosha else 8.0

    scores = {"varna": d["varna"], "vashya": d["vashya"], "tara": tara, "yoni": yoni,
              "graha_maitri": maitri, "gana": d["gana"], "bhakoot": bhakoot, "nadi": nadi}
    total = round(sum(scores.values()) * 2) / 2  # nearest 0.5

    details = {
        "varna": [VARNA_NAMES[VARNA_BY_RASHI[a["rashi"]]], VARNA_NAMES[VARNA_BY_RASHI[b["rashi"]]]],
        "vashya": [VASHYA_NAMES[vashya_class(a["rashi"], a.get("lon"))],
                   VASHYA_NAMES[vashya_class(b["rashi"], b.get("lon"))]],
        "tara": [TARA_NAMES[t_ab - 1], TARA_NAMES[t_ba - 1]],
        "yoni": [YONI_NAMES[YONI_BY_NAK[a["nak"]]], YONI_NAMES[YONI_BY_NAK[b["nak"]]]],
        "graha_maitri": [LORD_NAMES[LORD_BY_RASHI[a["rashi"]]], LORD_NAMES[LORD_BY_RASHI[b["rashi"]]]],
        "gana": [GANA_NAMES[GANA_BY_NAK[a["nak"]]], GANA_NAMES[GANA_BY_NAK[b["nak"]]]],
        "bhakoot": f"{pos}/{14 - pos if pos != 1 else 1}" if pos not in (1, 7) else ("1/1" if pos == 1 else "7/7"),
        "nadi": [NADI_NAMES[NADI_BY_NAK[a["nak"]]], NADI_NAMES[NADI_BY_NAK[b["nak"]]]],
    }

    return {
        "total": total,
        "max": 36,
        "kootas": [{"name": k, "score": scores[k], "max": MAX[k], "detail": details[k]} for k in MAX],
        "doshas": {"nadi": nadi_dosha, "bhakoot": bhakoot_dosha},
        "symmetric": symmetric,
    }


def band(total: float) -> str:
    """Classical reading: <18 not recommended, 18-24 average, 25-32 good, 33+ excellent."""
    if total < 18:
        return "low"
    if total < 25:
        return "average"
    if total < 33:
        return "good"
    return "excellent"
