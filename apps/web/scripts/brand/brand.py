#!/usr/bin/env python3
"""
Brand assets for design v3 "Instrument" (docs/design-v3.md §6). Run from anywhere:

    python3 apps/web/scripts/brand/brand.py            # everything
    python3 apps/web/scripts/brand/brand.py marks icons fonts og

Writes:
  public/brand/mark.svg, public/brand/mark-paper.svg      the line-drawn Saturn (ink / paper on ink)
  src/app/icon.svg, src/app/icon.png, src/app/apple-icon.png, public/icon-{64,180,192,512}.png
  src/app/opengraph-image.png (1200×630), typeset like a technical-report cover
  src/fonts/og/*.ttf   static TTFs for next/og share cards (Satori reads ttf/otf/woff only, and no variable axes):
                       Archivo instanced at wdth 70 / wght 820 (condensed display), Plex Mono 400/500, Plex Sans 400/600, ₹ glyph

Needs: rsvg-convert + ImageMagick `convert` (icons), Python Playwright + Chrome/Chromium (OG).
The OG dial is pure geometry (ticks, signs, nakshatras): no planets, so no fake positions.
"""
import math, os, shutil, subprocess, sys, tempfile
from pathlib import Path

WEB = Path(__file__).resolve().parents[2]
PAPER, PAPER2, INK, INK3, SIGNAL, SIGNAL_INK = "#F2EFE6", "#E8E4D8", "#14130F", "#5F5B52", "#FF4A1C", "#B02D0A"
RULE = "rgba(20,19,15,0.16)"

# ---------------------------------------------------------------- mark (mirrors components/instrument/SaturnMark.tsx)
def mark_svg(stroke, planet_fill, bg=None, size=48, pad=0):
    vb = f"{-pad} {-pad} {48 + 2 * pad} {48 + 2 * pad}"
    back = f'<rect x="{-pad}" y="{-pad}" width="{48 + 2 * pad}" height="{48 + 2 * pad}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{vb}">{back}'
            f'<g fill="none" stroke="{stroke}" stroke-width="2.4" stroke-linecap="square">'
            f'<ellipse cx="24" cy="24" rx="21" ry="7.2" transform="rotate(-18 24 24)"/>'
            f'<circle cx="24" cy="24" r="12.2" fill="{planet_fill}"/>'
            f'<path d="M43.97 17.51A21 7.2 -18 0 1 4.03 30.49"/></g>'
            f'<circle cx="34.6" cy="28.4" r="2.6" fill="{SIGNAL}"/></svg>\n')

def marks():
    (WEB / "public/brand").mkdir(parents=True, exist_ok=True)
    (WEB / "public/brand/mark.svg").write_text(mark_svg(INK, PAPER))
    (WEB / "public/brand/mark-paper.svg").write_text(mark_svg(PAPER, INK, bg=INK, pad=6))
    # favicon: the mark on a paper tile (no transparency: reads on dark browser chrome too)
    (WEB / "src/app/icon.svg").write_text(mark_svg(INK, PAPER, bg=PAPER, pad=1.5))
    print("marks ok")

# ---------------------------------------------------------------- icons
def icons():
    for tool in ("rsvg-convert", "convert"):
        if not shutil.which(tool): sys.exit(f"missing {tool}")
    t = Path(tempfile.mkdtemp())
    src = t / "m.svg"; src.write_text(mark_svg(INK, PAPER))
    def mk(s, pct, out):
        inner = s * pct // 100
        subprocess.run(["rsvg-convert", "-w", str(inner), "-h", str(inner), str(src), "-o", str(t / "m.png")], check=True)
        subprocess.run(["convert", "-size", f"{s}x{s}", f"xc:{PAPER}", str(t / "m.png"), "-gravity", "center", "-composite",
                        "-strip", "-depth", "8", "-define", "png:color-type=2", str(out)], check=True)
    mk(64, 92, WEB / "src/app/icon.png")
    mk(180, 74, WEB / "src/app/apple-icon.png")
    mk(64, 92, WEB / "public/icon-64.png")
    mk(180, 74, WEB / "public/icon-180.png")
    mk(192, 70, WEB / "public/icon-192.png")   # maskable-safe: mark inside the central 80%
    mk(512, 70, WEB / "public/icon-512.png")
    shutil.rmtree(t)
    print("icons ok")

