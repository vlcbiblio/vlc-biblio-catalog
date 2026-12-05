import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createBrowser } from './dom-harness.mjs';

const read = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('Ukrainian covers all supported genres and preserves source values', () => {
  const browser = createBrowser([], 'uk');
  browser.run(read('assets/category-logic.js'));
  const source = read('assets/local-categories.js');
  browser.run(source);
  const categories = browser.window.BiblioCategories;
  const dictionaries = name => JSON.parse(source.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n  \\});`))[1]);
  const supported = [...source.match(/const genresEs = (\{[\s\S]*?\n  \});/)[1].matchAll(/'([^']+)':/g)].map(match => match[1]);
  assert.deepEqual(Object.keys(dictionaries('genresUk')).sort(), supported.sort());
  assert.equal(categories.categoryLabel('Фэнтези'), 'Фентезі');
  assert.equal(categories.categoryLabel('12–14 лет', true), '12–14 років');
  assert.equal(categories.categoryLabel('3–4 года', true), '3–4 роки');
  assert.equal(categories.categoryLabel('1 год', true), '1 рік');
  assert.equal(categories.categoryLabel('Взрослые', true), 'Дорослі');
  assert.equal(categories.statusLabel('pending_review'), 'На перевірці');
  const book = {id: 'one', title: 'Русское название', genres: ['Фэнтези'], reader_age_groups: ['12–14 лет']};
  const original = JSON.stringify(book);
  assert.match(categories.cardMarkup(book), /Фентезі/);
  assert.match(categories.detailMarkup(book), /Вік читача/);
  assert.equal(JSON.stringify(book), original);
});
