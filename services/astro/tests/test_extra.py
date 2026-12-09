
from fastapi.testclient import TestClient

from app.extra import kalesh, relation, squad, tension
from app.main import app

H = {"x-service-secret": "dev-secret"}
BLR = 1277333
client = TestClient(app)


def P(d, t=None):
    return {"birth_date": d, "birth_time": t, "place_id": BLR}


def test_relations_are_symmetric():
    for a in range(12):
        for b in range(12):
            assert relation(a, b) == relation(b, a)
    assert relation(0, 5) == "six_eight" and relation(0, 7) == "six_eight"
    assert relation(0, 6) == "opposition"
    assert relation(0, 4) == "trine"


def test_tension_signs():
    assert tension("Mars", 0, "Moon", 5)[1] > 0          # 6/8 clash
    assert tension("Venus", 0, "Venus", 4)[1] < 0        # trine = harmony
    assert tension("Mars", 3, "Moon", 3)[1] > tension("Sun", 3, "Mercury", 3)[1]  # malefic conjunction


def test_kalesh_requires_auth():
    assert client.post("/kalesh", json={"a": P("2000-05-14"), "b": P("2001-11-02")}).status_code == 401


def test_kalesh_deterministic_and_bounded():
    at = "2026-12-09T12:00:00+05:30"
    body = {"a": P("2000-05-14", "10:30"), "b": P("2001-11-02"), "at": at}
    r1 = client.post("/kalesh", json=body, headers=H).json()
    r2 = client.post("/kalesh", json=body, headers=H).json()
    assert r1["level"] == r2["level"] and r1["cause"] == r2["cause"]
    assert 1 <= r1["level"] <= 10
    # Moon Kanya (5) vs Moon Mesha (0): a 6/8 position, the strongest natal clash here
    assert r1["cause"]["relation"] == "six_eight"
    assert {r1["cause"]["p1"]["planet"], r1["cause"]["p2"]["planet"]} == {"Moon"}
    assert all(c["tension"] > 0 for c in r1["top"])


def test_kalesh_calm_pair_scores_low():
    # Synthetic charts: everything in trine/same element -> no positive tension from natal pairs
    def chart(s):
        return {"planets": [{"planet": p, "sign_index": s, "retrograde": False}
                            for p in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu")]}
    tr = {p: {"sign_index": 8, "retrograde": False} for p in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu")}
    out = kalesh(chart(0), chart(4), tr)
    assert out["level"] <= 3


def test_squad_endpoint_roles_and_matrix():
    members = [P("2000-05-14", "10:30"), P("2001-11-02"), P("1999-02-20"), P("2002-08-09", "06:15")]
    r = client.post("/squad", json={"members": members}, headers=H)
    assert r.status_code == 200
    d = r.json()
    assert d["n"] == 4 and len(d["pairs"]) == 6
    assert sorted(d["roles"]) == sorted(["glue", "drama_starter", "peacemaker", "planner"])
    assert all(d["matrix"][i][j] == d["matrix"][j][i] for i in range(4) for j in range(4) if i != j)
    assert 0 <= d["group_score_100"] <= 100
    # group score is the mean of pairwise scores
    assert d["group_score_100"] == round(sum(p["score_100"] for p in d["pairs"]) / 6)


def test_squad_size_limits():
    assert client.post("/squad", json={"members": [P("2000-05-14")] * 2}, headers=H).status_code == 422
    assert client.post("/squad", json={"members": [P("2000-05-14")] * 7}, headers=H).status_code == 422


def test_squad_six_everyone_gets_a_role_and_one_glue():
    members = [P(d) for d in ("2000-05-14", "2001-11-02", "1999-02-20", "2002-08-09", "1998-03-03", "2003-12-25")]
    d = client.post("/squad", json={"members": members}, headers=H).json()
    assert all(d["roles"]) and d["roles"].count("glue") == 1
    assert {"drama_starter", "peacemaker", "planner", "chaos_agent"} <= set(d["roles"])


def test_squad_pure_function_is_deterministic():
    from app.extra import _chart, P as PM
    charts = [_chart(PM(**P(d))) for d in ("2000-05-14", "2001-11-02", "1999-02-20")]
    assert squad(charts) == squad(charts)
