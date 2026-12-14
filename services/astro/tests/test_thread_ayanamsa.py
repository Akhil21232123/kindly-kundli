"""Regression: Swiss Ephemeris sidereal mode is thread-local; API requests run in worker threads."""
import threading
from datetime import date, time

from app.engine import BirthInput, compute_chart


def test_lahiri_in_worker_thread():
    b = BirthInput(date(2003, 4, 14), time(22, 40), 26.91962, 75.78781, "Asia/Kolkata")
    out = []
    t = threading.Thread(target=lambda: out.append(compute_chart(b)))
    t.start(); t.join()
    c = out[0]
    assert abs(c["ayanamsa"] - 23.903) < 0.01      # Lahiri, not Fagan-Bradley (24.79)
    assert c["moon"]["rashi"] == "Kanya" and c["moon"]["pada"] == 2
