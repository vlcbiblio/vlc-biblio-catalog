import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createBrowser } from './dom-harness.mjs';

const read = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('English translates every genre and reader age in the current reviewed data', () => {
  const browser = createBrowser([], 'en');
  browser.run(read('assets/category-logic.js'));
  browser.run(read('assets/local-categories.js'));
  const categories = browser.window.BiblioCategories;
  const records = Object.values(JSON.parse(read('data/book-categories.json')).records);
  for (const record of records) {
    for (const value of record.genres || []) assert.doesNotMatch(categories.categoryLabel(value), /[А-Яа-яЁё]/, value);
    for (const value of record.reader_age_groups || []) assert.doesNotMatch(categories.categoryLabel(value, true), /[А-Яа-яЁё]/, value);
  }
  assert.equal(categories.categoryLabel('Фэнтези'), 'Fantasy');
  assert.equal(categories.categoryLabel('12–14 лет', true), '12–14 years');
  assert.equal(categories.statusLabel('pending_review'), 'Pending review');
  assert.match(categories.detailMarkup({ reader_age_groups: ['12–14 лет'], genres: ['Фэнтези'] }), /Reader age/);
});

test('English labels keep category filter values and source metadata unchanged', () => {
  const browser = createBrowser([], 'en');
  browser.run(read('assets/category-logic.js'));
  browser.run(read('assets/local-categories.js'));
  const book = { id: 'one', title: 'Русское название', genres: ['Фэнтези'], reader_age_groups: ['12–14 лет'], requestId: '42' };
  const original = JSON.stringify(book);
  const markup = browser.window.BiblioCategories.cardMarkup(book);
  assert.match(markup, /Fantasy/);
  assert.match(markup, /12–14 years/);
  assert.equal(JSON.stringify(book), original);
});
