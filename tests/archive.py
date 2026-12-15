"""Archivage réversible sur téléphone simulé et ordinateur."""
import json
from playwright.sync_api import sync_playwright

url = "http://127.0.0.1:3000/verso/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (320, 1280):
        ctx = browser.new_context(viewport={"width": width, "height": 810})
        page = ctx.new_page()
        page.set_default_timeout(5000)
        page.goto(url)
        page.wait_for_function("!!navigator.serviceWorker.controller")
        page.wait_for_selector("#learn")
        page.evaluate("""() => {
            const db = JSON.parse(localStorage['verso-v2']);
            db.data.progress['hugo:0'] = {level:2,attempts:3,errors:1,due:1};
            localStorage['verso-v2'] = JSON.stringify(db)
        }""")
        ctx.set_offline(True)
        page.reload()
        page.wait_for_selector("#learn")
        assert "1" in page.inner_text("#daily")
        if width == 320:
            page.click("#toggle")
        page.once("dialog", lambda d: d.dismiss())
        page.click('[data-archive="hugo"]')
        assert page.is_visible('[data-poem="hugo"]')
        page.on("dialog", lambda d: d.accept())
        for key in ["hugo", "verlaine", "rimbaud"]:
            page.click(f'[data-archive="{key}"]')
            assert page.locator(f'[data-poem="{key}"]').count() == 0
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.reload()
        page.click("#daily")
        assert "Tout est à jour" in page.inner_text("#main")
        page.click("#back")
        page.click("#showArchives")
        assert page.locator("[data-restore]").count() == 3
        page.click("#settings")
        with page.expect_download() as download:
            page.click("#export")
        path = download.value.path()
        data = json.loads(path.read_text())["data"]
        assert all(p["archived"] for p in data["poems"])
        page.click(".close")
        page.click('[data-restore="hugo"]')
        page.click("#daily")
        assert "Demain" in page.inner_text("#main")
        page.click("#exit")
        page.click("#settings")
        page.set_input_files("#file", path)
        page.wait_for_function("document.querySelector('#result').textContent.includes('restaurées')")
        page.click(".close")
        assert page.is_visible("#showArchives")
        page.goto(url + "#poeme/hugo")
        assert "Restaurer" in page.inner_text("#openCopy")
        page.click("#openCopy")
        page.wait_for_selector("#learn")
        after = page.evaluate("JSON.parse(localStorage['verso-v2']).data")
        assert len(after["poems"]) == 3 and after["progress"] == data["progress"]
        assert "1" in page.inner_text("#daily")
        ctx.close()
    browser.close()
    print("Archivage OK")
