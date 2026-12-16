"""Measure the cut-offs of the Ask topics that are not life areas (ask.TOPIC_CUTS: marriage, business).

Same method as calibrate_areas.py: sampled birth charts (half without birth time), twelve mid-month rows of every year
2020-2034, totals at the 15/45/85 % quantiles and month pushes at 20/80 %. Paste the result into ask.TOPIC_CUTS.
Run: cd services/astro && python -m scripts.calibrate_ask
"""
import random
from datetime import date, datetime, time
from zoneinfo import ZoneInfo

from app.ask import BUSINESS, MARRIAGE
from app.chart2 import compute_chart_v2, mahadashas
from app.engine import BirthInput
from app.year import gochar, lagna_transit, positions, running_dasha
from app.year_areas import _natal, area_scores


def main(n: int = 400, seed: int = 11, years=range(2020, 2035)) -> None:
    rnd = random.Random(seed)
    pos = {(y, m): positions(date(y, m, 15)) for y in years for m in range(1, 13)}
    areas = (MARRIAGE, BUSINESS)
    totals = {a["key"]: [] for a in areas}
    pushes = {a["key"]: [] for a in areas}
    for i in range(n):
        d = date(1980, 1, 1).toordinal() + rnd.randrange(365 * 30)
        t = time(rnd.randrange(24), rnd.randrange(60)) if i % 2 == 0 else None
        c = compute_chart_v2(BirthInput(date.fromordinal(d), t, 28.61, 77.21, "Asia/Kolkata"))
        ms, av = c["moon"]["sign_index"], c["ashtakavarga"]
        lagna = c["lagna"]["sign_index"] if c["time_known"] else None
        mahas = mahadashas(c["dasha"]["moon_lon"], datetime.fromisoformat(c["dasha"]["birth_utc"]), cycles=2)
        nat = _natal(c)
        for y in years:
            months = []
            for m in range(1, 13):
                g = gochar(ms, pos[(y, m)], av)
                row = {"month": m, **g, "dasha": running_dasha(mahas, datetime(y, m, 15, tzinfo=ZoneInfo("UTC")))}
                if lagna is not None:
                    row["lagna"] = lagna_transit(lagna, g["grahas"])
                months.append(row)
            for a in areas:
                s = area_scores(a, months, nat)
                totals[a["key"]].append(s["total"])
                pushes[a["key"]] += s["push"]
    q = lambda xs, fs: tuple(round(sorted(xs)[int(len(xs) * f)], 2) for f in fs)
    for a in areas:
        k = a["key"]
        h, p = q(pushes[k], (0.20, 0.80))
        print(f'    "{k}": {{"total": {q(totals[k], (0.15, 0.45, 0.85))}, "hard": {h}, "peak": {p}}},')


if __name__ == "__main__":
    main()
