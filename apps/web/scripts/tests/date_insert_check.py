from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("http://localhost:3000/check",wait_until="networkidle")
    segs=pg.locator("input[inputmode=numeric]")
    res={}
    # 1) whole date inserted at once (autofill / IME / fast insert)
    segs.nth(0).click(); pg.keyboard.insert_text("14042003"); res["insert"]=[segs.nth(i).input_value() for i in range(3)]
    # 2) per-key typing still works
    for i in range(3): segs.nth(i).fill("")
    segs.nth(0).click(); pg.keyboard.type("09111999", delay=30); res["keys"]=[segs.nth(i).input_value() for i in range(3)]
    # 3) partial insert
    for i in range(3): segs.nth(i).fill("")
    segs.nth(0).click(); pg.keyboard.insert_text("0712"); res["partial"]=[segs.nth(i).input_value() for i in range(3)]
    res["focused"]=pg.evaluate("document.activeElement.getAttribute('aria-label')||document.activeElement.placeholder")
    print(res); b.close()
