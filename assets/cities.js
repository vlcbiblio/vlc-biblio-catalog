/* City selection is independent of interface language and book ownership. */
(() => {
  "use strict";
  const script = document.currentScript;
  const root = new URL("../", script.src);
  const storageKey = `biblio:city:v1:${root.pathname}`;
  const valid = value => ["valencia", "barcelona"].includes(value);
  const current = location.pathname.startsWith(new URL("barcelona/", root).pathname) ? "barcelona" : "valencia";
  const query = new URLSearchParams(location.search);
  // This script runs in <head>, before the browser can paint the static selector.
  let initialLanguage = query.get("lang");
  if (!["ru", "es", "en"].includes(initialLanguage)) {
    try { initialLanguage = localStorage.getItem("vlc-biblio:language"); } catch { /* Default below. */ }
  }
  document.documentElement.dataset.cityLocale = ["ru", "es", "en"].includes(initialLanguage) ? initialLanguage : "ru";
  const explicit = query.get("city");
  const isHome = location.pathname === root.pathname || location.pathname === new URL("index.html", root).pathname;
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { /* Selection still works without storage. */ }
  function remember(city) {
    try { localStorage.setItem(storageKey, city); } catch { /* Keep explicit city links usable. */ }
  }
  function cityUrl(city) {
    const url = new URL(city === "barcelona" ? "barcelona/" : "?city=valencia", root);
    if (["ru", "es", "en"].includes(query.get("lang"))) url.searchParams.set("lang", query.get("lang"));
    return url;
  }
  if (isHome && !query.has("book")) {
    const target = valid(explicit) ? explicit : saved;
    if (valid(explicit)) remember(explicit);
    if (target === "barcelona") {
      location.replace(cityUrl(target).href);
      return;
    }
  }
  // A direct book/event link also establishes its city for the return to catalog.
  if (current === "barcelona" || !isHome || query.has("book")) remember(current);

  function init() {
    const locale = window.BiblioI18n?.locale || document.documentElement.dataset.cityLocale;
    const es = locale === "es";
    const en = locale === "en";
    const text = (ru, spanish, english) => en ? english : es ? spanish : ru;
    const names = { valencia: text("Валенсия", "València", "Valencia"), barcelona: text("Барселона", "Barcelona", "Barcelona") };
    const bar = document.querySelector("[data-city-selector]") || document.createElement("nav");
    bar.replaceChildren();
    bar.className = "city-bar";
    bar.setAttribute("aria-label", text("Выбор города", "Elegir ciudad", "Choose city"));
    const label = document.createElement("span");
    label.textContent = text("Ваш город", "Tu ciudad", "Your city");
    bar.append(label);
    for (const city of ["valencia", "barcelona"]) {
      const link = document.createElement("a");
      link.href = cityUrl(city).href;
      link.textContent = names[city];
      link.dataset.city = city;
      if (city === current) link.setAttribute("aria-current", "location");
      link.addEventListener("click", () => remember(city));
      bar.append(link);
    }
    const locate = document.createElement("button");
    locate.type = "button";
    locate.textContent = text("Определить мой город", "Detectar mi ciudad", "Detect my city");
    const status = document.createElement("span");
    status.className = "city-status";
    status.setAttribute("role", "status");
    bar.append(locate, status);
    const host = document.querySelector("main") || document.body;
    host.prepend(bar);
    const manual = text("Выберите город вручную.", "Elige la ciudad manualmente.", "Choose a city manually.");
    locate.addEventListener("click", () => {
      if (!navigator.geolocation) { status.textContent = manual; return; }
      locate.disabled = true;
      status.replaceChildren(document.createTextNode(text("Определяем местоположение…", "Detectando ubicación…", "Detecting your location…")));
      navigator.geolocation.getCurrentPosition(position => {
        locate.disabled = false;
        const { latitude, longitude } = position.coords;
        const distance = (lat, lon) => {
          const radians = value => value * Math.PI / 180;
          const a = Math.sin(radians(lat - latitude) / 2) ** 2 + Math.cos(radians(latitude)) * Math.cos(radians(lat)) * Math.sin(radians(lon - longitude) / 2) ** 2;
          return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        };
        const candidates = [["valencia", distance(39.4699, -0.3763)], ["barcelona", distance(41.3874, 2.1686)]].sort((a, b) => a[1] - b[1]);
        const [city, km] = candidates[0];
        if (km > 80) { status.textContent = manual; return; }
        const suggestion = document.createElement("a");
        suggestion.href = cityUrl(city).href;
        suggestion.textContent = text(`Рядом ${names[city]} — открыть каталог →`, `Cerca de ${names[city]} — abrir catálogo →`, `Near ${names[city]} — open catalogue →`);
        suggestion.addEventListener("click", () => remember(city));
        status.replaceChildren(suggestion);
      }, () => {
        locate.disabled = false;
        status.textContent = text("Местоположение недоступно. ", "Ubicación no disponible. ", "Location is unavailable. ") + manual;
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
