"""Révisions hors ligne, profil vierge et horloge simulée."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    ctx = browser.new_context(viewport={"width": 320, "height": 720})
    page = ctx.new_page()
    page.set_default_timeout(6000)
    page.clock.install()
    page.goto("http://127.0.0.1:3000/verso/")
    page.wait_for_function("!!navigator.serviceWorker.controller")
    ctx.set_offline(True)
    page.reload()

    def data():
        return page.evaluate("JSON.parse(localStorage['verso-v2']).data")

    page.click(".memory > details > summary")
    page.fill('[name="limit"]', "1")
    page.select_option('#preferences [name="mode"]', "mental")
    page.click("#preferences button")
    before = data()
    page.click("#beginReviews")
    page.click("#compareOral")
    assert data() == before
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.dblclick('[data-grade="2"]')
    assert len(data()["progress"]["hugo:0"]["events"]) == 1
    page.click("#undo")
    assert data() == before
    page.fill("#answer", "Demain")
    page.click("#check")
    assert page.is_disabled('[data-grade="1"]')
    page.click('[data-grade="0"]')
    saved = data()
    x = saved["progress"]["hugo:0"]
    assert x["events"][0]["rating"] == 1
    page.reload()
    page.wait_for_selector("#learn")
    assert data() == saved
    assert not page.locator("#beginReviews").count()
    page.clock.fast_forward(x["due"] - x["events"][0]["at"] + 1000)
    page.click("#daily")
    page.click("#compareOral")
    page.click('[data-grade="1"]')
    assert data()["progress"]["hugo:0"]["card"]["reps"] == 2
    page.click("#undo")
    assert data() == saved
    browser.close()
    print("Révisions et annulation hors connexion OK")
