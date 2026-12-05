/* One public registry, filtered before catalog and shelf code runs. */
(() => {
  "use strict";
  const books = Array.isArray(window.BIBLIO_BOOKS) ? window.BIBLIO_BOOKS : [];
  const root = document.documentElement;
  const requested = document.body.dataset.bookId || new URLSearchParams(location.search).get("id") || new URLSearchParams(location.search).get("book");
  const book = books.find(item => String(item.id) === requested || String(item.requestId) === requested);
  const isBook = !!document.querySelector("#content");
  if (isBook && book) root.dataset.biblioCity = book.city || "valencia";
  const city = root.dataset.biblioCity || "valencia";
  if (!isBook) window.BIBLIO_BOOKS = books.filter(item => (item.city || "valencia") === city);
})();
