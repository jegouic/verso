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
        page.click('a[href="#auteurs"]')
        page.wait_for_selector("#authorList a")
        assert page.locator("#authorList a").count() == 30
        fits()
        page.fill("#authorSearch", "negritude")
        assert page.locator("#authorList a").count() == 2
        page.click('a[href="#auteur/aime-cesaire"]')
        page.wait_for_selector("article li")
        assert page.locator(".authorWork, #begin, #enroll").count() == 0
        fits()
        page.click('article a[href="#auteurs"]')
        page.fill("#authorSearch", "eluard")
        page.click("#authorList a")
        page.wait_for_selector(".authorWork")
        assert page.locator(".authorWork").count() == 3
        page.click('a[href="#poeme/paul-eluard-liberte"]')
        page.wait_for_selector("#begin")
        assert page.locator("article .poem span").count() == 85
        page.click('article a[href="#anthologie"]')
        page.fill("#query", "Prevert")
        page.click("#authorMatches a")
        page.wait_for_selector("article li")
        page.click('#spaces a[href="#anthologie"]')
        page.click("#clear")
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
        page.select_option("#catalogPlacement", "partial")
        page.click("#enroll")
        assert len(data()["poems"]) == len(before["poems"])+1 and not data()["progress"]
        page.click("#writer")
        page.click("#favorites")
        assert page.locator("#cards a").count() == 1
        page.click("#cards a")
        page.click("#begin")
        assert page.input_value("#placement") == "partial"
        page.click("#guide")
        page.click("#oral")
        page.click("#miss")
        page.click("#pause")
        page.click("#learn")
        page.click("#hide")
        page.click("#show")
        page.click('[data-grade="0"]')
        page.click('a[href="#anthologie"]')
        page.click("#cards a")
        assert "Reprendre" in page.inner_text("#begin")
        page.goto("http://127.0.0.1:3000/verso/#auteur/christine-de-pizan")
        page.reload()
        page.wait_for_selector(".authorWork")
        assert page.locator(".authorWork").count() == 3
        page.click('#spaces a[href="#anthologie"]')
        page.click("#clear")
        page.fill("#query", "ennivrer vous")
        page.click('#cards a[href="#poeme/charles-baudelaire-enivrez-vous"]')
        page.wait_for_selector("#begin")
        paragraphs = page.locator("article .poem p").all_text_contents()
        assert len(paragraphs) == 3
        fits()
        page.click("#begin")
        page.click("#learn")
        page.click("#hide")
        page.fill("#answer", paragraphs[0].split(".")[0])
        page.click("#check")
        assert page.inner_text("#feedback") == "Exact !"
        page.click('[data-grade="2"]')
        page.reload()
        page.wait_for_selector("#recite")
        assert page.locator("#main .poem p").all_text_contents() == paragraphs
        assert data()["progress"]["charles-baudelaire-enivrez-vous:0"]["attempts"] == 1
        page.goto("http://127.0.0.1:3000/verso/#grands-classiques")
        page.wait_for_selector("#cards a")
        assert page.locator("#cards a").count() == 41
        assert page.locator("#cards a").first.get_attribute("href") == "#poeme/paul-eluard-liberte"
        fits()
        page.click('a[href="#poeme/alfred-de-musset-la-nuit-de-mai"]')
        page.wait_for_selector("article .poem .eyebrow")
        assert page.locator("article .poem .eyebrow").all_text_contents() == ["La muse", "Le poète"] * 5
        fits()
        assert not errors, errors
        ctx.close()
    browser.close()
    print("Anthologie OK")
