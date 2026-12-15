"""Recette complémentaire. Utilise le serveur du README et des profils jetables."""
import json
import struct
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000/verso/"
ROOT = Path(__file__).resolve().parents[1]


def ready(page):
    page.goto(URL)
    page.wait_for_selector("#learn")


def state(page):
    return page.evaluate("localStorage.getItem('verso-v2')")


def check_browser(browser):
    context = browser.new_context(service_workers="block", has_touch=True,
                                  viewport={"width": 320, "height": 700})
    page = context.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda e: errors.append(e))
    ready(page)
    box = page.locator("#settings").bounding_box()
    assert min(box["width"], box["height"]) >= 44
    assert page.locator(".brand").bounding_box()["height"] < 44
    page.click("#tabStats")
    assert page.inner_text(".stats .stat:first-child b") == "0/12"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.click("#tabRead")
    page.click("#recite")
    page.fill("#answer", "demain des laube a lheure ou blanchit la campagne")
    page.click("#check")
    assert page.inner_text("#feedback") == "Exact !"
    page.click('[data-grade="3"]')
    page.click("#hintBtn")
    page.click("#hintBtn")
    assert page.is_disabled("#hintBtn")
    page.fill("#answer", "Je partirai. Vois-tu, je sais que tu m’attends.")
    page.click("#check")
    assert page.is_disabled('[data-grade="3"]')
    assert page.is_disabled('[data-grade="2"]')
    assert page.is_disabled('[data-grade="1"]')
    page.click('[data-grade="0"]')
    page.click("#exit")
    saved = state(page)
    assert json.loads(saved)["data"]["progress"]["hugo:0"]["level"] == 2

    page.route("**/initial.json", lambda route: route.abort())
    ready(page)
    assert state(page) == saved
    page.click("#settings")
    other = dict(json.loads(saved)["data"], selected="rimbaud")
    page.once("dialog", lambda dialog: dialog.dismiss())
    with page.expect_event("dialog"):
        page.set_input_files("#file", dict(name="cancel.json", mimeType="application/json",
                                          buffer=json.dumps(other).encode()))
    assert state(page) == saved
    page.click(".close")
    page.evaluate("""() => {Storage.prototype.setItem = () => {
        throw new DOMException('Full', 'QuotaExceededError')
    }}""")
    page.click("#toggle")
    page.click('[data-poem="verlaine"]')
    assert "Échec" in page.inner_text("#storageNotice")
    assert state(page) == saved
    page.click("#settings")
    with page.expect_download() as download:
        page.click("#export")
    assert json.loads(download.value.path().read_text())["data"]["selected"] == "verlaine"
    page.evaluate("localStorage.clear()")
    page.reload()
    page.wait_for_selector('#personal [role="alert"]')
    assert state(page) is None
    assert not errors, errors
    context.close()


def check_offline(browser):
    ctx = browser.new_context()
    page = ctx.new_page()
    ready(page)
    page.wait_for_function("!!navigator.serviceWorker.controller", timeout=6000)
    manifest = page.evaluate("fetch('./manifest.webmanifest').then(r=>r.json())")
    assert manifest["scope"] == manifest["start_url"] == "./"
    assert manifest["display"] == "standalone"
    for icon in manifest["icons"] + [{"src": "icons/180.png", "sizes": "180x180"}]:
        raw = (ROOT / icon["src"]).read_bytes()
        assert raw[:8] == b"\x89PNG\r\n\x1a\n"
        assert "%dx%d" % struct.unpack(">II", raw[16:24]) == icon["sizes"]
    results = page.evaluate("""async () => {
      const {schedule} = await import('./js/scheduler.js')
      const old = {level:1, errors:0, attempts:1}
      return [0,1,2,3].map(g => schedule(old, g, g===0, 0))
    }""")
    assert [r["due"] // 60000 for r in results] == [10, 1440, 4320, 10080]
    assert [r["level"] for r in results] == [0, 1, 2, 3]
    assert [r["errors"] for r in results] == [1, 0, 0, 0]
    page.click('[data-poem="rimbaud"]')
    saved = state(page)
    page.close()
    ctx.set_offline(True)
    page = ctx.new_page()
    ready(page)
    assert "Dormeur" in page.inner_text("h1")
    assert state(page) == saved
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    check_browser(browser)
    check_offline(browser)
    browser.close()
    print("Setup OK")
