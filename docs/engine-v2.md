# Engine v2: rules, conventions and the findings contract

Code: `services/astro/app/chart2.py` (natal chart), `services/astro/app/synastry.py` (pair findings).
Tests: `services/astro/tests/test_v2.py`. Endpoints: `POST /v2/chart`, `POST /v2/match` (same auth and body as `/chart` and `/match`).

The AI writer may only turn **findings** (section 4) into prose. It must not add any astrological claim
that is not in a finding's `title`/`evidence`, must not show the Varna label, and must keep "For entertainment only".

---

## 1. Base conventions

| Item | Convention |
|---|---|
| Ephemeris | Swiss Ephemeris, built-in Moshier (`engine.py`), unchanged from v1 |
| Zodiac | Sidereal, Lahiri ayanamsa |
| Nodes | Mean node. Ketu = Rahu + 180°. Both always flagged retrograde |
| Houses | Whole sign from lagna. "House n from X" counts X's sign as 1 |
| Unknown birth time | Charts are cast for 12:00 local. No lagna, house, house-lord, D9-lagna or Panch Mahapurusha facts are produced. Overlays use **Chandra lagna** (Moon sign) and say so in evidence. Dasha is marked `approximate: true` |
| Determinism | Every function is pure. Charts are LRU-cached (4096) by (date, time, lat, lon rounded 4 dp, tz); callers get a deep copy |

## 2. Natal chart (`compute_chart_v2(BirthInput, on_date=None)`)

Returns every v1 `compute_chart` field (v1 consumers keep working; `planets` and `lagna` are supersets) plus:

### 2.1 Per planet (Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu)
`sidereal_lon, sign, sign_index, degree, nakshatra, nakshatra_index, pada, nakshatra_lord, house (null without time),
dignity, retrograde, combust, aspects {signs, houses|null, planets}, navamsa_sign`.

**Dignity** (BPHS). Precedence: exalted > debilitated > moolatrikona > own > compound relation with the sign lord.

| Planet | Exalted (deep °) | Debilitated | Moolatrikona | Own |
|---|---|---|---|---|
| Sun | Aries 10 | Libra | Leo 0–20 | Leo |
| Moon | Taurus 3 | Scorpio | Taurus 3–30 | Cancer |
| Mars | Capricorn 28 | Cancer | Aries 0–12 | Aries, Scorpio |
| Mercury | Virgo 15 | Pisces | Virgo 15–20 | Gemini, Virgo |
| Jupiter | Cancer 5 | Capricorn | Sagittarius 0–10 | Sagittarius, Pisces |
| Venus | Pisces 27 | Virgo | Libra 0–15 | Taurus, Libra |
| Saturn | Libra 20 | Aries | Aquarius 0–20 | Capricorn, Aquarius |
| Rahu / Ketu | Taurus / Scorpio | Scorpio / Taurus | – | – (else "neutral") |

Exaltation/debilitation are by whole sign, except shared signs: Moon in Taurus 0–3° exalted, 3–30° moolatrikona;
Mercury in Virgo 0–15° exalted, 15–20° moolatrikona, 20–30° own. Node exaltation follows the Taurus/Scorpio school
(some use Gemini/Sagittarius).

**Compound relation (Panchadha Maitri)** = natural (Naisargika) + temporary (Tatkalika).
Natural friends: Sun {Moon, Mars, Jupiter}; Moon {Sun, Mercury}; Mars {Sun, Moon, Jupiter}; Mercury {Sun, Venus};
Jupiter {Sun, Moon, Mars}; Venus {Mercury, Saturn}; Saturn {Mercury, Venus}.
Natural enemies: Sun {Venus, Saturn}; Moon {}; Mars {Mercury}; Mercury {Moon}; Jupiter {Mercury, Venus};
Venus {Sun, Moon}; Saturn {Sun, Moon, Mars}. Everything else neutral.
Temporary friend = sign lord sits in the 2, 3, 4, 10, 11 or 12th sign from the planet.
Friend+friend = great friend; neutral+friend = friend; enemy+friend = neutral; friend+enemy = neutral;
neutral+enemy = enemy; enemy+enemy = great enemy.

