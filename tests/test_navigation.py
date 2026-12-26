"""Testes de navegação em Chromium com servidor e armazenamento isolados."""
from datetime import datetime, timedelta, timezone
import faulthandler
import json
import os
import re
from pathlib import Path
from urllib.parse import parse_qs, urlparse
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
        # Os testes de layout não dependem da Internet; cenários específicos substituem estas rotas.
        self.context.route("https://football-mania.com/widget?**",
                           lambda route: route.fulfill(content_type="text/html",body="<p>Placar</p>"))
        def mock_sports(route):
            url = urlparse(route.request.url)
            data = {"matches": []}
            if url.path.endswith("/standings/"):
                data = {"competition_slug": parse_qs(url.query)["slug"][0], "tables": [
                    {"rows": [{"pos": 1, "team": "Clube de teste", "pts": 3}]}
                ]}
            route.fulfill(headers={"Access-Control-Allow-Origin": "*"}, json=data)
        self.context.route("https://sportscore.com/api/widget/**", mock_sports)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.goto(self.url)
        expect(self.page.locator("#featured-title")).to_be_visible()

    def tearDown(self):
        self.assertEqual([], self.errors)

    def mock_tv_status(self, *, active=("LFOjqjDr_2I", "5XOm801fd_c"), ended=(), upcoming=(), blocked=()):
        ended = set(ended)
        self.context.route("**/api/youtube-live", lambda route: route.fulfill(json={"channels": []}))
        def status(route):
            ids = parse_qs(urlparse(route.request.url).query).get("ids", [""])[0].split(",")
            route.fulfill(json={"videos": [
                {"videoId": id, "live": id in active and id not in ended and id not in upcoming,
                 "embeddable": id not in blocked, "ended": id in ended, "upcoming": id in upcoming}
                for id in ids
            ]})
        self.context.route("**/api/youtube-live?ids=*", status)
        return ended

    def test_midia_radios_regionais_sem_catalogo_e_sem_autoplay(self):
        self.context.route("**/api/radio-radar?*", lambda route: route.fulfill(status=502, json={}))
        self.context.add_init_script("""
            window.tocou = 0;
            Object.defineProperties(HTMLMediaElement.prototype, {
              paused: {get(){return !this.ligado;}},
              currentTime: {get(){return this.ligado ? 2 : 0;}}
            });
            HTMLMediaElement.prototype.play = async function() {
              window.tocou++; this.ligado = true; this.dispatchEvent(new Event('playing'));
            };
            HTMLMediaElement.prototype.pause = function() {
              this.ligado = false; this.dispatchEvent(new Event('pause'));
            };
        """)
        self.page.clock.install()
        for path in ("noticias.html", "bravatv.html"):
            self.page.goto(self.url + path + "#radio-brava")
            dock = self.page.locator("#radio-brava")
            options = dock.get_by_role("combobox", name="Rádios de Goiás e do Brasil")
            expect(options.locator('option[value="local-sagres-730"]')).to_have_count(1)
            self.assertEqual(0, self.page.evaluate("window.tocou"))
            if path == "noticias.html":
                options.select_option(label="Sagres 730")
                dock.get_by_role("button", name="Ouvir", exact=True).click()
                expect(dock.locator("[data-now]")).to_have_text("Sagres 730")
                self.page.clock.fast_forward(1500)
                dock.locator("[data-mini-play]").click()
                self.page.clock.fast_forward(30000)
                self.assertEqual(1, self.page.evaluate("window.tocou"))
            else:
                expect(options).to_have_value("local-sagres-730")

    def test_midia_mundo_filtros_paginacao_e_volta_da_regional(self):
        def catalog(route):
            params = parse_qs(urlparse(route.request.url).query)
            if "lista" in params:
                return route.fulfill(json=[{"name": "Japan", "code": "JP"}, {"name": "Brazil", "code": "BR"},
                                           {"name": "Japan", "code": "JP"}, {"name": "Inválido", "code": "123"}])
            if params.get("countrycode") == ["JP"] and params.get("tag") == ["jazz"]:
                name = "Osaka" if params.get("offset") == ["18"] else "Tóquio"
                country = "Japan"
            else:
                name, country = "Mundial", "Brazil"
            return route.fulfill(json={"stations": [{"id": "id-" + name, "name": name, "country": country,
                                    "url": "https://audio.example.org/live"}],
                                    "hasMore": name == "Tóquio", "nextOffset": 18})
        self.context.route("**/api/radio-radar?*", catalog)
        self.context.add_init_script("localStorage.setItem('radar-em-foco:ultimo-radio','local-sagres-730')")
        self.page.set_viewport_size({"width": 320, "height": 700})
        self.page.goto(self.url + "noticias.html#radio-brava")
        dock = self.page.locator("#radio-brava")
        expect(dock.locator(".radio-world")).to_contain_text("2 países e territórios")
        expect(dock.locator("ul")).to_contain_text("Sagres 730")
        dock.get_by_role("button", name="Ver todas").click()
        expect(dock.locator("ul")).to_contain_text("Mundial · Brasil")
        dock.locator("select[name=countrycode]").select_option(label="Japão")
        dock.locator("select[name=tag]").select_option("jazz")
        dock.get_by_role("button", name="Buscar rádios").click()
        expect(dock.locator("ul")).to_contain_text("Tóquio · Japão")
        dock.get_by_role("button", name="Mais estações").click()
        expect(dock.locator("ul button")).to_have_count(2)
        expect(dock.locator("ul")).to_contain_text("Osaka · Japão")
        dock.get_by_role("button", name="Ver todas").click()
        expect(dock.locator("ul")).to_contain_text("Mundial · Brasil")
        expect(dock.locator("select[name=countrycode]")).to_have_value("")
        expect(dock.locator("select[name=tag]")).to_have_value("")
        self.assertTrue(dock.locator("audio").evaluate("a => a.paused"))

    def test_midia_radio_lenta_avanca_uma_vez_e_respeita_bloqueio(self):
        self.context.route("**/api/radio-radar?*", lambda route: route.fulfill(
            json=[] if "lista=paises" in route.request.url else {"stations": [
                {"id": nome, "name": nome, "url": f"https://audio.example.org/{nome}"}
                for nome in ("A", "B", "C")]}))
        self.context.add_init_script("""
            window.pedidos = [];
            HTMLMediaElement.prototype.play = function() {
              window.pedidos.push(this.src.split('/').pop());
              if (window.pedidos.length===1) return new Promise(()=>{});
              return Promise.reject(new DOMException('Pressione Play','NotAllowedError'));
            };
        """)
        self.page.clock.install()
        self.page.goto(self.url + "noticias.html#radio-brava")
        dock = self.page.locator("#radio-brava")
        expect(dock.locator("ul button")).to_have_count(3)
        dock.locator("[data-auto]").click()
        self.page.clock.fast_forward(13000)
        expect(dock.locator(".radio-mini-status")).to_contain_text("Toque em Play")
        self.page.clock.fast_forward(30000)
        self.assertEqual(["A", "B"], self.page.evaluate("window.pedidos"))

    def test_midia_tv_varias_lives_travamento_pausa_e_retorno(self):
        ids = ["teste000001", "teste000002"]
        lives = [{"videoId": key, "title": key, "live": True, "embeddable": True} for key in ids]
        self.context.route("**/api/youtube-live", lambda route: route.fulfill(
            json={"channels":[{"name": "Esporte", "lives": lives}]}))
        self.context.route("**/api/youtube-live?ids=*", lambda route: route.fulfill(json={"videos": lives}))
        self.context.route("https://www.youtube-nocookie.com/embed/**",
                           lambda route: route.fulfill(content_type="text/html", body="<p>Teste</p>"))
        self.context.add_init_script("""
            window.aberturas = [];
            window.YT = {PlayerState: {PLAYING:1, ENDED:0, PAUSED:2, BUFFERING:3}, Player: class {
              constructor(frame, {events}) {
                this.events = events; window.aberturas.push(frame.src.split('/embed/')[1].split('?')[0]);
                window.playerTeste = this; this.tempo = 0;
                queueMicrotask(()=>{events.onReady({target:this}); this.playVideo();});
              }
              getCurrentTime() {return this.tempo;}
              playVideo() {this.events.onStateChange({target:this,data:1});}
              pauseVideo() {this.events.onStateChange({target:this,data:2});}
              destroy() {}
            }};
        """)
        page = self.page
        agora = datetime(2026, 12, 21, 14, 0, tzinfo=timezone.utc)
        page.clock.install(time=agora)
        page.clock.pause_at(agora + timedelta(seconds=5))
        page.goto(self.url + "noticias.html")
        page.locator("#brava-tv-open").click()
        botoes = page.locator("#brava-tv [data-tv-id]")
        expect(botoes).to_have_count(2)
        botoes.first.click()
        tv = page.locator("#brava-tv-flutuante")
        expect(tv.get_by_role("button", name="Pausar TV")).to_be_enabled()
        # run_for executa todas as leituras de 1 s. Um salto único pode
        # pular a leitura que distingue o início da reprodução da pausa.
        page.clock.run_for(1100)
        page.evaluate("window.playerTeste.tempo=2")
        page.clock.run_for(1100)
        ultimo = "localStorage.getItem('radar-em-foco:ultimo-tv')"
        self.assertEqual(ids[0], page.evaluate(ultimo))
        page.clock.run_for(24000)
        self.assertEqual([ids[0]], page.evaluate("window.aberturas"))
        page.clock.run_for(2000)
        expect(tv.locator("iframe")).to_have_attribute("src", re.compile(ids[1]))
        expect(tv.get_by_role("button", name="Pausar TV")).to_be_enabled()
        page.clock.run_for(1100)
        page.evaluate("window.playerTeste.tempo=3")
        page.clock.run_for(1100)
        self.assertEqual(ids[1], page.evaluate(ultimo))
        tv.get_by_role("button", name="Pausar TV").click()
        page.clock.fast_forward(40000)
        self.assertEqual(ids, page.evaluate("window.aberturas"))
        tv.get_by_role("button", name="Fechar player").click()
        page.locator("#brava-tv-open").click()
        expect(botoes.first).to_have_attribute("data-tv-id", ids[1])
        expect(botoes.first).to_contain_text("Última transmissão assistida")

    def test_midia_tv_sem_imagem_informa_falha_e_revalida_ao_repetir(self):
        ended = self.mock_tv_status(active=("LFOjqjDr_2I",))
        self.context.route("https://www.youtube-nocookie.com/embed/**",
                           lambda route: route.fulfill(content_type="text/html", body="<body></body>"))
        self.context.add_init_script("""
          window.tentativas = 0;
          window.YT = {PlayerState: {PLAYING:1, ENDED:0, PAUSED:2, BUFFERING:3}, Player: class {
            constructor(frame, {events}) {
              window.tentativas++;
              window.falhaTV = () => events.onError({data:101});
              queueMicrotask(() => events.onReady({target:this}));
            }
            getCurrentTime() {return 0;}
            destroy() {}
          }};
        """)
        page = self.page
        page.set_viewport_size({"width": 320, "height": 700})
        page.clock.install()
        page.goto(self.url + "noticias.html")
        page.locator("#brava-tv-open").click()
        channel = page.locator('#brava-tv [data-tv-id="LFOjqjDr_2I"]')
        tv = page.locator("#brava-tv-flutuante")
        channel.click()
        expect(tv.get_by_role("button", name="Tocar TV")).to_be_enabled()
        page.clock.fast_forward(5200)
        expect(tv).to_contain_text("A imagem ainda não abriu")
        tv.get_by_role("button", name="Ver canais ao vivo").click()
        expect(channel).to_be_visible()
        page.clock.fast_forward(15000)
        self.assertEqual(1, page.evaluate("window.tentativas"))
        channel.click()
        expect(tv.get_by_role("button", name="Tocar TV")).to_be_enabled()
        page.evaluate("window.falhaTV()")
        expect(tv.locator("iframe")).to_have_count(0)
        expect(tv).to_contain_text("Não foi possível reproduzir o vídeo")
        expect(tv).not_to_contain_text("Sem transmissão oficial")
        retry = tv.get_by_role("button", name="Tentar novamente")
        expect(retry).to_be_in_viewport(ratio=1)
        retry.click()
        expect(tv.get_by_role("button", name="Tocar TV")).to_be_enabled()
        self.assertEqual(3, page.evaluate("window.tentativas"))
        page.evaluate("window.falhaTV()")
        ended.add("LFOjqjDr_2I")
        retry.click()
        expect(tv).to_contain_text("Sem outro sinal oficial ao vivo")
        expect(tv.locator("iframe")).to_have_count(0)
        self.assertEqual(3, page.evaluate("window.tentativas"))

    def test_brava_tv_on_both_radares_with_local_fallback(self):
        self.mock_tv_status()
        requested = []
        def fake_player(route):
            route.fulfill(content_type="application/javascript", body=r"""
              window.YT = {
                PlayerState: {BUFFERING: 3, PLAYING: 1, ENDED: 0},
                Player: class {
                  constructor(frame, opts) {
                    setTimeout(() => {
                      if (frame.src.includes("5XOm801fd_c")) {
                        opts.events.onError({data: 101});
                      } else {
                        opts.events.onReady();
                        opts.events.onStateChange({data: 1});
                      }
                    }, 40);
                  }
                  destroy() {}
                }
              };
              window.onYouTubeIframeAPIReady();
            """)
        def mock_frame(route):
            requested.append(urlparse(route.request.url).path)
            route.fulfill(content_type="text/html", body="<p>Player de teste</p>")
        self.context.route("https://www.youtube.com/iframe_api", fake_player)
        self.context.route("https://www.youtube-nocookie.com/embed/**", mock_frame)
        self.context.route("**/api/noticias", lambda route: route.fulfill(json={"items": [
            {"id": "a111111111111111", "title": "Noticia nacional de teste",
             "summary": "Resumo visivel sem sair da pagina.", "region": "brasil",
             "category": "tecnologia", "publishedAt": "2026-12-09T13:01:00Z"},
        ]}))
        self.page.goto(self.url + "noticias.html", wait_until="domcontentloaded")
        news_launcher = self.page.locator("#radio-brava .radio-mini #brava-tv-open")
        expect(news_launcher).to_be_visible()
        self.assertEqual([], requested)
        news_launcher.click()
        news_tv = self.page.get_by_role("dialog", name="TV ao vivo", exact=True)
        expect(news_tv.locator("iframe")).to_have_count(0)
        expect(news_tv.get_by_role("link")).to_have_count(0)
        expect(news_tv.locator('[data-tv-name="CazéTV"]')).to_have_count(0)
        # O painel minimiza e restaura sem tocar em nada.
        news_tv.get_by_role("button", name="Minimizar TV ao vivo").click()
        expect(news_tv).to_have_attribute("data-mini", "")
        news_tv.get_by_role("button", name="Restaurar TV ao vivo").click()
        expect(news_tv.get_by_role("button", name="Minimizar TV ao vivo")).to_be_focused()
        # O vídeo abre na janela flutuante da barra, nunca dentro do painel.
        flutuante = self.page.locator("#brava-tv-flutuante")
        news_tv.get_by_role("button", name="Canal GOAT", exact=False).click()
        expect(news_tv).not_to_be_visible()
        expect(flutuante).to_be_visible()
        expect(flutuante.locator("iframe")).to_have_attribute("src", re.compile("youtube-nocookie.com/embed/LFOjqjDr_2I"))
        expect(flutuante.locator("[data-flutuante-status]")).to_contain_text("Al Diriyah")
        expect(flutuante.locator("[data-flutuante-title]")).to_contain_text("Canal GOAT")
        self.assertEqual(["/embed/LFOjqjDr_2I"], requested)
        # Minimizar vira barrinha compacta e o vídeo segue montado; restaurar volta.
        flutuante.get_by_role("button", name="Minimizar player").click()
        expect(flutuante).to_have_attribute("data-mini", "")
        expect(flutuante.locator("iframe")).to_have_count(1)
        expect(flutuante.locator("[data-flutuante-title]")).to_be_visible()
        self.assertEqual(["/embed/LFOjqjDr_2I"], requested)
        flutuante.get_by_role("button", name="Restaurar player").click()
        expect(flutuante).not_to_have_attribute("data-mini", "")
        expect(flutuante.locator("iframe")).to_be_visible()
        # Fechar para o vídeo.
        flutuante.get_by_role("button", name="Fechar player").click()
        expect(flutuante).not_to_be_visible()
        expect(flutuante.locator("iframe")).to_have_count(0)
        expect(self.page.locator("#radio-brava")).to_be_visible()
        self.assertEqual(["/embed/LFOjqjDr_2I"], requested)
        requested.clear()
        self.page.set_viewport_size({"width": 320, "height": 640})
        self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
        launcher = self.page.get_by_role("button", name="Abrir TV ao vivo")
        expect(launcher).to_be_visible()
        self.page.locator(".sports-footer").scroll_into_view_if_needed()
        launcher_box = launcher.bounding_box()
        radio_box = self.page.locator("#radio-brava").bounding_box()
        expect(self.page.locator("#radio-brava .radio-mini #brava-tv-open")).to_be_visible()
        self.assertGreaterEqual(launcher_box["x"], radio_box["x"])
        self.assertLessEqual(launcher_box["x"] + launcher_box["width"], radio_box["x"] + radio_box["width"])
        self.assertGreaterEqual(launcher_box["height"], 44)
        launcher.press("Enter")
        tv = self.page.get_by_role("dialog", name="TV ao vivo", exact=True)
        expect(tv).to_be_visible()
        expect(tv.locator("iframe")).to_have_count(0)
        self.assertEqual([], requested)
        expect(tv.get_by_role("link")).to_have_count(0)
        expect(tv.locator('[data-tv-name="CazéTV"]')).to_have_count(0)
        self.assertLessEqual(tv.bounding_box()["x"] + tv.bounding_box()["width"], 320)
        tv.get_by_role("button", name="Canal GOAT", exact=False).click()
        expect(flutuante.locator("[data-flutuante-status]")).to_contain_text("Al Diriyah")
        expect(flutuante.locator("iframe")).to_have_attribute("src", re.compile("youtube-nocookie.com/embed/LFOjqjDr_2I"))
        # Fecha a janela para clicar na próxima transmissão no painel.
        flutuante.get_by_role("button", name="Fechar player").click()
        expect(flutuante).not_to_be_visible()
        launcher.click()
        expect(tv).to_be_visible()
        tv.get_by_role("button", name=re.compile(r"ge tv")).click()
        expect(flutuante.locator("[data-flutuante-status]")).to_contain_text("Sinal alternativo: Canal GOAT")
        expect(flutuante.locator("[data-flutuante-status]")).to_contain_text("Al Diriyah")
        expect(flutuante.locator("iframe")).to_have_count(1)
        expect(flutuante.locator("iframe")).to_have_attribute("allowfullscreen", "")
        expect(flutuante.locator("iframe")).to_have_attribute("src", re.compile("youtube-nocookie.com/embed/LFOjqjDr_2I"))
        self.assertEqual(["/embed/LFOjqjDr_2I", "/embed/5XOm801fd_c", "/embed/LFOjqjDr_2I"], requested)
        # A janela acompanha a navegação na página.
        self.page.locator("#classificacao").scroll_into_view_if_needed()
        self.page.get_by_role("button", name="Todas as editorias").click()
        self.page.locator("#sports-news-list").get_by_text("Ler sem sair").click()
        expect(self.page.get_by_text("Resumo visivel sem sair da pagina.")).to_be_visible()
        expect(flutuante.locator("iframe")).to_be_in_viewport()
        expect(flutuante.locator("iframe")).to_have_attribute("src", re.compile("youtube-nocookie.com/embed/LFOjqjDr_2I"))
        self.assertEqual(["/embed/LFOjqjDr_2I", "/embed/5XOm801fd_c", "/embed/LFOjqjDr_2I"], requested)
        flutuante.get_by_role("button", name="Fechar player").click()
        expect(flutuante.locator("iframe")).to_have_count(0)
        expect(self.page.locator("#radio-brava")).to_be_visible()
        expect(launcher).to_have_attribute("aria-expanded", "false")
    def test_external_picture_in_picture_keeps_official_referrer(self):
        self.mock_tv_status()
        requests = []
        self.page.add_init_script("""
            window.YT = {PlayerState: {BUFFERING:3, PLAYING:1, ENDED:0},
              Player: class {constructor(_frame, options) {
                setTimeout(() => { options.events.onReady(); options.events.onStateChange({data:1}); }, 30);
              } getCurrentTime() { return 42.5; } destroy() {}; }};
            """)
        self.context.route("https://www.youtube.com/iframe_api",
            lambda route: route.fulfill(content_type="application/javascript", body=""))
        def mock_frame(route):
            requests.append((route.request.url, route.request.all_headers().get("referer")))
            route.fulfill(content_type="text/html", body="<p>Player de teste</p>")
        self.context.route("https://www.youtube-nocookie.com/embed/**", mock_frame)
        self.context.route("https://example.com/**", lambda route: route.fulfill(
            content_type="text/html", body="<p>Outro site de teste</p>"))
        self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
        self.page.locator("#brava-tv-open").click()
        tv = self.page.get_by_role("dialog", name="TV ao vivo", exact=True)
        pip = tv.get_by_role("button", name="Janela fora do Radar")
        if not self.page.evaluate("Boolean(window.documentPictureInPicture?.requestWindow)"):
            expect(pip).not_to_be_visible()
            self.skipTest("Picture-in-picture externo não é suportado neste ambiente.")
        expect(pip).to_be_disabled()
        flutuante = self.page.locator("#brava-tv-flutuante")
        tv.get_by_role("button", name="Canal GOAT", exact=False).click()
        expect(flutuante).to_be_visible()
        expect(flutuante.locator("[data-flutuante-status]")).to_contain_text("Al Diriyah")
        external = flutuante.get_by_role("button", name="Janela fora do site")
        expect(external).to_be_enabled()
        external.click()
        self.page.wait_for_function("""() => !!window.documentPictureInPicture.window?.document.querySelector('iframe')""", timeout=6000)
        self.page.wait_for_function("""() => window.documentPictureInPicture.window.document.querySelector('[role="status"]')?.textContent.includes('Canal GOAT')""", timeout=6000)
        expect(flutuante).not_to_be_visible()
        self.assertTrue(self.page.evaluate("""() => {
            const req = window.documentPictureInPicture.window.document.querySelector("iframe");
            const button = window.documentPictureInPicture.window.document.querySelector("button");
            return req.getBoundingClientRect().height >= 200 && button.getBoundingClientRect().height < 44
                && button.getAttribute("aria-label") === "Voltar ao Radar";
        }"""))
        self.page.wait_for_function("""() => window.documentPictureInPicture.window.document.querySelector('iframe').src.includes('embed/LFOjqjDr_2I') && !window.documentPictureInPicture.window.document.querySelector('iframe').src.includes('start=')""")
        # O Chromium headless nem sempre intercepta o script na janela PiP.
        # Mantém a janela e o iframe nativos; controla só os eventos da API.
        self.page.wait_for_function("""() => typeof window.documentPictureInPicture.window?.onYouTubeIframeAPIReady === 'function'""")
        self.page.evaluate("""() => {
            const host = window.documentPictureInPicture.window;
            host.testPlayback = [];
            host.YT = {PlayerState:{BUFFERING:3, PLAYING:1, PAUSED:2, ENDED:0}, Player:class {
              constructor(_frame, { events }) {
                this.events = events;
                setTimeout(() => events.onReady({target:this}), 0);
              }
              playVideo() {
                host.testPlayback.push(this.muted ? 'play-mudo' : 'play');
                if (!this.muted && host.testPlayback.length === 1) this.events.onAutoplayBlocked({target:this});
                else this.events.onStateChange({data:1, target:this});
              }
              pauseVideo() { this.events.onStateChange({data:2,target:this}); }
              mute() { this.muted = true; }
              isMuted() { return this.muted; }
              unMute() { this.muted = false; host.testPlayback.push('som'); }
              destroy() {}
            }};
            host.onYouTubeIframeAPIReady();
        }""")
        self.page.wait_for_function("""() => window.documentPictureInPicture.window?.testPlayback?.join() === 'play,play-mudo'""", timeout=6000)
        self.assertFalse(self.page.evaluate("""() => window.documentPictureInPicture.window.document
            .querySelectorAll('button')[1].hidden"""))
        self.page.evaluate("window.documentPictureInPicture.window.document.querySelectorAll('button')[1].click()")
        self.assertEqual(["play", "play-mudo", "som"], self.page.evaluate(
            "window.documentPictureInPicture.window.testPlayback"))
        self.assertGreaterEqual(len(requests), 2)
        self.assertEqual(requests[-1][1], self.url)
        self.assertEqual(urlparse(requests[-1][0]).netloc, "www.youtube-nocookie.com")
        other = self.context.new_page()
        other.goto("https://example.com/other")
        other.bring_to_front()
        expect(other.get_by_text("Outro site de teste")).to_be_visible()
        self.assertTrue(self.page.evaluate("!window.documentPictureInPicture.window.closed"))
        self.page.evaluate("""() => window.documentPictureInPicture.window.document
            .querySelector('[aria-label="Pausar TV"]').click()""")
        self.assertTrue(self.page.evaluate("""() => Boolean(window.documentPictureInPicture.window.document
            .querySelector('[aria-label="Tocar TV"]'))"""))
        self.page.evaluate("""() => window.documentPictureInPicture.window.document
            .querySelector('[aria-label="Tocar TV"]').click()""")
        self.page.wait_for_function("""() => Boolean(window.documentPictureInPicture.window.document
            .querySelector('[aria-label="Pausar TV"]'))""")
        self.page.evaluate("""() => window.documentPictureInPicture.window.document
            .querySelector('[aria-label="Próximo canal"]').click()""")
        self.page.wait_for_function("""() => window.documentPictureInPicture.window.document
            .querySelector('iframe')?.src.includes('embed/5XOm801fd_c')""")
        self.page.evaluate("""() => window.documentPictureInPicture.window.document
            .querySelector('[aria-label="Canal anterior"]').click()""")
        self.page.wait_for_function("""() => window.documentPictureInPicture.window.document
            .querySelector('iframe')?.src.includes('embed/LFOjqjDr_2I')""")
        self.page.evaluate("""() => window.documentPictureInPicture.window.document
            .querySelector('.brava-tv-radio summary').click()""")
        self.assertTrue(self.page.evaluate("""() => window.documentPictureInPicture.window.document
            .querySelector('.brava-tv-radio').open"""))
        self.page.evaluate("window.documentPictureInPicture.window.document.querySelector('button').click()")
        expect(flutuante.locator("iframe")).to_have_attribute("src", re.compile("embed/LFOjqjDr_2I"))
        expect(flutuante.locator("[data-flutuante-status]")).not_to_contain_text("Janela externa aberta")
        self.assertTrue(self.page.evaluate("!window.documentPictureInPicture.window"))
        flutuante.get_by_role("button", name="Minimizar player").click()
        expect(flutuante).to_have_attribute("data-mini", "")
    def test_tv_transport_and_radio_voice_stay_in_player(self):
        self.mock_tv_status()
        self.page.add_init_script("""
            window.YT = {PlayerState:{BUFFERING:3,PLAYING:1,PAUSED:2,ENDED:0}, Player:class {
              constructor(frame, {events}) {
                this.events = events;
                setTimeout(() => { events.onReady({target:this}); this.playVideo(); }, 15);
              }
              playVideo() { this.events.onStateChange({data:1,target:this}); }
              pauseVideo() { this.events.onStateChange({data:2,target:this}); }
              destroy() {}
            }};
            window.SpeechRecognition = class {
              start() { this.onstart(); this.onresult({results:[[{transcript:"tocar jazz do Brasil"}]]}); this.onend(); }
            };
            Object.defineProperty(HTMLMediaElement.prototype,'paused',{get(){ return !this.testPlaying; }});
            HTMLMediaElement.prototype.play = async function() { this.testPlaying = true; this.dispatchEvent(new Event('playing')); };
            HTMLMediaElement.prototype.pause = function() { this.testPlaying = false; this.dispatchEvent(new Event('pause')); };
        """)
        self.context.route("https://www.youtube-nocookie.com/embed/**", lambda route: route.fulfill(body="<p>TV de teste</p>"))
        self.context.route("https://audio.example.org/**", lambda route: route.fulfill(body=""))
        self.context.route("**/api/radio-radar?*", lambda route: route.fulfill(json={"stations":[
          {"id":"a","name":"Jazz Teste","url":"https://audio.example.org/jazz"},
          {"id":"b","name":"Bossa Teste","url":"https://audio.example.org/bossa"}]}))
        self.page.goto(self.url+"radar-esporte.html")
        self.page.locator("#brava-tv-open").click()
        self.page.locator("#brava-tv").get_by_role("button",name="Canal GOAT",exact=False).click()
        player = self.page.locator("#brava-tv-flutuante")
        pause = player.get_by_role("button",name="Pausar TV",exact=True)
        expect(pause).to_have_text("⏸")
        pause.click()
        player.get_by_role("button",name="Tocar TV",exact=True).click()
        expect(pause).to_be_visible()
        expect(player.get_by_role("button",name="Próximo canal")).to_have_text("›")
        player.get_by_role("button",name="Próximo canal").click()
        expect(player.locator("iframe")).to_have_attribute("src", re.compile("embed/5XOm801fd_c"))
        player.get_by_role("button",name="Canal anterior").click()
        expect(player.locator("iframe")).to_have_attribute("src", re.compile("embed/LFOjqjDr_2I"))
        player.locator(".brava-tv-radio summary").click()
        player.get_by_role("button",name="Pedir rádio por voz").click()
        expect(player.locator(".brava-tv-radio [role=status]")).to_have_text("No ar: Jazz Teste")
        expect(player.get_by_role("button",name="Tocar TV",exact=True)).to_be_visible()
        player.get_by_role("button", name="Próxima rádio").click()
        expect(player.locator(".brava-tv-radio [role=status]")).to_have_text("No ar: Bossa Teste")
        player.get_by_role("button", name="Rádio anterior").click()
        expect(player.locator(".brava-tv-radio [role=status]")).to_have_text("No ar: Jazz Teste")
        expect(player.locator("iframe")).to_have_count(1)
        expect(self.page).to_have_url(self.url+"radar-esporte.html")

    def test_tv_hides_radio_replays_and_unconfirmed_signals_on_four_pages(self):
        self.mock_tv_status(active=("tTVrv_ljmHU", "-n3OMD6Evk8", "5XOm801fd_c"),
                            ended=("LFOjqjDr_2I",), upcoming=("5XOm801fd_c",))
        self.context.route("https://www.youtube-nocookie.com/embed/**", lambda route: route.abort())
        for path in ("", "noticias.html", "radar-esporte.html", "bravatv.html"):
            with self.subTest(path=path):
                self.page.goto(self.url + path)
                self.page.locator("#brava-tv-open").click()
                dial = self.page.get_by_role("dialog", name="TV ao vivo", exact=True)
                expect(dial.get_by_role("status")).to_contain_text("Sem transmissão oficial ao vivo")
                expect(dial.locator("[data-tv-id], audio, iframe")).to_have_count(0)
                expect(dial.get_by_text("Reprise")).to_have_count(0)
                expect(dial.get_by_text("Rádios de Goiás")).to_have_count(0)
                dial.get_by_role("button", name="Fechar TV ao vivo").click()
                expect(self.page.locator("#radio-brava audio")).to_have_count(1)

    def test_tv_rechecks_after_list_and_never_loads_an_ended_video(self):
        ended = self.mock_tv_status(active=("LFOjqjDr_2I",))
        requested = []
        self.context.route("https://www.youtube-nocookie.com/embed/**",
                           lambda route: (requested.append(route.request.url), route.abort()))
        self.page.goto(self.url + "noticias.html")
        self.page.locator("#brava-tv-open").click()
        station = self.page.locator("#brava-tv").get_by_role("button", name="Canal GOAT", exact=False)
        expect(station).to_be_visible()
        ended.add("LFOjqjDr_2I")
        station.click()
        floater = self.page.locator("#brava-tv-flutuante")
        expect(floater).to_contain_text("Sem outro sinal oficial ao vivo agora")
        expect(floater.locator("iframe")).to_have_count(0)
        self.assertEqual(requested, [])

    def test_radio_brava_links_open_the_integrated_player(self):
        for width in (320, 1440):
            for role in ("contentinfo", "navigation"):
                with self.subTest(width=width, role=role):
                    self.page.set_viewport_size({"width": width, "height": 844})
                    self.page.goto(self.url)
                    if role == "navigation" and width == 320:
                        self.page.locator("#nav-toggle").click()
                    link = self.page.locator("#primary-nav").get_by_role("link", name="Rádio ao vivo", exact=True) if role == "navigation" else self.page.get_by_role(role).get_by_role("link", name="Rádio ao vivo", exact=True)
                    expect(link).to_have_attribute("href", "./noticias.html#radio-brava")
                    link.press("Enter")
                    expect(self.page).to_have_url(self.url + "noticias.html#radio-brava")
                    expect(self.page.locator("#radio-brava").get_by_role("button", name="Buscar rádios")).to_be_visible()
                    self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)

    def test_radio_miniplayer_is_compact_and_keeps_extra_controls_closed(self):
        def catalog(route):
            if "lista=paises" in route.request.url:
                return route.fulfill(json=[])
            return route.fulfill(json={"stations": [{"id": "mini", "name": "Estação Teste",
                "country": "Brasil", "url": "https://audio.example.org/test"}], "hasMore": False})
        self.context.route("**/api/radio-radar?*", catalog)
        self.context.route("https://audio.example.org/**", lambda route: route.fulfill(body=""))
        self.context.add_init_script("""
            Object.defineProperty(HTMLMediaElement.prototype, 'paused', {get() { return !this.testPlaying; }});
            HTMLMediaElement.prototype.play = async function () { this.testPlaying = true; this.dispatchEvent(new Event('playing')); };
            HTMLMediaElement.prototype.pause = function () { this.testPlaying = false; this.dispatchEvent(new Event('pause')); };
        """)
        for path in ("noticias.html", "radar-esporte.html"):
            for width in (320, 1440):
                with self.subTest(path=path, width=width):
                    self.page.set_viewport_size({"width": width, "height": 844})
                    self.page.goto(self.url + path)
                    panel = self.page.locator("#radio-brava")
                    bar = panel.locator(".radio-mini")
                    expand = bar.get_by_role("button", name="Estações e voz")
                    expect(bar.get_by_role("button", name="Tocar Rádio ao vivo")).to_be_enabled()
                    expect(expand).to_have_attribute("aria-expanded", "false")
                    expect(panel.locator(".radio-options")).to_be_hidden()
                    self.assertLessEqual(bar.bounding_box()["height"], 54)
                    # O Esporte ganhou um único botão adicional de 44px: volume.
                    sports = path == "radar-esporte.html"
                    expect(bar.locator("button")).to_have_count(7 if sports else 6)
                    self.assertLessEqual(bar.bounding_box()["width"], 335 if sports else 287)
                    self.assertLessEqual(bar.bounding_box()["x"] + bar.bounding_box()["width"], width)
                    if sports:
                        volume = bar.get_by_role("button", name="Volume da barra Brava")
                        expect(volume).to_be_visible()
                        self.assertGreaterEqual(volume.bounding_box()["width"], 38 if width == 320 else 44)
                    expect(bar.locator("[data-mini-play]")).to_have_text("▶")
                    expect(bar.locator("[data-prev]")).to_have_text("‹")
                    expect(bar.locator("[data-next]")).to_have_text("›")
                    expect(bar.locator(":is([data-mini-play],[data-prev],[data-next]) [data-brava-emoji]")).to_have_count(0)
                    expect(bar.locator(".radio-mini-screen")).to_have_count(0)
                    expect(bar.locator("[data-now]")).to_have_attribute("class", "brava-radio-sr-only")
                    expect(expand.locator(".brava-radio-search-icon")).to_have_text("📻")
                    expect(expand.locator(".brava-radio-search-icon")).to_be_visible()
                    self.assertGreaterEqual(expand.bounding_box()["width"], 38 if width == 320 else 44)
                    self.assertGreaterEqual(bar.get_by_role("button", name="Tocar Rádio ao vivo").bounding_box()["width"], 38 if width == 320 else 44)
                    self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                    original_y = bar.bounding_box()["y"]
                    self.page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
                    self.page.wait_for_function("window.scrollY > 200")
                    self.assertAlmostEqual(bar.bounding_box()["y"], original_y, delta=1)
                    self.page.evaluate("window.scrollTo(0, 0)")
                    self.page.wait_for_function("window.scrollY === 0")
                    self.assertAlmostEqual(bar.bounding_box()["y"], original_y, delta=1)
                    expand.press("Enter")
                    expect(panel.get_by_role("button", name="Buscar rádios")).to_be_visible()
                    expect(self.page).to_have_url(self.url + path)
                    options = panel.get_by_role("region", name="Buscar estações")
                    self.assertLessEqual(options.bounding_box()["width"], 306)
                    self.assertLess(options.bounding_box()["y"], bar.bounding_box()["y"])
                    options.get_by_role("button", name="Fechar busca de rádios").click()
                    expect(options).to_be_hidden()
                    expect(expand).to_be_focused()
                    expand.press("Enter")
                    self.page.keyboard.press("Escape")
                    expect(panel.locator(".radio-options")).to_be_hidden()
                    expect(expand).to_be_focused()
                    bar.get_by_role("button", name="Tocar Rádio ao vivo").click()
                    expect(panel.locator("[data-now]")).to_have_text("Estação Teste")
                    bar.get_by_role("button", name="Pausar Rádio ao vivo").click()
                    expect(bar.get_by_role("button", name="Tocar Rádio ao vivo")).to_be_enabled()
                    expect(panel.locator(".radio-options")).to_be_hidden()

    def test_radio_voice_and_search_work_in_both_radares(self):
        def catalog(route):
            params = parse_qs(urlparse(route.request.url).query)
            if params.get("lista") == ["paises"]:
                return route.fulfill(json=[{"name": "Brasil", "code": "BR"}])
            self.radio_queries.append(params)
            return route.fulfill(json={"stations": [
                {"id": "fixture-a", "name": "Jazz Brasil", "country": "Brasil", "url": "https://audio.example.org/jazz"},
                {"id": "fixture-b", "name": "Bossa Nova", "country": "Brasil", "url": "https://audio.example.org/bossa"}],
                "nextOffset": 18, "hasMore": False})
        self.radio_queries = []
        self.context.route("**/api/radio-radar?*", catalog)
        self.context.route("https://audio.example.org/**", lambda route: route.fulfill(body=""))
        self.context.add_init_script("""
            class MockRecognition {
              start() {
                this.onstart();
                this.onresult({results: [[{transcript: 'tocar jazz do Brasil'}]]});
                this.onend();
              }
              abort() {}
            }
            window.SpeechRecognition = MockRecognition;
            HTMLMediaElement.prototype.play = async function () { this.dispatchEvent(new Event('playing')); };
        """)
        for path in ("noticias.html", "radar-esporte.html"):
            for width in (320, 1440):
                self.page.set_viewport_size({"width": width, "height": 844})
                self.page.goto(self.url + path + "#radio-brava")
                panel = self.page.locator("#radio-brava")
                expect(panel.locator("select[name=countrycode] option[value=BR]")).to_have_count(1)
                panel.get_by_role("button", name="Pedir por voz").click()
                expect(panel.locator("[data-now]")).to_have_text("Jazz Brasil")
                self.assertIn({"tag": ["jazz"], "countrycode": ["BR"], "offset": ["0"]}, self.radio_queries)
                panel.get_by_role("button", name="Próxima rádio").click()
                expect(panel.locator("[data-now]")).to_have_text("Bossa Nova")
                expect(self.page).to_have_url(self.url + path + "#radio-brava")
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)

    def test_sports_route_keeps_home_menu_within_the_viewport(self):
        for width in (320, 1152, 1153, 1345, 1440, 1537, 1920):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 844})
                self.page.goto(self.url)
                if width <= 1152:
                    self.page.locator("#nav-toggle").click()
                nav = self.page.locator("#primary-nav")
                sports = nav.get_by_role("link", name="Radar do Esporte", exact=True)
                expect(sports).to_have_attribute("href", "./radar-esporte.html")
                if width > 1152:
                    for control in (sports, self.page.locator("#theme"), nav.get_by_role("link", name="Curso", exact=True)):
                        expect(control).to_be_in_viewport(ratio=1)
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                sports.click()
                expect(self.page).to_have_url(self.url + "radar-esporte.html")

    def test_automatic_sports_scores_replace_public_editor_without_losing_navigation(self):
        provider = "https://football-mania.com/"
        self.context.route(provider + "widget?**", lambda route: route.fulfill(
            content_type="text/html; charset=utf-8", body="<h1>Placar de teste</h1>",
        ))
        for width in (320, 390, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 844})
                response = self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
                self.assertEqual(response.headers["cross-origin-embedder-policy"], "unsafe-none")
                self.assertEqual(response.headers["content-security-policy"], "frame-src https://football-mania.com https://www.youtube-nocookie.com; connect-src 'self' https://sportscore.com")
                intro = self.page.get_by_role("heading", name="Placares, agenda e resultados")
                expect(intro).to_be_visible()
                expect(self.page.get_by_text("Equipe editorial")).to_have_count(0)
                expect(self.page.locator('input[type="password"]')).to_have_count(0)
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                for name, key in (("Copa do Brasil", "BrazilCopadoBrasil"),
                                  ("Brasileirão Série A", "BrazilSerieA"),
                                  ("Brasileirão Série B", "BrazilSerieB")):
                    target = self.page.locator(".sports-scores").get_by_text(name, exact=True)
                    details = target.locator("..")
                    if details.get_attribute("open") is None:
                        target.press("Enter")
                    iframe = details.locator("iframe")
                    expect(iframe).to_have_attribute("referrerpolicy", "no-referrer")
                    self.assertNotIn("allow-same-origin", iframe.get_attribute("sandbox"))
                    uri = urlparse(iframe.get_attribute("src"))
                    self.assertEqual((uri.scheme, uri.netloc, uri.path),
                                     ("https", "football-mania.com", "/widget"))
                    self.assertEqual(parse_qs(uri.query)["league"], [key])
                    # O navegador só carrega o iframe lazy ao rolar até o placar.
                    iframe.scroll_into_view_if_needed(timeout=5000)
                    expect(details.frame_locator("iframe").get_by_role("heading", name="Placar de teste")).to_be_visible()
                    expect(details.get_by_role("link", name=name + " no Football Mania")).to_have_attribute(
                        "href", provider + "pt-BR/fixtures/" + key)
                for label, url in (("Abrir Rádio ao vivo", "#radio-brava"),
                                   ("Abrir canal do WhatsApp", "https://whatsapp.com/channel/0029Vb9PLQ67oQhaq3gmED41")):
                    expect(self.page.get_by_role("link", name=label, exact=True)).to_have_attribute("href", url)
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
        response = self.page.goto(self.url)
        self.assertEqual(response.headers["cross-origin-embedder-policy"], "require-corp")

    def test_radar_live_agenda_and_events_render_with_source_and_errors(self):
        now = datetime.now(timezone.utc)
        base = "https://sportscore.com/api/widget/"
        live = dict(home="Grêmio", away="Palmeiras", status="live", live_minute=67,
                    time=(now - timedelta(minutes=75)).isoformat(), home_score="1", away_score="2",
                    url="/football/match/gremio-vs-palmeiras/l7oqdehjnj0nr51/",
                    country_slug="brazil", competition_slug="brazilian-cup")
        upcoming = dict(live, home="Palmeiras", away="Santos", status="upcoming",
                        time=(now + timedelta(days=3)).isoformat(),
                        url="/football/match/palmeiras-vs-santos/l5ergphkoxvxr8k/")
        old = dict(upcoming, away="Jogo antigo", time=(now - timedelta(days=1)).isoformat(),
                   url="/football/match/old/a1b2c3d4e5/")
        finished = dict(live, status="finished", away="Time visitante", time=(now-timedelta(days=2)).isoformat(),
                        home_logo="https://img.thesports.com/football/team/5d83fbd4a22c445080c53e8ab832a889.png",
                        url="/football/match/gremio-vs-time-visitante/a1b2c3d4e6/")
        self.context.route("https://img.thesports.com/**", lambda route: route.fulfill(status=404))
        live_stale = dict(live, away="Jogo desatualizado", time=(now-timedelta(days=1)).isoformat(),
                          url="/football/match/stale/b1c2d3e4f5/")

        def respond(route):
            url = urlparse(route.request.url)
            headers = {"Access-Control-Allow-Origin": "*"}
            if url.path.endswith("/standings/"):
                route.fulfill(headers=headers, json={"competition_slug": "brazilian-serie-a", "tables": []})
            elif url.path.endswith("/matches/"):
                route.fulfill(headers=headers, json={"updated": now.isoformat(), "matches": [live, live_stale]})
            elif url.path.endswith("/team/"):
                slug = parse_qs(url.query)["slug"][0]
                if slug == "gremio-rs":
                    route.fulfill(status=503, headers=headers)
                else:
                    route.fulfill(headers=headers, json={"team": {"slug": slug}, "matches": [old, upcoming, finished]})
            else:
                match_id = parse_qs(url.query)["id"][0]
                data = upcoming if match_id == "l5ergphkoxvxr8k" else live
                incidents = [] if data is upcoming else [
                    {"type":"Goal","time":67,"player":"Jogador A","side":"away"},
                    {"type":"Yellow card","time":21,"player":"Jogador B","side":"home"},
                ]
                route.fulfill(headers=headers, json={"updated": now.isoformat(), "match": dict(data, incidents=incidents)})

        self.context.route(base + "**", respond)
        self.context.route("https://football-mania.com/widget?**",
                           lambda route: route.fulfill(content_type="text/html",body="<p>Placares</p>"))
        self.page.set_viewport_size({"width": 320, "height": 800})
        self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
        expect(self.page.locator("#sports-live-matches")).to_contain_text("Ao vivo · 67′")
        expect(self.page.locator("#sports-live-matches")).not_to_contain_text("Jogo desatualizado")
        expect(self.page.locator("#sports-event-list li").first).to_contain_text("67′")
        expect(self.page.locator("#sports-event-list li").first).to_contain_text("Gol · Jogador A")
        expect(self.page.get_by_role("button",name="Ver detalhes: Palmeiras × Santos")).to_be_visible()
        expect(self.page.locator("#sports-agenda-matches")).not_to_contain_text("Jogo antigo")
        self.page.get_by_role("button",name="Ver detalhes: Palmeiras × Santos").press("Enter")
        expect(self.page.locator("#sports-event-title")).to_be_focused()
        expect(self.page.locator("#sports-event-info")).to_have_text("A partida ainda não começou.")
        self.page.locator("#agenda").get_by_role("button",name="Encerrados",exact=True).click()
        expect(self.page.get_by_role("button",name="Ver detalhes: Grêmio × Time visitante")).to_be_visible()
        expect(self.page.locator("#sports-agenda-matches .sports-match-separator")).to_have_text("1 × 2")
        expect(self.page.locator("#sports-agenda-matches .sports-team-mark").first).to_be_visible()
        self.page.locator("#agenda").get_by_role("button",name="Próximos",exact=True).click()
        expect(self.page.get_by_role("button",name="Ver detalhes: Palmeiras × Santos")).to_be_visible()
        self.page.locator("#sports-team").select_option("gremio-rs")
        expect(self.page.locator("#sports-agenda-info")).to_contain_text("calendário alternativo")
        expect(self.page.get_by_role("link", name="Powered by SportScore")).to_be_visible()
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 320)

    def test_brazil_competition_agenda_and_colored_standings(self):
        provider = "https://sportscore.com/api/widget/"
        def respond(route):
            url = urlparse(route.request.url)
            q = parse_qs(url.query)
            headers = {"Access-Control-Allow-Origin": "*"}
            if url.path.endswith("/standings/"):
                slug = q["slug"][0]
                route.fulfill(headers=headers, json={"competition_slug": slug,"tables":[
                    {"group":"Group 1","rows":[
                        {"pos":1,"team":"Flamengo - RJ","team_slug":"flamengo-rj","pts":82,"p":38,"promo_name":"Qualified"},
                        {"pos":2,"team":"Vila Nova - GO","team_slug":"vila-nova-go","pts":70,"p":38,"promo_name":"Upgrade Team"},
                        {"pos":20,"team":"Exemplo de teste","team_slug":"exemplo","pts":20,"promo_name":"Relegation"}
                    ]},
                ]})
            elif url.path.endswith("/team/"):
                slug = q["slug"][0]
                team = {"slug":slug,"country":"Brazil","name":"Vila Nova - GO" if slug=="vila-nova-go" else slug}
                route.fulfill(headers=headers,json={"team":team,"matches":[]})
            else:
                route.fulfill(headers=headers,json={"matches":[]})
        self.context.route(provider + "**", respond)
        self.context.route("https://football-mania.com/widget?**", lambda route: route.fulfill(body="Jogos de teste"))
        self.page.set_viewport_size({"width":320,"height":850})
        self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
        leagues=self.page.locator("#sports-competition")
        expect(leagues.locator("option")).to_have_count(109)
        leagues.select_option("BrazilGoiano1")
        expect(self.page.locator("#sports-competition-frame")).to_have_attribute("title","Agenda e resultados: Campeonato Goiano")
        expect(self.page.locator("#sports-competition-source")).to_have_attribute("href","https://football-mania.com/pt-BR/fixtures/BrazilGoiano1")
        section=self.page.locator("#classificacao")
        expect(section.locator("table caption")).to_have_text("Grupo 1")
        expect(section.locator("[data-zone='up'] .sports-points")).to_have_text("70")
        expect(section.locator("[data-zone='down'] .sports-zone-label")).to_have_text("Rebaixamento")
        section.get_by_role("button",name="Ver agenda: Vila Nova - GO").click()
        expect(self.page.locator("#sports-team")).to_have_value("vila-nova-go")
        expect(self.page.locator("#sports-agenda-title")).to_be_focused()
        self.page.locator("#sports-club-name").fill("Vila Nova - GO")
        self.page.get_by_role("button",name="Buscar clube",exact=True).click()
        expect(self.page.locator("#sports-club-search-status")).to_contain_text("Selecionado: Vila Nova - GO")
        self.page.locator("#sports-standings-competition").select_option("fm:BrazilCopadoBrasil")
        expect(self.page.locator("#sports-standings-status")).to_contain_text("Mata-mata")
        expect(section.locator("table")).to_have_count(0)
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"),320)

    def test_champions_league_complete_schedule_and_draw_phases(self):
        self.page.set_viewport_size({"width": 390, "height": 840})
        self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
        self.page.get_by_role("link", name="Champions League", exact=True).click()
        box=self.page.locator("#champions")
        matches=box.locator("#sports-ucl-matches li")
        box.get_by_role("button",name="Todos",exact=True).click()
        expect(matches).to_have_count(144)
        expect(box.locator("#sports-ucl-team option")).to_have_count(37)
        box.locator("#sports-ucl-round").select_option("6")
        expect(matches).to_have_count(18)
        box.locator("#sports-ucl-team").select_option("Barcelona")
        expect(matches).to_have_count(1)
        expect(matches.first.locator(".sports-match-separator")).to_have_text("2 × 1")
        expect(matches.first.get_by_role("link", name="Detalhes na UEFA: Barcelona × Manchester City")).to_be_visible()
        expect(box.locator("iframe")).not_to_have_attribute("src",re.compile(".+"))
        box.get_by_text("Placar e calendário atualizados pela fonte", exact=True).click()
        expect(box.locator("iframe")).to_have_attribute("src",re.compile("league=EurocupsUEFAChampionsLeague"))
        box.get_by_text("Eliminatórias e caminho até a final", exact=True).click()
        expect(box.get_by_text("5 de junho, Estadio Metropolitano, Madri",exact=True)).to_be_visible()
        box.get_by_role("link", name="Ver tabela da Champions").click()
        expect(self.page.locator("#sports-standings-competition")).to_have_value("uefa-champions-league")
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"),390)

    def test_fifa_and_uefa_official_sources_do_not_embed_unconfirmed_video(self):
        for path, area in (("bravatv.html", "#bravatv-fontes-oficiais"),
                           ("radar-esporte.html#mundial", "#mundial")):
            self.page.goto(self.url + path, wait_until="domcontentloaded")
            section = self.page.locator(area)
            expect(section.get_by_role("link", name=re.compile(r"FIFA\+ na DAZN"))).to_have_attribute(
                "href", "https://www.dazn.com/pt-BR/help/articles/36059662270877-o-fifa-agora-esta-na-dazn")
            expect(section.locator("iframe")).to_have_count(0)
        self.page.goto(self.url + "bravatv.html", wait_until="domcontentloaded")
        section = self.page.locator("#bravatv-fontes-oficiais")
        expect(section.get_by_role("link", name="UEFA.tv", exact=True)).to_have_attribute("href", "https://www.uefa.tv/")
        expect(self.page.locator('#bravatv-grade [data-handle="CazeTV"]')).to_have_count(0)
        expect(section.get_by_role("link", name=re.compile("Champions League: onde assistir"))).to_have_attribute(
            "href", "https://pt.uefa.com/uefachampionsleague/news/0257-0e9532e6bd9d-f0435ad3b137-1000--onde-ver-a-uefa-champions-league-parceiros-tv-e-streams-/")

    def test_goianao_filters_three_local_clubs_and_uses_white_text(self):
        self.page.set_viewport_size({"width": 320, "height": 850})
        self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
        self.page.get_by_role("link", name="Eventos da FIFA", exact=True).click()
        tournament = self.page.locator("#mundial")
        expect(tournament.get_by_role("heading", name="Copa do Mundo Sub-17")).to_be_visible()
        expect(tournament).to_contain_text("Palmeiras 2–1 Toluca")
        expect(tournament).to_contain_text("PSG enfrenta o vencedor da Copa Challenger")
        expect(tournament).to_contain_text("16 dez. · Final")
        self.page.locator(".sports-club-strip").get_by_role("link", name="Vila Nova", exact=True).click()
        expect(self.page.locator("#sports-goianao-club")).to_have_value("vila")
        self.page.locator("#sports-goianao-club").select_option("")
        self.page.get_by_role("link", name="Goianão", exact=True).click()
        section = self.page.locator("#goianao")
        expect(section.get_by_role("heading", name="Goianão 2027")).to_be_visible()
        games = section.locator("#sports-goianao-games li:visible")
        expect(games).to_have_count(21)
        field = section.get_by_label("Filtrar jogos do Goianão por clube")
        for club, rival in (("vila", "Jataiense"), ("atletico", "CRAC"), ("goias", "Anápolis")):
            field.select_option(club)
            expect(games).to_have_count(8)
            expect(games.first).to_contain_text(rival)
        expect(section.get_by_role("link", name="Tabela oficial e regulamento da FGF")).to_have_attribute(
            "href", "https://www.fgf.esp.br/pt/noticias/view.php?q=25537"
        )
        self.assertEqual("rgb(255, 255, 255)", games.first.locator(".sports-match-meta").evaluate(
            "(element) => getComputedStyle(element).color"
        ))
        section.get_by_role("link", name="Ver classificação disponível na fonte").click()
        expect(self.page.locator("#sports-standings-competition")).to_have_value("brazilian-campeonato-goiano")
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 320)

    def test_radar_regional_links_filter_verified_story_and_keep_old_routes(self):
        common = {"summary": "Informações verificadas para o teste.", "importance": "Contexto.",
                  "category": "politica", "region": "brasil",
                  "publishedAt": "2026-12-01T11:00:00Z",
                  "sources": [{"name": "Fonte", "url": "https://example.org/fonte",
                               "publishedAt": "2026-12-01"}]}
        items = [
            dict(common, id="aaaaaaaaaaaaaaaa", title="Educação ambiental em Anamã", brazilRegion="norte"),
            dict(common, id="bbbbbbbbbbbbbbbb", title="Regularização da Vila Emanuelly", brazilRegion="centro-oeste"),
            dict(common, id="cccccccccccccccc", title="Notícia nacional"),
        ]
        self.page.route("**/api/noticias", lambda route: route.fulfill(json={"items": items}))
        self.page.goto(self.url + "noticias.html?regiao=norte#regioes", wait_until="domcontentloaded")
        expect(self.page.locator("#regioes a")).to_have_count(5)
        expect(self.page.locator('#regioes [data-praca="norte"]')).to_have_attribute("aria-current", "page")
        expect(self.page.locator("#revista-lista article")).to_have_count(1)
        expect(self.page.locator("#revista-lista h3")).to_contain_text("Anamã")
        self.page.locator('#regioes [data-praca="centro-oeste"]').click()
        expect(self.page.locator("#revista-lista h3").first).to_contain_text("Vila Emanuelly")
        self.page.locator("#revista-lista a[data-news-open]").first.click()
        expect(self.page.locator("#revista-artigo h1")).to_contain_text("Vila Emanuelly")

    def test_radar_world_filters_keep_countries_and_regions_separate(self):
        common = {"summary": "Resumo verificado.", "importance": "Contexto.",
                  "category": "tech", "region": "mundo", "publishedAt": "2026-12-01T11:00:00Z",
                  "sources": [{"name": "Fonte", "url": "https://example.org/fonte",
                               "publishedAt": "2026-12-01"}]}
        items = [
            dict(common, id="aaaaaaaaaaaaaaaa", title="Xangai", country="china", worldRegion="leste"),
            dict(common, id="bbbbbbbbbbbbbbbb", title="Notícia nacional chinesa", country="china"),
            dict(common, id="cccccccccccccccc", title="Novosibirsk", country="russia", worldRegion="siberia"),
            dict(common, id="dddddddddddddddd", title="Califórnia", country="eua", worldRegion="oeste"),
            dict(common, id="eeeeeeeeeeeeeeee", title="Matéria global"),
            dict(common, id="ffffffffffffffff", title="Goiânia", region="brasil", brazilRegion="centro-oeste"),
        ]
        self.page.set_viewport_size({"width": 360, "height": 780})
        self.page.route("**/api/noticias", lambda route: route.fulfill(json={"items": items}))
        self.page.goto(self.url + "noticias.html?regiao=china#mundo", wait_until="domcontentloaded")
        stories = self.page.locator("#revista-lista h3")
        world = self.page.locator("#mundo")
        expect(stories).to_have_text(["Xangai", "Notícia nacional chinesa"])
        expect(world.get_by_role("link", name="China", exact=True)).to_have_attribute("aria-current", "page")
        world.get_by_role("link", name="Leste", exact=True).click()
        expect(self.page).to_have_url(self.url + "noticias.html?regiao=china-leste#mundo")
        expect(stories).to_have_text(["Xangai"])
        expect(self.page.locator("#revista-lista .revista-category")).to_have_text("RadarCode · China / Leste")
        world.get_by_role("link", name="Rússia", exact=True).click()
        expect(world.locator("#revista-mundo-regioes a")).to_have_count(8)
        expect(stories).to_have_text(["Novosibirsk"])
        world.get_by_role("link", name="Sibéria", exact=True).click()
        expect(stories).to_have_text(["Novosibirsk"])
        self.page.locator("#revista-regiao").select_option("eua-oeste")
        expect(stories).to_have_text(["Califórnia"])
        world.get_by_role("link", name="Todo o mundo", exact=True).click()
        expect(stories).to_have_count(5)
        self.page.locator('#regioes [data-praca="centro-oeste"]').click()
        expect(stories).to_have_text(["Goiânia"])
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 360)

    def test_radar_language_selector_translates_articles_and_retains_filters(self):
        # O feed ao vivo só entrega as 100 matérias mais recentes, então as
        # matérias de 07/12 usadas aqui envelhecem para fora dele a cada edição.
        # O teste usa a API mockada com as duas matérias (e as traduções
        # publicadas no acervo), como os demais testes de navegação; a página
        # da matéria continua vindo do servidor, com os dados reais.
        sample = {
            "checkedAt": "2026-12-12T12:00:00Z",
            "sources": [{"name": "Redação Radar em Foco", "ok": True}],
            "items": [
                {
                    "id": "ccda64b7f920fc77",
                    "title": "Partido Comunista da China nomeia Zhang Guoqing para chefiar o comitê municipal de Xangai",
                    "dek": "Comunicado de 7 de dezembro confirma a nomeação para a direção municipal do partido.",
                    "summary": "O Comitê Central do Partido Comunista da China nomeou Zhang Guoqing secretário do comitê municipal do partido em Xangai. O anúncio, divulgado pela Xinhua e reproduzido pelo portal do governo chinês em 7 de dezembro, também confirma sua entrada no comitê municipal e no colegiado permanente desse órgão.",
                    "importance": "A mudança é na direção municipal do partido, não no cargo de prefeito. O comunicado confirma a nomeação, mas não detalha alterações na política econômica ou administrativa de Xangai.",
                    "category": "politica",
                    "region": "mundo",
                    "country": "china",
                    "worldRegion": "leste",
                    "publishedAt": "2026-12-07T17:29:03-03:00",
                    "lang": "pt-BR",
                    "breaking": False,
                    "source": "Governo da China · anúncio da Xinhua",
                    "sources": [
                        {"name": "Governo da China · anúncio da Xinhua",
                         "url": "https://english.www.gov.cn/news/202612/07/content_WS6b169a95c6d00ca5f9a0ec90.html",
                         "publishedAt": "2026-12-07"},
                    ],
                    "translations": {
                        "zh-CN": {
                            "title": "中共中央任命张国清兼任上海市委书记",
                            "dek": "12月7日发布的消息确认了上海市委领导职务的任命。",
                            "summary": "中国共产党中央委员会任命张国清兼任中共上海市委书记。新华社发布、并由中国政府网于12月7日转载的消息还确认，他兼任上海市委委员、常委。",
                            "importance": "此次变动涉及市委领导职务，并非上海市长换任。通报确认了任命，但未宣布上海经济或市政管理政策的变化。",
                        },
                        "ru": {
                            "title": "Компартия Китая назначила Чжан Гоцина главой Шанхайского горкома",
                            "dek": "О назначении на руководящую должность в городском комитете партии сообщили 7 декабря.",
                            "summary": "Центральный комитет Коммунистической партии Китая назначил Чжан Гоцина секретарём Шанхайского городского комитета партии. В сообщении агентства «Синьхуа», которое 7 декабря опубликовал правительственный портал Китая, также подтверждается, что он вошёл в состав горкома и его постоянного комитета.",
                            "importance": "Речь идёт о смене руководителя городского комитета партии, а не мэра Шанхая. В сообщении подтверждено назначение, но не заявлено об изменениях экономической или административной политики города.",
                        },
                    },
                },
                {
                    "id": "edc5bb977e74e241",
                    "title": "GPT-6.2 Astra recria cenário em 3D a partir de dois quadros de vídeo",
                    "dek": "Na demonstração da OpenAI, o Codex montou um ambiente no Blender e transformou o cenário em um espaço explorável.",
                    "summary": "A OpenAI mostrou o GPT-6.2 Astra usando o Codex para recriar um cômodo no Blender a partir de dois quadros de um vídeo. Na demonstração, o cenário ganhou mudanças de decoração e iluminação, virou um espaço interativo e serviu de base para um fundo virtual de webcam. A demonstração foi publicada em 17 de novembro, quando a empresa apresentou o Astra e o Sol, dois modelos da família GPT-6.2.",
                    "importance": "O exemplo mostra como sair da referência visual e chegar a um protótipo 3D que dá para explorar e editar. Não é um produto separado chamado “GPT-6.2 for 3D”, nem uma garantia de que duas imagens revelem medidas precisas ou partes que não aparecem nelas. Para um primeiro projeto de portfólio, vale tentar recriar um cômodo simples a partir de fotos próprias, conferir escala e iluminação no Blender e publicar uma comparação entre a referência e o resultado. O anúncio situa essas versões de Astra e Sol no ChatGPT Work, no Codex e na API.",
                    "category": "ia",
                    "region": "mundo",
                    "publishedAt": "2026-12-07T15:40:09-03:00",
                    "lang": "pt-BR",
                    "breaking": False,
                    "source": "OpenAI · vídeo da demonstração no Blender",
                    "sources": [
                        {"name": "OpenAI · vídeo da demonstração no Blender",
                         "url": "https://www.youtube.com/watch?v=tKoDPOrLMX0",
                         "publishedAt": "2026-11-17"},
                        {"name": "OpenAI · anúncio de GPT-6.2 Astra e Sol",
                         "url": "https://openai.com/index/introducing-gpt-6-2-astra-sol/",
                         "publishedAt": "2026-11-17"},
                        {"name": "OpenAI API · registro de lançamento",
                         "url": "https://developers.openai.com/api/docs/changelog",
                         "publishedAt": "2026-11-17"},
                    ],
                    "translations": {
                        "en": {
                            "title": "GPT-6.2 Astra recreates a 3D scene from two video frames",
                            "dek": "In the OpenAI demo, Codex built a room in Blender and turned it into an explorable space.",
                            "summary": "OpenAI showed GPT-6.2 Astra using Codex to recreate a room in Blender from two frames of a video. The demonstration changed the room’s décor and lighting, made it interactive and used it as a virtual webcam background. The demo appeared on November 17, when OpenAI introduced Astra and Sol, two models in the GPT-6.2 family.",
                            "importance": "The example shows how to turn a visual reference into an editable 3D prototype. It is not a separate product called GPT-6.2 for 3D, nor a guarantee of exact measurements or missing details. For a portfolio project, try recreating a simple room from your own photos, checking scale and lighting in Blender and comparing the result with the original. The announcement lists Astra and Sol for ChatGPT Work, Codex and the API.",
                        },
                    },
                },
            ],
        }
        self.page.route("**/api/noticias", lambda route: route.fulfill(json=sample))
        self.page.set_viewport_size({"width": 360, "height": 800})
        self.page.goto(self.url + "noticias.html?regiao=china-leste#mundo", wait_until="domcontentloaded")
        selector = self.page.locator("#revista-idioma")
        expect(selector).to_be_visible()
        expect(selector).to_have_value("pt-BR")
        selector.select_option("zh-CN")
        expect(self.page.locator("html")).to_have_attribute("lang", "zh-CN")
        expect(self.page.locator("#revista-regiao")).to_have_value("china-leste")
        expect(self.page.locator("#mundo [data-praca='china']")).to_have_text("中国")
        heading = self.page.locator("#revista-lista h3").first
        expect(heading).to_contain_text("上海市委书记")
        expect(heading).to_have_attribute("lang", "zh-CN")
        self.page.locator("#revista-lista a[data-news-open]").first.click()
        expect(self.page.locator("#revista-artigo h1")).to_contain_text("上海市委书记")
        expect(selector).to_be_visible()
        expect(self.page.locator("#revista-artigo").get_by_role("button", name="复制链接")).to_be_visible()
        href = self.page.locator("#revista-artigo a[data-social=x]").get_attribute("href")
        self.assertIn("idioma%3Dzh-CN", href)
        selector.select_option("ru")
        expect(self.page.locator("#revista-artigo h1")).to_contain_text("Шанхайского")
        self.page.reload(wait_until="domcontentloaded")
        expect(selector).to_have_value("ru")
        expect(self.page.locator("link[rel=canonical]")).to_have_attribute(
            "href", "https://bravacode-academy.vercel.app/noticia-ccda64b7f920fc77.html")
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 360)
        self.page.goto(self.url + "noticia-edc5bb977e74e241.html?idioma=en", wait_until="domcontentloaded")
        expect(self.page.locator("#revista-artigo h1")).to_have_attribute("lang", "en")
        expect(self.page.locator("#revista-artigo h1")).to_contain_text("recreates a 3D scene")
        expect(self.page.locator("#revista-artigo").get_by_role("heading", name="What happened")).to_be_visible()

    def test_radar_article_header_keeps_language_and_theme_visible(self):
        direct = self.url + "noticia-edc5bb977e74e241.html"
        for width in (320, 390, 1024, 1153, 1280, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 820})
                self.page.goto(direct)
                header = self.page.locator(".revista-header")
                selector = header.locator("#revista-idioma")
                expect(selector).to_be_visible()
                expect(header.locator("#revista-tema")).to_be_visible()
                expect(self.page.locator("main #revista-idioma")).to_have_count(0)
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                self.assertAlmostEqual(selector.bounding_box()["y"], header.locator("#revista-tema").bounding_box()["y"], delta=4)
                selector.focus()
                selector.select_option("ru")
                expect(header.locator("#revista-idioma-atual")).to_have_text("РУ")
                expect(self.page.locator("#revista-artigo h1")).to_have_attribute("lang", "ru")
                expect(self.page.get_by_role("link", name="Читать оригинал на португальском")).to_be_visible()
                selector.select_option("pt-BR")
                toggle = header.locator("#nav-toggle")
                if width <= 1152:
                    toggle.click()
                expect(header.get_by_role("link", name="Conta")).to_be_visible()
                course = header.get_by_role("link", name="Curso", exact=True)
                expect(course).to_be_visible()
                expect(course).to_have_attribute("href", "./vendas.html")
                expect(header.get_by_role("link", name="AtendeAI", exact=True)).to_have_count(0)
                if width <= 1152:
                    self.page.keyboard.press("Escape")
                    expect(toggle).to_be_focused()
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)

    def test_radar_direct_translation_is_readable_without_javascript(self):
        ctx = self.browser.new_context(java_script_enabled=False, viewport={"width": 360, "height": 800})
        self.addCleanup(ctx.close)
        article = ctx.new_page()
        for locale, title_text, original_text in (
            ("en", "3D scene", "Read the original in Portuguese"),
            ("zh-CN", "3D 场景", "阅读葡萄牙语原文"),
            ("ru", "3D-сцену", "Читать оригинал на португальском"),
        ):
            article.goto(self.url + "noticia-edc5bb977e74e241.html?idioma=" + locale)
            expect(article.locator("html")).to_have_attribute("lang", locale)
            expect(article.locator("#revista-artigo h1")).to_have_attribute("lang", locale)
            expect(article.locator("#revista-artigo h1")).to_contain_text(title_text)
            expect(article.locator("#revista-artigo").get_by_role("link", name=original_text)).to_be_visible()
            expect(article.locator("link[rel=canonical]")).to_have_attribute(
                "href", "https://bravacode-academy.vercel.app/noticia-edc5bb977e74e241.html")
            expect(article.locator('meta[property="og:title"]')).to_have_attribute("content", re.compile("recria cenário"))
            self.assertLessEqual(article.evaluate("document.documentElement.scrollWidth"), 360)
        article.locator("#revista-artigo").get_by_role("link", name="Читать оригинал на португальском").click()
        expect(article.locator("#revista-artigo h1")).to_have_attribute("lang", "pt-BR")

    def test_radar_sports_news_keeps_scores_and_filters_the_feed(self):
        items = [
            {"id": "aaaaaaaaaaaaaaaa", "category": "ia", "title": "Fora do esporte",
             "publishedAt": "2026-12-05T11:00:00Z"},
            {"id": "bbbbbbbbbbbbbbbb", "category": "esportes", "title": "Clube anuncia sua agenda",
             "publishedAt": "2026-12-04T11:00:00Z"},
            {"id": "cccccccccccccccc", "category": "esportes", "title": "Federação confirma os jogos",
             "publishedAt": "2026-12-05T10:00:00Z"},
        ]
        self.page.route("**/api/noticias", lambda route: route.fulfill(json={"items": items}))
        self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
        section = self.page.locator("#noticias-esporte")
        links = section.locator("#sports-news-list a")
        expect(links).to_have_text(["Federação confirma os jogos", "Clube anuncia sua agenda"])
        expect(links.first).to_have_attribute("href", "/noticia-cccccccccccccccc.html")
        expect(section).not_to_contain_text("Fora do esporte")
        expect(self.page.locator("#sports-live-matches")).to_be_attached()

    def test_radar_sports_news_filters_international_coverage_without_affecting_scores(self):
        items = [
            {"id": "aaaaaaaaaaaaaaaa", "category": "esportes", "region": "brasil", "title": "Notícia nacional",
             "publishedAt": "2026-12-07T11:00:00Z"},
            {"id": "bbbbbbbbbbbbbbbb", "category": "esportes", "region": "mundo", "country": "china",
             "worldRegion": "leste", "title": "Notícia chinesa", "publishedAt": "2026-12-07T10:00:00Z"},
            {"id": "cccccccccccccccc", "category": "esportes", "region": "mundo", "country": "russia",
             "title": "Notícia russa", "publishedAt": "2026-12-07T09:00:00Z"},
            {"id": "dddddddddddddddd", "category": "esportes", "region": "mundo", "country": "eua",
             "title": "Notícia americana", "publishedAt": "2026-12-07T08:00:00Z"},
            {"id": "eeeeeeeeeeeeeeee", "category": "ia", "region": "mundo", "country": "eua",
             "title": "Fora do esporte", "publishedAt": "2026-12-07T12:00:00Z"},
            {"id": "ffffffffffffffff", "category": "esportes", "region": "mundo",
             "title": "Notícia global", "publishedAt": "2026-12-07T07:00:00Z"},
        ]
        self.page.route("**/api/noticias", lambda route: route.fulfill(json={"items": items}))
        for width in (320, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 844})
                self.page.goto(self.url + "radar-esporte.html", wait_until="domcontentloaded")
                section = self.page.locator("#noticias-esporte")
                links = section.locator("#sports-news-list a")
                expect(links).to_have_count(5)
                for label, titles in (
                    ("Mundo", ["Notícia chinesa", "Notícia russa", "Notícia americana", "Notícia global"]),
                    ("China", ["Notícia chinesa"]),
                    ("Rússia", ["Notícia russa"]),
                    ("EUA", ["Notícia americana"]),
                    ("Brasil", ["Notícia nacional"]),
                ):
                    button = section.get_by_role("button", name=label, exact=True)
                    button.click()
                    expect(button).to_have_attribute("aria-pressed", "true")
                    expect(links).to_have_text(titles)
                    if label == "China":
                        expect(section.locator(".sports-match-meta")).to_contain_text("China / Leste")
                        expect(links.first).to_have_attribute("href", "/noticia-bbbbbbbbbbbbbbbb.html")
                expect(self.page.locator("#agenda-internacional a")).to_have_count(3)
                expect(self.page.locator("#sports-live-matches")).to_be_attached()
                expect(self.page.locator("#goianao")).to_be_attached()
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)

    def test_radar_sports_cards_use_language_preference_only_where_translated(self):
        items = [
            {"id": "aaaaaaaaaaaaaaaa", "category": "esportes", "region": "mundo", "country": "russia",
             "title": "Notícia russa", "dek": "Resumo em português",
             "translations": {
                 "en": {"title": "Sports story", "dek": "English summary", "summary": "Match report.", "importance": "Context."},
                 "ru": {"title": "Спортивная новость", "dek": "Краткое содержание", "summary": "Отчёт.", "importance": "Контекст."},
             },
             "publishedAt": "2026-12-07T11:00:00Z"},
            {"id": "bbbbbbbbbbbbbbbb", "category": "esportes", "region": "brasil", "title": "Notícia nacional",
             "dek": "Resumo local", "publishedAt": "2026-12-07T10:00:00Z"},
        ]
        for query, locale, title in (("", "en", "Sports story"), ("?idioma=ru", "ru", "Спортивная новость")):
            context = self.browser.new_context()
            self.addCleanup(context.close)
            context.route("https://football-mania.com/widget?**",
                          lambda route: route.fulfill(content_type="text/html", body="<p>Placar</p>"))
            context.route("https://sportscore.com/api/widget/**", lambda route: route.fulfill(
                headers={"Access-Control-Allow-Origin": "*"}, json={"matches": []}))
            page = context.new_page()
            page.on("pageerror", lambda error: self.errors.append(str(error)))
            page.route("**/api/noticias", lambda route: route.fulfill(json={"items": items}))
            page.add_init_script("if (window.top === window) localStorage.setItem('bravacode.locale', JSON.stringify('en'))")
            page.goto(self.url + "radar-esporte.html" + query, wait_until="domcontentloaded")
            cards = page.locator("#sports-news-list li")
            expect(cards.first.locator("h3")).to_have_text(title)
            expect(cards.first.locator("h3")).to_have_attribute("lang", locale)
            expect(cards.first.locator("p[lang]")).to_have_attribute("lang", locale)
            expect(cards.first.locator("a")).to_have_attribute("href", "/noticia-aaaaaaaaaaaaaaaa.html?idioma=" + locale)
            expect(cards.nth(1).locator("h3")).to_have_attribute("lang", "pt-BR")
            expect(cards.nth(1).locator("a")).to_have_attribute("href", "/noticia-bbbbbbbbbbbbbbbb.html")
            expect(page.locator("html")).to_have_attribute("lang", "pt-BR")

    def test_radar_has_color_coded_academy_menu(self):
        for width in (320, 390, 1024, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 844})
                self.page.goto(self.url + "noticias.html")
                toggle = self.page.locator("#nav-toggle")
                nav = self.page.get_by_role("navigation", name="Menu principal")
                if width <= 1152:
                    expect(toggle).to_be_visible()
                    toggle.click()
                expect(nav).to_be_visible()
                expect(nav.get_by_role("link", name="Radar Entretenimento", exact=True)).to_be_visible()
                expect(nav.get_by_role("link", name="Filosofia", exact=True)).to_be_visible()
                for target_path in ("./#cursos", "./#progresso", "./#apoio",
                                    "./ingles-entrevistas.html", "./vagas-tech.html"):
                    expect(nav.locator(f'a[href="{target_path}"]')).to_be_visible()
                expect(nav.get_by_role("link", name="Radar", exact=True)).to_have_attribute("aria-current", "page")
                expect(nav.get_by_role("link", name="TV ao vivo", exact=True)).to_have_count(1)
                expect(nav.get_by_role("link", name="TV ao vivo", exact=True)).to_have_attribute("href", "./bravatv.html")
                expect(self.page.locator("#revista-tema")).to_be_visible()
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                radio = nav.get_by_role("link", name="Rádio ao vivo", exact=True)
                expect(radio).to_have_attribute("href", "#radio-brava")
                radio.click()
                expect(self.page.locator("#radio-brava").get_by_role("button", name="Buscar rádios")).to_be_visible()
                if width <= 1152:
                    toggle.click()
                    self.page.keyboard.press("Escape")
                    expect(toggle).to_be_focused()
                    expect(nav).to_be_hidden()
                    toggle.click()
                nav.get_by_role("link", name="Progresso", exact=True).click()
                expect(self.page).to_have_url(self.url + "#progresso")
        self.page.goto(self.url + "noticias.html")
        self.page.get_by_role("link", name="Ajuda", exact=True).click()
        expect(self.page.locator("#assistant-panel")).to_be_visible()

    def test_brava_tv_page_lists_free_channels_without_api_key(self):
        page = self.page
        page.goto(self.url + "bravatv.html")
        expect(page.get_by_role("heading", level=1, name="TV ao vivo")).to_be_visible()
        expect(page.locator("#bravatv-destaque")).to_be_visible()
        expect(page.locator("[data-live-highlight]")).to_be_hidden()
        expect(page.get_by_role("heading", name="Agenda de hoje · Horário de Brasília")).to_be_visible()
        expect(page.locator(".bravatv-card")).to_have_count(14)
        # Sem YOUTUBE_API_KEY no ambiente, a API responde 503 e a página
        # mostra o catálogo com o aviso, sem afirmar que alguém está ao vivo.
        expect(page.locator("#bravatv-status")).to_contain_text("Verificação ao vivo pendente: falta configurar a chave da API do YouTube.")
        page.get_by_role("button", name="Esportes · 3").click()
        expect(page.locator(".bravatv-card:not([hidden])")).to_have_count(3)
        page.get_by_role("button", name="FAST TV · 5").click()
        expect(page.locator(".bravatv-card:not([hidden])")).to_have_count(5)
        page.get_by_role("button", name="Todos · 14").click()
        expect(page.locator(".bravatv-card:not([hidden])")).to_have_count(14)
        expect(page.locator(".bravatv-apoio")).to_contain_text("Apoie via Pix")
        # Em viewport estreito o menu fica atrás do botão; abre antes de conferir o link.
        page.locator("#nav-toggle").click()
        expect(page.locator("#primary-nav").get_by_role("link", name="TV ao vivo", exact=True)).to_have_attribute("aria-current", "page")
        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), 390)

    def test_brava_tv_hero_opens_floating_window_inside_bar(self):
        self.mock_tv_status()
        self.context.add_init_script("""
            HTMLMediaElement.prototype.play = async function() {
                this.dispatchEvent(new Event('playing'));
            };
        """)
        def fake_player(route):
            route.fulfill(content_type="application/javascript", body="""
                window.YT = {
                  PlayerState: {BUFFERING: 3, PLAYING: 1, ENDED: 0},
                  Player: class {
                    constructor(frame, opts) {
                      setTimeout(() => {
                        opts.events.onReady();
                        opts.events.onStateChange({data: 1});
                      });
                    }
                    destroy() {}
                  }
                };
                window.onYouTubeIframeAPIReady();
            """)
        self.context.route("https://www.youtube.com/iframe_api", fake_player)
        self.context.route("https://www.youtube-nocookie.com/embed/**",
                           lambda route: route.fulfill(content_type="text/html", body="<p>Player de teste</p>"))
        self.context.route("https://casthttps.suaradionanet.net/**",
                           lambda route: route.fulfill(content_type="audio/mpeg", body=""))
        page = self.page
        page.clock.install(time=datetime(2026, 12, 10, 9, 0, tzinfo=timezone.utc))
        page.goto(self.url + "bravatv.html")
        expect(page.get_by_role("heading", level=1, name="TV ao vivo")).to_be_visible()
        expect(page.locator("#bravatv-esportes")).to_be_visible()
        expect(page.locator("#esportes-destaque")).not_to_have_attribute("hidden", "")
        expect(page.locator("#bravatv-destaque [data-live-highlight]")).to_be_visible()
        expect(page.locator("#bravatv-destaque [data-player-title]")).to_contain_text("Al Diriyah")
        self.assertTrue(page.evaluate("""
            Boolean(document.querySelector('#bravatv-destaque')
                .compareDocumentPosition(document.querySelector('#bravatv-esportes'))
                & Node.DOCUMENT_POSITION_FOLLOWING)
        """))
        # Nada na BravaTV aponta para o YouTube.
        expect(page.locator('a[href*="youtube.com"]')).to_have_count(0)
        expect(page.locator(".bravatv-card a")).to_have_count(0)
        # A barra flutuante está na página.
        expect(page.locator("#radio-brava")).to_be_visible()
        expect(page.get_by_role("button", name="Abrir TV ao vivo")).to_be_visible()
        flutuante = page.locator("#brava-tv-flutuante")
        expect(flutuante).not_to_be_visible()
        # O destaque (Al Diriyah × Al Fayha, 10 dez.) abre na janela da barra.
        page.locator("#esportes-destaque").get_by_role("button", name="Assistir").click()
        expect(flutuante).to_be_visible()
        expect(flutuante.locator("iframe")).to_have_attribute("src", re.compile("youtube-nocookie.com/embed/LFOjqjDr_2I"))
        expect(flutuante.locator("[data-flutuante-title]")).to_contain_text("Al Diriyah")
        # Minimizar vira barrinha, restaurar volta o mesmo frame.
        frame = flutuante.locator("iframe")
        frame.evaluate("(frame) => frame.dataset.sameFrame = 'yes'")
        flutuante.get_by_role("button", name="Minimizar player").click()
        expect(flutuante).to_have_attribute("data-mini", "")
        expect(flutuante.locator("iframe")).to_have_count(1)
        flutuante.get_by_role("button", name="Restaurar player").click()
        expect(flutuante).not_to_have_attribute("data-mini", "")
        expect(flutuante.locator("iframe")).to_be_visible()
        # Tela cheia a partir da barra minimizada, em telefone e desktop.
        for width, height in ((390, 844), (1440, 900)):
            page.set_viewport_size({"width": width, "height": height})
            flutuante.get_by_role("button", name="Minimizar player").click()
            flutuante.get_by_role("button", name="Tela cheia").click()
            page.wait_for_function("() => document.fullscreenElement?.id === 'brava-tv-flutuante'", timeout=5000)
            expect(flutuante).not_to_have_attribute("data-mini", "")
            rect = frame.bounding_box()
            viewport = page.evaluate("({width: innerWidth, height: innerHeight})")
            self.assertGreaterEqual(rect["width"], viewport["width"] - 2)
            self.assertGreaterEqual(rect["height"], viewport["height"] * .75)
            self.assertAlmostEqual(rect["x"], 0, delta=2)
            flutuante.get_by_role("button", name="Sair da tela cheia").click()
            page.wait_for_function("() => !document.fullscreenElement", timeout=5000)
            expect(frame).to_have_attribute("data-same-frame", "yes")
        # Fechar para o vídeo; outro cartão abre de novo na mesma janela.
        # A saída da tela cheia pode deixar a janela em reflow; só fecha
        # quando o quadro está estável para o clique não cair no botão vizinho.
        page.wait_for_function(
            """() => {
              if (document.fullscreenElement) return false;
              const el = document.querySelector("#brava-tv-flutuante");
              if (!el) return false;
              const first = el.getBoundingClientRect().toJSON();
              return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
                const second = el.getBoundingClientRect().toJSON();
                resolve(first.x === second.x && first.y === second.y
                  && first.width === second.width && first.height === second.height);
              })));
            }""",
            timeout=5000,
        )
        flutuante.get_by_role("button", name="Fechar player").click()
        expect(flutuante).not_to_be_visible()
        expect(flutuante.locator("iframe")).to_have_count(0)
        page.locator("#esportes-lista").get_by_role("button", name="Assistir ao vivo").first.click()
        expect(flutuante).to_be_visible()
        expect(flutuante.locator("iframe")).to_have_attribute("src", re.compile("youtube-nocookie.com/embed/5XOm801fd_c"))
        flutuante.get_by_role("button", name="Fechar player").click()
        expect(page.locator("#brava-tv audio")).to_have_count(0)
        expect(page.locator("#radio-brava audio")).to_have_count(1)

    def test_brava_tv_live_keeps_mini_on_next_confirmed_signal(self):
        self.context.route("**/api/youtube-live", lambda route: route.fulfill(json={"channels": []}))
        self.context.route("**/api/youtube-live?ids=*", lambda route: route.fulfill(json={"videos": [
            {"videoId": "LFOjqjDr_2I", "live": True, "embeddable": True},
            {"videoId": "5XOm801fd_c", "live": True, "embeddable": True},
            {"videoId": "-n3OMD6Evk8", "live": False, "ended": True, "embeddable": True},
        ]}))
        self.context.route("https://www.youtube-nocookie.com/embed/**",
                           lambda route: route.fulfill(content_type="text/html", body="<p>Player</p>"))
        self.context.route("https://www.youtube.com/iframe_api", lambda route: route.fulfill(
            content_type="application/javascript", body="""
                window.YT = {
                  PlayerState: {BUFFERING: 3, PLAYING: 1, ENDED: 0},
                  Player: class {
                    constructor(frame, opts) {
                      window.endFakeLive = () => opts.events.onStateChange({data: 0});
                      setTimeout(() => opts.events.onStateChange({data: 1}));
                    }
                    destroy() {}
                  }
                };
                window.onYouTubeIframeAPIReady();
            """))
        page = self.page
        page.clock.install(time=datetime(2026, 12, 10, 9, 0, tzinfo=timezone.utc))
        page.goto(self.url + "bravatv.html")
        page.locator("#esportes-destaque").get_by_role("button", name="Assistir ao vivo").click()
        floater = page.get_by_role("dialog", name="Player de vídeo TV ao vivo")
        expect(floater.locator("iframe")).to_have_attribute("src", re.compile("embed/LFOjqjDr_2I"))
        floater.get_by_role("button", name="Minimizar player").click()
        page.evaluate("window.endFakeLive()")
        expect(floater.locator("iframe")).to_have_attribute("src", re.compile("embed/5XOm801fd_c"))
        expect(floater).to_have_attribute("data-mini", "")
        page.evaluate("window.endFakeLive()")
        expect(floater.locator("iframe")).to_have_count(0)
        floater.get_by_role("button", name="Restaurar player").click()
        expect(floater).to_contain_text("Sem outro sinal oficial ao vivo agora")

    def test_social_article_is_readable_without_javascript(self):
        context = self.browser.new_context(java_script_enabled=False)
        self.addCleanup(context.close)
        page = context.new_page()
        stories = context.request.get(self.url + "api/noticias").json()["items"][:2]
        images = set()
        for story in stories:
            path = "noticia-" + story["id"] + ".html"
            response = page.goto(self.url + path)
            self.assertEqual(response.status, 200)
            expect(page.get_by_role("heading", level=1)).to_have_text(story["title"])
            expect(page.locator('meta[property="og:title"]')).to_have_attribute("content", story["title"])
            expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", "https://bravacode-academy.vercel.app/" + path)
            image = page.locator('meta[property="og:image"]').get_attribute("content")
            expect(page.locator('meta[name="twitter:image"]')).to_have_attribute("content", image)
            description = page.locator('meta[property="og:description"]').get_attribute("content")
            self.assertTrue(description and description.strip())
            self.assertIn(description.rstrip("\u2026"), " ".join((story.get("dek") or story["summary"]).split()))
            prefix = "https://bravacode-academy.vercel.app/"
            self.assertTrue(image.startswith(prefix + "capa-" + story["id"] + "-"))
            cover = context.request.get(self.url + image.removeprefix(prefix))
            self.assertEqual(cover.status, 200)
            self.assertEqual(cover.headers["content-type"], "image/png")
            self.assertTrue(cover.body().startswith(b"\x89PNG\r\n\x1a\n"))
            images.add(image)
        self.assertEqual(len(images), 2)
        self.assertEqual(context.request.get(self.url + "noticia-0000000000000000.html").status, 404)

    def test_radar_menu_available_without_javascript(self):
        context = self.browser.new_context(java_script_enabled=False,
                                           viewport={"width": 320, "height": 844})
        self.addCleanup(context.close)
        page = context.new_page()
        page.goto(self.url + "noticias.html")
        nav = page.get_by_role("navigation", name="Menu principal")
        expect(nav.get_by_role("link", name="Cursos")).to_be_visible()
        expect(nav.get_by_role("link", name="Rádio ao vivo")).to_be_visible()

    def community_page(self, verified=False, rpc_available=True):
        """Isola o projeto real e mantém o SDK e as respostas sob controle do teste."""
        context = self.browser.new_context(viewport={"width": 390, "height": 844},
                                           color_scheme="light", service_workers="block")
        self.addCleanup(context.close)
        context.route("**/api/supabase-config", lambda route: route.fulfill(json={
            "url": "https://example.supabase.co", "publishableKey": "sb_publishable_test_only",
            "oauthProviders": {},
        }))
        sdk = '''
        let user = __USER__ || (sessionStorage.getItem("test-news-auth") === "1" ? {id:"d5e449e3-f657-4ac9-85fc-083c727def26",email:"aluno@example.test",email_confirmed_at:"2026-12-03T10:00:00Z"} : null);
        const result = data => ({ data, error: null });
        const likedByArticle = new Map();
        window.communityRpcCalls = [];
        export function createClient() {
          return {
            auth: {
              onAuthStateChange: () => ({data:{subscription:{unsubscribe(){}}}}),
              getSession: async () => result({session: user ? {user} : null}),
              getUser: async () => result({user}),
              signInWithPassword: async ({email,password}) => {
                if (email !== "aluno@example.test" || password !== "teste-sintetico-123!") return {data:null,error:{code:"invalid_credentials"}};
                user = {id:"d5e449e3-f657-4ac9-85fc-083c727def26",email,email_confirmed_at:"2026-12-03T10:00:00Z"};
                sessionStorage.setItem("test-news-auth","1");
                return result({user});
              },
              signOut: async () => { user = null; sessionStorage.removeItem("test-news-auth"); return result(null); },
            },
            from: () => ({select: () => ({eq: () => ({maybeSingle: async () => result({
              completed_lessons: [], lesson_drafts: {}, revision: 0,
            })})})}),
            rpc: async (name, args) => {
              window.communityRpcCalls.push([name, args ?? null]);
              if (!__AVAILABLE__) return {data: null, error: {code:'PGRST202', message:'RPC indisponível'}};
              const article = args?.p_article_id;
              if (name === 'brava_news_set_like' && user) likedByArticle.set(article, args.p_liked);
              if (name === 'brava_news_set_like' || name === 'brava_news_status') {
                const liked = likedByArticle.get(article) === true;
                return result({like_count: (article === 'aaaaaaaaaaaaaaaa' ? 7 : 2) + Number(liked), liked});
              }
              if (name === 'brava_news_comments') {
                return result([{id: 'e56a1bbf-918d-4a44-bb40-86d43137a72a',
                  body: article === 'aaaaaaaaaaaaaaaa' ? '<b>Texto literal e aprovado</b>' : 'Aprovado na segunda notícia.', created_at:'2026-12-03T10:00:00Z'}]);
              }
              if (name === 'brava_news_add_comment' && user) return result(null);
              return {data: null, error: {message: 'Operação desconhecida'}};
            },
          };
        }'''.replace("__USER__", '''{
            id: 'd5e449e3-f657-4ac9-85fc-083c727def26', email: 'aluno@example.test',
            email_confirmed_at: '2026-12-03T10:00:00Z'
        }''' if verified else "null").replace("__AVAILABLE__", "true" if rpc_available else "false")
        context.route("**/npm/@supabase/supabase-js@*/+esm", lambda route: route.fulfill(
            body=sdk, content_type="application/javascript", headers={
                "Access-Control-Allow-Origin": "*", "Cross-Origin-Resource-Policy": "cross-origin",
            },
        ))
        context.add_init_script('''
          Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
          Object.defineProperty(navigator, 'clipboard', { value: {
            writeText: async value => { window.communityCopiedUrl = value; },
          }, configurable: true });
        ''')
        context.route("**/api/noticias", lambda route: route.fulfill(json={
            "checkedAt": "2026-12-03T12:00:00Z",
            "items": [
                {"id": article, "title": title, "summary": "Notícia de teste com fonte.",
                 "importance": "Contexto de teste.", "region": "brasil", "category": "tech",
                 "sources": [{"name": "Fonte de teste", "url": "https://example.org/documento",
                              "publishedAt": "2026-12-03"}],
                 "publishedAt": "2026-12-03T12:00:00Z"}
                for article, title in (("aaaaaaaaaaaaaaaa", "Primeira notícia"),
                                       ("bbbbbbbbbbbbbbbb", "Segunda notícia"))
            ],
        }))
        page = context.new_page()
        page.on("pageerror", lambda error: self.errors.append(str(error)))
        page.goto(self.url + "noticias.html")
        expect(page.locator("#revista-lista > article")).to_have_count(2)
        return page

    def test_community_scopes_actions_and_share_to_each_news_article(self):
        expect(self.page.locator('[data-news-community]')).to_have_count(0)
        page = self.community_page(verified=True)
        cards = page.locator("#revista-lista > article")
        first, second = cards.nth(0), cards.nth(1)
        first.scroll_into_view_if_needed()
        like = first.get_by_role("button", name="Curtir")
        comments = first.get_by_role("button", name="Comentar")
        expect(like).to_have_attribute("aria-pressed", "false")
        expect(first).to_contain_text("7 curtidas")
        like.focus()
        page.keyboard.press("Enter")
        expect(like).to_have_attribute("aria-pressed", "true")
        expect(first).to_contain_text("8 curtidas")
        expect(second.get_by_role("button", name="Curtir")).to_have_attribute("aria-pressed", "false")
        like.click()
        expect(like).to_have_attribute("aria-pressed", "false")
        expect(comments).to_have_attribute("aria-expanded", "false")
        comments.click()
        expect(comments).to_have_attribute("aria-expanded", "true")
        expect(first).to_contain_text("<b>Texto literal e aprovado</b>")
        self.assertEqual(0, first.locator("b").count())
        first.locator("textarea").fill("Ótima iniciativa para aprender Python.")
        first.locator("form button[type=submit]").click()
        expect(first.locator('[data-community="brava-comment-status"]')).to_contain_text(
            "Comentário enviado para moderação")
        expect(first).not_to_contain_text("Aprovado na segunda notícia")
        second.get_by_role("button", name="Comentar").click()
        expect(second).to_contain_text("Aprovado na segunda notícia")
        self.assertIn(["brava_news_add_comment", {
            "p_article_id": "aaaaaaaaaaaaaaaa", "p_body": "Ótima iniciativa para aprender Python.",
        }], page.evaluate("window.communityRpcCalls"))
        second.get_by_role("button", name="Compartilhar").click()
        expect(first.get_by_role("group", name="Opções para compartilhar")).to_be_hidden()
        share_panel = second.get_by_role("group", name="Opções para compartilhar")
        expect(share_panel).to_be_visible()
        expect(share_panel.get_by_role("button", name="Mais apps")).to_be_hidden()
        expect(share_panel.get_by_text("Para enviar pelo Instagram", exact=False)).to_be_visible()
        links = {name: urlparse(share_panel.get_by_role("link", name=name, exact=True).get_attribute("href"))
                 for name in ("WhatsApp", "Facebook", "X")}
        share_panel.get_by_role("button", name="Copiar link").click()
        url = "https://bravacode-academy.vercel.app/noticia-bbbbbbbbbbbbbbbb.html"
        page.wait_for_function("url => window.communityCopiedUrl === url", arg=url)
        self.assertEqual(parse_qs(links["WhatsApp"].query)["text"], ["Segunda notícia\nNotícia de teste com fonte.\n" + url])
        self.assertEqual(parse_qs(links["X"].query)["url"], [url])
        self.assertEqual(parse_qs(links["X"].query)["text"], ["Segunda notícia\nNotícia de teste com fonte."])
        self.assertEqual(parse_qs(links["Facebook"].query)["u"], [
            "https://bravacode-academy.vercel.app/noticia-bbbbbbbbbbbbbbbb.html"])
        second.get_by_role("link", name="Ler notícia: Segunda notícia").click()
        article = page.locator("#revista-artigo")
        expect(article.get_by_role("heading", level=1)).to_have_text("Segunda notícia")
        expect(page).to_have_url(self.url + "noticia-bbbbbbbbbbbbbbbb.html")
        article_header = article.locator(".revista-artigo-cabecalho")
        header_sharing = article_header.get_by_role("group", name="Opções para compartilhar")
        expect(header_sharing).to_be_visible()
        self.assertEqual(
            header_sharing.get_by_role("link").evaluate_all("links => links.map(link => link.ariaLabel)"),
            ["Facebook", "X", "WhatsApp", "LinkedIn"],
        )
        self.assertEqual(article.locator('.brava-community [data-community="brava-community-share"]').count(), 0)
        linkedin = urlparse(header_sharing.get_by_role("link", name="LinkedIn").get_attribute("href"))
        self.assertEqual(parse_qs(linkedin.query)["url"], [
            "https://bravacode-academy.vercel.app/noticia-bbbbbbbbbbbbbbbb.html"])
        for width in (320, 390, 1280):
            page.set_viewport_size({"width": width, "height": 844})
            for link in header_sharing.get_by_role("link").all():
                self.assertGreaterEqual(link.bounding_box()["height"], 44)
                self.assertLess(link.bounding_box()["y"],
                                article.get_by_role("heading", name="O que aconteceu").bounding_box()["y"])
            self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
        page.set_viewport_size({"width": 390, "height": 844})
        page.evaluate("window.communityCopiedUrl = null")
        article.get_by_role("button", name="Copiar link").click()
        page.wait_for_function("url => window.communityCopiedUrl === url", arg=url)
        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), 390)
        page.goto(self.url + "noticias.html?noticia=bbbbbbbbbbbbbbbb")
        expect(article.get_by_role("heading", level=1)).to_have_text("Segunda notícia")
        expect(page).to_have_url(self.url + "noticia-bbbbbbbbbbbbbbbb.html")

    def test_archive_keeps_older_shared_urls_and_language_without_the_feed(self):
        article_id = "6a1303b262698613"
        self.page.route("**/api/noticias", lambda route: route.fulfill(json={"items": []}))
        for old in (f"noticias.html?idioma=en#noticia-{article_id}",
                    f"noticias.html?noticia={article_id}&idioma=en"):
            self.page.goto(self.url + old)
            expect(self.page).to_have_url(self.url + f"noticia-{article_id}.html?idioma=en")
            expect(self.page.locator("html")).to_have_attribute("lang", "en")
            expect(self.page.locator("#revista-artigo h1")).to_contain_text("U-17 World Cup")
            share = self.page.locator("#revista-artigo").get_by_role("link", name="WhatsApp")
            expect(share).to_have_attribute("href", re.compile("noticia-" + article_id))

    def test_public_archive_paginates_in_chronological_order(self):
        self.page.goto(self.url + "noticias.html?arquivo=1", wait_until="domcontentloaded")
        page1 = self.page.request.get(self.url + "api/noticias?arquivo=1").json()
        self.assertEqual(len(page1["items"]), 30)
        before = page1["nextBefore"]
        older = self.page.get_by_role("link", name="Notícias mais antigas")
        expect(older).to_have_attribute("href", re.compile("antes=" + before))
        older.click()
        expect(self.page.locator("#revista-lista article").first).to_be_visible()
        page2 = self.page.request.get(self.url + "api/noticias?arquivo=1&antes=" + before).json()
        self.assertFalse({x["id"] for x in page1["items"]} & {x["id"] for x in page2["items"]})
        self.assertGreaterEqual(page1["items"][-1]["publishedAt"], page2["items"][0]["publishedAt"])
        expect(self.page.locator("#revista-lista article").first).to_contain_text(page2["items"][0]["title"])

    def test_community_guest_cannot_write_and_can_share_without_backend(self):
        page = self.community_page()
        first = page.locator("#revista-lista > article").first
        first.get_by_role("button", name="Comentar").click()
        expect(first).to_contain_text("Texto literal e aprovado")
        expect(first.locator("form")).to_be_hidden()
        self.assertFalse(any(name in ("brava_news_set_like", "brava_news_add_comment")
                             for name, args in page.evaluate("window.communityRpcCalls")))
        offline = self.community_page(rpc_available=False)
        first_offline = offline.locator("#revista-lista > article").first
        first_offline.get_by_role("button", name="Compartilhar").click()
        first_offline.get_by_role("button", name="Copiar link").click()
        offline.wait_for_function(
            "window.communityCopiedUrl === 'https://bravacode-academy.vercel.app/noticia-aaaaaaaaaaaaaaaa.html'")
        expect(offline.get_by_text("Curso livre; não equivale a diploma reconhecido pelo MEC.",
                                   exact=True)).to_be_visible()

    def test_community_login_offers_return_to_the_same_article(self):
        page = self.community_page(verified=True)
        page.goto(self.url + "?conta=1&noticia=aaaaaaaaaaaaaaaa#inicio")
        expect(page.get_by_role("heading", name="Conta do Radar", exact=True)).to_be_visible()
        expect(page.get_by_role("heading", name="Conta conectada", exact=True)).to_be_visible()
        expect(page.locator("#profile-menu")).to_have_count(0)
        expect(page.get_by_text("Esta conta não libera cursos ou laboratórios de assinantes.", exact=False)).to_be_visible()
        link = page.get_by_role("link", name="Voltar para a notícia", exact=True)
        expect(link).to_be_visible()
        expect(link).to_have_attribute("href", "/noticias.html#noticia-aaaaaaaaaaaaaaaa")
        link.click()
        expect(page.locator("#revista-artigo").get_by_role("heading", level=1)).to_have_text("Primeira notícia")

    def test_news_login_guest_signin_return_and_subscriber_routes_stay_locked(self):
        page = self.community_page()
        first = page.locator("#revista-lista > article").first
        first.get_by_role("button", name="Comentar").click()
        first.get_by_role("link", name="Abrir minha conta").click()
        expect(page.get_by_role("heading", name="Conta do Radar")).to_be_visible()
        form = page.locator("#news-account-form")
        expect(form).to_be_visible()
        form.get_by_label("E-mail").fill("aluno@example.test")
        form.get_by_label("Senha").fill("incorreta")
        form.get_by_role("button", name="Entrar", exact=True).click()
        expect(page.locator("#account-feedback")).to_contain_text("Não foi possível")
        form.get_by_label("E-mail").fill("aluno@example.test")
        form.get_by_label("Senha").fill("teste-sintetico-123!")
        form.get_by_role("button", name="Entrar", exact=True).click()
        expect(page.get_by_role("heading", name="Conta conectada")).to_be_visible()
        page.get_by_role("link", name="Voltar para a notícia").click()
        expect(page.locator("#revista-artigo h1")).to_have_text("Primeira notícia")
        page.goto(self.url + "#python-01")
        expect(page.get_by_role("heading", name="Conteúdo exclusivo para assinantes", exact=True)).to_be_visible()
        self.assertEqual(page.locator("script[src*='python-lab.js']").count(), 0)
        page.goto(self.url + "?conta=1&noticia=//externo.test#inicio")
        expect(page.get_by_role("link", name="Voltar às notícias")).to_have_attribute("href", "./noticias.html")
        page.get_by_role("button", name="Sair", exact=True).click()
        expect(page.get_by_role("heading", name="Entrar na conta")).to_be_visible()

    def test_loja_gamer_catalogue_prices_filters_and_theme(self):
        page = self.page
        for width in (320, 390, 768, 1440):
            with self.subTest(width=width):
                page.set_viewport_size({"width": width, "height": 844})
                page.goto(self.url + "loja-gamer.html")
                expect(page.locator("#gamer-search")).to_be_visible()
                for theme in ("dark", "light"):
                    if page.locator("html").get_attribute("data-theme") != theme:
                        page.locator("#gamer-theme").click()
                    expect(page.locator("html")).to_have_attribute("data-theme", theme)
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    expect(page.locator(".product-card:visible")).to_have_count(10)
                    expect(page.locator(".rg-build")).to_have_count(3)
                    expect(page.locator(".build-photo img")).to_have_count(3)
                    for image in ("escritorio", "gamer-leve", "intermediario"):
                        self.assertEqual(page.request.get(self.url + "loja-gamer-" + image + ".webp").status, 200)
                        photo = page.locator("[data-build=" + image + "] .build-photo img")
                        photo.scroll_into_view_if_needed()
                        expect(photo).to_be_visible()
                        page.wait_for_function("(name) => document.querySelector('[data-build=' + name + '] .build-photo img').naturalWidth > 0", arg=image, timeout=5000)
                    expect(page.locator("[data-build=escritorio] .build-price")).to_have_text("R$ 1.930,23")
                    expect(page.locator("[data-build=gamer-leve] .build-price")).to_have_text("R$ 2.558,39")
                    expect(page.locator("[data-build=intermediario] .build-price")).to_have_text("Sob orçamento")
                    expect(page.locator("#lojas, a[href=\'#lojas\']")).to_have_count(0)
                    expect(page.get_by_text("Referência:", exact=False)).to_have_count(0)
                    expect(page.locator("#catalogo a[href]")).to_have_count(0)
                    expect(page.locator(".gamer-hero figure img")).to_be_visible()
                    self.assertEqual(page.request.get(self.url + "loja-gamer-muse-768.webp").status, 200)
                    self.assertEqual(page.request.get(self.url + "loja-gamer-muse-1440.webp").status, 200)
                    page.wait_for_function("document.querySelector('.gamer-hero figure img').naturalWidth > 0", timeout=5000)
                    page.locator("#gamer-search").fill("G203")
                    expect(page.locator(".product-card:visible")).to_have_count(1)
                    page.locator("#gamer-search").fill("")
                    page.locator("#gamer-category").select_option("PCs")
                    expect(page.locator(".product-card:visible")).to_have_count(3)
                    page.locator("#gamer-category").select_option("Tudo")
                    links = page.locator(".build-cta").evaluate_all("(xs) => xs.map(x => x.href)")
                    self.assertEqual(len(links), 3)
                    self.assertTrue(all(urlparse(link).hostname == "wa.me" for link in links))
                    self.assertIn("1.930,23", parse_qs(urlparse(links[0]).query)["text"][0])

    def test_loja_gamer_monte_seu_pc_quote(self):
        page = self.page
        for width in (390, 1440):
            with self.subTest(width=width):
                page.set_viewport_size({"width": width, "height": 844})
                page.goto(self.url + "loja-gamer.html")
                page.get_by_role("link", name="Monte seu PC", exact=True).click()
                expect(page.locator("#pc-builder-form")).to_be_visible()
                page.locator("#pc-uso").select_option("Jogos leves")
                page.locator("#pc-cpu").select_option("AMD Ryzen")
                page.locator("#pc-ram").select_option("16 GB")
                page.locator("#pc-ssd").select_option("1 TB")
                page.locator("#pc-gpu").select_option("AMD Radeon dedicada")
                page.locator("#pc-case").select_option("Gamer discreto (Mid Tower)")
                page.locator("#pc-hdd").select_option("2 TB")
                page.locator("#pc-monitor").select_option("27 polegadas")
                page.locator("#pc-budget").select_option("R$ 2.000 a R$ 3.000")
                page.locator("#pc-details").fill("Minecraft & Python")
                summary = page.locator("#pc-summary")
                expect(summary).to_contain_text("Jogos leves")
                expect(summary).to_contain_text("Minecraft & Python")
                link = page.locator("#pc-whatsapp").get_attribute("href")
                self.assertEqual(urlparse(link).hostname, "wa.me")
                message = parse_qs(urlparse(link).query)["text"][0]
                for text in ("Jogos leves", "AMD Ryzen", "16 GB", "1 TB", "AMD Radeon dedicada", "Gamer discreto (Mid Tower)", "HD adicional: 2 TB", "Monitor: 27 polegadas", "R$ 2.000 a R$ 3.000", "Minecraft & Python"):
                    self.assertIn(text, message)
                self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                page.get_by_role("button", name="Limpar seleção").click()
                expect(page.locator("#pc-budget")).to_have_value("Ainda não defini")
                expect(page.locator("#pc-details")).to_have_value("")
                expect(summary).to_contain_text("Ainda não defini")
                expect(summary).not_to_contain_text("Minecraft & Python")
                self.assertNotIn("Minecraft & Python", parse_qs(urlparse(page.locator("#pc-whatsapp").get_attribute("href")).query)["text"][0])

    def test_public_philosophy_anchor_does_not_lock_the_portal(self):
        for width in (320, 390, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 844})
                self.page.goto(self.url + "#filosofia")
                expect(self.page.locator("main .lock-card")).to_have_count(0)
                expect(self.page.locator("main #filosofia, main #filosofia-pensamento").first).to_be_visible()
                expect(self.page.locator("#featured-title")).to_be_visible()
                expect(self.page.locator("#portal-front")).to_be_visible()
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                self.page.goto(self.url + "#python-01")
                expect(self.page.locator("main .lock-card")).to_be_visible()
                self.page.goto(self.url + "#filosofia")
                expect(self.page.locator("main .lock-card")).to_have_count(0)
                expect(self.page.locator("main #filosofia, main #filosofia-pensamento").first).to_be_visible()

    def test_layout_and_controls(self):
        for width in (320, 390, 768, 1024, 1280):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 844})
                toggle = self.page.locator("#nav-toggle")
                nav = self.page.locator("#primary-nav")
                if width < 1153:
                    expect(toggle).to_be_visible()
                    expect(nav).to_be_hidden()
                    expect(self.page.locator("#theme")).to_be_visible()
                    self.assertLessEqual(self.page.locator(".site-header").bounding_box()["height"], 80)
                    toggle.click()
                else:
                    expect(toggle).to_be_hidden()
                expect(nav).to_be_visible()
                expect(self.page.locator("#theme")).to_be_visible()
                for selector in ("[href='#cursos']", "#language", "#assistant-open", "#install-app"):
                    expect(nav.locator(selector)).to_be_visible()
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                if width < 1153:
                    self.page.keyboard.press("Escape")
                    expect(toggle).to_be_focused()
                    expect(nav).to_be_hidden()

    def test_compact_menu_stays_at_top_and_leaves_content_in_place(self):
        header = self.page.locator(".academy-header")
        nav = self.page.locator("#primary-nav")
        toggle = self.page.locator("#nav-toggle")
        for width in (320, 390, 768, 1024):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 700})
                self.page.evaluate("window.scrollTo({top: 440, behavior: 'instant'})")
                self.assertGreater(self.page.evaluate("window.scrollY"), 300)
                self.assertAlmostEqual(header.bounding_box()["y"], 0, delta=1)
                main = self.page.locator("main")
                main_offset = main.evaluate("el => el.offsetTop")
                button = toggle.bounding_box()
                self.page.mouse.click(button["x"] + button["width"] / 2, button["y"] + button["height"] / 2)
                expect(nav).to_be_visible()
                self.assertEqual(main.evaluate("el => el.offsetTop"), main_offset)
                self.assertAlmostEqual(nav.bounding_box()["y"], header.bounding_box()["height"], delta=2)
                first = nav.get_by_role("link").first
                last = nav.locator("#install-app")
                first.focus()
                self.assertAlmostEqual(first.bounding_box()["y"], last.bounding_box()["y"], delta=1)
                if width <= 390:
                    self.assertGreater(nav.evaluate("el => el.scrollWidth - el.clientWidth"), 0)
                    controls = nav.locator("a[href]:visible, button:visible, select:visible, summary:visible")
                    for _ in range(controls.count() - 1):
                        self.page.keyboard.press("Tab")
                    expect(last).to_be_focused()
                    expect(last).to_be_in_viewport(ratio=1)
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
        expect(self.page.locator("main .lock-card")).to_be_visible()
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

    def test_theme_language_and_public_menu(self):
        html = self.page.locator("html")
        expect(html).to_have_attribute("data-theme", "dark")
        self.page.emulate_media(color_scheme="light")
        expect(html).to_have_attribute("data-theme", "dark")
        expect(self.page.locator("#primary-nav")).to_be_hidden()
        self.page.get_by_role("button",name="Ativar tema claro").click()
        self.page.reload()
        expect(html).to_have_attribute("data-theme", "light")
        self.page.locator("#nav-toggle").click()
        self.page.locator("#language").select_option("ar")
        expect(html).to_have_attribute("dir", "rtl")
        expect(self.page.locator("#nav-toggle")).to_contain_text("القائمة")
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 390)
        expect(self.page.locator("#profile-menu")).to_have_count(0)
        expect(self.page.locator("#primary-nav")).to_be_visible()
        self.page.keyboard.press("Escape")
        expect(self.page.locator("#primary-nav")).to_be_hidden()
        expect(self.page.locator("#nav-toggle")).to_be_focused()

    def test_study_room_is_locked_for_subscribers(self):
        self.page.goto(self.url + "estudar.html")
        expect(self.page.locator("html")).to_have_attribute("data-theme", "dark")
        expect(self.page.get_by_role("heading", name="Sala de estudo", exact=True)).to_be_visible()
        expect(self.page.get_by_text("CONTEÚDO EXCLUSIVO PARA ASSINANTES")).to_be_visible()
        expect(self.page.get_by_role("link", name="Comprar no Hotmart — R$ 97")).to_have_attribute(
            "href", "https://hotmart.com/pt-br/marketplace/produtos/radar-code-academy/S109152599U"
        )
        expect(self.page.get_by_role("link", name="Comprar na Kiwify — R$ 97")).to_have_attribute(
            "href", "https://pay.kiwify.com.br/h8vgBbt"
        )
        expect(self.page.locator("script[src*='sala-de-estudo.js']")).to_have_count(0)
        self.page.goto(self.url)
        self.page.get_by_role("button", name="Ativar tema claro").click()
        self.page.goto(self.url + "estudar.html")
        expect(self.page.locator("html")).to_have_attribute("data-theme", "light")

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

    def test_locked_routes_and_offline_navigation(self):
        self.page.goto(self.url + "#python-01")
        expect(self.page.get_by_role("heading", name="Conteúdo exclusivo para assinantes", exact=True)).to_be_visible()
        expect(self.page.get_by_role("link", name="Comprar no Hotmart — R$ 97")).to_be_visible()
        self.page.evaluate("navigator.serviceWorker.ready")
        self.page.wait_for_function("Boolean(navigator.serviceWorker.controller)")
        self.context.set_offline(True)
        self.page.reload()
        expect(self.page.get_by_role("heading", name="Conteúdo exclusivo para assinantes", exact=True)).to_be_visible()
        self.page.locator(".brand").click()
        expect(self.page.locator(".study-link")).to_have_attribute("href", "./vendas.html")
        self.page.locator("#nav-toggle").click()
        self.page.locator("[data-route][href='#progresso']").click()
        expect(self.page.locator("h1")).to_have_text("Conteúdo exclusivo para assinantes")

    def test_home_python_module_is_locked_for_subscribers(self):
        expect(self.page.locator(".study-link")).to_have_attribute("href", "./vendas.html")
        self.page.goto(self.url + "#python-01")
        expect(self.page.get_by_role("heading", level=1)).to_have_text("Conteúdo exclusivo para assinantes")
        expect(self.page.get_by_role("heading", name="Conteúdo exclusivo para assinantes", exact=True)).to_be_visible()
        expect(self.page.get_by_role("link", name="Comprar no Hotmart — R$ 97")).to_have_attribute(
            "href", "https://hotmart.com/pt-br/marketplace/produtos/radar-code-academy/S109152599U"
        )
        expect(self.page.get_by_role("link", name="Comprar na Kiwify — R$ 97")).to_have_attribute(
            "href", "https://pay.kiwify.com.br/h8vgBbt"
        )
        expect(self.page.locator("script[src*='python-lab.js']")).to_have_count(0)
        expect(self.page.locator("script[src*='courses.js']")).to_have_count(0)
        self.page.goto(self.url + "#modulo-1")
        expect(self.page.get_by_role("heading", name="Conteúdo exclusivo para assinantes", exact=True)).to_be_visible()
        self.assertEqual(True, self.page.evaluate(
            "document.documentElement.scrollWidth <= window.innerWidth"))

    def test_sales_page_keeps_offer_bio_and_checkout_links(self):
        for width in (320, 390, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 844})
                response = self.page.goto(self.url + "vendas.html")
                self.assertTrue(response.ok)
                expect(self.page.get_by_role("heading", name="Quem criou o curso")).to_be_visible()
                expect(self.page.get_by_role("link", name="Comprar no Hotmart — R$ 97")).to_have_attribute(
                    "href", "https://hotmart.com/pt-br/marketplace/produtos/radar-code-academy/S109152599U"
                )
                expect(self.page.get_by_role("link", name="Comprar na Kiwify — R$ 97")).to_have_attribute(
                    "href", "https://pay.kiwify.com.br/h8vgBbt"
                )
                expect(self.page.get_by_role("link", name="@radarcodeacademy no Instagram").first).to_have_attribute(
                    "href", "https://www.instagram.com/radarcodeacademy"
                )
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)

    def test_career_course_is_locked_for_subscribers(self):
        self.page.goto(self.url + "ingles-entrevistas.html")
        expect(self.page.get_by_role("heading", level=1)).to_have_text(
            "Inglês para entrevistas de tecnologia nos EUA"
        )
        expect(self.page.get_by_text("CONTEÚDO EXCLUSIVO PARA ASSINANTES")).to_be_visible()
        expect(self.page.get_by_role("link", name="Comprar no Hotmart — R$ 97")).to_have_attribute(
            "href", "https://hotmart.com/pt-br/marketplace/produtos/radar-code-academy/S109152599U"
        )
        expect(self.page.get_by_role("link", name="Comprar na Kiwify — R$ 97")).to_have_attribute(
            "href", "https://pay.kiwify.com.br/h8vgBbt"
        )
        expect(self.page.locator("script[src*='ingles-entrevistas.js']")).to_have_count(0)
        expect(self.page.locator(".lesson-card")).to_have_count(0)
        self.assertEqual(True, self.page.evaluate(
            "document.documentElement.scrollWidth <= window.innerWidth"
        ))

    def test_career_jobs_page_is_locked_for_subscribers(self):
        self.page.goto(self.url + "vagas-tech.html")
        expect(self.page.get_by_role("heading", level=1)).to_have_text("Vagas de tecnologia")
        expect(self.page.get_by_text("CONTEÚDO EXCLUSIVO PARA ASSINANTES")).to_be_visible()
        expect(self.page.get_by_role("link", name="Comprar no Hotmart — R$ 97")).to_have_attribute(
            "href", "https://hotmart.com/pt-br/marketplace/produtos/radar-code-academy/S109152599U"
        )
        expect(self.page.get_by_role("link", name="Comprar na Kiwify — R$ 97")).to_have_attribute(
            "href", "https://pay.kiwify.com.br/h8vgBbt"
        )
        expect(self.page.locator("#vagas-lista")).to_have_count(0)
        expect(self.page.locator("script[src*='vagas-tech.js']")).to_have_count(0)

    def test_news_opens_internal_article_and_preserves_sections(self):
        context = self.browser.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
        self.addCleanup(context.close)
        page = context.new_page()
        primary = {"name": "Fonte governamental", "url": "https://example.gov/comunicado", "publishedAt": "2026-12-03"}
        second = {"name": "Instituto de pesquisa", "url": "https://example.net/verificacao", "publishedAt": "2026-12-03"}
        sample = {
            "checkedAt": "2026-12-03T12:00:00Z",
            "sources": [{"name": "Redação Radar em Foco", "ok": True}],
            "items": [{"id": "123456789012abcd", "title": "Novo recurso de IA", "summary": "Foi divulgado um projeto.",
                       "importance": "O recurso ajuda a discutir os próximos passos.", "region": "mundo",
                       "sources": [primary, second], "source": primary["name"], "category": "ia",
                       "lang": "pt-BR", "publishedAt": "2026-12-03T12:00:00Z", "breaking": True}],
        }
        page.clock.set_fixed_time(datetime(2026, 12, 3, 15, tzinfo=timezone.utc))
        page.route("**/api/noticias", lambda route: route.fulfill(json=sample))
        page.goto(self.url)
        page.get_by_role("link", name="Ver todas as notícias").click()
        expect(page.get_by_role("heading", level=1)).to_have_text("Radar em Foco")
        # Aguarda a edição simulada e a hidratação antes de alterar o filtro.
        expect(page.locator("#revista-status")).to_contain_text("1 notícia.")
        page.locator("#revista-filtro").select_option("economia")
        expect(page.locator("#revista-status")).to_contain_text("Nenhuma notícia")
        page.locator("#revista-filtro").select_option("ia")
        page.locator("#revista-regiao").select_option("brasil")
        expect(page.locator("#revista-status")).to_contain_text("Nenhuma notícia")
        page.locator("#revista-regiao").select_option("mundo")
        expect(page.get_by_text("Última hora", exact=True)).to_be_visible()
        page.get_by_role("link", name="Ler notícia: Novo recurso de IA").click()
        expect(page.get_by_role("heading", level=1)).to_have_text("Novo recurso de IA")
        self.assertIn("/noticia-123456789012abcd.html", page.url)
        expect(page.get_by_role("heading", name="O que aconteceu")).to_be_visible()
        expect(page.get_by_role("heading", name="Por que importa")).to_be_visible()
        expect(page.get_by_role("link", name="Fonte principal: " + primary["name"], exact=True)).to_have_attribute("href", primary["url"])
        expect(page.get_by_role("link", name=primary["name"], exact=True)).to_have_attribute("href", primary["url"])
        expect(page.get_by_role("link", name=second["name"])).to_have_attribute("href", second["url"])
        page.go_back()
        expect(page.get_by_role("heading", level=1)).to_have_text("Radar em Foco")
        page.locator("#nav-toggle").click()
        expect(page.get_by_role("link", name="Vagas", exact=True)).to_be_visible()
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))

    def test_radar_banner_whatsapp_and_shared_sports_themes(self):
        channel = "https://whatsapp.com/channel/0029Vb9PLQ67oQhaq3gmED41"
        for width in (320, 390, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 850})
                self.page.emulate_media(reduced_motion="reduce")
                self.page.goto(self.url, wait_until="domcontentloaded")
                self.page.evaluate("localStorage.removeItem('bravacode.theme')")
                self.page.reload(wait_until="domcontentloaded")
                shortcuts = self.page.locator(".portal-ctas")
                home_channel = shortcuts.get_by_role("link", name="Canal WhatsApp")
                expect(home_channel).to_have_attribute("href", channel)
                expect(home_channel).to_have_css("background-color", "rgb(8, 113, 63)")
                expect(self.page.locator(".portal-hero .radar-dial")).to_be_visible()
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                shortcuts.get_by_role("link", name="Radar do Esporte").click()
                expect(self.page.locator(".sports-banner-radar .radar-dial")).to_be_visible()
                expect(self.page.locator(".sports-hero .radar-whatsapp")).to_have_attribute("href", channel)
                expect(self.page.locator(".sports-hero .radar-whatsapp")).to_have_css("background-color", "rgb(8, 113, 63)")
                expect(self.page.locator("body")).to_have_css("color", "rgb(255, 255, 255)")
                motion = self.page.locator(".sports-banner-radar .radar-dial")
                self.assertEqual(motion.evaluate("el => getComputedStyle(el, '::before').animationName"), "none")
                self.page.get_by_role("button", name="Ativar tema claro").click()
                expect(self.page.locator("html")).to_have_attribute("data-theme", "light")
                expect(self.page.locator("body")).to_have_css("background-color", "rgb(243, 247, 250)")
                expect(self.page.locator("body")).to_have_css("color", "rgb(20, 40, 58)")
                expect(self.page.locator(".sports-hero .radar-whatsapp")).to_have_css("color", "rgb(255, 255, 255)")
                self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                self.page.reload(wait_until="domcontentloaded")
                expect(self.page.locator("html")).to_have_attribute("data-theme", "light")
                self.page.get_by_role("button", name="Ativar tema escuro").click()
                expect(self.page.locator("html")).to_have_attribute("data-theme", "dark")
                self.page.goto(self.url + "noticias.html", wait_until="domcontentloaded")
                expect(self.page.locator(".revista-hero .radar-whatsapp")).to_have_attribute("href", channel)
                expect(self.page.locator(".revista-hero .radar-whatsapp")).to_have_css("background-color", "rgb(8, 113, 63)")

    def test_news_radar_is_integrated_into_the_cover(self):
        for width in (320, 390, 1159, 1440):
            for theme in ("light", "dark"):
                with self.subTest(width=width, theme=theme):
                    page = self.page
                    page.set_viewport_size({"width": width, "height": 900})
                    page.emulate_media(reduced_motion="reduce")
                    page.goto(self.url + "noticias.html", wait_until="domcontentloaded")
                    expect(page.locator("#revista-tema")).to_be_visible()
                    if page.locator("html").get_attribute("data-theme") != theme:
                        page.locator("#revista-tema").click()
                    expect(page.locator("html")).to_have_attribute("data-theme", theme)
                    hero = page.locator(".revista-hero")
                    radar = hero.locator(":scope > .revista-hero-radar")
                    expect(hero.get_by_role("heading", level=1)).to_have_text("Radar em Foco")
                    expect(radar).to_be_visible()
                    expect(radar).to_have_attribute("aria-hidden", "true")
                    expect(hero.locator(".radar-dial")).to_have_count(1)
                    expect(page.locator('img[src$="capa-radar-bravacode.jpg"], .revista-arte')).to_have_count(0)
                    self.assertEqual(radar.locator(".radar-dial").evaluate(
                        "el => getComputedStyle(el, '::before').animationName"), "none")
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    expect(page.locator("#regioes")).to_be_visible()

    def test_home_puts_academy_first_and_radar_right_below_on_mobile(self):
        context = self.browser.new_context(viewport={"width": 320, "height": 844}, color_scheme="dark",
                                           service_workers="block")
        self.addCleanup(context.close)
        page = context.new_page()
        fake = {"checkedAt": "2026-12-03T12:00:00Z",
                "sources": [{"name": "Redação Radar em Foco", "ok": True}],
                "items": [
                    {"id": "123456789012abcd", "title": "Novo recurso de IA",
                     "source": "Fonte de teste", "category": "ia", "lang": "pt-BR",
                     "publishedAt": "2026-12-03T12:00:00Z"},
                    {"id": "123456789012abce", "title": "Mudança na economia", "source": "Fonte de teste",
                     "category": "economia", "lang": "pt-BR", "publishedAt": "2026-12-03T11:00:00Z"},
                ]}
        page.route("**/api/noticias", lambda route: route.fulfill(json=fake))
        page.goto(self.url)
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        expect(page.get_by_role("heading", level=1)).to_have_text("Notícias do Brasil e do mundo")
        shortcuts = page.locator(".portal-ctas a")
        expect(shortcuts.nth(0)).to_have_attribute("href", "./noticias.html")
        expect(shortcuts.nth(1)).to_have_attribute("href", "./radar-esporte.html")
        for surface in (".portal-hero", ".portal-latest"):
            backdrop = page.locator(surface + " > .portal-radar-backdrop")
            expect(backdrop).to_have_attribute("aria-hidden", "true")
            expect(backdrop).to_have_css("position", "absolute")
            expect(backdrop).to_have_css("pointer-events", "none")
            expect(backdrop).to_have_css("z-index", "-1")
        expect(page.locator(".portal-hero h2")).to_have_text("Novo recurso de IA")
        expect(page.locator("#portal-status")).to_contain_text("Edição publicada")
        self.assertLess(page.locator(".home-intro").bounding_box()["y"],
                        page.locator("#portal-front").bounding_box()["y"])
        expect(page.locator(".home-intro h2").first).to_be_in_viewport()
        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
        page.get_by_role("button", name="Economia", exact=True).click()
        expect(page.get_by_role("button", name="Economia", exact=True)).to_have_attribute("aria-pressed", "true")
        expect(page.locator(".portal-hero h2")).to_have_text("Mudança na economia")
        expect(page.locator(".portal-hero a")).to_have_attribute("href", "/noticia-123456789012abce.html")
        page.unroute("**/api/noticias")
        page.route("**/api/noticias", lambda route: route.fulfill(status=503))
        page.reload()
        expect(page.get_by_role("link", name="Abrir o Radar", exact=True)).to_be_visible()
        expect(page.locator("#featured-title")).to_be_visible()

    def test_home_course_offer_has_single_cta_without_planned_hours(self):
        for js in (True, False):
            for width in (320, 1440):
                with self.subTest(js=js, width=width):
                    context = self.browser.new_context(java_script_enabled=js, viewport={"width": width, "height": 844}, reduced_motion="reduce", service_workers="block")
                    self.addCleanup(context.close)
                    page = context.new_page()
                    page.goto(self.url)
                    hero = page.locator(".home-intro")
                    expect(hero.locator(".home-copy .action-row a")).to_have_count(1)
                    cta = hero.locator(".home-copy .action-row").get_by_role("link", name="Ver o curso — R$ 97", exact=True)
                    expect(cta).to_have_attribute("href", "./vendas.html")
                    expect(hero.get_by_role("link", name="Começar com Python", exact=True)).to_have_count(0)
                    expect(hero.locator(".home-facts > span")).to_have_count(2)
                    expect(hero.locator(".home-facts")).to_contain_text("18 módulos")
                    expect(hero.locator(".home-facts")).to_contain_text("R$ 97")
                    expect(page.locator("body")).not_to_contain_text("≈ 2h")
                    expect(page.locator("body")).not_to_contain_text("480h")
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    cta.click()
                    expect(page).to_have_url(self.url + "vendas.html")
                    expect(page.get_by_role("link", name="Comprar na Kiwify — R$ 97")).to_be_visible()

    def test_home_refreshes_headline_after_brasilia_edition(self):
        context = self.browser.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
        self.addCleanup(context.close)
        page = context.new_page()
        page.clock.install(time=datetime(2026, 12, 9, 9, 59, 40, tzinfo=timezone.utc))
        prior = {"id": "ba11111111111111", "title": "Destaque fixado de ontem", "featured": True,
                 "lang": "pt-BR", "source": "Fonte", "category": "tech", "region": "mundo",
                 "publishedAt": "2026-12-08T18:00:00Z"}
        fresh = {"id": "ba22222222222222", "title": "Manchete da nova edicao", "lang": "pt-BR",
                 "source": "Fonte", "category": "economia", "region": "brasil",
                 "publishedAt": "2026-12-09T10:00:10Z"}
        feed = {"items": [prior], "sources": [{"name": "Redação", "ok": True}],
                "checkedAt": prior["publishedAt"]}
        context.route("**/api/noticias", lambda route: route.fulfill(json=feed))
        page.goto(self.url)
        hero = page.locator(".portal-hero h2")
        expect(hero).to_have_text(prior["title"])
        feed.update({"items": [prior, fresh], "checkedAt": fresh["publishedAt"]})
        page.clock.fast_forward(65000)
        expect(hero).to_have_text(fresh["title"])
        expect(page.locator(".portal-hero h2 a")).to_have_attribute("href", "/noticia-ba22222222222222.html")
        expect(page.locator("#portal-status")).to_contain_text("Edição publicada")
        self.assertEqual(page.url, self.url)

    def test_home_dock_replaces_ambient_with_shared_radio_volume(self):
        self.mock_tv_status()
        requests = []
        self.context.add_init_script("""
            HTMLMediaElement.prototype.play = async function () {
                this.dispatchEvent(new Event('playing'));
            };
        """)
        def fake_player(route):
            requests.append("video")
            route.fulfill(content_type="application/javascript", body="""
                window.YT = {
                    PlayerState: {BUFFERING: 3, PLAYING: 1, ENDED: 0},
                    Player: class {
                        constructor(frame, opts) {
                            setTimeout(() => {
                                opts.events.onReady({ target: this });
                                opts.events.onStateChange({ data: 1 });
                            });
                        }
                        setVolume(value) { document.body.dataset.youtubeVolume = value; }
                        destroy() {}
                    }
                };
                window.onYouTubeIframeAPIReady();
            """)
        self.context.route("https://www.youtube.com/iframe_api", fake_player)
        self.context.route("https://www.youtube-nocookie.com/embed/**",
                           lambda route: route.fulfill(content_type="text/html", body="<p>Player</p>"))
        self.context.route("**/api/radio-radar?*", lambda route: (requests.append("radio"), route.fulfill(json=[])))
        for width in (320, 1440):
            requests.clear()
            self.page.set_viewport_size({"width": width, "height": 844})
            self.page.goto(f"{self.url}?viewport={width}#inicio", wait_until="domcontentloaded")
            dock = self.page.locator("#radio-brava .radio-mini")
            search = dock.get_by_role("button", name="Estações e voz")
            volume = dock.get_by_role("button", name="Volume da barra Brava")
            expect(search).to_have_text("📻")
            expect(volume).to_have_text("🔊")
            expect(dock.get_by_role("button", name="Tocar Rádio ao vivo")).to_be_visible()
            expect(dock.get_by_role("button", name="Tocar música ambiente")).to_have_count(0)
            expect(self.page.locator("#ambient-audio")).to_have_count(0)
            expect(dock.get_by_role("button", name="Rádio anterior")).to_have_text("‹")
            expect(dock.locator("button")).to_have_count(7)
            self.assertEqual(requests, [])
            search.click()
            expect(self.page.get_by_role("searchbox", name="Nome da estação")).to_be_visible()

            volume.click()
            slider = self.page.get_by_role("slider", name="Volume")
            expect(slider).to_be_focused()
            expect(self.page.get_by_role("searchbox", name="Nome da estação")).to_have_count(0)
            slider.fill("35")
            expect(slider).to_have_attribute("aria-valuetext", "35%")
            expect(self.page.locator("#radio-brava audio")).to_have_js_property("volume", .35)
            slider.press("Escape")
            expect(volume).to_be_focused()
            expect(slider).not_to_be_visible()
            self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)

            dock.get_by_role("button", name="Abrir TV ao vivo").click()
            dialog = self.page.get_by_role("dialog", name="TV ao vivo", exact=True)
            expect(dialog.locator("iframe")).to_have_count(0)
            expect(dialog.locator("audio")).to_have_count(0)
            dialog.get_by_role("button", name="Canal GOAT", exact=False).click()
            expect(self.page.locator("body")).to_have_attribute("data-youtube-volume", "35")
            volume.click()
            slider.fill("0")
            expect(volume).to_have_text("🔇")
            expect(self.page.locator("body")).to_have_attribute("data-youtube-volume", "0")
            expect(self.page.locator("#radio-brava audio")).to_have_js_property("volume", 0)
            slider.press("Escape")
            # O vídeo fecha o painel sozinho ao abrir na janela flutuante.
            expect(dialog).not_to_be_visible()

    def test_cover_reel_supports_theme_buttons_keyboard_and_touch(self):
        fake = {"checkedAt": "2026-12-09T10:00:00Z", "sources": [],
                "items": [
                    {"id": "1111111111111111", "title": "Nova ferramenta",
                     "source": "Fonte", "category": "tech", "region": "mundo", "lang": "pt-BR",
                     "dek": "Resumo da ferramenta", "publishedAt": "2026-12-09T10:00:00Z"},
                    {"id": "2222222222222222", "title": "Notícia do Brasil",
                     "source": "Fonte", "category": "economia", "region": "brasil", "lang": "pt-BR",
                     "publishedAt": "2026-12-09T09:00:00Z"},
                    {"id": "3333333333333333", "title": "Jogo de hoje",
                     "source": "Fonte", "category": "esportes", "region": "brasil", "lang": "pt-BR",
                     "publishedAt": "2026-12-09T08:00:00Z"},
                ]}
        context = self.browser.new_context(viewport={"width": 320, "height": 850},
                                           has_touch=True, is_mobile=True, reduced_motion="reduce",
                                           service_workers="block")
        self.addCleanup(context.close)
        context.route("**/api/noticias", lambda route: route.fulfill(json=fake))
        page = context.new_page()
        page.goto(self.url)
        reel = page.locator("[data-cover-reel]")
        technology = reel.get_by_role("button", name="RadarCode")
        brazil = reel.get_by_role("button", name="Brasil")
        sports = reel.get_by_role("button", name="Esportes")
        expect(technology).to_have_attribute("aria-pressed", "true")
        expect(reel.locator(".portal-reel-summary")).to_have_text("Resumo da ferramenta")
        background = reel.evaluate("el => getComputedStyle(el).backgroundImage")
        brazil.tap()
        expect(reel).to_have_attribute("data-scene", "brasil")
        self.assertNotEqual(background, reel.evaluate("el => getComputedStyle(el).backgroundImage"))
        expect(reel.get_by_role("link", name="Notícia do Brasil")).to_have_attribute(
            "href", "/noticia-2222222222222222.html")
        expect(reel.locator(".portal-hero-copy")).to_have_css("animation-name", "none")
        brazil.press("ArrowRight")
        expect(sports).to_be_focused()
        expect(reel.get_by_role("heading", name="Jogo de hoje")).to_be_visible()

        copy = reel.locator(".portal-hero-copy")
        copy.scroll_into_view_if_needed()
        box = copy.bounding_box()
        x, y = int(box["x"] + 245), int(box["y"] + 58)
        cdp = context.new_cdp_session(page)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
        for i in (25, 55, 85, 120):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x - i, "y": y}]})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        expect(reel).to_have_attribute("data-scene", "tecnologia")
        expect(reel.get_by_role("heading", name="Nova ferramenta")).to_be_visible()
        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
        self.assertEqual(page.url, self.url)

        page.locator("#portal-topics").get_by_role("button", name="Esportes").click()
        expect(reel).to_have_count(0)
        expect(page.locator(".portal-hero h2")).to_have_text("Jogo de hoje")

    def test_cover_navigation_is_shared_and_keeps_tablet_and_mobile_access(self):
        story = self.page.request.get(self.url + "api/noticias").json()["items"][0]
        routes = (
            ("", ".academy-header", "#nav-toggle", ".brava-nav a[href='#cursos']"),
            ("noticias.html", ".revista-header", "#nav-toggle", ".brava-nav a[href='./noticias.html']"),
            ("noticia-" + story["id"] + ".html", ".revista-header", "#nav-toggle", ".brava-nav a[href='./noticias.html']"),
            ("radar-esporte.html", ".sports-header", None, "nav a[href='./radar-esporte.html']"),
            ("estudar.html", ".study-header", None, "a[href='./#cursos']"),
            ("ingles-entrevistas.html", ".carreira-header", None, "nav a[href='./ingles-entrevistas.html']"),
            ("vagas-tech.html", ".carreira-header", None, "nav a[href='./vagas-tech.html']"),
            ("verificar.html", ".carreira-header", None, "nav a[href='./#cursos']"),
        )
        for width, theme in ((320, "light"), (390, "dark"), (1159, "light"), (1440, "dark")):
            context = self.browser.new_context(viewport={"width": width, "height": 900},
                                               color_scheme=theme, reduced_motion="reduce",
                                               service_workers="block")
            self.addCleanup(context.close)
            context.add_init_script(f'localStorage.setItem("bravacode.theme", JSON.stringify("{theme}"))')
            page = context.new_page()
            for route, region, toggle, selector in routes:
                with self.subTest(route=route, width=width, theme=theme):
                    response = page.goto(self.url + route, wait_until="domcontentloaded")
                    self.assertTrue(response.ok)
                    header = page.locator(region)
                    expect(page.locator('link[href="./brava-nav.css?v=temas1"]')).to_have_count(1)
                    expect(page.locator("html")).to_have_attribute("data-theme", theme)
                    expect(header).to_have_css("border-image-source",
                                              "none" if route == "" else
                                              "linear-gradient(90deg, rgb(226, 105, 145), rgb(145, 102, 233), rgb(19, 170, 145))")
                    trigger = header.locator(toggle) if toggle and width < 1152 else None
                    if trigger:
                        trigger.click()
                    link = header.locator(selector)
                    expect(link).to_be_visible()
                    self.assertGreaterEqual(link.bounding_box()["height"], 44)
                    link.focus()
                    expect(link).to_be_focused()
                    if trigger:
                        link.press("Escape")
                        expect(trigger).to_be_focused()
                        expect(trigger).to_have_attribute("aria-expanded", "false")
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)

    def test_emojis_follow_controls_across_routes_without_relabeling(self):
        routes = (
            "", "noticias.html",
            "noticia-6a1303b262698613.html", "radar-esporte.html", "bravatv.html",
            "verificar.html",
        )
        for width in (390, 1366):
            self.page.set_viewport_size({"width": width, "height": 844})
            for route in routes:
                with self.subTest(route=route, width=width):
                    response = self.page.goto(self.url + route, wait_until="domcontentloaded")
                    self.assertTrue(response.ok)
                    badge = self.page.locator("[data-brava-emoji]:visible").first
                    expect(badge).to_have_attribute("aria-hidden", "true")
                    self.assertNotIn(badge.evaluate('(el) => getComputedStyle(el,"::before").content'),
                                     ("none", "normal"))
                    self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
                    if route == "bravatv.html":
                        expect(self.page.locator("[data-expand]")).to_have_text("📻")
                        filt = self.page.get_by_role("button", name=re.compile(r"^Esportes · [0-9]+$"))
                        filt.click()
                        expect(filt).to_have_attribute("aria-pressed", "true")

        self.page.goto(self.url)
        self.page.evaluate('''() => {
          const button = document.createElement("button");
          button.id = "test-dynamic-emoji";
          button.textContent = "Compartilhar";
          button.addEventListener("click", () => { button.textContent = "Copiar link"; });
          document.body.append(button);
        }''')
        button = self.page.get_by_role("button", name="Compartilhar", exact=True)
        expect(button.locator("[data-brava-emoji]")).to_have_attribute("data-brava-emoji", "📤")
        button.click()
        renamed = self.page.get_by_role("button", name="Copiar link", exact=True)
        expect(renamed.locator("[data-brava-emoji]")).to_have_attribute("data-brava-emoji", "📋")
        expect(renamed).to_have_text("Copiar link")

    def test_press_feedback_preserves_native_actions_and_reduced_motion(self):
        for motion in ("no-preference", "reduce"):
            with self.subTest(motion=motion):
                context = self.browser.new_context(viewport={"width": 390, "height": 844},
                                                   reduced_motion=motion, service_workers="block")
                self.addCleanup(context.close)
                page = context.new_page()
                page.goto(self.url)
                expect(page.locator('link[href="./brava-press.css?v=icones1"]')).to_have_count(1)
                trigger = page.locator("#nav-toggle")
                box = trigger.bounding_box()
                page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                page.mouse.down()
                expect(trigger).to_have_css("filter", "brightness(0.84) saturate(1.14)")
                expect(trigger).to_have_css("scale", "0.975" if motion == "no-preference" else "none")
                page.mouse.up()
                expect(trigger).to_have_css("filter", "none")
                expect(trigger).to_have_attribute("aria-expanded", "true")
                trigger.focus()
                page.keyboard.down("Space")
                expect(trigger).to_have_css("filter", "brightness(0.84) saturate(1.14)")
                page.keyboard.up("Space")
                expect(trigger).to_have_attribute("aria-expanded", "false")
                link = page.locator(".portal-ctas a").first
                link.scroll_into_view_if_needed()
                box = link.bounding_box()
                page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                page.mouse.down()
                expect(link).to_have_css("filter", "brightness(0.84) saturate(1.14)")
                page.mouse.up()
                expect(page).to_have_url(self.url + "noticias.html")

    def test_touch_press_feedback_clears_on_scroll_and_retains_menu_click(self):
        context = self.browser.new_context(viewport={"width": 390, "height": 844},
                                           has_touch=True, is_mobile=True, service_workers="block")
        self.addCleanup(context.close)
        page = context.new_page()
        page.goto(self.url)
        trigger = page.locator("#nav-toggle")
        expect(trigger).to_be_visible()
        box = trigger.bounding_box()
        point = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}
        cdp = context.new_cdp_session(page)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
        expect(trigger).to_have_attribute("data-press-touch", "")
        expect(trigger).to_have_css("scale", "0.975")
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        expect(trigger).to_have_attribute("aria-expanded", "true")
        expect(trigger).not_to_have_attribute("data-press-touch", "")

        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
        expect(trigger).to_have_attribute("data-press-touch", "")
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove",
                                            "touchPoints": [{"x": point["x"], "y": point["y"] + 70}]})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchCancel", "touchPoints": []})
        expect(trigger).not_to_have_attribute("data-press-touch", "")
        expect(trigger).to_have_attribute("aria-expanded", "true")

    def test_video_palette_is_shared_and_readable_across_the_academy(self):
        routes = ("", "#cursos", "#python-01", "noticias.html", "verificar.html")
        for theme, expected in (("dark", "#0d0b16"), ("light", "#fbf7ff")):
            context = self.browser.new_context(viewport={"width": 390, "height": 844},
                                               reduced_motion="reduce")
            self.addCleanup(context.close)
            context.add_init_script(f'localStorage.setItem("bravacode.theme", JSON.stringify("{theme}"))')
            page = context.new_page()
            for route in routes:
                with self.subTest(theme=theme, route=route):
                    page.goto(self.url + route)
                    expect(page.locator("html")).to_have_attribute("data-theme", theme)
                    expect(page.locator('link[href="./brava-cinema.css?v=reel1"]')).to_have_count(1)
                    colors = page.evaluate("""() => {
                      const css = getComputedStyle(document.body);
                      const color = name => css.getPropertyValue(name).trim();
                      const luma = hex => {
                        const bytes = hex.slice(1).match(/.{2}/g).map(s => parseInt(s, 16) / 255);
                        const rgb = bytes.map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
                        return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
                      };
                      const contrast = (a, b) => {
                        const values = [luma(color(a)), luma(color(b))].sort((x, y) => y - x);
                        return (values[0] + .05) / (values[1] + .05);
                      };
                      return {bg: color('--bg'), min: Math.min(
                        contrast('--text','--bg'), contrast('--muted','--surface'),
                        contrast('--brava-coral','--brava-coral-surface'),
                        contrast('--brava-lilas','--brava-lilas-surface'),
                        contrast('--brava-menta','--brava-menta-surface'),
                        contrast('--button-text','--button-bg')), width: document.documentElement.scrollWidth};
                    }""")
                    self.assertEqual(colors["bg"], expected)
                    self.assertGreaterEqual(colors["min"], 4.5)
                    self.assertLessEqual(colors["width"], 390)
                    expect(page.locator("[data-brava-arrival]")).to_have_count(0)

    def test_cinematic_motion_does_not_hide_content(self):
        page = self.page
        hero = page.locator(".portal-masthead")
        hero.scroll_into_view_if_needed()
        expect(hero).to_be_visible()
        expect(hero).to_have_attribute("data-brava-arrival", "")
        expect(hero).to_have_css("animation-name", "brava-arrival")
        page.emulate_media(reduced_motion="reduce")
        expect(hero).to_have_css("animation-name", "none")
        expect(hero).to_be_visible()

    def test_visible_theme_controls_and_readable_palettes(self):
        theme = self.page.locator("#theme")
        expect(theme).to_have_text("Claro")
        expect(self.page.locator("#primary-nav")).to_be_hidden()
        expect(theme).to_be_visible()
        self.assertLessEqual(theme.bounding_box()["y"], 80)
        dark = self.page.get_by_role("button", name="Ativar tema claro")
        dark.focus()
        self.page.keyboard.press("Enter")
        expect(self.page.locator("html")).to_have_attribute("data-theme", "light")
        expect(theme).to_have_text("Escuro")
        self.page.goto(self.url + "noticias.html")
        expect(self.page.locator("html")).to_have_attribute("data-theme", "light")
        self.page.get_by_role("button", name="Ativar tema escuro").click()
        expect(self.page.locator("html")).to_have_attribute("data-theme", "dark")
        self.page.goto(self.url)
        expect(self.page.locator("html")).to_have_attribute("data-theme", "dark")
        expect(theme).to_have_text("Claro")

    def test_no_js_and_legacy_anchors(self):
        context = self.browser.new_context(java_script_enabled=False, viewport={"width": 390, "height": 844})
        self.addCleanup(context.close)
        page = context.new_page()
        expected = "Curso livre; não equivale a diploma reconhecido pelo MEC"
        response = page.goto(self.url)
        self.assertEqual(response.status, 200)
        expect(page.get_by_role("heading", level=1)).to_have_text("Notícias do Brasil e do mundo")
        page.locator(".portal-ctas").get_by_role("link", name="Radar do Esporte").click()
        expect(page).to_have_url(self.url + "radar-esporte.html")
        page.go_back()
        page.get_by_role("link", name="Ver catálogo de cursos").click()
        expect(page).to_have_url(self.url + "#cursos")
        expect(page.get_by_role("heading", name="Curso Radar Code Academy", exact=True)).to_be_visible()
        expect(page.get_by_role("link", name="Comprar o curso Radar Code Academy — R$ 97 no lançamento")).to_have_attribute("href", "./vendas.html")
        expect(page.locator("footer")).to_contain_text(expected)
        self.assertEqual((page.request.get(self.url + "sitemap.xml")).status, 200)
        self.assertEqual((page.request.get(self.url + "robots.txt")).status, 200)
        self.page.goto(self.url + "#planos")
        expect(self.page).to_have_url(self.url + "#apoio")
        expect(self.page.get_by_role("heading", level=1)).to_have_text("Apoie via Pix")
        expect(self.page.locator('#primary-nav a[href="#apoio"]')).to_have_count(1)
        expect(self.page.locator('#primary-nav a[href="#planos"]')).to_have_count(0)

    def test_pix_copy_and_bank_qr_when_configured(self):
        fixture = json.loads((ROOT / "tests/pix-fixture.json").read_text())
        context = self.browser.new_context(service_workers="block", viewport={"width":390,"height":844})
        self.addCleanup(context.close)
        context.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.url.rstrip("/"))
        page = context.new_page()
        page.route("**/api/pix-config", lambda route: route.fulfill(json=fixture))
        for path in ("radar-esporte.html", "bravatv.html", "verificar.html"):
            page.goto(self.url + path)
            link = page.locator('header a[href="./#apoio"]')
            if not link.is_visible():
                page.locator("#nav-toggle").click()
            link.click()
            expect(page).to_have_url(self.url + "#apoio")
            expect(page.get_by_role("heading", name="Apoie via Pix")).to_be_visible()
        expect(page.get_by_text(fixture["recipient"], exact=False).first).to_be_visible()
        expect(page.get_by_role("img", name="QR Code Pix para apoio voluntário ao Radar em Foco")).to_be_visible()
        page.get_by_role("button", name="Copiar código Pix").click()
        expect(page.locator("#pix-payload-status")).to_contain_text("Código copiado")
        self.assertEqual(page.evaluate("navigator.clipboard.readText()"), fixture["pixPayload"])
        page.get_by_role("button", name="Copiar chave Pix").click()
        expect(page.locator("#pix-status")).to_contain_text("Chave copiada")
        self.assertEqual(page.evaluate("navigator.clipboard.readText()"), fixture["key"])
        page.get_by_text("Mostrar código para copiar manualmente", exact=True).click()
        expect(page.get_by_label("Código Pix Copia e Cola")).to_have_value(fixture["pixPayload"])

    def test_sem_cursores_animados_em_todas_as_paginas(self):
        # Mesmo visitantes com a preferência antiga ligada recebem um site limpo.
        self.context.add_init_script("if (window === window.top) localStorage.setItem('swarm-cursores','on')")
        self.page.clock.install()
        seletor = "#swarm-cursores,#swarm-ambiente,#swarm-toggle,[data-enxame]"
        paths = ("", "noticias.html", "radar-esporte.html", "bravatv.html",
                 "verificar.html", "vendas.html")
        for largura, tema in ((390, "light"), (1280, "dark")):
            self.page.set_viewport_size({"width": largura, "height": 844})
            self.page.emulate_media(color_scheme=tema, reduced_motion="no-preference")
            for path in paths:
                with self.subTest(path=path, largura=largura):
                    self.page.goto(self.url + path, wait_until="domcontentloaded")
                    self.page.clock.fast_forward(6500)
                    expect(self.page.locator(seletor)).to_have_count(0)
                    self.page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
                    self.page.mouse.click(5, 5)
                    self.page.clock.fast_forward(6500)
                    expect(self.page.locator(seletor)).to_have_count(0)
                    self.assertFalse(self.page.evaluate("Boolean(window.__swarmCursores)"))

    def test_ciberseguranca_lab_is_locked_for_subscribers(self):
        self.page.goto(self.url + "ciberseguranca.html")
        expect(self.page.get_by_role("heading", name="Cibersegurança Lab")).to_be_visible()
        expect(self.page.get_by_text("CONTEÚDO EXCLUSIVO PARA ASSINANTES")).to_be_visible()
        expect(self.page.get_by_role("link", name="Comprar no Hotmart — R$ 97")).to_have_attribute(
            "href", "https://hotmart.com/pt-br/marketplace/produtos/radar-code-academy/S109152599U"
        )
        expect(self.page.get_by_role("link", name="Comprar na Kiwify — R$ 97")).to_have_attribute(
            "href", "https://pay.kiwify.com.br/h8vgBbt"
        )
        expect(self.page.locator("#simulador")).to_have_count(0)
        expect(self.page.locator("#cs-case")).to_have_count(0)
        expect(self.page.locator(".sd-lesson")).to_have_count(0)
        expect(self.page.locator("script[src*='ciberseguranca.js']")).to_have_count(0)
        for width in (320, 390, 1280):
            self.page.set_viewport_size({"width": width, "height": 850})
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        # Sem JavaScript a tela de bloqueio continua legível.
        no_js = self.browser.new_context(java_script_enabled=False, service_workers="block")
        self.addCleanup(no_js.close)
        page = no_js.new_page()
        page.goto(self.url + "ciberseguranca.html")
        expect(page.get_by_role("heading", name="Cibersegurança Lab")).to_be_visible()
        expect(page.get_by_text("CONTEÚDO EXCLUSIVO PARA ASSINANTES")).to_be_visible()

    def test_system_design_lab_is_locked_for_subscribers(self):
        self.page.goto(self.url + "system-design.html")
        expect(self.page.get_by_role("heading", name="System Design Lab")).to_be_visible()
        expect(self.page.get_by_text("CONTEÚDO EXCLUSIVO PARA ASSINANTES")).to_be_visible()
        expect(self.page.get_by_role("link", name="Comprar no Hotmart — R$ 97")).to_have_attribute(
            "href", "https://hotmart.com/pt-br/marketplace/produtos/radar-code-academy/S109152599U"
        )
        expect(self.page.get_by_role("link", name="Comprar na Kiwify — R$ 97")).to_have_attribute(
            "href", "https://pay.kiwify.com.br/h8vgBbt"
        )
        expect(self.page.locator("#simulador")).to_have_count(0)
        expect(self.page.locator("#sd-users")).to_have_count(0)
        expect(self.page.locator(".sd-lesson")).to_have_count(0)
        expect(self.page.locator("script[src*='system-design.js']")).to_have_count(0)
        for width in (320, 390, 1280):
            self.page.set_viewport_size({"width": width, "height": 850})
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        # Sem JavaScript a tela de bloqueio continua legível.
        no_js = self.browser.new_context(java_script_enabled=False, service_workers="block")
        self.addCleanup(no_js.close)
        page = no_js.new_page()
        page.goto(self.url + "system-design.html")
        expect(page.get_by_role("heading", name="System Design Lab")).to_be_visible()
        expect(page.get_by_text("CONTEÚDO EXCLUSIVO PARA ASSINANTES")).to_be_visible()

    def test_install_prompt_and_fallback(self):
        self.page.locator("#nav-toggle").click()
        self.page.locator("#install-app").click()
        expect(self.page.locator("#install-status")).to_be_visible()
        self.page.evaluate("""() => {
          const event = new Event('beforeinstallprompt', {cancelable:true});
          event.prompt = async () => { window.bravaInstallPromptCalled = true; };
          event.userChoice = Promise.resolve({outcome:'accepted'});
          window.dispatchEvent(event);
        }""")
        self.page.locator("#install-app").click()
        self.page.wait_for_function("window.bravaInstallPromptCalled === true")

if __name__ == "__main__":
    if os.environ.get("CI"):
        faulthandler.dump_traceback_later(90, repeat=True)
    unittest.main(verbosity=2)
