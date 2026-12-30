// Consent gate for Departure Alarm. Run: node --test tests/da-consent.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../departure-alarm/da-consent.js', import.meta.url), 'utf8');
const TAG = 'https://www.googletagmanager.com/gtag/js?id=G-0Q9K6FMX89';

// Just enough DOM to run the script: records what it adds to the page.
function load(hostname, stored) {
  const added = [];
  const store = new Map(stored ? [['da_analytics_consent_v1', stored]] : []);
  const element = () => {
    const buttons = {};
    return {
      dataset: {}, buttons, setAttribute() {}, addEventListener() {},
      remove() { added.splice(added.indexOf(this), 1); },
      querySelector: (sel) => (buttons[sel] ||= { addEventListener: (_, fn) => { buttons[sel].click = fn; } }),
    };
  };
  const document = {
    readyState: 'complete', cookie: '', createElement: element,
    head: { appendChild: (el) => added.push(el) }, body: { appendChild: (el) => added.push(el) },
    getElementById: (id) => added.find((el) => el.id === id) || null,
    querySelector: (sel) => (sel === 'script[data-da-ga4]' ? added.find((el) => el.dataset.daGa4) || null : null),
  };
  const window = {
    location: { hostname, reload() {} },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  };
  vm.runInNewContext(src, { window, document });
  const tags = () => added.map((el) => el.src).filter(Boolean);
  const banner = () => added.find((el) => el.id === 'da-analytics-consent');
  const press = (value) => banner().buttons[`[data-consent="${value}"]`].click();
  return { tags, banner, press, store };
}

test('live address: banner shows and nothing loads before a choice', () => {
  const page = load('webuildforgood.com');
  assert.ok(page.banner());
  assert.deepEqual(page.tags(), []);
});

test('No thanks: nothing loads, now or on the next visit', () => {
  const page = load('webuildforgood.com');
  page.press('denied');
  assert.deepEqual(page.tags(), []);
  const again = load('webuildforgood.com', page.store.get('da_analytics_consent_v1'));
  assert.equal(again.banner(), undefined);
  assert.deepEqual(again.tags(), []);
});

test('Allow: loads the Departure Alarm tag', () => {
  const page = load('webuildforgood.com');
  page.press('granted');
  assert.deepEqual(page.tags(), [TAG]);
});

test('localhost: no banner, no tag', () => {
  const page = load('localhost');
  assert.equal(page.banner(), undefined);
  assert.deepEqual(page.tags(), []);
});
