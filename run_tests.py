"""Optional browser tests. Needs: pip install playwright && playwright install chromium
Run from the project folder: python documentation/run_tests.py (port 5500 must be free).
It rewrites four screenshots in evidence/. The Test 04 alert image was captured separately."""
import os, time, json, urllib.request, functools, threading, http.server, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
ev = root / "evidence"
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 5500), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:5500/index.html"
saved = lambda p: p.evaluate("JSON.parse(localStorage.getItem('fieldEaseBookings')||'[]')")
def check(name, ok):
    print(("PASS " if ok else "FAIL ") + name); assert ok

with sync_playwright() as pw:
    b = pw.chromium.launch(headless=False, executable_path=os.environ.get("CHROME_PATH"), args=["--window-size=1400,900", "--window-position=0,0",
        "--remote-debugging-port=9222", "--remote-allow-origins=*"])
    ctx = b.new_context(no_viewport=True); p = ctx.new_page()
    errors, alerts = [], []
    p.on("pageerror", lambda e: errors.append(str(e)))
    def load():
        p.goto(URL); p.wait_for_function("document.querySelector('#totalBookings').textContent != '0'")
    def fill(service, slot, tech):
        p.click("#createNav")
        for k, v in [("service", service), ("slot", slot), ("technician", tech)]: p.select_option("#" + k, v)
    load()

    # Test 04: leave the native alert open long enough to photograph it
    held = []
    p.once("dialog", lambda d: held.append(d))
    fill("Repair", "09:00", "Tech-B")
    p.evaluate("setTimeout(() => document.querySelector('#bookingForm [type=submit]').click(), 100)")
    p.wait_for_timeout(1500)
    msg = held[0].message; held[0].accept()
    check("Test 04 duplicate rejected, nothing saved", "already has an active booking" in msg and saved(p) == [])

    p.on("dialog", lambda d: (alerts.append(d.message), d.accept()))
    def book(service, slot, tech):
        fill(service, slot, tech); p.click("#bookingForm [type=submit]")

    book("Installation", "14:00", "Tech-B")
    check("Test 05 created BOOKING-0025 and saved (only closed booking held this slot)",
          p.inner_text("#confirmBookingId") == "BOOKING-0025" and len(saved(p)) == 1 and not alerts)
    check("Form reset after booking", p.input_value("#slot") == "")
    p.screenshot(path=ev / "test-05-booking-created.png")

    book("Consultation", "09:00", "Tech-C")
    check("Test 06 different technician accepted at 09:00; closed bookings do not block",
          p.inner_text("#confirmBookingId") == "BOOKING-0026" and len(saved(p)) == 2 and not alerts)
    p.screenshot(path=ev / "test-06-different-technician-accepted.png")

    load(); load()
    ids = p.eval_on_selector_all("#bookingTableBody [data-booking-id]", "e => e.map(x => x.dataset.bookingId)")
    check("Refresh keeps saved bookings, no duplicate records or IDs", len(ids) == len(set(ids)) == 26 and len(saved(p)) == 2)
    stats = [p.inner_text(f"#{k}Bookings") for k in ["total", "pending", "open", "closed"]]
    check("Dashboard shows 26 / 12 / 3 / 11", stats == ["26", "12", "3", "11"])
    check("Recent list starts with BOOKING-0026", p.inner_text("#recentBookings strong >> nth=0") == "BOOKING-0026")
    p.screenshot(path=ev / "dashboard-updated.png")

    book("Repair", "14:00", "Tech-B")
    check("Saved booking still blocks its slot after refresh", len(alerts) == 1 and len(saved(p)) == 2)

    # Real Chrome DevTools, Application > Local storage
    tid = next(t["id"] for t in json.load(urllib.request.urlopen("http://127.0.0.1:9222/json")) if t["url"] == URL)
    dev = ctx.new_page(); dev.set_viewport_size({"width": 1700, "height": 850})
    dev.goto(f"http://127.0.0.1:9222/devtools/inspector.html?ws=127.0.0.1:9222/devtools/page/{tid}&panel=resources")
    dev.get_by_text("Local storage", exact=True).click(); dev.keyboard.press("ArrowRight")
    dev.get_by_text("http://127.0.0.1:5500", exact=True).first.click()
    dev.wait_for_timeout(1000)
    cast = dev.get_by_role("button", name="Toggle screencast")
    if cast.count(): cast.click()
    dev.wait_for_timeout(500)
    dev.mouse.click(*dev.evaluate("""(() => { const find = r => { for (const e of r.querySelectorAll('*')) {
        if (e.tagName === 'TD' && e.textContent.trim() === 'fieldEaseBookings' && e.offsetParent) { const b = e.getBoundingClientRect(); return [b.x + 5, b.y + 5]; }
        const f = e.shadowRoot && find(e.shadowRoot); if (f) return f; } }; return find(document) || [0, 0]; })()"""))
    dev.wait_for_timeout(1500)
    dev.screenshot(path=ev / "localstorage-persistence.png"); dev.close()

    # Damaged storage must be left untouched
    p.evaluate("localStorage.setItem('fieldEaseBookings', '{broken')"); load()
    book("Repair", "10:30", "Tech-C")
    check("Damaged storage: app loads, data not overwritten",
          p.evaluate("localStorage.getItem('fieldEaseBookings')") == "{broken")
    check("No JavaScript errors", not errors)
    b.close()
srv.shutdown()