**Combustion**: angular distance from the Sun strictly less than: Moon 12°, Mars 17°, Mercury 14° (12° if retrograde),
Jupiter 11°, Venus 10° (8° if retrograde), Saturn 15°. Sun, Rahu, Ketu are never combust.

**Graha drishti** (counted from the planet's sign): all planets 7th; Mars also 4th, 8th; Jupiter 5th, 9th;
Saturn 3rd, 10th. Rahu/Ketu: 7th only (the 5th/9th node aspects are a minority school and not used).

**Navamsa (D9)**: `floor(lon / 3°20') mod 12`, identical to the classical rule (movable signs start from themselves,
fixed from the 9th, dual from the 5th). `navamsa.vargottama` lists planets with the same D1 and D9 sign.
Without birth time `navamsa.lagna` is null and `navamsa.moon_uncertain` is true when the Moon's D9 changes during the day.

### 2.2 House lords (time known only)
`house_lords[i] = {house, sign, lord, lord_in_house}`; null without birth time.

### 2.3 Vimshottari dasha
- Order and years: Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17 (= 120).
  Nakshatra *n* (0 = Ashwini) is ruled by `order[n mod 9]`.
- Balance at birth = lord's years × (1 − elapsed fraction of the Moon's nakshatra).
- **Year = 365.25 days** (Julian year; Jagannatha Hora default). No 360-day years.
- `mahadashas`: 9 periods; the first starts *before* birth at its virtual start so its antardashas line up.
- Antardasha: starts with the maha lord, then in order; length = maha years × sub years / 120.
- `current_dasha(chart, on_date)` → `{maha, antar, maha_start, maha_end, start, end, approximate}` at 00:00 UTC
  of `on_date`; wraps into a second 120-year cycle; null before birth.
- With `on_date`, `dasha.antardashas` covers the maha running on that date and the next one, and `dasha.current` is set.
  The endpoints use today's date.

### 2.4 Yogas (`yogas[]`: `{name, present, evaluated, rule, evidence, strength?, planet?, cancelled?, needs_birth_time?}`)
| Yoga | Exact rule used | Needs time |
|---|---|---|
| Gajakesari | Jupiter in 1/4/7/10 from Moon (basic form, no strength conditions) | no |
| Budhaditya | Sun and Mercury in the same sign. `strength` = "strong" if Mercury not combust (orbs above), else "weak" | no |
| Chandra-Mangal | Moon and Mars in the same sign or mutually 7th | no |
| Ruchaka / Bhadra / Hamsa / Malavya / Shasha | Mars / Mercury / Jupiter / Venus / Saturn in own or exaltation **sign** and in 1/4/7/10 from lagna. `evaluated:false` without time | yes |
| Neecha Bhanga (per debilitated planet) | Any of: (a) lord of the debilitation sign, (b) lord of the planet's exaltation sign, (c) the planet exalted in the debilitation sign, is in 1/4/7/10 from lagna or Moon (Moon only without time) | partly |
| Kemadruma | No Mars/Mercury/Jupiter/Venus/Saturn in 2nd or 12th from Moon (Sun, Rahu, Ketu ignored). `cancelled` if any of those five is in 1/4/7/10 from Moon (incl. with the Moon) or from lagna | partly |
| Adhi | At least two of Mercury/Jupiter/Venus in 6/7/8 from Moon. `strength` "full" (3) or "partial" (2) | no |

