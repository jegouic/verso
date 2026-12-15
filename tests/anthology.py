"""Parcours en profils éphémères, sur le serveur du README."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (320, 1280):
        ctx = browser.new_context(viewport={"width": width, "height": 850}, has_touch=width == 320)
        page = ctx.new_page()
        page.set_default_timeout(6500)
        errors = []
        page.on("pageerror", lambda error: errors.append(error))

        def data():
            return page.evaluate("JSON.parse(localStorage['verso-v2']).data")

        def fits():
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url

        page.goto("http://127.0.0.1:3000/verso/#anthologie")
        page.wait_for_selector("#cards a")
        page.wait_for_function("!!navigator.serviceWorker.controller")
        fits()
        before = data()
        for poem in before["poems"]:
            page.click(f'#cards a[href="#poeme/{poem["id"]}"]')
            page.wait_for_selector("#openCopy")
            assert page.locator("article .poem span").all_text_contents() == [
                line for line in poem["text"].splitlines() if line
            ]
            assert page.locator("#enroll").count() == 0
            page.click('article a[href="#anthologie"]')
            page.wait_for_selector("#cards a")
        assert data() == before
        if width == 320:
            page.select_option("#collectionChoice", label="Les incontournables")
        else:
            page.click('[data-name="Les incontournables"]')
        page.select_option("#author", label="Arthur Rimbaud")
        page.click("summary")
        for key, value in zip(["century","movement","themes","length","difficulty"],
                              ["19ᵉ siècle","Modernité poétique","Voyage","Court (≤ 12 vers)","Facile"]):
            page.select_option("#"+key, label=value)
        page.fill("#query","ete")
        assert page.locator("#cards a").count() == 1
        fits()
        page.click("#cards a")
        page.wait_for_selector("#heart")
        fits()
        assert data() == before
        page.click("#heart")
        ctx.set_offline(True)
        page.reload()
        page.click("#enroll")
        assert len(data()["poems"]) == len(before["poems"])+1 and not data()["progress"]
        page.click("#writer")
        page.click("#favorites")
        assert page.locator("#cards a").count() == 1
        page.click("#cards a")
        page.click("#begin")
        page.click("#hide")
        page.click("#show")
        page.click('[data-grade="0"]')
        page.click('a[href="#anthologie"]')
        page.click("#cards a")
        assert "Reprendre" in page.inner_text("#begin")
        assert not errors, errors
        ctx.close()
    browser.close()
    print("Anthologie OK")
