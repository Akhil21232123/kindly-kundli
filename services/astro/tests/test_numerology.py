from datetime import date

from fastapi.testclient import TestClient

from app import numerology as n
from app.main import app

H = {"x-service-secret": "dev-secret"}
client = TestClient(app)


def test_reduce_and_core_numbers():
    d = date(2001, 8, 21)
    assert n.mulank(d) == 3                      # 21 → 3
    assert n.bhagyank(d) == 5                    # 2+0+0+1+0+8+2+1 = 14 → 5
    assert n.reduce(29) == 2 and n.reduce(9) == 9 and n.reduce(10) == 1


def test_chaldean_name_number():
    # R2 I1 Y1 A1 = 5 ; S3 H5 A1 R2 M4 A1 = 16 → total 21 → 3
    assert n.name_total("Riya") == 5
    assert n.name_total("Riya Sharma") == 21
    assert n.reduce(n.name_total("Riya Sharma")) == 3
    assert n.name_total("R1ya!") == n.name_total("Rya")  # digits and punctuation ignored


def test_personal_year_and_relations():
    d = date(2001, 8, 21)
    assert n.personal_year(d, 2027) == n.reduce(3 + 8 + n.reduce(2027))
    assert n.relation(1, 2) == "friend"           # Surya and Chandra are mutual friends
    assert n.relation(1, 8) == "enemy"            # Surya and Shani
    assert n.relation(3, 3) == "friend"
    for a in range(1, 10):
        for b in range(1, 10):
            assert n.relation(a, b) == n.relation(b, a)  # symmetric by construction


def test_domains_and_endpoint():
    r = client.post("/numerology", headers=H, json={"domain": "business", "full_name": "Riya Sharma", "birth_date": "2001-08-21",
                                                     "year": 2027, "business_name": "Apocalypse"})
    assert r.status_code == 200
    j = r.json()
    assert j["core"]["mulank"] == {"number": 3, "graha": "Guru"}
    assert j["business"]["business_name"]["number"] in range(1, 10)
    love = client.post("/numerology", headers=H, json={"domain": "love", "full_name": "Riya", "birth_date": "2001-08-21", "year": 2027,
                                                        "partner_date": "2000-02-11"}).json()
    assert love["love"]["partner"]["mulank"]["number"] == 2
    life = client.post("/numerology", headers=H, json={"domain": "life", "full_name": "Riya", "birth_date": "2001-08-21", "year": 2027}).json()
    assert [y["year"] for y in life["life"]["next_years"]] == [2028, 2029]
    assert client.post("/numerology", json={"domain": "life", "full_name": "x", "birth_date": "2001-08-21", "year": 2027}).status_code == 401


def test_place_endpoint():
    r = client.get("/place/1277333", headers=H)
    assert r.status_code == 200 and r.json()["tz"] == "Asia/Kolkata"
    assert client.get("/place/1", headers=H).status_code == 404


# ---- detailed reading (₹29, 22 Dec) ----
from app.numerology import deep, lo_shu, pinnacles, reading, remedies  # noqa: E402


def test_lo_shu_driver_conductor():
    # 23-07-1998: digits 2,3,7,1,9,9,8 + Bhagyank 3 + Mulank 5 (two-digit day)
    g = lo_shu(date(1998, 7, 23))
    counts = {c["number"]: c["count"] for row in g["grid"] for c in row}
    assert counts == {1: 1, 2: 1, 3: 2, 4: 0, 5: 1, 6: 0, 7: 1, 8: 1, 9: 2}
    assert g["missing"] == [4, 6]
    assert [r["number"] for r in g["repeated"]] == [3, 9]
    assert "will" in g["planes_full"] and "emotional" in g["planes_full"]
    assert [[c["number"] for c in row] for row in g["grid"]] == [[4, 9, 2], [3, 5, 7], [8, 1, 6]]


def test_lo_shu_single_digit_day_not_doubled():
    # 05-01-2000: digits 5,1,2 + Bhagyank 8; the day is already in the grid, so the Mulank is not added again
    counts = {c["number"]: c["count"] for row in lo_shu(date(2000, 1, 5))["grid"] for c in row}
    assert counts[5] == 1 and counts[8] == 1 and counts[1] == 1 and counts[2] == 1
    assert sum(counts.values()) == 4


def test_pinnacles_ages_and_numbers():
    p = pinnacles(date(1998, 7, 23))  # life path 3; month 7, day 5, year 27 -> 9
    assert [x["number"] for x in p] == [3, 5, 8, 7]
    assert (p[0]["from_age"], p[0]["to_age"]) == (0, 33)
    assert (p[1]["from_age"], p[1]["to_age"]) == (34, 42)
    assert p[3]["to_age"] is None


def test_remedies_merge_same_graha():
    # 01-01-2008: Mulank 1, Bhagyank 1+1+2+8 = 12 -> 3: two grahas
    r = remedies(date(2008, 1, 1))
    assert [x["graha"] for x in r] == ["Surya", "Guru"]
    # 10-01-1997: Mulank 1, Bhagyank 1+1+1+9+9+7 = 28 -> 1: one entry, both roles
    one = remedies(date(1997, 1, 10))
    assert len(one) == 1 and one[0]["roles"] == ["mulank", "bhagyank"] and one[0]["day"] == "Sunday"


def test_reading_carries_deep():
    r = reading("life", "Rohan Mehta", date(1998, 7, 23), 2027)
    assert set(r["deep"]) == {"lo_shu", "pinnacles", "remedies"}
    assert deep(date(1998, 7, 23)) == r["deep"]
