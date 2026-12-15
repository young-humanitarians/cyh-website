/**
 * Checks the logos block's layouts (`variant`) and hover lift (`lift`) in the
 * built site. Run `npm run build` first; these tests read `dist/`.
 *
 * Expectations are read from the content files where possible (partner
 * links, the "Visit" label), so that editors changing that content in
 * Keystatic don't break the tests. What is fixed here is the structure the
 * partnerships redesign introduced, and the promise that the Summit pages,
 * which build their logos block inline without `variant` or `lift`, keep the
 * plain grid.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = `${root}dist`;

function page(path) {
  const file = `${dist}/${path}/index.html`;
  assert.ok(existsSync(file), `${file} is missing: run \`npm run build\` first`);
  return readFileSync(file, 'utf8');
}

/** A top-level `key: value` line from a frontmatter or YAML file. */
function field(file, key) {
  const text = readFileSync(`${root}${file}`, 'utf8');
  const match = text.match(new RegExp(`^\\s*${key}:\\s*(.+)$`, 'm'));
  assert.ok(match, `no "${key}" in ${file}`);
  return match[1].trim().replace(/^["']|["']$/g, '');
}

const logoLists = (html) =>
  [...html.matchAll(/<ul class="(logos\b[^"]*)"/g)].map((m) => m[1].split(/\s+/));

test('partnerships page shows ICRC and MSF as featured cards, labelled by their heading', () => {
  const html = page('partnerships');
  for (const anchor of ['icrc', 'msf']) {
    const card = html.match(
      new RegExp(`<article class="([^"]*)" aria-labelledby="${anchor}-heading"`),
    );
    assert.ok(card, `no featured card labelled by #${anchor}-heading`);
    assert.ok(card[1].split(/\s+/).includes('featured__card--lift'), `${anchor} card does not lift`);
    assert.match(html, new RegExp(`<h2 id="${anchor}-heading"`), `#${anchor}-heading is missing`);
  }
});

test('featured cards link to the partner website, named by its domain, in a new tab', () => {
  const html = page('partnerships');
  const visit = field('src/content/settings/site.yaml', 'visitPartner');

  for (const partner of ['icrc', 'msf']) {
    const href = field(`src/content/partners/${partner}.mdx`, 'href');
    const domain = new URL(href).hostname.replace(/^www\./, '');
    const button = html.match(
      new RegExp(`<a class="button" href="${href.replace(/[.?]/g, '\\$&')}"([^>]*)>([^<]*)</a>`),
    );
    assert.ok(button, `no button to ${href}`);
    assert.equal(button[2].trim(), `${visit} ${domain}`);
    assert.match(button[1], /target="_blank"/);
    assert.match(button[1], /rel="noopener"/);
  }
});

test('partnerships page renders the summit partners as a grid and the rest as a strip, both lifting', () => {
  const lists = logoLists(page('partnerships'));
  assert.deepEqual(lists, [
    ['logos', 'logos--grid', 'logos--lift'],
    ['logos', 'logos--strip', 'logos--lift'],
  ]);
});

test('Summit pages keep the default grid without lift', () => {
  const summits = readdirSync(dist).filter((dir) => /^summit-\d{4}$/.test(dir));
  assert.ok(summits.length > 0, 'no summit-<year> pages in dist/');

  for (const summit of summits) {
    const lists = logoLists(page(summit));
    assert.equal(lists.length, 1, `${summit}: expected one logos list`);
    assert.deepEqual(lists[0], ['logos', 'logos--grid'], summit);
  }
});
