# VLC Biblio Catalog

Static catalog prototype for VLC Biblio.

## Interface languages

Choose RU, ES, EN or UK in the language selector. The choice is saved in this browser;
on first visit the first supported browser/system language is used (RU/ES/EN/UK,
English fallback). An explicit URL language overrides the saved preference.
`?lang=en` opens an explicit English version; `?lang=uk` opens Ukrainian and also works without local storage.
City switching and internal navigation preserve the language independently of city.
English and Ukrainian cover navigation, book actions, basket/favourites, categories, events,
privacy and legal information. Book titles, authors and descriptions retain their
original data. Translation keys are in `assets/i18n.js`; category labels are in
`assets/local-categories.js`. No external translation service is used.

Checks: `python -X utf8 -m unittest test_cities test_english_dictionary test_generate_catalog_site -v`.

## Cities

- Valencia keeps the existing catalog and all existing book URLs. `/valencia/`
  opens it explicitly, even after Barcelona was selected.
- `/barcelona/` and its event, archive, selection and information pages are generated
  from the same root HTML templates by `generate_catalog_site.py`. Styles, layout
  and catalogue controls are shared. Its empty payload is `data/cities/barcelona.js`;
  local RU/ES/EN/UK text is in `data/cities/barcelona-content.json` (the corresponding
  JS file is generated). Unknown contacts and order routes stay unavailable.
  Add reviewed local books and explicit local ordering routes before publication.
- City labels are present as ASCII HTML entities in the initial document. The head
  script selects their language before paint; CSS keeps other languages hidden.
  Labels stay readable when JavaScript is delayed or disabled. Rebuild after edits
  to the templates so the generated city and book pages stay in sync.
- The city selector remembers the choice in this browser. The common home URL
  follows that preference; direct Valencia book/event links remain direct links.
  `?city=valencia` and `?city=barcelona` explicitly select a city on the home URL.
- On first entry at the common home URL without a saved or explicit city,
  geolocation requests browser permission and suggests the nearest supported city
  within 80 km. The reader confirms by following the suggestion or chooses manually.
  The default city is not saved until selected. Failed/unconfirmed automatic
  detection is not repeated in the same tab session; the detection button can retry.
  Coordinates are neither stored nor sent to an external geolocation service.
- City selection and RU/ES/EN/UK language selection are independent. Barcelona's lists
  use a separate path-scoped shelf key; existing Valencia lists are preserved.
- Browser checks: `python -X utf8 -m unittest test_cities -v`.

## Reader age and genre categories

The existing search and fund selector combine with compact reader-age and genre
filters. Broad ages include overlapping precise recommendations: 11–14 includes
12–14, and 15–17 includes 16–17; detail pages retain the exact age. Adult and
pending recommendations stay separate. Reader recommendations are distinct from
edition age ratings. RU/ES labels and sources appear on the catalog and book pages.

Reviewed category decisions are stored independently in `data/book-categories.json`.
`data/book-categories.js` and `assets/category-overlay.js` apply category fields by ID
without changing ownership, availability, covers or Telegram order routes. Static
`books/*.html` pages receive the same categories during generation. Future exports
preserve the reviewed JSON; new or bibliographically changed records are explicitly
pending until a manual review updates them. See `BOOK_CATEGORY_POLICY.md`.

To import a complete reviewed snapshot and regenerate from public data only:

```powershell
python scripts/import_book_categories.py --source PATH_TO_REVIEWED_JSON
python -X utf8 generate_catalog_site.py
```

The importer verifies the public snapshot hash and exact current IDs. It does not
read the private CSV. Do not use the private export command merely to rebuild pages.

Non-browser regression checks for categories, export and static generation:

```powershell
node --test tests/categories.test.mjs
python -X utf8 -m unittest test_book_categories test_generate_catalog_site test_export_catalog -q
```

## Basket and favorites

