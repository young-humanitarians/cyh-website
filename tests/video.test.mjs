/**
 * Checks how hero videos are labelled for the browser (src/lib/video.ts) and
 * that the built home page offers its sharp WebM first and the MP4 after it.
 * Run `npm run build` first; the page test reads `dist/`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { videoType, webmVideoCodec } from '../src/lib/video.ts';

const root = fileURLToPath(new URL('..', import.meta.url));

/** The minimum of a WebM header the parser reads: a codec ID, then an av1C. */
function fakeWebm(codecId, av1c) {
  const id = new TextEncoder().encode(codecId);
  const codecPrivate = av1c ? [0x63, 0xa2, 0x80 | av1c.length, ...av1c] : [];
  return new Uint8Array([0x86, 0x80 | id.length, ...id, ...codecPrivate]);
}

test('names the codec of each kind of WebM', () => {
  assert.equal(webmVideoCodec(fakeWebm('V_VP9')), 'vp9');
  assert.equal(webmVideoCodec(fakeWebm('V_VP8')), 'vp8');
  // Main profile, level 5.0 (12), main tier, 8-bit: as exported for the home page.
  assert.equal(webmVideoCodec(fakeWebm('V_AV1', [0x81, 0x0c, 0x0d, 0x00])), 'av01.0.12M.08');
  // High tier, 10-bit.
  assert.equal(webmVideoCodec(fakeWebm('V_AV1', [0x81, 0x0d, 0xc0, 0x00])), 'av01.0.13H.10');
  assert.equal(webmVideoCodec(new Uint8Array(16)), undefined);
});

test('falls back to a plain MIME type it can always give', () => {
  assert.equal(videoType('/videos/missing.webm'), 'video/webm');
  assert.equal(videoType('/videos/anything.mp4'), 'video/mp4');
  assert.equal(videoType('/videos/clip.mov'), undefined);
});

test('the home page offers the AV1 WebM first and the MP4 after it', () => {
  const file = `${root}dist/index.html`;
  assert.ok(existsSync(file), `${file} is missing: run \`npm run build\` first`);
  const html = readFileSync(file, 'utf8');
  const video = html.slice(html.indexOf('<video'), html.indexOf('</video>'));

  // Attribute values are matched as written, then their &quot; decoded.
  const sources = [...video.matchAll(/<source src="([^"]+)" type="([^"]+)"/g)].map((m) => [
    m[1],
    m[2].replace(/&quot;/g, '"'),
  ]);
  assert.equal(sources.length, 2);
  assert.match(sources[0][0], /cyh-intro-lights\.webm$/);
  assert.match(sources[0][1], /^video\/webm; codecs="av01\./);
  assert.match(sources[1][0], /cyh-intro-lights\.mp4$/);
  assert.equal(sources[1][1], 'video/mp4');
  assert.match(video, /disablepictureinpicture/);
  assert.match(video, /aria-label="Video slow-panning/);
});
