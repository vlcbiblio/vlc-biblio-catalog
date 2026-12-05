"""City routing and catalog separation in a real browser, without external services."""
import threading
import re
import json
import unittest
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright, expect
from test_catalog_navigation import CatalogHandler


class CityTests(unittest.TestCase):
    def test_pilar_books_display_as_private_without_losing_assignment(self):
        books = [
            {"id": "test-24", "requestId": "25", "title": "Legacy available", "author": "Same author", "section": "library",
             "catalogStatus": "Pilar Faus", "libraryKey": "library:pilar faus", "availability": "available"},
            {"id": "test-25", "requestId": "26", "title": "Legacy transferred", "author": "Same author", "section": "library",
             "catalogStatus": "Pilar Faus", "libraryKey": "library:pilar faus", "availability": "transferred"},
        ]
        self.page.route("**/data/books.js*", lambda route: route.fulfill(
            content_type="application/javascript", body="window.BIBLIO_BOOKS = " + json.dumps(books) + ";"))
        self.page.goto(self.base + "/?city=valencia&lang=en")
        expect(self.page.locator("#grid .badge.exchange")).to_have_count(2)
        self.assertNotIn("Pilar Faus", self.page.locator("#grid").inner_text())
        for language, label, note in (
            ("ru", "Частная библиотека", "Книга в частной коллекции."),
            ("es", "Biblioteca particular", "El libro pertenece a una colección particular."),
            ("en", "Private library", "This book belongs to a private collection."),
            ("uk", "Приватна бібліотека", "Книга в приватній колекції."),
        ):
            self.page.goto(self.base + "/books/test-25.html?lang=" + language)
            expect(self.page.locator("#content .badge")).to_contain_text(label)
            expect(self.page.locator("#content .collection-note")).to_have_text(note)
            self.assertNotIn("Pilar Faus", self.page.locator("#content").inner_text())
            self.assertEqual(self.page.locator('#content > .book a[href*="maps"], #content > .book [data-shelf-toggle="cart"]').count(), 0)
            source = self.page.evaluate("window.BIBLIO_BOOKS.find(book => book.id === 'test-25')")
            self.assertEqual(source["catalogStatus"], "Pilar Faus")
            self.assertEqual(source["availability"], "transferred")
            self.assertEqual(source["libraryKey"], "")
            expect(self.page.locator('[data-related-tab="library"]')).to_be_disabled()
        self.page.goto(self.base + "/book.html?id=test-24&lang=en")
        expect(self.page.locator("#content .badge")).to_contain_text("Private library")
        expect(self.page.locator('#content [data-shelf-toggle="cart"]')).to_be_visible()

    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), partial(CatalogHandler, directory=str(Path(__file__).parent)))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def setUp(self):
        self.context = self.browser.new_context(locale="ru-RU")
        self.context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(self.base) else route.abort())
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [])

    def open_city_picker(self):
        picker = self.page.locator(".city-picker")
        if not picker.evaluate("node => node.open"):
            picker.locator("summary").click()

    def test_ukrainian_browser_detection_and_saved_selection(self):
        self.context.add_init_script("Object.defineProperty(navigator, 'languages', {value: ['uk-UA', 'en-US']})")
        self.page.goto(self.base + "/?city=valencia")
        expect(self.page.locator("html")).to_have_attribute("lang", "uk")
        expect(self.page.locator(".city-picker summary")).to_contain_text("Валенсія")
        expect(self.page.get_by_label("Мова інтерфейсу")).to_have_value("uk")
        self.page.locator("[data-language-select]").select_option("en")
        self.page.goto(self.base + "/?city=valencia")
        expect(self.page.locator("html")).to_have_attribute("lang", "en")
        self.page.locator("[data-language-select]").select_option("uk")
        self.page.goto(self.base + "/?city=valencia")
        expect(self.page.locator("html")).to_have_attribute("lang", "uk")

    def test_ukrainian_book_basket_and_city_navigation_without_storage(self):
        self.context.add_init_script("Object.defineProperty(window, 'localStorage', {get() {throw new Error('blocked')}})")
        self.page.goto(self.base + "/?city=valencia&lang=uk")
        expect(self.page.locator("#catalog-title")).to_have_text("VLC Biblio — приватні бібліотеки Валенсії")
        expect(self.page.locator("#ageFilter option").first).to_have_text("Будь-який вік")
        expect(self.page.locator("#genreFilter option").first).to_have_text("Усі жанри й теми")
        self.page.locator("#search").fill("Shelf volume 024")
        expect(self.page.locator("#grid .book-link")).to_have_count(1)
        self.page.locator("#grid .book-link").click()
        expect(self.page.locator("html")).to_have_attribute("lang", "uk")
        expect(self.page.locator("#content")).to_contain_text("Приватна бібліотека")
        self.page.locator('#content [data-shelf-toggle="cart"][data-shelf-id="test-24"]').click()
        self.page.locator('[data-shelf-toolbar] [data-shelf-open="cart"]').click()
        expect(self.page.locator(".shelf-dialog")).to_contain_text("Запросити книгу")
        expect(self.page.locator(".shelf-dialog")).to_contain_text("Браузер не дозволяє збереження")
        self.page.locator("[data-shelf-close]").click()
        self.page.locator("a.back").click()
        expect(self.page.locator("html")).to_have_attribute("lang", "uk")
        self.select_city("barcelona")
        expect(self.page.locator("h1")).to_contain_text("приватні бібліотеки Барселони")
        expect(self.page.locator("#empty")).to_contain_text("Книг поки немає")
        self.page.goto(self.base + "/valencia/?lang=uk")
        expect(self.page.locator("#catalog-title")).to_contain_text("Валенсії")
        expect(self.page.locator("html")).to_have_attribute("lang", "uk")

    def test_ukrainian_information_pages_and_mobile_layout(self):
        for path, heading in [("events.html", "Зустрічі"), ("events-archive.html", "Архів заходів"),
                              ("privacy.html", "Конфіденційність"), ("legal.html", "Правова інформація"),
                              ("new-year.html", "Добірка книг до Нового року"), ("barcelona/", "приватні бібліотеки Барселони"),
                              ("barcelona/events.html", "Зустрічі"), ("barcelona/new-year.html", "Добірка книг до Нового року")]:
            self.page.goto(self.base + "/" + path + "?lang=uk")
            expect(self.page.locator("html")).to_have_attribute("lang", "uk")
            expect(self.page.locator("h1")).to_contain_text(heading)
            for width in [390, 1280]:
                self.page.set_viewport_size({"width": width, "height": 900})
                self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"), path)
        self.page.goto(self.base + "/?city=valencia&lang=uk")
        for width in [390, 1280]:
            self.page.set_viewport_size({"width": width, "height": 900})
            self.page.screenshot(path=str(Path.home() / f"biblio-uk-{width}.png"), full_page=True)

    def select_city(self, city):
        self.open_city_picker()
        self.page.locator(f'[data-city="{city}"]').click()

    def test_browser_language_and_saved_manual_override(self):
        self.context.add_init_script("Object.defineProperty(navigator, 'languages', {value: ['es-ES', 'en-US']})")
        self.page.goto(self.base + "/?city=valencia")
        expect(self.page.locator("html")).to_have_attribute("lang", "es")
        expect(self.page.locator(".city-picker summary")).to_contain_text("València")
        self.page.locator("[data-language-select]").select_option("ru")
        self.page.goto(self.base + "/")
        expect(self.page.locator("html")).to_have_attribute("lang", "ru")
        self.page.goto(self.base + "/?lang=en")
        expect(self.page.locator("html")).to_have_attribute("lang", "en")

    def test_browser_language_fallback_and_blocked_storage(self):
        self.context.add_init_script("""
            Object.defineProperty(navigator, 'languages', {value: ['fr-FR', 'es-MX']});
            Object.defineProperty(window, 'localStorage', {get() {throw new Error('blocked')}});
        """)
        self.page.goto(self.base + "/?city=valencia")
        expect(self.page.locator("html")).to_have_attribute("lang", "es")

    def test_unsupported_browser_language_uses_english(self):
        self.context.add_init_script("Object.defineProperty(navigator, 'languages', {value: ['fr-FR']})")
        self.page.goto(self.base + "/?city=valencia")
        expect(self.page.locator("html")).to_have_attribute("lang", "en")

    def test_first_visit_detects_then_remembers_confirmed_city(self):
        self.context.grant_permissions(["geolocation"])
        self.context.set_geolocation({"latitude": 41.3874, "longitude": 2.1686})
        self.page.goto(self.base + "/")
        expect(self.page.locator(".city-status a")).to_contain_text("Барселона")
        self.assertEqual(self.page.evaluate("localStorage.getItem('biblio:city:v1:/')"), None)
        self.assertEqual(self.page.url, self.base + "/")
        self.page.locator(".city-status a").click()
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b0$"))
        self.context.set_geolocation({"latitude": 39.4699, "longitude": -0.3763})
        self.page.goto(self.base + "/")
        expect(self.page).to_have_url(self.base + "/barcelona/")
        expect(self.page.locator(".city-status")).to_be_empty()

    def test_failed_first_detection_does_not_save_or_repeat(self):
        self.context.add_init_script("""
            window.locationRequests = 0;
            navigator.geolocation.getCurrentPosition = (success, failure) => {
                window.locationRequests++;
                failure({code: 1});
            };
        """)
        self.page.goto(self.base + "/")
        expect(self.page.locator(".city-status")).to_contain_text("Выберите город вручную")
        self.assertEqual(self.page.evaluate("window.locationRequests"), 1)
        self.assertIsNone(self.page.evaluate("localStorage.getItem('biblio:city:v1:/')"))
        self.page.reload()
        self.assertEqual(self.page.evaluate("window.locationRequests"), 0)
        self.select_city("valencia")
        self.page.goto(self.base + "/")
        self.assertEqual(self.page.evaluate("localStorage.getItem('biblio:city:v1:/')"), "valencia")
        self.assertEqual(self.page.evaluate("window.locationRequests"), 0)

    def test_explicit_city_does_not_request_location(self):
        self.context.add_init_script("navigator.geolocation.getCurrentPosition = () => { throw new Error('Unexpected geolocation'); }")
        self.page.goto(self.base + "/?city=valencia")
        self.page.goto(self.base + "/barcelona/")
        self.page.goto(self.base + "/")
        expect(self.page).to_have_url(self.base + "/barcelona/")

    def test_select_remember_and_explicit_valencia(self):
        self.page.goto(self.base + "/")
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b96$"))
        self.select_city("barcelona")
        expect(self.page.locator("h1")).to_contain_text("частные библиотеки Барселоны")
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b0$"))
        self.page.goto(self.base + "/")
        expect(self.page).to_have_url(self.base + "/barcelona/")
        self.page.goto(self.base + "/valencia/")
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b96$"))
        expect(self.page.locator('[data-city="valencia"]')).to_have_attribute("aria-current", "location")
        self.page.goto(self.base + "/")
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b96$"))

    def test_compact_picker_remembers_and_closes(self):
        self.page.goto(self.base + "/")
        expect(self.page.locator(".city-picker")).to_have_attribute("open", "")
        self.select_city("barcelona")
        picker = self.page.locator(".city-picker")
        self.assertFalse(picker.evaluate("node => node.open"))
        expect(self.page.locator(".brand-tools .city-picker summary")).to_contain_text("Барселона")
        self.page.goto(self.base + "/")
        expect(self.page).to_have_url(self.base + "/barcelona/")
        self.assertFalse(picker.evaluate("node => node.open"))
        for width in [390, 1280]:
            self.page.set_viewport_size({"width": width, "height": 900})
            self.open_city_picker()
            expect(self.page.locator('[data-city="valencia"]')).to_be_visible()
            panel = self.page.locator(".city-options").bounding_box()
            self.assertGreaterEqual(panel["x"], 0)
            self.assertLessEqual(panel["x"] + panel["width"], width)
            self.page.keyboard.press("Escape")
            self.assertFalse(picker.evaluate("node => node.open"))
            self.open_city_picker()
            self.page.locator("h1").click()
            self.assertFalse(picker.evaluate("node => node.open"))
        self.page.reload()
        self.assertFalse(picker.evaluate("node => node.open"))

    def test_barcelona_does_not_load_valencia_data_or_lists(self):
        requested = []
        self.page.on("request", lambda request: requested.append(request.url))
        self.page.goto(self.base + "/?city=valencia")
        self.page.evaluate("localStorage.setItem('vlc-biblio:shelf:v1:/:cart', JSON.stringify(['test-24']))")
        requested.clear()
        self.page.goto(self.base + "/barcelona/")
        self.assertTrue(any("/data/books.js" in url for url in requested))
        self.assertEqual(self.page.evaluate("window.BIBLIO_BOOKS"), [])
        expect(self.page.locator('[data-shelf-count="cart"]')).to_have_text("0")
        self.assertEqual(self.page.locator('a[href*="start=book_"]').count(), 0)
        self.select_city("valencia")
        expect(self.page.locator('[data-shelf-count="cart"]')).to_have_text("1")

    def test_mixed_registry_shows_only_current_city_and_book_page_remembers_city(self):
        books = [
            {"id": "test-24", "requestId": "25", "title": "Valencia only", "section": "exchange", "availability": "available"},
            {"id": "test-25", "requestId": "26", "title": "Barcelona only", "section": "exchange", "availability": "available", "city": "barcelona"},
        ]
        self.page.route("**/data/books.js*", lambda route: route.fulfill(
            content_type="application/javascript", body="window.BIBLIO_BOOKS = " + json.dumps(books) + ";"))
        self.page.goto(self.base + "/?city=valencia")
        self.assertEqual(self.page.evaluate("window.BIBLIO_BOOKS.map(book => book.id)"), ["test-24"])
        self.select_city("barcelona")
        self.assertEqual(self.page.evaluate("window.BIBLIO_BOOKS.map(book => book.id)"), ["test-25"])
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b1$"))
        self.page.goto(self.base + "/book.html?id=test-25")
        expect(self.page.locator(".city-picker summary")).to_contain_text("Барселона")
        self.assertEqual(self.page.evaluate("document.documentElement.dataset.biblioCity"), "barcelona")

    def test_explicit_query_and_book_links(self):
        self.page.goto(self.base + "/?city=barcelona")
        expect(self.page).to_have_url(self.base + "/barcelona/")
        self.page.goto(self.base + "/book.html?book=test-24")
        expect(self.page).to_have_url(self.base + "/book.html?book=test-24")
        expect(self.page.locator('.city-picker summary')).to_contain_text("Валенсия")
        self.page.goto(self.base + "/")
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b96$"))

    def test_spanish_and_mobile_layout(self):
        self.page.goto(self.base + "/barcelona/")
        self.page.locator("[data-language-select]").select_option("es")
        expect(self.page.locator("h1")).to_contain_text("bibliotecas particulares de Barcelona")
        expect(self.page.locator(".city-picker summary")).to_contain_text("Barcelona")
        for width in [390, 1280]:
            self.page.set_viewport_size({"width": width, "height": 900})
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            self.page.screenshot(path=str(Path.home() / f"biblio-barcelona-{width}.png"), full_page=True)

    def test_storage_unavailable(self):
        self.context.add_init_script("Object.defineProperty(window, 'localStorage', {get() {throw new Error('blocked')}})")
        self.page.goto(self.base + "/barcelona/")
        self.select_city("valencia")
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b96$"))
        self.select_city("barcelona")
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b0$"))

    def test_valencia_mobile_layout(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.goto(self.base + "/")
        expect(self.page.locator('.city-picker summary')).to_contain_text("Валенсия")
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.page.screenshot(path=str(Path.home() / "biblio-valencia-390.png"), full_page=True)

    def test_valencia_search_book_and_return(self):
        for width in [390, 1280]:
            self.page.set_viewport_size({"width": width, "height": 900})
            self.page.goto(self.base + "/?city=valencia")
            self.page.locator("#search").fill("Shelf volume 024")
            expect(self.page.locator("#grid .book")).to_have_count(1)
            self.page.locator("#grid .book-link").click()
            expect(self.page.locator("#content h1")).to_have_text("Shelf volume 024")
            self.page.go_back()
            expect(self.page.locator("#search")).to_have_value("Shelf volume 024")
            expect(self.page.locator("#grid .book")).to_have_count(1)

    def test_geolocation_suggestion_requires_click(self):
        self.context.grant_permissions(["geolocation"])
        self.context.set_geolocation({"latitude": 41.3874, "longitude": 2.1686})
        self.page.goto(self.base + "/?city=valencia")
        self.open_city_picker()
        self.page.get_by_role("button", name="Определить мой город").click()
        suggestion = self.page.locator(".city-status a")
        expect(suggestion).to_contain_text("Барселона")
        self.assertIn("city=valencia", self.page.url)
        suggestion.click()
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b0$"))

    def test_geolocation_denied_and_outside_supported_cities(self):
        self.page.goto(self.base + "/")
        self.page.evaluate("() => { navigator.geolocation.getCurrentPosition = (success, failure) => failure({code: 1}); }")
        self.open_city_picker()
        self.page.get_by_role("button", name="Определить мой город").click()
        expect(self.page.locator(".city-status")).to_contain_text("Выберите город вручную")
        self.page.evaluate("() => { navigator.geolocation.getCurrentPosition = success => success({coords:{latitude:48.8566,longitude:2.3522}}); }")
        self.page.get_by_role("button", name="Определить мой город").click()
        expect(self.page.locator(".city-status")).to_have_text("Выберите город вручную.")

    def test_english_catalog_and_book_navigation_without_storage(self):
        self.context.add_init_script("Object.defineProperty(window, 'localStorage', {get() {throw new Error('blocked')}})")
        self.page.goto(self.base + "/?city=valencia&lang=en")
        expect(self.page.locator("html")).to_have_attribute("lang", "en")
        expect(self.page.locator("#catalog-title")).to_have_text("VLC Biblio — private book collections in Valencia")
        expect(self.page.locator("#ageFilter option").first).to_have_text("Any age")
        expect(self.page.locator("#genreFilter option").first).to_have_text("All genres and subjects")
        for width in [390, 1280]:
            self.page.set_viewport_size({"width": width, "height": 900})
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            self.page.screenshot(path=str(Path.home() / f"biblio-valencia-en-{width}.png"))
        self.page.locator("#search").fill("Shelf volume 024")
        expect(self.page.locator("#grid .book-link")).to_have_count(1)
        self.page.locator("#grid .book-link").click()
        expect(self.page.locator("html")).to_have_attribute("lang", "en")
        expect(self.page.locator("#content h1")).to_have_text("Shelf volume 024")
        expect(self.page.locator("#content")).to_contain_text("Private library")
        self.page.locator('#content [data-shelf-toggle="cart"][data-shelf-id="test-24"]').click()
        self.page.locator('[data-shelf-toolbar] [data-shelf-open="cart"]').click()
        expect(self.page.locator(".shelf-dialog")).to_contain_text("Request book")
        expect(self.page.locator(".shelf-dialog")).to_contain_text("Your browser does not allow saving")
        self.page.locator("[data-shelf-close]").click()
        self.page.locator("a.back").click()
        expect(self.page.locator("html")).to_have_attribute("lang", "en")
        self.page.locator("[data-language-select]").select_option("es")
        expect(self.page.locator("html")).to_have_attribute("lang", "es")
        self.page.locator("[data-language-select]").select_option("ru")
        expect(self.page.locator("html")).to_have_attribute("lang", "ru")

    def test_english_city_switch_and_geolocation(self):
        self.context.grant_permissions(["geolocation"])
        self.context.set_geolocation({"latitude": 41.3874, "longitude": 2.1686})
        self.page.goto(self.base + "/?city=valencia&lang=en")
        self.open_city_picker()
        self.page.get_by_role("button", name="Detect my city").click()
        expect(self.page.locator(".city-status a")).to_contain_text("Near Barcelona")
        self.page.locator(".city-status a").click()
        expect(self.page.locator("h1")).to_contain_text("private book collections in Barcelona")
        expect(self.page.locator("#catalogProgress")).to_contain_text(re.compile(r"\b0$"))
        self.page.goto(self.base + "/")
        expect(self.page.locator("h1")).to_contain_text("private book collections in Barcelona")
        self.page.goto(self.base + "/valencia/?lang=en")
        expect(self.page.locator("#catalog-title")).to_contain_text("private book collections in Valencia")

    def test_english_information_pages_and_mobile_layout(self):
        import re
        for path, heading in [("events.html", "Events"), ("events-archive.html", "Past events"),
                              ("privacy.html", "Privacy"), ("legal.html", "Legal notice"),
                              ("new-year.html", "New Year book selection"), ("barcelona/", "private book collections in Barcelona")]:
            self.page.goto(self.base + "/" + path + "?lang=en")
            expect(self.page.locator("h1")).to_contain_text(heading)
            for value in self.page.locator("[data-i18n], [data-i18n-html], [data-city-copy]").all_text_contents():
                self.assertIsNone(re.search(r"[А-Яа-яЁё]", value), (path, value))
            for width in [390, 1280]:
                self.page.set_viewport_size({"width": width, "height": 900})
                self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"), path)
            if path == "barcelona/":
                self.page.set_viewport_size({"width": 390, "height": 844})
                self.page.screenshot(path=str(Path.home() / "biblio-barcelona-en-390.png"), full_page=True)

    def test_barcelona_uses_the_same_layout_and_styles(self):
        for width in [390, 1280]:
            self.page.set_viewport_size({"width": width, "height": 900})
            self.page.goto(self.base + "/?city=valencia&lang=ru")
            styles = self.page.locator("head style").all_text_contents()
            sections = self.page.locator("main > section:not(#add-book)").evaluate_all("nodes => nodes.map(node => node.className)")
            self.page.goto(self.base + "/barcelona/?lang=ru")
            self.assertEqual(self.page.locator("head style").all_text_contents(), styles)
            self.assertEqual(self.page.locator("main > section:not(#add-book)").evaluate_all("nodes => nodes.map(node => node.className)"), sections)
            expect(self.page.locator(".brand-plaque")).to_be_visible()
            expect(self.page.locator(".site-menu")).to_be_visible()
            expect(self.page.locator("#grid .book")).to_have_count(0)
            expect(self.page.locator("#latestGrid .latest-card")).to_have_count(0)
            expect(self.page.locator("#latestGrid .empty")).to_be_visible()
            expect(self.page.locator("#empty")).to_contain_text("пока нет книг")
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            self.page.screenshot(path=str(Path.home() / f"biblio-shared-barcelona-{width}.png"), full_page=True)
        self.page.goto(self.base + "/barcelona/events-archive.html?lang=en")
        expect(self.page.locator(".event-card")).to_have_count(0)
        expect(self.page.locator("main")).to_contain_text("No events have been published yet")
        self.page.goto(self.base + "/barcelona/new-year.html?lang=en")
        expect(self.page.locator("#grid .book")).to_have_count(0)
        self.assertEqual(self.page.evaluate("window.BIBLIO_BOOKS"), [])

    def test_city_labels_are_correct_before_localization_and_after_reload(self):
        def capture(route):
            prefix = "window.selectorBeforeI18n = document.querySelector('[data-city-selector]').innerText;\n"
            source = (Path(__file__).parent / "assets/i18n.js").read_text(encoding="utf-8")
            route.fulfill(content_type="application/javascript", body=prefix + source)
        self.context.route("**/assets/i18n.js*", capture)
        for locale, label in [("ru", "Барселона"), ("es", "Barcelona"), ("en", "Barcelona")]:
            self.page.goto(self.base + "/barcelona/?lang=" + locale)
            before = self.page.evaluate("window.selectorBeforeI18n")
            self.assertIn(label, before)
            self.assertNotIn("??", before)
            expect(self.page.locator(".city-picker summary")).to_contain_text(label)
            self.page.reload()
            self.assertIn(label, self.page.evaluate("window.selectorBeforeI18n"))
        self.page.goto(self.base + "/?city=valencia")
        self.assertIn("Valencia", self.page.evaluate("window.selectorBeforeI18n"))

    def test_city_labels_and_empty_catalog_without_javascript(self):
        context = self.browser.new_context(java_script_enabled=False)
        try:
            page = context.new_page()
            page.goto(self.base + "/barcelona/")
            expect(page.locator('[data-city="barcelona"]')).to_have_attribute("aria-current", "location")
            self.assertIn("Барселона", page.locator(".city-bar").inner_text())
            page.locator(".city-picker summary").click()
            expect(page.locator('[data-city="valencia"]')).to_be_visible()
            self.assertNotIn("??", page.locator(".city-bar").inner_text())
            expect(page.locator(".social-panel a")).to_have_count(5)
            expect(page.locator("#latestGrid")).to_contain_text("пока нет книг")
            expect(page.locator("#latestGrid .empty")).to_be_visible()
        finally:
            context.close()


if __name__ == "__main__":
    unittest.main()
