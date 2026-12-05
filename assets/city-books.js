/* Presentation copies only: keep the registry's original collection assignment. */
(() => {
  "use strict";
  const books = (Array.isArray(window.BIBLIO_BOOKS) ? window.BIBLIO_BOOKS : []).map(book => {
    const pilar = book.section === "library" && (
      String(book.catalogStatus || "").trim().toLowerCase() === "pilar faus" ||
      String(book.libraryKey || "").trim().toLowerCase() === "library:pilar faus"
    );
    // The retired destination is not an individual private owner's identity.
    return pilar ? { ...book, section: "exchange", libraryKey: "" } : book;
  });
  window.BIBLIO_BOOKS = books;
  const root = document.documentElement;
  const requested = document.body.dataset.bookId || new URLSearchParams(location.search).get("id") || new URLSearchParams(location.search).get("book");
  const book = books.find(item => String(item.id) === requested || String(item.requestId) === requested);
  const isBook = !!document.querySelector("#content");
  if (isBook && book) root.dataset.biblioCity = book.city || "valencia";
  const city = root.dataset.biblioCity || "valencia";
  if (!isBook) window.BIBLIO_BOOKS = books.filter(item => (item.city || "valencia") === city);
})();
