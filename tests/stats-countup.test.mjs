/**
 * Checks the stats block's count-up: how values are parsed and formatted,
 * and that the built home page carries what the script needs. Run
 * `npm run build` first; the page tests read `dist/`.
 *
 * Home page values are read from its content file, so changing them in
 * Keystatic does not break the tests.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCountUp, formatCount, countAt, LAST_STEP_AT } from '../src/lib/countup.ts';

const root = fileURLToPath(new URL('..', import.meta.url));

test('parses the shapes of value editors type', () => {
  assert.deepEqual(parseCountUp("5'000+"), { before: '', to: 5000, separator: "'", after: '+' });
  assert.deepEqual(parseCountUp('72’000'), { before: '', to: 72000, separator: '’', after: '' });
  assert.deepEqual(parseCountUp('100+'), { before: '', to: 100, separator: '', after: '+' });
  assert.deepEqual(parseCountUp('5 million'), { before: '', to: 5, separator: '', after: ' million' });
  assert.deepEqual(parseCountUp('CHF 1,250'), { before: 'CHF ', to: 1250, separator: ',', after: '' });
});

test('leaves values without a whole number as plain text', () => {
  assert.equal(parseCountUp('many'), null);
  assert.equal(parseCountUp('1.5 million'), null);
});

test('formats every step of the count with the value’s own separator', () => {
  assert.equal(formatCount(0, "'"), '0');
  assert.equal(formatCount(999.6, "'"), "1'000");
  assert.equal(formatCount(72000, "'"), "72'000");
  assert.equal(formatCount(1234567, ','), '1,234,567');
  assert.equal(formatCount(5000, ''), '5000');
});

test('the finished count reads exactly as the editor typed it', () => {
  for (const value of ["5'000+", "72'000", '100+', '35+', '5 million']) {
    const { before, to, separator, after } = parseCountUp(value);
    assert.equal(before + formatCount(to, separator) + after, value);
  }
});

test('every number lands at the very end, and is still moving shortly before', () => {
  for (const to of [5, 35, 100, 5000, 72000]) {
    assert.equal(countAt(0, to), 0);
    assert.equal(countAt(1, to), to);

    // Step through the count and note when the second-to-last value appears.
    let lastStep = 0;
    let previous = 0;
    for (let i = 1; i < 1000; i += 1) {
      const n = countAt(i / 1000, to);
      assert.ok(n >= previous, `count to ${to} went backwards`);
      assert.ok(n < to, `count to ${to} reached its value before the end`);
      if (n !== previous) lastStep = i / 1000;
      previous = n;
    }
    // Single digits count steadily, so their last step comes at 1 - 1/to.
    const latest = Math.min(LAST_STEP_AT, 1 - 1 / to);
    assert.ok(lastStep >= latest - 0.01, `count to ${to} stopped moving at ${lastStep}`);
  }
});

/** The `- value:` entries of the home page's stats section. */
function statValues() {
  const text = readFileSync(`${root}src/content/pages/home.mdx`, 'utf8');
  const section = text.slice(text.indexOf('discriminant: stats'));
  const items = section.slice(0, section.indexOf('actions:'));
  return [...items.matchAll(/^\s*- value:\s*(.+)$/gm)].map((m) =>
    m[1].trim().replace(/^(['"])(.*)\1$/, '$2'),
  );
}

test('home page stats carry a readable value and a counter that ends on it', () => {
  const file = `${root}dist/index.html`;
  assert.ok(existsSync(file), `${file} is missing: run \`npm run build\` first`);
  const html = readFileSync(file, 'utf8').replace(/&#39;/g, "'");

  const values = statValues();
  assert.ok(values.length > 0, 'no stats found in home.mdx');
  for (const value of values) {
    const { to } = parseCountUp(value);
    assert.ok(html.includes(`<span class="visually-hidden" data-astro-cid-`), 'no readable text');
    assert.match(
      html,
      new RegExp(`>${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</span><span class="count" aria-hidden="true"`),
      `no screen-reader text for ${value}`,
    );
    assert.ok(html.includes(`data-count-to="${to}"`), `no counter for ${value}`);
  }
});
