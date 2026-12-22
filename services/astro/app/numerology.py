"""
Numerology (Indian style): Mulank, Bhagyank and the Chaldean name number, each with its ruling graha, plus
domain readings for Life, Love and Business. Pure functions, no I/O. The web app never computes these itself.

- Mulank (psychic number): the birth day reduced to 1..9.
- Bhagyank (destiny / life path): every digit of the full birth date reduced to 1..9.
- Name number (Chaldean): letters valued 1..8 (no 9), summed and reduced; the compound total is kept too.
- Personal year: birth day + birth month + the target calendar year, reduced.
- Number friendship follows the ruling grahas' natural friendship (Naisargika maitri), as Indian numerologists do.
- Detailed (₹29, 22 Dec), `deep`: the Lo Shu grid of the birth date (digits of DD MM YYYY, zeros dropped, plus the
  Bhagyank, and the Mulank when the birth day has two digits: the common Indian "driver and conductor" grid), its
  missing and repeated numbers and its complete / empty planes; the four Pythagorean pinnacles with their ages
  (the first ends at 36 minus the life path); and the remedies of the Mulank and Bhagyank grahas (weekday, colour,
  beej mantra). Remedies are traditional practices only: no health, money or outcome claims.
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
    out = {"domain": domain, "core": core(full_name, d, year), "deep": deep(d)}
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


# Lo Shu magic square, rows top to bottom
LO_SHU = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]
PLANES = {
    "mental": (4, 9, 2), "emotional": (3, 5, 7), "practical": (8, 1, 6),
    "thought": (4, 3, 8), "will": (9, 5, 1), "action": (2, 7, 6),
    "determination": (4, 5, 6), "property": (2, 5, 8),
}
# weekday, colours, beej mantra of each ruling graha (Rahu as Shani's day, Ketu as Mangal's: the module convention)
REMEDY = {
    "Surya": ("Sunday", ["red", "orange", "gold"], "Om Suryaya Namah"),
    "Chandra": ("Monday", ["white", "silver", "cream"], "Om Chandraya Namah"),
    "Guru": ("Thursday", ["yellow", "saffron"], "Om Gurave Namah"),
    "Rahu": ("Saturday", ["grey", "smoky blue"], "Om Rahave Namah"),
    "Budh": ("Wednesday", ["green"], "Om Budhaya Namah"),
    "Shukra": ("Friday", ["white", "light pink"], "Om Shukraya Namah"),
    "Ketu": ("Tuesday", ["light grey", "mixed shades"], "Om Ketave Namah"),
    "Shani": ("Saturday", ["dark blue", "black"], "Om Shanaye Namah"),
    "Mangal": ("Tuesday", ["red", "coral"], "Om Mangalaya Namah"),
}


def lo_shu(d: date) -> dict:
    digits = [int(c) for c in d.strftime("%d%m%Y") if c != "0"]
    digits.append(bhagyank(d))
    if d.day >= 10:
        digits.append(mulank(d))
    count = {n: digits.count(n) for n in range(1, 10)}
    return {
        "grid": [[{"number": n, "count": count[n]} for n in row] for row in LO_SHU],
        "missing": [n for n in range(1, 10) if count[n] == 0],
        "repeated": [{"number": n, "count": count[n]} for n in range(1, 10) if count[n] > 1],
        "planes_full": [k for k, ns in PLANES.items() if all(count[n] for n in ns)],
        "planes_empty": [k for k, ns in PLANES.items() if not any(count[n] for n in ns)],
    }


def pinnacles(d: date) -> list[dict]:
    m, dd, y = reduce(d.month), reduce(d.day), reduce(sum(int(c) for c in str(d.year)))
    p1 = reduce(m + dd)
    p2 = reduce(dd + y)
    p3 = reduce(p1 + p2)
    p4 = reduce(m + y)
    end1 = 36 - bhagyank(d)
    ages = [(0, end1), (end1 + 1, end1 + 9), (end1 + 10, end1 + 18), (end1 + 19, None)]
    return [{**_num(p), "from_age": a, "to_age": b} for p, (a, b) in zip((p1, p2, p3, p4), ages)]


def remedies(d: date) -> list[dict]:
    out = []
    for role, n in (("mulank", mulank(d)), ("bhagyank", bhagyank(d))):
        g = GRAHA[n]
        if any(r["graha"] == g for r in out):
            out[-1]["roles"].append(role)
            continue
        day, colours, mantra = REMEDY[g]
        out.append({"graha": g, "number": n, "roles": [role], "day": day, "colours": colours, "mantra": mantra})
    return out


def deep(d: date) -> dict:
    return {"lo_shu": lo_shu(d), "pinnacles": pinnacles(d), "remedies": remedies(d)}