### 2.5 Manglik (`manglik`)
Mars in 1, 2, 4, 7, 8, 12 counted separately from lagna (`from_lagna`, null without time), Moon (`from_moon`)
and Venus (`from_venus`). `flag` = from lagna if time known, else from Moon (same as v1 `mangal_dosh.flag`).
Chart cancellations (`cancellations[]`, each `{rule, evidence}`):
`mars_own_or_exalted_sign` (Mars in Aries, Scorpio or Capricorn), `mars_conjunct_jupiter` (same sign),
`mars_aspected_by_jupiter` (Mars in 5th/7th/9th from Jupiter). `effective = flag and no cancellation`.
Mutual cancellation (both partners flagged) is applied in synastry.

## 3. Synastry (`compatibility_v2(chart_a, chart_b, on_date, symmetric=True, gm=None)`)

### 3.1 Guna Milan and dosha cancellation
The /36 total comes from `match.guna_milan` and is **never modified**. `dosha_cancellations`:
- Nadi cancelled if: same rashi + different nakshatra; same nakshatra + different rashi; same nakshatra and rashi + different pada.
- Bhakoot cancelled if: both Moon-sign lords are the same planet; or the lords are natural mutual friends.
- `adjusted_total` = total + 8 (Nadi cancelled) + 7 (Bhakoot cancelled). Report it as a separate "adjusted reading" only.

### 3.2 House overlays
Guest planets are placed in the host's whole-sign houses from the host lagna, or from the host Moon sign when the host's
time is unknown. All placements are returned in `overlays`; findings are produced only for the rules below.
Id: `overlay.{guest}_{planet}_in_{host}_{house}`.

| Guest planet | 1 | 5 | 7 | 8 | 11 |
|---|---|---|---|---|---|
| Venus | chemistry +2 | chemistry +2 | long_term +2 | chemistry +1 | strength +1 |
| Mars | chemistry +1 | chemistry +2 | fights −1 | chemistry +1 | strength +1 |
| Moon | emotions +2 | emotions +1 | long_term +1 | emotions −1 | strength +1 |
| Saturn | red_flag −1 | chemistry −1 | long_term +1 | fights −1 | long_term +1 |
| Jupiter | strength +1 | strength +1 | long_term +2 | – | money +1 |
| Sun | strength +1 | chemistry +1 | long_term +1 | – | – |
| Rahu | red_flag −1 | red_flag −1 | red_flag −1 | – | – |

`needs_birth_time` = true and confidence high when the host lagna is used; false and confidence medium with Chandra lagna.

### 3.3 Inter-chart contacts (by sign; both directions)
| Id pattern | Rule | Topic / polarity |
|---|---|---|
| `contact.{x}_venus_conj_{y}_mars` | same sign | chemistry +2 |
| `contact.{x}_venus_opp_{y}_mars` | 7th | chemistry +2 |
| `contact.{x}_venus_trine_{y}_mars` | Venus 5th/9th from Mars | chemistry +1 |
| `contact.{y}_mars_aspects_{x}_venus` | Venus 4th/8th from Mars (Mars drishti) | chemistry +1 |
| `contact.{x}_venus_6_8_{y}_mars` | Venus 6th from Mars | fights −1 |
| `contact.moon_moon_same_element` / `_compatible_element` / `_clashing_element` | element same / fire-air or earth-water / other | emotions +2 / +1 / −1 |
| `contact.moon_moon_both_movable` / `_both_fixed` | both Moons movable / fixed | fights −1 |
| `contact.{x}_sun_conj_{y}_moon` / `_opp_` / `_trine_` / `_6_8_` | same / 7th / 5-9th / 6-8th | strength +2 / long_term +1 / strength +1 / fights −1 |
| `contact.{x}_saturn_{conj\|aspect}_{y}_moon` | Saturn conjunct or drishti (3/7/10) | emotions −1 |
| `contact.{x}_saturn_{conj\|aspect}_{y}_venus` | same | chemistry −1 |
| `contact.{x}_jupiter_{conj\|aspect}_{y}_moon` / `_venus` | Jupiter conjunct or drishti (5/7/9) | emotions +1 / long_term +1 |
| `contact.{x}_mars_{conj\|aspect}_{y}_moon` | Mars conjunct or drishti (4/7/8) | fights −1 |
| `contact.{x}_rahu_conj_{y}_moon` / `_venus` | Rahu conjunct only | red_flag −1 |

