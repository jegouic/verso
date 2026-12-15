import json
"""Simule la mise à jour du cache PWA sur une origine locale isolée."""
import shutil
import subprocess
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def launch(pw, profile):
    ctx = pw.chromium.launch_persistent_context(profile, executable_path="/usr/bin/chromium")
    ctx.set_default_timeout(10000)
    return ctx


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    public = Path(tmp) / "public"
    dest = public / "verso"
    profile = Path(tmp) / "profile"
    dest.mkdir(parents=True)
    for name in ["index.html", "style.css", "manifest.webmanifest", "sw.js"]:
        shutil.copy(ROOT / name, dest)
    for name in ["icons", "data", "js"]:
        shutil.copytree(ROOT / name, dest / name)

    # Ancien cache et ancienne page, sans toucher au dépôt.
    # Le cache historique référençait encore cette illustration.
    (dest / "sprig.svg").write_bytes(subprocess.check_output(
        ["git", "show", "7282549:sprig.svg"], cwd=ROOT))
    index = dest / "index.html"
    resources = ["sw.js", "js/app.js", "js/poems.js", "js/storage.js", "style.css"]
    for path in resources:
        (dest / path).write_bytes(subprocess.check_output(
            ["git", "show", "7282549:" + path], cwd=ROOT))
    index.write_text(index.read_text().replace("<title>", "<title>Ancien "))
    handler = partial(Handler, directory=public)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/verso/"
        threading.Thread(target=server.serve_forever, daemon=True).start()
        context = launch(pw, profile)
        page = context.pages[0]
        page.goto(url)
        page.wait_for_function("!!navigator.serviceWorker.controller")
        assert page.title().startswith("Ancien")
        page.click("#learn")
        page.click("#hide")
        page.click("#show")
        page.click('[data-grade="0"]')
        saved = page.evaluate("localStorage['verso-v2']")
        assert "hugo:0" in saved
        page.evaluate("caches.open('autre-application')")
        (dest / "sprig.svg").unlink()
        shutil.copy(ROOT / "index.html", index)
        for path in resources:
            shutil.copy(ROOT / path, dest / path)
        page.evaluate("navigator.serviceWorker.ready.then(r => r.update())")
        page.wait_for_function("async () => !!(await navigator.serviceWorker.ready).waiting")
        other = context.new_page()
        other.goto(url + "../")
        page.close()
        other.wait_for_function("""async () => {
          const reg = await navigator.serviceWorker.getRegistration('/verso/');
          return !reg.waiting && reg.active?.state === 'activated';
        }""")
        other.goto(url)
        other.wait_for_function("async () => (await caches.keys()).length === 2")
        assert other.title().startswith("Verso")
        assert "autre-application" in other.evaluate("caches.keys()")
        context.close()
        server.shutdown()

    context = launch(pw, profile)
    context.set_offline(True)
    page = context.pages[0]
    page.goto(url)
    page.wait_for_selector("#learn")
    assert page.title().startswith("Verso")
    migrated = page.evaluate("JSON.parse(localStorage['verso-v2'])")
    assert migrated == dict(version=3, data=json.loads(saved)["data"])
    assert page.evaluate("localStorage['verso-before-fsrs']") == saved
    context.close()
    print("Mise à jour et redémarrage hors connexion OK")
