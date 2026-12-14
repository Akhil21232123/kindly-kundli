from datetime import date, time

from app.chart2 import compute_chart_v2
from app.engine import BirthInput
from app.year import BASE, GOOD, VEDHA, band, gochar, positions, shani_phase, year_ahead

RIYA = BirthInput(date(2003, 4, 14), time(22, 40), 26.9124, 75.7873, "Asia/Kolkata")


def test_tables_are_classical():
    assert GOOD["Jupiter"] == {2, 5, 7, 9, 11} and GOOD["Saturn"] == {3, 6, 11}
    assert all(set(VEDHA[g]) <= GOOD[g] for g in VEDHA)  # vedha points only exist for good houses
    assert BASE["Saturn"] == -0.5


def test_shani_phases():
    assert shani_phase(5, 4) == "sade_sati_rising"   # Saturn 12th from Kanya Moon
    assert shani_phase(5, 5) == "sade_sati_peak"
    assert shani_phase(5, 6) == "sade_sati_setting"
    assert shani_phase(5, 8) == "kantaka_shani"      # 4th
    assert shani_phase(5, 0) == "ashtama_shani"      # 8th
    assert shani_phase(5, 9) is None


def test_vedha_blocks_good_result():
    pos = positions(date(2027, 3, 15))
    g = gochar(5, pos)["grahas"]
    for name, row in g.items():
        if row["vedha_by"]:
            assert row["good"] and row["effect"] == 0
            assert g[row["vedha_by"]]["house"] == VEDHA[name][row["house"]]


def test_year_2027_known_events():
    y = year_ahead(compute_chart_v2(RIYA), 2027)
    assert len(y["months"]) == 12 and 1 <= y["best_month"] <= 12
    # Saturn enters Mesha in mid-2027 (sidereal Lahiri) and Jupiter moves into Karka early in the year
    sat = [i for i in y["ingresses"] if i["graha"] == "Saturn"]
    assert sat and sat[0]["to"] == "Mesha" and sat[0]["date"].startswith("2027-0")
    assert any(i["graha"] == "Jupiter" and i["to"] == "Karka" for i in y["ingresses"])
    assert any(r["graha"] == "Mercury" for r in y["retrogrades"])
    # Rahu mahadasha with the Jupiter antardasha starting in Feb 2027 for this chart
    assert [p["antar"] for p in y["dasha"]] == ["Rahu", "Jupiter"]
    assert y["months"][6]["shani"] == "ashtama_shani"
    assert {m["band"] for m in y["months"]} <= {"heavy", "testing", "mixed", "good", "strong"}


def test_band_cuts():
    assert band(-0.9) == "heavy" and band(0.9) == "strong" and band(0.0) == "good"
