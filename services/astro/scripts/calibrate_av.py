"""Measure band cut-offs for the Ashtakavarga-weighted gochar score (engine v5).

Samples birth charts (half with birth time, half without), scores every mid-month of 2015-2039 and prints the
10/30/60/85 % quantiles for months and for year averages. Paste the result into year.MONTH_CUTS_AV / YEAR_CUTS_AV.
Run: cd services/astro && python -m scripts.calibrate_av
"""
import random
from datetime import date, time

from app.chart2 import compute_chart_v2
from app.engine import BirthInput
from app.year import gochar, positions


def main(n: int = 600, seed: int = 7) -> None:
    rnd = random.Random(seed)
    pos = {(y, m): positions(date(y, m, 15)) for y in range(2015, 2040) for m in range(1, 13)}
    months, years = [], []
    for i in range(n):
        d = date(1975, 1, 1).toordinal() + rnd.randrange(365 * 35)
        t = time(rnd.randrange(24), rnd.randrange(60)) if i % 2 == 0 else None
        c = compute_chart_v2(BirthInput(date.fromordinal(d), t, 28.61, 77.21, "Asia/Kolkata"))
        ms, av = c["moon"]["sign_index"], c["ashtakavarga"]
        for y in range(2015, 2040):
            sc = [gochar(ms, pos[(y, m)], av)["score"] for m in range(1, 13)]
            months += sc
            years.append(sum(sc) / 12)
    q = lambda xs: tuple(round(sorted(xs)[int(len(xs) * f)], 3) for f in (0.10, 0.30, 0.60, 0.85))  # noqa: E731
    print("MONTH_CUTS_AV =", q(months))
    print("YEAR_CUTS_AV =", q(years))


if __name__ == "__main__":
    main()
