"""Parcours guidé sur le serveur du README, en profil vierge."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    ctx = browser.new_context(viewport={"width": 320, "height": 720}, has_touch=True)
    page = ctx.new_page()
    page.set_default_timeout(4000)
    errors = []
    page.on("pageerror", lambda e: errors.append(e))
    page.goto("http://127.0.0.1:3000/verso/")
    page.wait_for_function("!!navigator.serviceWorker.controller")
    ctx.set_offline(True)

    def state():
        return page.evaluate("JSON.parse(localStorage['verso-v2']).data.poems.at(-1).guide")

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.click("#toggle")
    page.click("#add")
    page.fill("#newTitle", "Matin")
    page.fill("#newText", "Le ciel\n\nLa mer")
    page.click("#addForm [type=submit]")
    fits()
    page.click("#guide")
    page.click("#continue")
    page.tap('[data-index="0"]')
    page.reload()
    page.click("#guide")
    assert state()["picked"] == [0]
    page.tap('[data-index="1"]')
    page.click("#checkGuide")
    page.click("#continue")
    page.fill("#draft", "brouillon")
    page.click("#clue")
    page.click("#pause")
    page.reload()
    page.click("#guide")
    assert page.input_value("#draft") == "brouillon"
    assert state()["hint"] == 1
    page.click("#checkGuide")
    page.reload()
    page.click("#guide")
    assert "À reprendre" in page.inner_text("#exercise")
    page.click("#continue")
    for _ in range(50):
        fits()
        s = state()
        if s["finished"]:
            break
        t = s["queue"][0]
        if t["type"] == "words":
            page.tap('[data-index="0"]')
            page.tap('[data-index="1"]')
            page.click("#checkGuide")
        elif t["type"] == "full":
            page.fill("#draft", "le ciel la mer")
            page.click("#checkGuide")
        elif t["type"] != "read":
            page.click("#oral")
            page.click("#got")
        page.click("#continue")
    assert state()["validated"]
    assert "Poème récité" in page.inner_text("#main")
    page.reload()
    page.wait_for_selector("#guide")
    assert state()["validated"]
    assert not errors, errors
    print("Parcours guidé hors connexion OK")
    browser.close()
