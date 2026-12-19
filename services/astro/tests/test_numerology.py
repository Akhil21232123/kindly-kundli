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
