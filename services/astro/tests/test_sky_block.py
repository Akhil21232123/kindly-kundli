from datetime import date, time
from app.engine import BirthInput, compute_chart


def test_sky_block_and_moon_yoni_gana():
    c = compute_chart(BirthInput(date(2003, 4, 14), time(22, 40), 26.9124, 75.7873, "Asia/Kolkata"))
    assert c["moon"]["nakshatra"] == "Uttara Phalguni"
    assert (c["moon"]["yoni"], c["moon"]["gana"]) == ("Cow", "Manushya")
    sky = c["sky"]
    assert set(sky["bodies"]) == {"Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"}
    ra, dec = sky["bodies"]["Moon"]
    assert abs(ra - 177.03) < 0.05 and abs(dec - 6.43) < 0.05
    assert 0 <= sky["lst"] < 360 and sky["lat"] == 26.9