# ---------------------------------------------------------------- fonts for next/og
def fonts():
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    src, out = WEB / "src/fonts", WEB / "src/fonts/og"
    out.mkdir(parents=True, exist_ok=True)
    for name, wdth, wght in (("archivo-cond-820", 70, 820), ("archivo-cond-700", 78, 700)):
        f = instancer.instantiateVariableFont(TTFont(src / "archivo.woff2"), {"wdth": wdth, "wght": wght})
        f.flavor = None; f.save(out / f"{name}.ttf")
    for n in ("plexmono-400", "plexmono-500", "plexsans-400", "plexsans-600", "rupee"):
        f = TTFont(src / f"{n}.woff2"); f.flavor = None; f.save(out / f"{n}.ttf")
    print("fonts ok", sorted(p.name for p in out.iterdir()))

# ---------------------------------------------------------------- OG
RASHI = ["MESHA", "VRISHABHA", "MITHUNA", "KARKA", "SIMHA", "KANYA", "TULA", "VRISHCHIKA", "DHANU", "MAKARA", "KUMBHA", "MEENA"]

def polar(lon, r):  # 0° Mesha at 9 o'clock, counter-clockwise (same as components/instrument/astro.ts)
    a = math.radians(180 + lon)
    return r * math.cos(a), -r * math.sin(a)

def wheel_svg():
    R_OUT, R_SIGN, R_NAK, R_IN = 480, 424, 384, 230
    p = []
    for r, w in ((R_OUT, 1.6), (R_SIGN, 1.6), (R_NAK, 1.6)):
        p.append(f'<circle r="{r}" fill="none" stroke="{INK}" stroke-width="{w}"/>')
    p.append(f'<circle r="{R_IN}" fill="none" stroke="{RULE}" stroke-width="1.2"/>')
    for d in range(360):
        ln = R_OUT - R_SIGN if d % 30 == 0 else 16 if d % 5 == 0 else 8
        x1, y1 = polar(d, R_OUT); x2, y2 = polar(d, R_OUT - ln)
        p.append(f'<path d="M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}" stroke="{INK}" stroke-width="{1.6 if d % 30 == 0 else 1.1}"/>')
    for i in range(27):
        d = i * 360 / 27
        x1, y1 = polar(d, R_SIGN); x2, y2 = polar(d, R_NAK)
        lx, ly = polar(d + 180 / 27, (R_SIGN + R_NAK) / 2)
        p.append(f'<path d="M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}" stroke="{RULE}" stroke-width="1.2"/>')
        p.append(f'<text x="{lx:.1f}" y="{ly:.1f}" class="nk">{i + 1:02d}</text>')
    for i, name in enumerate(RASHI):
        mid = i * 30 + 15
        x, y = polar(mid, (R_OUT + R_SIGN) / 2 + 2)
        rot = (-(180 + mid) + 90) % 360
        if 90 < rot < 270: rot -= 180
        cls = "sg mk" if i == 0 else "sg"
        p.append(f'<text x="{x:.1f}" y="{y:.1f}" class="{cls}" transform="rotate({rot:.1f} {x:.1f} {y:.1f})">{name}</text>')
    # Mesha sector marked (0° = the reference the whole ephemeris is measured from)
    a1, a2 = polar(0, R_OUT), polar(30, R_OUT); b2, b1 = polar(30, R_SIGN), polar(0, R_SIGN)
    p.insert(0, f'<path d="M{a1[0]} {a1[1]}A{R_OUT} {R_OUT} 0 0 0 {a2[0]} {a2[1]}L{b2[0]} {b2[1]}A{R_SIGN} {R_SIGN} 0 0 1 {b1[0]} {b1[1]}Z" fill="{SIGNAL}" opacity="0.16"/>')
    p.append(f'<path d="M{-R_NAK} 0H{R_NAK}M0 {-R_NAK}V{R_NAK}" stroke="{RULE}" stroke-width="1.2"/>')
    p.append(f'<circle r="5" fill="{INK}"/>')
    return "\n".join(p)

