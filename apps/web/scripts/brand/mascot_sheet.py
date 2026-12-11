import sys
from playwright.sync_api import sync_playwright
base="/home/claude/kindly-kundli/apps/web/public/mascot/"
bg=sys.argv[1] if len(sys.argv)>1 else "#0B0B0F"
imgs="".join(f"<div><img src='file://{base}pose-{i:02d}.svg' width=230><p>{i}</p></div>" for i in range(1,13))
html=f"<html><body style='background:{bg};margin:0;padding:16px;display:grid;grid-template-columns:repeat(4,240px);gap:8px;color:#888;font:12px sans-serif'>{imgs}<div><img src='file://{base}mark.svg' width=32><img src='file://{base}mark.svg' width=64><img src='file://{base}mark.svg' width=120></div></body></html>"
open("/tmp/ms.html","w").write(html)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); pg=b.new_page(viewport={"width":1010,"height":1000})
    pg.goto("file:///tmp/ms.html"); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/ms_sheet.png",full_page=True); b.close()
