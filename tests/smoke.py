"""Run against the local server documented in README.md."""
import json
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/verso/"
legacy = dict(poems=[dict(id="custom-1", title="Été", author="Marie", text="À l’aube !")],
              progress={"custom-1:0": dict(attempts=2, errors=1, due=1, level=1)},
              selected="custom-1")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    context = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True)
    page = context.new_page()
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda error: errors.append(error))
    page.goto(URL)
    page.wait_for_selector("#learn")
    assert "Demain" in page.inner_text("h1")
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    for width in [320, 390, 1280, 375]:
        page.set_viewport_size({"width": width, "height": 812})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.click("#learn")
    page.click("#hide")
    page.click("#hintBtn")
    page.click("#show")
    assert page.is_disabled('[data-grade="2"]')
    page.click('[data-grade="0"]')
    page.reload()
    assert page.evaluate("JSON.parse(localStorage['verso-v2']).data.progress['hugo:0'].attempts") == 1
    page.click('a[href="#anthologie"]')
    page.click('a[href="#poeme/hugo"]')
    assert "Reprendre" in page.inner_text("#begin")
    page.click("#openCopy")
    assert page.evaluate("JSON.parse(localStorage['verso-v2']).data.poems.length") == 3
    page.click("#tabStats")
    assert "1/12" in page.inner_text("#main")
    page.evaluate("""data => {
        localStorage.clear()
        localStorage.setItem('verso-v1', JSON.stringify(data))
    }""", legacy)
    context.set_offline(True)
    page.reload()
    assert page.inner_text("h1") == "Été"
    assert page.evaluate("JSON.parse(localStorage['verso-v1'])") == legacy
    page.click("#daily")
    page.fill("#answer", "a l'aube")
    page.press("#answer", "Enter")
    assert page.inner_text("#feedback") == "Exact !"
    page.click('[data-grade="2"]')
    page.click("#finish")
    page.click("#tabStats")
    assert "Niveau 2" in page.inner_text("#main")
    page.click("#settings")
    with page.expect_download() as download:
        page.click("#export")
    path = download.value.path()
    saved = json.loads(path.read_text())
    assert saved["data"]["progress"]["custom-1:0"]["attempts"] == 3
    page.click(".close")
    page.click("#toggle")
    page.click("#add")
    page.fill("#newTitle", "<Test>")
    page.fill("#newText", "Un vers\n\nDeux vers")
    page.click("#addForm [type=submit]")
    assert page.inner_text("h1") == "<Test>"
    page.click("#recite")
    page.click("#hintBtn")
    assert page.inner_text("#hint") == "Un…"
    page.click("#exit")
    page.click("#settings")
    invalid = dict(legacy, poems=[dict(legacy["poems"][0], source="javascript:alert(1)")])
    page.set_input_files("#file", dict(name="bad.json", mimeType="application/json",
                                      buffer=json.dumps(invalid).encode()))
    page.wait_for_selector("#result:not(:empty)")
    assert "invalide" in page.inner_text("#result")
    assert page.inner_text("h1") == "<Test>"
    page.once("dialog", lambda dialog: dialog.accept())
    page.set_input_files("#file", path)
    page.wait_for_function("document.querySelector('#result').textContent.includes('restaurées')")
    page.reload()
    assert page.evaluate("JSON.parse(localStorage['verso-v2'])") == saved
    page.click("#daily")
    assert "Tout est à jour" in page.inner_text("#main")
    page.evaluate("localStorage['verso-v2']='broken'")
    page.reload()
    page.wait_for_selector("#learn")
    assert "lecture seule" in page.inner_text("#storageNotice")
    assert page.evaluate("localStorage['verso-v2']") == "broken"
    assert not errors, errors
    browser.close()
    # Chromium suppresses installation checks in incognito contexts.
    profile = pw.chromium.launch_persistent_context("", executable_path="/usr/bin/chromium")
    page = profile.pages[0]
    page.goto(URL)
    page.wait_for_function("!!navigator.serviceWorker.controller", timeout=5000)
    report = profile.new_cdp_session(page).send("Page.getInstallabilityErrors")
    assert not report["installabilityErrors"], report
    page.evaluate("localStorage['verso-v2']='another tab'")
    page.click('[data-poem="verlaine"]')
    assert "ailleurs" in page.inner_text("#storageNotice")
    assert page.evaluate("localStorage['verso-v2']") == "another tab"
    profile.close()
    print("Verso OK")