def og_html():
    f = (WEB / "src/fonts").as_uri()
    mark = mark_svg(INK, PAPER, size=44)
    cols = "".join('<i></i>' for _ in range(12))
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:A;src:url({f}/archivo.woff2);font-weight:100 900;font-stretch:62% 125%}}
@font-face{{font-family:S;src:url({f}/plexsans-400.woff2);font-weight:400}}
@font-face{{font-family:M;src:url({f}/plexmono-400.woff2);font-weight:400}}
@font-face{{font-family:M;src:url({f}/plexmono-500.woff2);font-weight:500}}
*{{box-sizing:border-box;margin:0}}
html,body{{width:1200px;height:630px;background:{PAPER};overflow:hidden;color:{INK}}}
.c{{position:relative;width:1200px;height:630px;padding:40px 56px}}
.cols{{position:absolute;inset:0 56px;display:grid;grid-template-columns:repeat(12,1fr);column-gap:20px}}
.cols i{{border-left:1px solid {RULE};border-right:1px solid {RULE}}}
.dial{{position:absolute;left:706px;top:-36px;width:700px;height:700px}}
.dial svg{{width:100%;height:100%;overflow:visible;font-family:M}}
.sg{{fill:{INK};font-size:19px;font-weight:500;letter-spacing:.12em;text-anchor:middle;dominant-baseline:central}}
.sg.mk{{fill:{SIGNAL_INK}}}
.nk{{fill:{INK3};font-size:12px;text-anchor:middle;dominant-baseline:central}}
.strip{{position:relative;display:flex;justify-content:space-between;padding-top:10px;border-top:2px solid {INK};font:500 15px/1 M;letter-spacing:.08em;text-transform:uppercase}}
.strip span{{background:{PAPER};padding-right:8px}}.strip span:last-child{{color:{INK3};padding:0 0 0 8px}}
.wm{{position:relative;display:flex;align-items:center;gap:14px;margin-top:40px;font:800 30px/1 A;font-variation-settings:"wdth" 75;letter-spacing:.01em}}
h1{{position:relative;margin-top:30px;width:660px;font:840 100px/.9 A;font-variation-settings:"wdth" 66;letter-spacing:-.012em}}
h1 em{{font-style:normal;color:{SIGNAL_INK}}}
.foot{{position:absolute;left:56px;right:56px;bottom:36px;display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid {INK};font:500 16px/1 M;letter-spacing:.06em;text-transform:uppercase;background:{PAPER}}}
.foot span:last-child{{color:{INK3}}}
.fig{{position:absolute;right:56px;bottom:86px;font:500 13px/1 M;letter-spacing:.08em;color:{INK3};background:{PAPER};padding:4px 0 4px 8px}}
</style></head><body><div class="c">
<div class="cols">{cols}</div>
<div class="dial"><svg viewBox="-500 -500 1000 1000">{wheel_svg()}</svg></div>
<div class="strip"><span>§ 01 — Compatibility, computed</span><span>astroapocalypse.com</span></div>
<div class="wm">{mark}<span>ASTROAPOCALYPSE</span></div>
<h1>Kindly check your <em>kundli</em> before you text back.</h1>
<div class="fig">FIG. 01 — ECLIPTIC, SIDEREAL (LAHIRI)</div>
<div class="foot"><span>Swiss Ephemeris · Lahiri · 36-point Ashtakoota</span><span>For entertainment only</span></div>
</div></body></html>"""

def og():
    import asyncio
    from playwright.async_api import async_playwright
    html = Path(tempfile.mkdtemp()) / "og.html"; html.write_text(og_html())
    exe = next((p for p in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser") if os.path.exists(p)), None)
    out = WEB / "src/app/opengraph-image.png"
    async def run():
        async with async_playwright() as p:
            b = await p.chromium.launch(**({"executable_path": exe} if exe else {}), args=["--no-sandbox"])
            pg = await b.new_page(viewport={"width": 1200, "height": 630})
            await pg.goto(html.as_uri()); await pg.wait_for_timeout(600)
            await pg.screenshot(path=str(out))
            await b.close()
    asyncio.run(run())
    (WEB / "src/app/opengraph-image.alt.txt").write_text(
        "AstroApocalypse: a technical-report cover with a line-drawn sidereal zodiac dial and the headline "
        "Kindly check your kundli before you text back. Swiss Ephemeris, Lahiri, 36-point Ashtakoota.\n")
    print("og ok", out)

if __name__ == "__main__":
    steps = sys.argv[1:] or ["marks", "icons", "fonts", "og"]
    for s in steps: {"marks": marks, "icons": icons, "fonts": fonts, "og": og}[s]()