Conjunction weight 0.7, aspect weight 0.55.

### 3.4 7th lord, D9, Manglik, dasha
- `seventh.{y}_{lagna|moon}_is_{x}_7th`: Y's lagna (Moon sign if Y time unknown) = X's 7th sign → long_term +2. Needs X's time.
- `seventh.{x}_7th_lord_in_{y}_{h}`: sign of X's 7th lord counted from Y's lagna/Chandra lagna; h in 1/5/7/11 → +1, 6/8/12 → −1.
- `d9.lagna_harmony` (+1, +2 if same element *and* friendly lords), `d9.lagna_6_8` (−1), `d9.lagna_lords_enemies` (−1). Both times required.
- `manglik.mutual_cancel` (strength +1, both flagged), `manglik.one_sided_{a|b}` (red_flag −1, effective and partner not flagged),
  `manglik.cancelled_{a|b}` (strength 0, flagged but cancelled in own chart).
- Dasha (`dasha_overlap`): heavy maha lords = Saturn, Rahu, Ketu; supportive = Jupiter, Venus, Mercury, Moon.
  `timing.both_heavy_dasha` (−2), `timing.{a|b}_heavy_dasha` (−1), `timing.both_supportive_dasha` (+1),
  `timing.venus_period_active` (+1, Venus maha or antar for either). Confidence low if either time unknown.

### 3.5 Guna-derived findings
`guna.yoni_high|low` (chemistry ±1, score ≥3 / ≤1), `guna.maitri_high|low` (communication ±1, ≥4 / ≤1),
`guna.gana_high|low` (fights ±1, ≥5 / ≤1), `guna.nadi_dosha` (family −2), `guna.bhakoot_dosha` (red_flag −1),
`guna.{nadi|bhakoot}_dosha_cancelled` (strength +1), `guna.total_good` (≥25: +1, ≥32: +2), `guna.total_low` (<18: red_flag −1).
Varna is never turned into a finding.

## 4. Findings contract (for the AI writer)

```json
{
  "id": "overlay.b_venus_in_a_7",        // stable slug, unique within a response
  "topic": "long_term",                    // chemistry|communication|emotions|fights|money|long_term|family|timing|red_flag|strength
  "polarity": 2,                           // -2..+2 (0 = informational)
  "weight": 0.9,                           // 0..1, importance of the rule
  "title": "B's Venus sits in A's partnership house",   // plain English, <= 12 words
  "evidence": ["B's Venus 11.87° Capricorn", "falls in A's house 7 counted from A's lagna (Cancer)", "rule: whole-sign house overlay"],
  "needs_birth_time": true,                // the fact depends on a birth time
  "confidence": "high"                     // high|medium|low
}
```
- Sorted by `weight × |polarity|` descending, ties by `id`.
- Confidence: high = exact facts; medium = Chandra lagna substitute or Moon nakshatra uncertain; low = Moon sign
  uncertain (time unknown and Moon changed sign that day) or dasha from an unknown birth time.
- "A"/"B" in titles and evidence are the request's `a` and `b`; the writer substitutes nicknames.

`summary = {counts: {topic: {positive, negative, neutral}}, total, chemistry_index, chemistry_index_formula}`.

**Chemistry index** (0–100): `round(50 + 50 × (P − N) / (P + N + 4))`, where
P = Σ weight × polarity × c over positive findings, N = Σ weight × |polarity| × c over negative ones,
c = 1.0 / 0.8 / 0.5 for high / medium / low confidence, and `timing` findings excluded.
∂/∂P = (2N+4)/D² > 0 and ∂/∂N = −(2P+4)/D² < 0, so it is strictly monotonic; bounded in (0, 100); no findings → 50.
The headline number stays the Guna Milan /36.

