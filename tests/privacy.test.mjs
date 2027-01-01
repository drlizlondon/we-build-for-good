// Privacy page and the links to it. Run: node --test tests/privacy.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = read('privacy/index.html');
const text = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const home = read('index.html');

test('names the responsible company', () => {
  assert.ok(text.includes('We Build For Good is run by AlaroBer Ltd, trading as We Build For Good, which is responsible for your personal data. Contact us at hello@webuildforgood.com.'));
  assert.doesNotMatch(text, /We Build For Good (Ltd|Limited)/);
});

test('says how long a stored message is kept', () => {
  assert.match(text, /stores your message for 90 days/);
  assert.match(text, /emails us a copy, which we delete within 12 months/);
});

test('footer links to the privacy page', () => {
  for (const html of [home, read('agents/index.html')]) {
    assert.match(html.match(/<footer[\s\S]*?<\/footer>/)[0], /href="\/privacy\/"[^>]*>Privacy</);
  }
});

test('the enquiry form links to the privacy page', () => {
  const form = home.match(/<form id="contact-form"[\s\S]*?<\/form>/)[0];
  assert.match(form, /href="\/privacy\/"[^>]*>How we use your details</);
});
