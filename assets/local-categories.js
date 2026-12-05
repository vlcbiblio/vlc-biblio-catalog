/* Compact category additions. The existing Telegram and shelf services are unchanged. */
(() => {
  'use strict';
  const logic = window.BiblioCategoryLogic;
  const language = () => window.BiblioI18n?.locale || 'ru';
  const labelsUk = {
    "Подтверждено внешним источником": "Підтверджено зовнішнім джерелом",
    "Рекомендация библиотеки": "Рекомендація бібліотеки",
    "Редакционная категория": "Редакційна категорія",
    "Предварительная редакционная рекомендация": "Попередня редакційна рекомендація",
    "Прежняя метка, без подтверждения": "Попередня позначка, без підтвердження",
    "Нет подтверждённых данных": "Немає підтверджених даних",
    "Источники расходятся": "Джерела суперечать одне одному",
    "На проверке": "На перевірці",
    "Редакционная рекомендация": "Редакційна рекомендація",
    "Возраст: нет данных": "Вік: немає даних",
    "Жанр: нет данных": "Жанр: немає даних",
    "Возраст читателя": "Вік читача",
    "Нет данных": "Немає даних",
    "Возраст и жанр": "Вік і жанр",
    "Жанр и тема": "Жанр і тема",
    "Сбросить": "Скинути",
    "Любой возраст": "Будь-який вік",
    "Все жанры и темы": "Усі жанри й теми"
  };
  const text = (ru, es, en) => language() === 'uk' ? labelsUk[ru] : language() === 'en' ? en : language() === 'es' ? es : ru;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const genresEs = {
    'Сказки и фольклор': 'Cuentos y folclore', 'Фэнтези': 'Fantasía', 'Научная фантастика': 'Ciencia ficción',
    'Детектив': 'Novela policíaca', 'Триллер': 'Thriller', 'Ужасы и мистика': 'Terror y misterio', 'Приключения': 'Aventuras',
    'Любовная проза': 'Narrativa romántica', 'Историческая проза': 'Narrativa histórica',
    'Социальная и психологическая проза': 'Narrativa social y psicológica', 'Юмор и сатира': 'Humor y sátira',
    'Рассказы и повести': 'Relatos y novelas cortas', 'Художественная проза': 'Narrativa', 'Фантастика': 'Ficción especulativa',
    'Поэзия': 'Poesía', 'Драматургия': 'Teatro', 'Комиксы и манга': 'Cómics y manga', 'Биографии и мемуары': 'Biografías y memorias',
    'Научно-популярная литература': 'Divulgación científica', 'История и общество': 'Historia y sociedad',
    'Искусство и культура': 'Arte y cultura', 'Психология': 'Psicología', 'Воспитание и родительство': 'Crianza',
    'Здоровье и медицина': 'Salud y medicina', 'Саморазвитие': 'Desarrollo personal', 'Бизнес и финансы': 'Negocios y finanzas',
    'Религия и мифология': 'Religión y mitología', 'Путешествия и краеведение': 'Viajes e historia local',
    'Языки и учебные пособия': 'Idiomas y manuales', 'Познавательная литература для детей': 'Divulgación infantil',
    'Кулинария': 'Cocina', 'Творчество и хобби': 'Creatividad y aficiones', 'Музыка': 'Música', 'Здоровье и тело': 'Salud y cuerpo',
    'Фантастика и фэнтези — общая рубрика': 'Ficción y fantasía — categoría general', 'Жанр не определён': 'Género sin determinar', 'Категория на проверке': 'Categoría pendiente de revisión',
    'Детская проза': 'Narrativa infantil', 'Истории о животных': 'Relatos de animales', 'Сказки': 'Cuentos',
    'Природа и животные': 'Naturaleza y animales', 'Эмоции и общение': 'Emociones y comunicación',
    'Книги-картинки': 'Álbumes ilustrados', 'Антиутопия': 'Distopía', 'Комиксы': 'Cómics',
    'Подростковая проза': 'Narrativa juvenil', 'Психологическая проза': 'Narrativa psicológica',
    'Животные и природа': 'Animales y naturaleza', 'История искусства': 'Historia del arte',
    'Изучение английского языка': 'Aprendizaje del inglés', 'Тёмное фэнтези': 'Fantasía oscura',
    'Личная безопасность': 'Seguridad personal', 'Философская проза': 'Narrativa filosófica',
    'Семейная проза': 'Narrativa familiar', 'Социальная проза': 'Narrativa social', 'Ужасы': 'Terror',
    'Мистика': 'Misterio sobrenatural', 'Адаптированное чтение': 'Lecturas adaptadas', 'Тело человека': 'El cuerpo humano',
    'Тело и взросление': 'Cuerpo y crecimiento', 'Семейная сага': 'Saga familiar', 'Готическая проза': 'Narrativa gótica',
    'Сатира': 'Sátira', 'Программирование': 'Programación', 'Хрестоматии': 'Antologías didácticas',
    'Школьное чтение': 'Lecturas escolares', 'Головоломки и игры': 'Acertijos y juegos',
    'Магический реализм': 'Realismo mágico', 'Литературный нонсенс': 'Nonsense literario',
    'Иллюстрация': 'Ilustración', 'Техника и изобретения': 'Tecnología e inventos',
    'Изучение испанского языка': 'Aprendizaje del español', 'Энциклопедии': 'Enciclopedias',
    'Биология': 'Biología', 'Учебная литература': 'Material didáctico', 'Биографическая проза': 'Narrativa biográfica',
    'Развивающие занятия': 'Actividades de desarrollo', 'История науки': 'Historia de la ciencia',
    'Литература о книгах': 'Libros sobre libros', 'Интерактивная книга': 'Libro interactivo',
    'Древнерусская литература': 'Literatura rusa antigua', 'Философия': 'Filosofía', 'Путешествия': 'Viajes',
    'Искусство в художественной литературе': 'Arte en la literatura', 'Городское фэнтези': 'Fantasía urbana',
    'Спорт и активный отдых': 'Deporte y ocio activo', 'Керамика': 'Cerámica', 'Практические навыки': 'Habilidades prácticas',
    'Рукоделие': 'Manualidades', 'Шитьё': 'Costura', 'Физика': 'Física', 'Химия': 'Química', 'Краеведение': 'Historia local',
    'Лирическая проза': 'Prosa lírica', 'Фотография': 'Fotografía', 'Словари': 'Diccionarios', 'Русский язык': 'Lengua rusa',
    'Уход за животными': 'Cuidado de animales', 'Дрессировка собак': 'Adiestramiento canino',
    'Мифы и легенды': 'Mitos y leyendas', 'Техника и технологии': 'Técnica y tecnología',
  };
  const genresEn = {
    'Cuentos y folclore': 'Fairy tales and folklore', 'Fantasía': 'Fantasy', 'Ciencia ficción': 'Science fiction',
    'Novela policíaca': 'Crime fiction', 'Thriller': 'Thriller', 'Terror y misterio': 'Horror and supernatural fiction', 'Aventuras': 'Adventure',
    'Narrativa romántica': 'Romance', 'Narrativa histórica': 'Historical fiction', 'Narrativa social y psicológica': 'Social and psychological fiction',
    'Humor y sátira': 'Humour and satire', 'Relatos y novelas cortas': 'Short stories and novellas', 'Narrativa': 'Fiction',
    'Ficción especulativa': 'Speculative fiction', 'Poesía': 'Poetry', 'Teatro': 'Drama', 'Cómics y manga': 'Comics and manga',
    'Biografías y memorias': 'Biography and memoir', 'Divulgación científica': 'Popular science', 'Historia y sociedad': 'History and society',
    'Arte y cultura': 'Art and culture', 'Psicología': 'Psychology', 'Crianza': 'Parenting', 'Salud y medicina': 'Health and medicine',
    'Desarrollo personal': 'Personal development', 'Negocios y finanzas': 'Business and finance', 'Religión y mitología': 'Religion and mythology',
    'Viajes e historia local': 'Travel and local history', 'Idiomas y manuales': 'Languages and textbooks', 'Divulgación infantil': "Children's non-fiction",
    'Cocina': 'Cookery', 'Creatividad y aficiones': 'Crafts and hobbies', 'Música': 'Music', 'Salud y cuerpo': 'Health and the body',
    'Ficción y fantasía — categoría general': 'Speculative fiction and fantasy — general category', 'Género sin determinar': 'Genre not specified',
    'Categoría pendiente de revisión': 'Category pending review', 'Narrativa infantil': "Children's fiction", 'Relatos de animales': 'Animal stories',
    'Cuentos': 'Fairy tales', 'Naturaleza y animales': 'Nature and animals', 'Emociones y comunicación': 'Emotions and communication',
    'Álbumes ilustrados': 'Picture books', 'Distopía': 'Dystopian fiction', 'Cómics': 'Comics', 'Narrativa juvenil': 'Young adult fiction',
    'Narrativa psicológica': 'Psychological fiction', 'Animales y naturaleza': 'Animals and nature', 'Historia del arte': 'Art history',
    'Aprendizaje del inglés': 'Learning English', 'Fantasía oscura': 'Dark fantasy', 'Seguridad personal': 'Personal safety',
    'Narrativa filosófica': 'Philosophical fiction', 'Narrativa familiar': 'Family fiction', 'Narrativa social': 'Social fiction',
    'Terror': 'Horror', 'Misterio sobrenatural': 'Supernatural fiction', 'Lecturas adaptadas': 'Adapted reading', 'El cuerpo humano': 'The human body',
    'Cuerpo y crecimiento': 'The body and growing up', 'Saga familiar': 'Family saga', 'Narrativa gótica': 'Gothic fiction', 'Sátira': 'Satire',
    'Programación': 'Programming', 'Antologías didácticas': 'Educational anthologies', 'Lecturas escolares': 'School reading',
    'Acertijos y juegos': 'Puzzles and games', 'Realismo mágico': 'Magical realism', 'Nonsense literario': 'Literary nonsense',
    'Ilustración': 'Illustration', 'Tecnología e inventos': 'Technology and inventions', 'Aprendizaje del español': 'Learning Spanish',
    'Enciclopedias': 'Encyclopaedias', 'Biología': 'Biology', 'Material didáctico': 'Educational books', 'Narrativa biográfica': 'Biographical fiction',
    'Actividades de desarrollo': 'Developmental activities', 'Historia de la ciencia': 'History of science', 'Libros sobre libros': 'Books about books',
    'Libro interactivo': 'Interactive book', 'Literatura rusa antigua': 'Old Russian literature', 'Filosofía': 'Philosophy', 'Viajes': 'Travel',
    'Arte en la literatura': 'Art in literature', 'Fantasía urbana': 'Urban fantasy', 'Deporte y ocio activo': 'Sport and outdoor activities',
    'Cerámica': 'Ceramics', 'Habilidades prácticas': 'Practical skills', 'Manualidades': 'Handicrafts', 'Costura': 'Sewing', 'Física': 'Physics',
    'Química': 'Chemistry', 'Historia local': 'Local history', 'Prosa lírica': 'Lyrical prose', 'Fotografía': 'Photography',
    'Diccionarios': 'Dictionaries', 'Lengua rusa': 'Russian language', 'Cuidado de animales': 'Animal care', 'Adiestramiento canino': 'Dog training',
    'Mitos y leyendas': 'Myths and legends', 'Técnica y tecnología': 'Engineering and technology',
  };
  const genresUk = {
    "Сказки и фольклор": "Казки та фольклор",
    "Фэнтези": "Фентезі",
    "Научная фантастика": "Наукова фантастика",
    "Детектив": "Детектив",
    "Триллер": "Трилер",
    "Ужасы и мистика": "Жахи та містика",
    "Приключения": "Пригоди",
    "Любовная проза": "Любовна проза",
    "Историческая проза": "Історична проза",
    "Социальная и психологическая проза": "Соціальна та психологічна проза",
    "Юмор и сатира": "Гумор і сатира",
    "Рассказы и повести": "Оповідання та повісті",
    "Художественная проза": "Художня проза",
    "Фантастика": "Фантастика",
    "Поэзия": "Поезія",
    "Драматургия": "Драматургія",
    "Комиксы и манга": "Комікси та манґа",
    "Биографии и мемуары": "Біографії та мемуари",
    "Научно-популярная литература": "Науково-популярна література",
    "История и общество": "Історія та суспільство",
    "Искусство и культура": "Мистецтво та культура",
    "Психология": "Психологія",
    "Воспитание и родительство": "Виховання та батьківство",
    "Здоровье и медицина": "Здоров’я та медицина",
    "Саморазвитие": "Саморозвиток",
    "Бизнес и финансы": "Бізнес і фінанси",
    "Религия и мифология": "Релігія та міфологія",
    "Путешествия и краеведение": "Подорожі та краєзнавство",
    "Языки и учебные пособия": "Мови та навчальні посібники",
    "Познавательная литература для детей": "Пізнавальна література для дітей",
    "Кулинария": "Кулінарія",
    "Творчество и хобби": "Творчість і хобі",
    "Музыка": "Музика",
    "Здоровье и тело": "Здоров’я та тіло",
    "Фантастика и фэнтези — общая рубрика": "Фантастика та фентезі — загальна рубрика",
    "Жанр не определён": "Жанр не визначено",
    "Категория на проверке": "Категорія на перевірці",
    "Детская проза": "Дитяча проза",
    "Истории о животных": "Історії про тварин",
    "Сказки": "Казки",
    "Природа и животные": "Природа і тварини",
    "Эмоции и общение": "Емоції та спілкування",
    "Книги-картинки": "Книжки-картинки",
    "Антиутопия": "Антиутопія",
    "Комиксы": "Комікси",
    "Подростковая проза": "Підліткова проза",
    "Психологическая проза": "Психологічна проза",
    "Животные и природа": "Тварини та природа",
    "История искусства": "Історія мистецтва",
    "Изучение английского языка": "Вивчення англійської мови",
    "Тёмное фэнтези": "Темне фентезі",
    "Личная безопасность": "Особиста безпека",
    "Философская проза": "Філософська проза",
    "Семейная проза": "Сімейна проза",
    "Социальная проза": "Соціальна проза",
    "Ужасы": "Жахи",
    "Мистика": "Містика",
    "Адаптированное чтение": "Адаптоване читання",
    "Тело человека": "Тіло людини",
    "Тело и взросление": "Тіло та дорослішання",
    "Семейная сага": "Сімейна сага",
    "Готическая проза": "Готична проза",
    "Сатира": "Сатира",
    "Программирование": "Програмування",
    "Хрестоматии": "Хрестоматії",
    "Школьное чтение": "Шкільне читання",
    "Головоломки и игры": "Головоломки та ігри",
    "Магический реализм": "Магічний реалізм",
    "Литературный нонсенс": "Літературний нонсенс",
    "Иллюстрация": "Ілюстрація",
    "Техника и изобретения": "Техніка та винаходи",
    "Изучение испанского языка": "Вивчення іспанської мови",
    "Энциклопедии": "Енциклопедії",
    "Биология": "Біологія",
    "Учебная литература": "Навчальна література",
    "Биографическая проза": "Біографічна проза",
    "Развивающие занятия": "Розвивальні заняття",
    "История науки": "Історія науки",
    "Литература о книгах": "Література про книги",
    "Интерактивная книга": "Інтерактивна книга",
    "Древнерусская литература": "Давньоруська література",
    "Философия": "Філософія",
    "Путешествия": "Подорожі",
    "Искусство в художественной литературе": "Мистецтво в художній літературі",
    "Городское фэнтези": "Міське фентезі",
    "Спорт и активный отдых": "Спорт та активний відпочинок",
    "Керамика": "Кераміка",
    "Практические навыки": "Практичні навички",
    "Рукоделие": "Рукоділля",
    "Шитьё": "Шиття",
    "Физика": "Фізика",
    "Химия": "Хімія",
    "Краеведение": "Краєзнавство",
    "Лирическая проза": "Лірична проза",
    "Фотография": "Фотографія",
    "Словари": "Словники",
    "Русский язык": "Російська мова",
    "Уход за животными": "Догляд за тваринами",
    "Дрессировка собак": "Дресирування собак",
    "Мифы и легенды": "Міфи та легенди",
    "Техника и технологии": "Техніка та технології"
  };
  const agesUk = {
    "Взрослые": "Дорослі",
    "Возраст не определён": "Вік не визначено",
    "Возрастная рекомендация на проверке": "Вікова рекомендація на перевірці",
    "Дети — возраст уточняется": "Діти — вік уточнюється",
    "Подростки — возраст уточняется": "Підлітки — вік уточнюється"
  };
  function categoryLabel(value, age = false) {
    if (language() === 'uk') {
      if (!age) return genresUk[value] || value;
      if (agesUk[value]) return agesUk[value];
      return value.replace(/(\d+)([–−-](\d+))?\s*(лет|года|год)/g, (_, first, range, last) => {
        const n = Number(last || first);
        const unit = n % 100 >= 11 && n % 100 <= 14 ? 'років' : n % 10 === 1 ? 'рік' : n % 10 >= 2 && n % 10 <= 4 ? 'роки' : 'років';
        return first + (range || '') + ' ' + unit;
      });
    }
    if (language() === 'en') {
      if (!age) return genresEn[genresEs[value]] || value;
      const ages = { 'Взрослые': 'Adults', 'Возраст не определён': 'Age not specified', 'Возрастная рекомендация на проверке': 'Recommended age pending review', 'Дети — возраст уточняется': 'Children — age to be confirmed', 'Подростки — возраст уточняется': 'Teenagers — age to be confirmed' };
      return ages[value] || value.replace(/лет|года|год/g, 'years');
    }
    if (language() !== 'es') return value;
    if (!age) return genresEs[value] || value;
    const ages = { 'Взрослые': 'Personas adultas', 'Возраст не определён': 'Edad sin determinar', 'Возрастная рекомендация на проверке': 'Edad recomendada pendiente de revisión', 'Дети — возраст уточняется': 'Infantil — edad sin determinar', 'Подростки — возраст уточняется': 'Juvenil — edad sin determinar' };
    return ages[value] || value.replace(/лет|года|год/g, 'años');
  }
  function statusLabel(status) {
    const labels = {
      external_catalog: text('Подтверждено внешним источником', 'Confirmado por una fuente externa', 'Confirmed by an external source'),
      editorial_recommendation: text('Рекомендация библиотеки', 'Recomendación de la biblioteca', 'Library recommendation'),
      editorial_review: text('Редакционная категория', 'Categoría editorial', 'Editorial category'),
      editorial_proposal: text('Предварительная редакционная рекомендация', 'Propuesta editorial provisional', 'Provisional editorial recommendation'),
      legacy_unverified: text('Прежняя метка, без подтверждения', 'Etiqueta anterior sin confirmar', 'Previous label, unverified'),
      unknown: text('Нет подтверждённых данных', 'Sin datos confirmados', 'No confirmed information'),
      conflict: text('Источники расходятся', 'Las fuentes discrepan', 'Sources disagree'),
      pending_review: text('На проверке', 'Pendiente de revisión', 'Pending review'),
    };
    return labels[status] || text('Редакционная рекомендация', 'Recomendación editorial', 'Editorial recommendation');
  }
  function cardMarkup(book) {
    const age = logic.list(book, 'reader_age_groups').map(value => categoryLabel(value, true));
    const genres = logic.list(book, 'genres').map(value => categoryLabel(value));
    const ageText = age.length ? age.join(' · ') : text('Возраст: нет данных', 'Edad: sin datos', 'Age: not specified');
    const genreText = genres.length ? genres.slice(0, 2).join(' · ') : text('Жанр: нет данных', 'Género: sin datos', 'Genre: not specified');
    return `<div class="local-category-tags"><span class="local-age" title="${escape(text('Возраст читателя', 'Edad de lectura', 'Reader age'))}">${escape(ageText)}</span><span class="local-genre" title="${escape(genres.join(' · '))}">${escape(genreText)}</span></div>`;
  }
  function sourceMarkup(values) {
    return [...new Set(values || [])].map(raw => {
      const url = logic.safeUrl(raw);
      return url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(new URL(url).hostname.replace(/^www\./, ''))} ↗</a>` : '';
    }).join(' ');
  }
  function detailMarkup(book) {
    const group = (title, values, age = false) => `<div class="local-category-detail"><dt>${escape(title)}</dt><dd>${escape(values.length ? values.map(value => categoryLabel(value, age)).join('\u00a0· ') : text('Нет данных', 'Sin datos', 'Not specified'))}</dd></div>`;
    return `<section class="local-categories" aria-label="${escape(text('Возраст и жанр', 'Edad y género', 'Age and genre'))}"><dl>
      ${group(text('Возраст читателя', 'Edad de lectura', 'Reader age'), logic.list(book, 'reader_age_groups'), true)}
      ${group(text('Жанр и тема', 'Género y tema', 'Genre and subject'), logic.list(book, 'genres'))}
    </dl></section>`;
  }
  function fillFilters(books, state) {
    const labels = { age: text('Возраст читателя', 'Edad de lectura', 'Reader age'), genre: text('Жанр и тема', 'Género y tema', 'Genre and subject'), reset: text('Сбросить', 'Restablecer', 'Reset') };
    document.querySelectorAll('[data-category-label]').forEach(element => { element.textContent = labels[element.dataset.categoryLabel] || ''; });
    for (const [id, key, initial, age] of [['ageFilter', 'reader_age_groups', text('Любой возраст', 'Cualquier edad', 'Any age'), true], ['genreFilter', 'genres', text('Все жанры и темы', 'Todos los géneros y temas', 'All genres and subjects'), false]]) {
      const select = document.getElementById(id);
      select.replaceChildren();
      const values = age ? logic.ageOptions(books) : logic.options(books, key);
      for (const [value, label] of [['', initial], ...values.map(value => [value, categoryLabel(value, age)])]) {
        const option = document.createElement('option'); option.value = value; option.textContent = label; select.append(option);
      }
    }
    syncControls(state);
  }
  function syncControls(state) {
    for (const [id, key] of [['search', 'search'], ['sectionFilter', 'section'], ['ageFilter', 'age'], ['genreFilter', 'genre']]) {
      const control = document.getElementById(id); if (control) control.value = state[key] || '';
      // Keep an existing precise-age deep link visible while the main menu uses
      // six broad groups. Detail labels themselves are never rounded or changed.
      if (control && key === 'age' && state.age && !Array.from(control.options || control.children).some(option => option.value === state.age)) {
        const option = document.createElement('option'); option.value = state.age; option.textContent = categoryLabel(state.age, true); control.append(option); control.value = state.age;
      }
    }
  }
  window.BiblioCategories = Object.freeze({ cardMarkup, detailMarkup, fillFilters, syncControls, categoryLabel, statusLabel });
})();