## 5. Response shapes
- `POST /v2/chart` → v2 chart with `dasha.current` and `dasha.antardashas` as of today.
- `POST /v2/match` → `{a, b, guna_milan (identical to /match), compatibility: {findings, summary, dosha_cancellations,
  dasha_overlap, manglik, overlays}}`.

## 6. Validation (tests/test_v2.py)
| Source | What matched |
|---|---|
| saravali.github.io/astrology/dasa_balance.html (6 Jul 1935, 05:38:16 UT, Tibet) | Moon 140.612° vs 140°37′ published; Sun mahadasha 1944-08-04 vs 1 Aug 1944 (3 days; page itself says methods differ 2–3 days) |
| jagannathhora.com Vimshottari step-by-step (Moon 104.454167°) | Saturn balance 3.152813 y, elapsed 83.4062%, Saturn-Saturn bhukti 3.0083 y |
| astrosage.com Modi chart (17 Sep 1950 11:00 Mehsana) | Asc Scorpio 1°09′, Moon 8°48′ Anuradha-2, combust/retro flags, Saturn balance 11y2m12d, maha dates within 2 days (Saturn ends 30/11/61 → 28/11/61) |
| drikpanchang.com Modi analysis (09:35 Vadnagar) | Libra lagna, Moon MD 2013-02-12 – 2023-02-12, Mercury AD 2018-12-13 – 2020-05-14 (within 1 day), Venus vargottama, Gajakesari, Neecha Bhanga, Budhaditya |
| hindutone.com navamsa explainer | Leo 17°45′→Virgo, Scorpio 2°10′→Cancer, Aquarius 25°→Taurus; vargottama ranges |

Known residual differences: ~1–3 days on dasha dates from ephemeris (Moshier vs Swiss files), ayanamsa variant and
year length. Synastry weights/polarities are product conventions, not classical scores.

## Engine v5 additions (15 Dec 2026, additive: old fields unchanged)
Conventions: sidereal **true Lahiri** (Swiss Ephemeris `FLG_SIDEREAL`, nutation included), **mean nodes** everywhere
(chart, gochar, daily; Vimshottari depends only on the Moon), whole-sign houses, 365.25-day dasha years, Moshier ephemeris.

Audit fixes: Yoni Horse–Deer = 3 (was 1); v1/v2 sign split at 29.99996° (longitudes rounded once, before the sign);
the tropical "sun sign" no longer reaches the writer (indianText turned it into a wrong rashi); Gajakesari void when Guru
is debilitated or combust; Budhaditya void when Budh is combust (stricter than Drik, documented); Neecha Bhanga adds
"debilitation lord aspects it" and "exalted in navamsa"; Kemadruma also cancelled by Guru's aspect on the Moon.

`/v2/chart` adds: `ashtakavarga` {bav per graha by sign, sav, lagna_included, par}, `moon_nakshatra` / `lagna_nakshatra`
{lord, deity, symbol, theme, gana, pada, pada_navamsa}, `moon_dispositor`, `lagna_lord`, `conventions`, and yogas
Raja, Yogakaraka, Dhana, Viparita Raja (Harsha/Sarala/Vimala), Parivartana (Maha/Khala/Dainya), each with rule + evidence
(lagna yogas are `evaluated: false` without birth time). BAV tables: BPHS ch. 66 (totals 48/49/39/54/56/52/39 = 337).

`/v2/year` adds per graha `bindus`, `bindu_strength`, `av_effect` (= 0.5 × house rule + (bindus − par)/par); the month
score/band use it (`weighting: "ashtakavarga"`, cut-offs re-measured: services/astro/scripts/calibrate_av.py); per month
`dasha` {maha, antar, pratyantar} and, with birth time, `lagna` {houses, double_transit}; year `lagna.double_transit`.

`/engage/transits` adds degree/nakshatra/pada per graha, `panchang` (tithi, vara, nakshatra, yoga, karana at sunrise,
New Delhi; sunrise, sunset, Rahu Kaal), `ingress` and `stations` since the previous day.
