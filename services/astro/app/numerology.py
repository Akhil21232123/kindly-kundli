"""
Numerology (Indian style): Mulank, Bhagyank and the Chaldean name number, each with its ruling graha, plus
domain readings for Life, Love and Business. Pure functions, no I/O. The web app never computes these itself.

- Mulank (psychic number): the birth day reduced to 1..9.
- Bhagyank (destiny / life path): every digit of the full birth date reduced to 1..9.
- Name number (Chaldean): letters valued 1..8 (no 9), summed and reduced; the compound total is kept too.
- Personal year: birth day + birth month + the target calendar year, reduced.
- Number friendship follows the ruling grahas' natural friendship (Naisargika maitri), as Indian numerologists do.
"""
from __future__ import annotations

from datetime import date

CHALDEAN = {**dict.fromkeys("AIJQY", 1), **dict.fromkeys("BKR", 2), **dict.fromkeys("CGLS", 3), **dict.fromkeys("DMT", 4),
            **dict.fromkeys("EHNX", 5), **dict.fromkeys("UVW", 6), **dict.fromkeys("OZ", 7), **dict.fromkeys("FP", 8)}
VOWELS = set("AEIOU")
GRAHA = {1: "Surya", 2: "Chandra", 3: "Guru", 4: "Rahu", 5: "Budh", 6: "Shukra", 7: "Ketu", 8: "Shani", 9: "Mangal"}
# Naisargika (natural) friendships of the ruling grahas; Rahu as Shani, Ketu as Mangal (the usual convention).
_FRIEND = {
    "Surya": ({"Chandra", "Mangal", "Guru"}, {"Budh"}),
    "Chandra": ({"Surya", "Budh"}, {"Mangal", "Guru", "Shukra", "Shani"}),
    "Mangal": ({"Surya", "Chandra", "Guru"}, {"Shukra", "Shani"}),
    "Budh": ({"Surya", "Shukra"}, {"Mangal", "Guru", "Shani"}),
    "Guru": ({"Surya", "Chandra", "Mangal"}, {"Shani"}),
    "Shukra": ({"Budh", "Shani"}, {"Mangal", "Guru"}),
    "Shani": ({"Budh", "Shukra"}, {"Guru"}),
}
_AS = {"Rahu": "Shani", "Ketu": "Mangal"}


def reduce(n: int) -> int:
    while n > 9:
        n = sum(int(c) for c in str(n))
    return n


def mulank(d: date) -> int:
    return reduce(d.day)


def bhagyank(d: date) -> int:
    return reduce(sum(int(c) for c in d.strftime("%Y%m%d")))


def name_total(name: str, only=None) -> int:
    return sum(CHALDEAN.get(ch, 0) for ch in name.upper() if ch.isalpha() and (only is None or only(ch)))


def personal_year(d: date, year: int) -> int:
    return reduce(reduce(d.day) + reduce(d.month) + reduce(year))


def relation(a: int, b: int) -> str:
    """'friend' | 'neutral' | 'enemy' between two numbers, by their grahas (mutual, the weaker side wins)."""
    def one(x: int, y: int) -> str:
        gx, gy = _AS.get(GRAHA[x], GRAHA[x]), _AS.get(GRAHA[y], GRAHA[y])
        if gx == gy:
            return "friend"
        fr, ne = _FRIEND[gx]
        return "friend" if gy in fr else "neutral" if gy in ne else "enemy"
    r1, r2 = one(a, b), one(b, a)
    order = ["enemy", "neutral", "friend"]
    return order[min(order.index(r1), order.index(r2))]


def _num(n: int) -> dict:
    return {"number": n, "graha": GRAHA[n]}


def core(full_name: str, d: date, year: int) -> dict:
    letters = [c for c in full_name.upper() if c.isalpha() and c.isascii()]
    total = name_total(full_name)
    return {
        "mulank": _num(mulank(d)),
        "bhagyank": _num(bhagyank(d)),
        "name": {**(_num(reduce(total)) if total else {"number": None, "graha": None}), "compound": total or None,
                 "letters": len(letters)},
        "soul": _num(reduce(name_total(full_name, lambda c: c in VOWELS))) if any(c in VOWELS for c in letters) else None,
        "personal_year": {"year": year, **_num(personal_year(d, year))},
        "name_with_mulank": relation(reduce(total), mulank(d)) if total else None,
        "name_with_bhagyank": relation(reduce(total), bhagyank(d)) if total else None,
    }


def reading(domain: str, full_name: str, d: date, year: int, partner_name: str | None = None,
            partner_date: date | None = None, business_name: str | None = None) -> dict:
    out = {"domain": domain, "core": core(full_name, d, year)}
    c = out["core"]
    if domain == "life":
        out["life"] = {
            "life_path": c["bhagyank"], "personal_year": c["personal_year"],
            "next_years": [{"year": year + i, **_num(personal_year(d, year + i))} for i in range(1, 3)],
            "lucky_numbers": sorted({c["mulank"]["number"], c["bhagyank"]["number"]}),
        }
    elif domain == "love":
        love = {"soul": c["soul"], "friends": [n for n in range(1, 10) if relation(c["mulank"]["number"], n) == "friend"]}
        if partner_date:
            pm, pb = mulank(partner_date), bhagyank(partner_date)
            love["partner"] = {
                "mulank": _num(pm), "bhagyank": _num(pb),
                "mulank_match": relation(c["mulank"]["number"], pm),
                "bhagyank_match": relation(c["bhagyank"]["number"], pb),
                "name": _num(reduce(name_total(partner_name))) if partner_name and name_total(partner_name) else None,
            }
        out["love"] = love
    elif domain == "business":
        b = {"expression": c["name"], "best_numbers": [n for n in range(1, 10)
             if relation(n, c["mulank"]["number"]) == "friend" and relation(n, c["bhagyank"]["number"]) != "enemy"]}
        if business_name and name_total(business_name):
            t = name_total(business_name)
            bn = reduce(t)
            b["business_name"] = {**_num(bn), "compound": t,
                                  "with_mulank": relation(bn, c["mulank"]["number"]),
                                  "with_bhagyank": relation(bn, c["bhagyank"]["number"])}
        out["business"] = b
    return out
