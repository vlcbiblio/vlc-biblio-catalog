/* City selection is independent of interface language and book ownership. */
(() => {
  "use strict";
  const script = document.currentScript;
  const root = new URL("../", script.src);
  const storageKey = `biblio:city:v1:${root.pathname}`;
  const valid = value => ["valencia", "barcelona"].includes(value);
  let current = document.documentElement.dataset.biblioCity === "barcelona" || location.pathname.startsWith(new URL("barcelona/", root).pathname) ? "barcelona" : "valencia";
  const query = new URLSearchParams(location.search);
  // This script runs in <head>, before the browser can paint the static selector.
  let initialLanguage = query.get("lang");
  if (!["ru", "es", "en", "uk"].includes(initialLanguage)) {
    try { initialLanguage = localStorage.getItem("vlc-biblio:language"); } catch { /* Default below. */ }
  }
  const browserLanguage = (navigator.languages?.length ? navigator.languages : [navigator.language])
    .map(value => String(value || "").toLowerCase().split(/[-_]/)[0])
    .find(value => ["ru", "es", "en", "uk"].includes(value)) || "en";
  document.documentElement.dataset.cityLocale = ["ru", "es", "en", "uk"].includes(initialLanguage) ? initialLanguage : browserLanguage;
  const explicit = query.get("city");
  const isHome = location.pathname === root.pathname || location.pathname === new URL("index.html", root).pathname;
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { /* Selection still works without storage. */ }
  function remember(city) {
    try { localStorage.setItem(storageKey, city); } catch { /* Keep explicit city links usable. */ }
  }
  function cityUrl(city) {
    const url = new URL(city === "barcelona" ? "barcelona/" : "?city=valencia", root);
    if (["ru", "es", "en", "uk"].includes(query.get("lang"))) url.searchParams.set("lang", query.get("lang"));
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
    current = document.documentElement.dataset.biblioCity || current;
    const locale = window.BiblioI18n?.locale || document.documentElement.dataset.cityLocale;
    const es = locale === "es";
    const en = locale === "en";
    const text = (ru, spanish, english, ukrainian) => locale === "uk" ? ukrainian : en ? english : es ? spanish : ru;
    const names = { valencia: text("Валенсия", "València", "Valencia", "Валенсія"), barcelona: text("Барселона", "Barcelona", "Barcelona", "Барселона") };
    const bar = document.querySelector("[data-city-selector]") || document.createElement("nav");
    bar.replaceChildren();
    bar.className = "city-bar";
    bar.setAttribute("aria-label", text("Выбор города", "Elegir ciudad", "Choose city", "Вибір міста"));
    const picker = document.createElement("details");
    picker.className = "city-picker";
    picker.open = isHome && !valid(saved) && !valid(explicit) && !query.has("book");
    const summary = document.createElement("summary");
    summary.setAttribute("aria-label", text(`Город: ${names[current]}. Изменить город`, `Ciudad: ${names[current]}. Cambiar ciudad`, `City: ${names[current]}. Change city`, `Місто: ${names[current]}. Змінити місто`));
    const pin = document.createElement("span");
    pin.textContent = "📍";
    pin.setAttribute("aria-hidden", "true");
    const chevron = document.createElement("span");
    chevron.className = "city-chevron";
    chevron.textContent = "▾";
    chevron.setAttribute("aria-hidden", "true");
    summary.append(pin, document.createTextNode(names[current]), chevron);
    const options = document.createElement("div");
    options.className = "city-options";
    picker.append(summary, options);
    bar.append(picker);
    const label = document.createElement("span");
    label.textContent = text("Ваш город", "Tu ciudad", "Your city", "Ваше місто");
    options.append(label);
    for (const city of ["valencia", "barcelona"]) {
      const link = document.createElement("a");
      link.href = cityUrl(city).href;
      link.textContent = names[city];
      link.dataset.city = city;
      if (city === current) link.setAttribute("aria-current", "location");
      link.addEventListener("click", () => remember(city));
      options.append(link);
    }
    const locate = document.createElement("button");
    locate.type = "button";
    locate.textContent = text("Определить мой город", "Detectar mi ciudad", "Detect my city", "Визначити моє місто");
    const status = document.createElement("span");
    status.className = "city-status";
    status.setAttribute("role", "status");
    options.append(locate, status);
    const host = document.querySelector(".brand-tools") || document.querySelector("main") || document.body;
    host.prepend(bar);
    document.addEventListener("click", event => {
      if (!bar.contains(event.target)) picker.open = false;
    });
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        picker.open = false;
        summary.focus();
      }
    });
    const manual = text("Выберите город вручную.", "Elige la ciudad manualmente.", "Choose a city manually.", "Виберіть місто вручну.");
    const detectCity = () => {
      if (locate.disabled) return;
      if (!navigator.geolocation) { status.textContent = manual; return; }
      locate.disabled = true;
      status.replaceChildren(document.createTextNode(text("Определяем местоположение…", "Detectando ubicación…", "Detecting your location…", "Визначаємо місцеперебування…")));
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
        suggestion.textContent = text(`Рядом ${names[city]} — открыть каталог →`, `Cerca de ${names[city]} — abrir catálogo →`, `Near ${names[city]} — open catalogue →`, `Поруч ${names[city]} — відкрити каталог →`);
        suggestion.addEventListener("click", () => remember(city));
        status.replaceChildren(suggestion);
      }, () => {
        locate.disabled = false;
        status.textContent = text("Местоположение недоступно. ", "Ubicación no disponible. ", "Location is unavailable. ", "Місцеперебування недоступне. ") + manual;
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
    };
    locate.addEventListener("click", detectCity);
    // Ask only on the common first-entry URL. Direct links and saved choices win.
    // A failed or unconfirmed attempt must not silently save the default city.
    if (isHome && !query.has("book") && !valid(saved) && !valid(explicit)) {
      let attempted = false;
      try {
        attempted = sessionStorage.getItem(storageKey + ":location-attempted") === "1";
        sessionStorage.setItem(storageKey + ":location-attempted", "1");
      } catch { /* Detection still works when storage is unavailable. */ }
      if (!attempted) detectCity();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
