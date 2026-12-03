"""Testes de navegação em Chromium com servidor e armazenamento isolados."""
import os
from pathlib import Path
import socket
import subprocess
import unittest

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]


class NavigationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with socket.socket() as probe:
            probe.bind(("127.0.0.1", 0))
            port = probe.getsockname()[1]
        cls.url = f"http://127.0.0.1:{port}/"
        cls.server = subprocess.Popen(
            ["node", "dev-server.mjs"], cwd=ROOT,
            env={**os.environ, "BRAVACODE_PORT": str(port),
                 "SUPABASE_URL": "", "SUPABASE_PUBLISHABLE_KEY": ""},
            stdout=subprocess.PIPE, text=True,
        )
        cls.addClassCleanup(cls.stop_server)
        if cls.url.rstrip("/") not in cls.server.stdout.readline():
            raise RuntimeError("O servidor de teste não iniciou.")
        driver = sync_playwright().start()
        cls.addClassCleanup(driver.stop)
        cls.browser = driver.chromium.launch(executable_path=os.environ.get("CHROME_BIN"))
        cls.addClassCleanup(cls.browser.close)

    @classmethod
    def stop_server(cls):
        cls.server.terminate()
        cls.server.wait(timeout=10)
        cls.server.stdout.close()

    def setUp(self):
        self.context = self.browser.new_context(
            viewport={"width": 390, "height": 844}, color_scheme="light"
        )
        self.addCleanup(self.context.close)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.goto(self.url)
        expect(self.page.locator("#featured-title")).to_be_visible()

    def tearDown(self):
        self.assertEqual([], self.errors)

    def test_layout_and_controls(self):
        for width in (320, 390, 768, 1024, 1280):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 844})
                toggle = self.page.locator("#nav-toggle")
                nav = self.page.locator("#primary-nav")
                if width < 1153:
                    expect(toggle).to_be_visible()
                    expect(nav).to_be_hidden()
                    self.assertLessEqual(self.page.locator(".site-header").bounding_box()["height"], 80)
                    toggle.click()
                else:
                    expect(toggle).to_be_hidden()
                expect(nav).to_be_visible()
                for selector in ("[href='#cursos']", "#theme", "#language", "#assistant-open", "#install-app"):
                    expect(nav.locator(selector)).to_be_visible()
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                if width < 1153:
                    self.page.keyboard.press("Escape")
                    expect(toggle).to_be_focused()
                    expect(nav).to_be_hidden()

    def test_keyboard_route_skip_and_return(self):
        toggle = self.page.locator("#nav-toggle")
        toggle.focus()
        self.page.keyboard.press("Enter")
        expect(toggle).to_have_attribute("aria-expanded", "true")
        self.page.keyboard.press("Tab")
        expect(self.page.locator("[href='#cursos'][data-route]")).to_be_focused()
        self.page.keyboard.press("Enter")
        expect(self.page.locator("main .catalog")).to_be_visible()
        expect(self.page.locator("main")).to_be_focused()
        expect(toggle).to_have_attribute("aria-expanded", "false")
        self.page.locator(".skip").focus()
        self.page.keyboard.press("Enter")
        expect(self.page).to_have_url(self.url + "#cursos")
        expect(self.page.locator("main")).to_be_focused()
        toggle.click()
        expect(self.page.locator("[data-route][aria-current='page']")).to_have_text("Cursos")
        self.page.locator("main h1").click()
        expect(toggle).to_have_attribute("aria-expanded", "false")

    def test_theme_language_and_profile(self):
        html = self.page.locator("html")
        expect(html).to_have_attribute("data-theme", "light")
        self.page.emulate_media(color_scheme="dark")
        expect(html).to_have_attribute("data-theme", "dark")
        self.page.locator("#nav-toggle").click()
        self.page.locator("#theme").click()
        self.page.reload()
        expect(html).to_have_attribute("data-theme", "light")
        self.page.locator("#nav-toggle").click()
        self.page.locator("#language").select_option("ar")
        expect(html).to_have_attribute("dir", "rtl")
        expect(self.page.locator("#nav-toggle")).to_contain_text("القائمة")
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 390)
        self.page.locator("#profile-menu summary").click()
        expect(self.page.locator("#profile-popover")).to_be_visible()
        expect(self.page.locator("#primary-nav")).to_be_hidden()
        self.page.keyboard.press("Escape")
        expect(self.page.locator("#profile-popover")).to_be_hidden()

    def test_study_room_uses_the_same_theme(self):
        self.page.goto(self.url + "estudar.html")
        expect(self.page.locator("html")).to_have_attribute("data-theme", "light")
        self.page.emulate_media(color_scheme="dark")
        expect(self.page.locator("html")).to_have_attribute("data-theme", "dark")
        self.page.goto(self.url)
        self.page.locator("#nav-toggle").click()
        self.page.locator("#theme").click()
        self.page.goto(self.url + "estudar.html")
        expect(self.page.locator("html")).to_have_attribute("data-theme", "light")

    def test_stanford_course_in_portuguese(self):
        room = "estudar.html?curso=stanford-cs329a"
        self.page.goto(self.url + "#cursos")
        card = self.page.get_by_role("link", name="Estudar agentes de IA na BravaCode")
        expect(card).to_have_attribute("href", "./" + room)
        self.page.goto(self.url)
        query = self.page.get_by_role("searchbox")
        query.fill("IA gratis Stanford")
        query.press("Enter")
        card.click()
        expect(self.page.get_by_role("heading", level=1)).to_have_text("Agentes de IA em português")
        expect(self.page.locator(".study-topics a")).to_have_count(9)
        self.page.route("https://www.youtube-nocookie.com/**", lambda route: route.fulfill(body=""))
        for number in range(1, 10):
            with self.subTest(aula=number):
                expect(self.page.locator(".study-topics [aria-current]")).to_contain_text(f"Aula {number} ·")
                expect(self.page.locator("#video-container iframe")).to_have_count(0)
                self.page.get_by_text("Conferir uma resposta possível").click()
                expect(self.page.locator(".study-panel details p")).to_be_visible()
                self.page.locator("#stanford-video summary").click()
                frame = self.page.locator("#video-container iframe")
                expect(frame).to_have_count(1)
                video_id = frame.get_attribute("src").split("/embed/")[1].split("?")[0]
                expect(self.page.get_by_text("Ver esta aula no YouTube")).to_have_attribute(
                    "href", "https://www.youtube.com/watch?v=" + video_id)
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 390)
                if number < 9:
                    self.page.get_by_role("link", name="Próxima aula").click()
        self.page.get_by_role("link", name="Voltar ao catálogo de cursos").click()
        expect(self.page).to_have_url(self.url + "#cursos")

    def test_help_and_resize_focus(self):
        toggle = self.page.locator("#nav-toggle")
        toggle.click()
        self.page.locator("#assistant-open").click()
        expect(self.page.locator("#assistant-input")).to_be_focused()
        self.page.keyboard.press("Escape")
        expect(toggle).to_be_focused()
        self.page.set_viewport_size({"width": 1280, "height": 800})
        expect(self.page.locator("[data-route][href='#cursos']")).to_be_focused()
        self.page.set_viewport_size({"width": 768, "height": 800})
        expect(toggle).to_be_focused()

    def test_next_lesson_with_existing_progress(self):
        link = self.page.locator(".study-link")
        expect(link).to_have_attribute("href", "#python-01")
        self.page.evaluate("localStorage.setItem('bravacode.progress', JSON.stringify(['python-01', 'python-03']))")
        self.page.reload()
        expect(link).to_have_attribute("href", "#python-02")
        expect(self.page.locator("#python-track-progress")).to_have_attribute("value", "2")
        self.page.evaluate("""localStorage.setItem('bravacode.progress', JSON.stringify(
          Array.from({length:40}, (_,i) => 'python-' + String(i+1).padStart(2,'0'))))""")
        self.page.reload()
        expect(link).to_have_attribute("href", "#python-01")
        expect(link).to_contain_text("Revisar primeira aula")
        expect(self.page.locator("#python-track-progress")).to_have_attribute("value", "40")

    def test_search_and_offline_navigation(self):
        query = self.page.get_by_role("searchbox")
        query.fill("RAG")
        query.press("Enter")
        expect(self.page.locator(".search-results h1")).to_contain_text("RAG")
        expect(self.page.locator(".search-results a").first).to_be_visible()
        self.page.evaluate("navigator.serviceWorker.ready")
        self.page.wait_for_function("Boolean(navigator.serviceWorker.controller)")
        self.context.set_offline(True)
        self.page.reload()
        expect(self.page.locator(".search-results h1")).to_contain_text("RAG")
        self.page.locator(".brand").click()
        expect(self.page.locator(".study-link")).to_be_visible()
        self.page.locator("#nav-toggle").click()
        self.page.locator("[data-route][href='#progresso']").click()
        expect(self.page.locator("h1")).to_have_text("Meu progresso")


if __name__ == "__main__":
    unittest.main(verbosity=2)