Both the catalog and book pages have persistent browser-local **Корзина** and
**Избранное** lists. Available private books can be added to the basket; any book
can be saved as a favorite. The same lists are available after page navigation,
reload, and reopening the site in this browser. Tabs on the same site share the
lists. Another browser, browser profile, or device has separate lists; clearing
site storage removes them. They are not linked to a Telegram account.

Favorite buttons use a heart on each cover: outline when unsaved, red and filled
when saved. Click again to remove the book. The heart in the top navigation opens
the favorites list. Buttons also work with a keyboard and have accessible labels.

Open the basket to review and remove books before using **Запросить выбранные: N
через Телеграм** (or **Запросить книгу через Телеграм** for one book).
Books are grouped by the existing public `libraryKey`; unknown owners are kept
separate. Each link opens the bot's existing draft and confirmation flow. Books
are not reserved by adding them to the basket or favorites. The bot checks
current availability, ownership, and duplicate requests before submission.

Orders respect the bot's limit of 30 books and Telegram's
[64-character `start` parameter limit](https://core.telegram.org/bots/features#deep-linking).
Larger groups get separate links labeled with the corresponding
book ranges. Unavailable or removed books stay visible in the basket, but are not
included in checkout. Reserved books retain their waitlist link. The basket stays
intact after opening Telegram because the static site cannot know whether the
reader confirmed the request; readers remove ordered books themselves.

When opened from the bot's **Каталог книг** button, the catalog uses the official
[Telegram Mini App SDK](https://core.telegram.org/bots/webapps#initializing-mini-apps).
`assets/telegram-links.js` handles Telegram links, including basket checkout and
waitlists, with `WebApp.openTelegramLink()` and then closes the Mini App to reveal
the chat. Keyboard-button launches work even when `initData` is empty. Normal
browsers retain their regular links, as do clients with an unavailable bridge.
Checkout still opens the existing bot draft; it does not submit an order or clear
the basket. No bot restart is needed.

`assets/shelf.js` and `assets/shelf.css` provide the shared behavior and UI.
Only public book IDs are saved in `localStorage`, under path-scoped
`vlc-biblio:shelf:v1:` keys. If storage is blocked, the current page remains usable
and displays a notice that the lists cannot be persisted.

Browser checks use synthetic books and block external requests:

```powershell
python -X utf8 -m unittest test_shelf test_catalog_navigation test_cover_loading -v
```

Publish `shelf.js`, `shelf.css`, and `telegram-links.js` together with `index.html`, `book.html`,
`privacy.html`, `books/`, `sitemap.xml`, and `robots.txt` to make these features available on GitHub Pages. No bot restart
is needed for this site change.

## GitHub Pages

1. Open repository settings.
2. Go to Pages.
3. Choose `Deploy from a branch`.
4. Select branch `main` and folder `/root`.
5. Save.

The public page will be available at:

```text
https://vlcbiblio.github.io/vlc-biblio-catalog/
```

## Data export

Generate the public catalog payload from the Telegram processing table:

```powershell
python export_catalog.py
```

Rows with book data are exported after Telegram delivery or with an explicit
`catalog_visibility=public` selection for a catalog batch. Private Telegram fields
such as `chat_id`, `user_id`, `username`, source photos,
OCR paths, and internal notes are not written to `data/books.js`.

The export retains the `audience` value for data compatibility, but the public
catalog does not display it or offer an audience filter.
Existing books have reviewed request-ID overrides in `export_catalog.py`; a future
source column named `audience`, `literature_audience`, or `age_group` takes
precedence, while new rows without one are classified from age wording and book
metadata. Keep the reviewed sets disjoint when correcting a classification.

## Publication state

Catalog-only batches use `catalog_batch_id` and `catalog_added_at` in the local
table. Their `telegram_delivery_mode=manual_batch` excludes them from automatic
admin handoff, user delivery and channel publication. Telegram receipt fields stay
empty. The private batch manifest records source reviews, backups and the verified
GitHub Pages deployment. Normal exports retain these explicitly selected books.

Readers can request these books through the bot. If the archive owner has no
linked Telegram ID, requests stay with the administrator until that account is
linked; the bot does not attempt to send to an unknown owner.

Catalog visibility and Telegram delivery are different facts. A book exported
because of `user_published_at` is not necessarily published to the channel. Do not
use the total catalog size as the channel's library count or as a delivery receipt.

The bot publishes one channel announcement per approved queue snapshot. For more
than 10 books it shows five books in comments and links to this catalog. That
shortened preview must wait until all batch books are verified on the public site,
with the expected identities, metadata and covers.

A generated `data/books.js`, a local Git commit, a successful push and a live
GitHub Pages update are separate steps. A push denied with HTTP 403 leaves local
commits unpublished; report the failure and resolve authorized access rather than
claiming that the public catalog was updated. Never force-push or switch accounts
as an automatic workaround.

Processing evidence, cover checks and duplicate decisions are documented in the
sibling Telegram repository: `../1.Telegram/_bot/PROCESSING_QUALITY.md` and
`../1.Telegram/_bot/REVIEW_WORKFLOW.md`. Keep runtime submissions and private review
reports out of this public catalog repository.

While Pilar Faus transfers are suspended, its books use the normal private
collection destination and lending states in the database and public registry.
They can be requested, reserved and returned through the existing bot workflow.
Original intake values are retained in `original_destination`,
`original_catalog_status` and `original_availability_status` in the database;
the public export includes `originalDestination` and `originalCatalogStatus`.
Owners and book IDs remain unchanged. Active loans take precedence over making
a book available. The presentation fallback for legacy snapshots remains in
`assets/city-books.js` and `presentation_book` in `generate_catalog_site.py`.

## Cover handling

The catalog uses local WebP copies of the existing public cover images, with variants
up to 360 and 720 pixels wide. The browser selects a size for the screen; the main
book cover loads with high priority, and related covers load near the viewport.
Content hashes in image filenames let browsers reuse unchanged covers between pages.

Prepare copies after adding or correcting public covers:

```powershell
python -m pip install Pillow
python optimize_covers.py
```

This processes only the existing `data/books.js`, preserving book data and original
cover URLs. It writes `assets/covers/optimized/`, `assets/covers/manifest.json` and
the responsive image references in `data/books.js`; publish these assets along with
the updated HTML/data files. `--refresh` downloads existing URLs again when their
image content has changed. Downloads have size/time limits, and failed downloads
retain the original source fallback. Originals are cached in the local temp directory.

Normal exports reuse the manifest without downloading images or requiring Pillow.
A corrected source URL cannot pick up a previously cached cover. New covers without
prepared variants use their original URL until the next optimization. Unavailable
images are replaced by a text placeholder instead of a broken image.

## Book pages

Each book opens as a standalone detail page with a shareable URL:

```text
https://vlcbiblio.github.io/vlc-biblio-catalog/books/b-14eee954a1db.html
```

`python export_catalog.py` now regenerates these crawlable pages together with
`sitemap.xml` and `robots.txt`. To rebuild them from the existing public
`data/books.js` without reading the private processing table, run:

```powershell
python -X utf8 generate_catalog_site.py
```

Every generated page contains its title, author, description and order link in
the initial HTML, plus canonical, Open Graph, Twitter and `Book` JSON-LD metadata.
The old `book.html?id=...` form remains compatible, but points crawlers to the
generated canonical URL.

Browser Back and Forward follow the visited book pages in order. The explicit
`← Назад к каталогу` link opens the catalog with the search, section and scroll
position last saved in that tab. History entries keep their own catalog state;
refreshing the catalog also restores its position. A visible book acts as a scroll
anchor if the layout or catalog contents change. A direct book link in a fresh tab
returns to the top of the unfiltered catalog.

Navigation checks use a local HTTP server and synthetic books:

```powershell
python -m pip install playwright
python -m playwright install chromium
python -X utf8 -m unittest test_catalog_navigation -v
```
