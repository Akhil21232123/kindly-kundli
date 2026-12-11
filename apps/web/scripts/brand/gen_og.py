# Render the static Open Graph image (src/app/opengraph-image.png) from /tmp/ogwork/og.html (brand fonts + new mascot).
import asyncio, sys
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/kindly-kundli/apps/web/src/app/opengraph-image.png"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 1200, "height": 630})
        await pg.goto("file:///tmp/ogwork/og.html"); await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT)
        await b.close()
asyncio.run(main())
