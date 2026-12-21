/**
 * Checks the pathways block (the home page's Skill Activation diagram) in the
 * built site. Run `npm run build` first; these tests read `dist/`.
 *
 * Titles are read from the content file, so that editors changing the copy
 * in Keystatic don't break the tests. What is fixed here is the structure:
 * where the section sits on the home page, that its decoration stays out of
 * the accessibility tree, and that its scroll drawing survives the CSS
 * minifier (design-rules §10: the `animation` shorthand breaks in the build).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = `${root}dist`;

function home() {
  const file = `${dist}/index.html`;
  assert.ok(existsSync(file), `${file} is missing: run \`npm run build\` first`);
  return readFileSync(file, 'utf8');
}

/** The pathways section's HTML, from its opening tag to its closing one. */
function section(html) {
  const start = html.search(/<section class="section flow-section"/);
  assert.ok(start >= 0, 'no pathways section on the home page');
  return html.slice(start, html.indexOf('</section>', start));
}

const content = readFileSync(`${root}src/content/pages/home.mdx`, 'utf8');
const block = content.slice(content.indexOf('discriminant: pathways'));
const titles = [...block.matchAll(/^\s*(?:- )?title: (.+)$/gm)].slice(0, 5).map((m) => m[1].trim());

test('the diagram follows the intro and is followed by the numbers', () => {
  const ids = [...home().matchAll(/<section[^>]* id="([^"]+)"/g)].map((m) => m[1]);
  const at = ids.indexOf('skill-activation');
  assert.ok(at > 0, `no #skill-activation section (sections: ${ids.join(', ')})`);
  assert.equal(ids[at - 1], 'intro');
  assert.equal(ids[at + 1], 'numbers');
});

test('the section is light and labelled by its heading', () => {
  const html = section(home());
  assert.match(html, /^<section[^>]* data-theme="light"/);
  assert.match(html, /aria-labelledby="skill-activation-heading"/);
  assert.match(html, /<h2 id="skill-activation-heading"/);
});

test('every stage title is an h3, in order', () => {
  const found = [...section(home()).matchAll(/<h3[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.equal(titles.length, 5, 'expected five titles in the pathways content');
  assert.deepEqual(found, titles);
});

test('the pathways are a list of two', () => {
  const html = section(home());
  const list = html.slice(html.indexOf('<ul class="flow__paths"'), html.indexOf('</ul>'));
  assert.equal((list.match(/<li /g) ?? []).length, 2);
});

test('the four illustrations are optimised images, decorative without an alt', () => {
  const images = [...section(home()).matchAll(/<img [^>]*>/g)].map((m) => m[0]);
  assert.equal(images.length, 4);
  for (const img of images) {
    assert.match(img, /src="[^"]*\/_astro\/[^"]+\.webp"/, `not optimised: ${img}`);
    assert.match(img, /\salt(?:="")?[\s>]/, `alt is not empty: ${img}`);
  }
});

test('every line segment is hidden from assistive technology', () => {
  const html = section(home());
  for (const [svg] of html.matchAll(/<svg [^>]*>/g)) {
    assert.match(svg, /aria-hidden="true"/, `line not aria-hidden: ${svg}`);
  }
});

test('the button goes to the Theory of Change page', () => {
  assert.match(section(home()), /<a class="button" href="[^"]*\/theory-of-change\/?"/);
});

test('the scroll drawing is written as longhands, behind both guards', () => {
  const css = readdirSync(`${dist}/_astro`)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(`${dist}/_astro/${file}`, 'utf8'))
    .find((text) => text.includes('flow-fork-l'));
  assert.ok(css, 'no stylesheet carries the pathways animation');
  const guarded = css.match(
    /@supports \(animation-timeline:\s*view\(\)\)\s*\{\s*@media \(prefers-reduced-motion:\s*no-preference\)\s*\{\s*\.flow__line[^{]*\{([^}]*)\}/,
  );
  assert.ok(guarded, 'the line animation is not inside both guards');
  assert.match(guarded[1], /animation-timeline:\s*view\(\)/);
  assert.doesNotMatch(css, /\.flow__line[^{]*\{[^}]*animation:/, 'shorthand `animation` on a line');
});
