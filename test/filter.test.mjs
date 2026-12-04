// Run with: node --test test/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkName } from '../worker/filter.js';
import { genName, newCode, normCode, PLACE_WORDS } from '../worker/names.js';

test('fine names get through', () => {
  for (const n of ['Mel', 'Aroha', 'Tāne 7', 'Speedy Comet', 'Classic Kid', 'Hello There', 'Cucumber', 'Fast As Light',
    'Titan Fan', 'Spooky', 'Grape Ape', 'Raccoon', 'Something', 'Canal Boat', 'Button', 'Glasses', 'Shoes', 'Tāne’s Team'])
    assert.equal(checkName(n).ok, true, n);
});

test('rude, unsafe or personal-looking names are stopped', () => {
  for (const n of ['B00bies', 'f u c k', 'Sh1tty', 'a$$', 'asss', 'poooo', 'Kill', 'Kills', 'Hoes', '69 Moon', 'Call 0211234567',
    'www site', 'Nova Admin', 'x', 'sexy beast', 'fuuuck', 'Big Booty', 'Ass Kicker', 'a'.repeat(19)])
    assert.equal(checkName(n).ok, false, n);
});

test('generated names only come from the lists', () => {
  assert.equal(genName([3, 8, 27]), 'Clever Titan 27');
  assert.equal(genName([0, 9, 5]), null); // Uranus isn't used for names
  assert.equal(genName([0, 0, 100]), null);
  assert.equal(genName(['x', 0, 1]), null);
  assert.equal(PLACE_WORDS.length, 40);
});

test('save codes can be typed back in any case', () => {
  for (let i = 0; i < 200; i++) {
    const c = newCode();
    assert.match(c, /^[A-Z]+-[A-Z]+-[2-9A-HJ-NP-Z]{4}$/);
    assert.equal(normCode(c.toLowerCase().replace(/-/g, ' ')), c);
  }
  assert.equal(normCode('ORION-LUNA-0000'), null);
  assert.equal(normCode('hello'), null);
});

test('the game and the server use the same name lists', async () => {
  const { readFileSync } = await import('node:fs');
  const { NAME_WORDS } = await import('../worker/names.js');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const list = (name) => JSON.parse(html.match(new RegExp(`const ${name}=(\\[[^\\]]*\\]);`))[1].replace(/'/g, '"'));
  assert.deepEqual(list('LB_WORDS'), NAME_WORDS);
  assert.deepEqual(list('LB_PLACES'), PLACE_WORDS);
  const places = [...html.matchAll(/^ \['((?:[^'\\]|\\.)*)'/gm)].map((m) => m[1]).slice(0, 40);
  PLACE_WORDS.forEach((w, i) => { if (w) assert.ok(places[i].replace(/\\'/g, "'").includes(w === 'Quasar' ? '3C' : w), `${w} vs ${places[i]}`); });
});
