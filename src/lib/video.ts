/**
 * Works out the `type` attribute for a hero video's <source> element at build
 * time, from the file itself, so the browser can skip a format it cannot play
 * without downloading any of it.
 *
 * This matters for AV1 in WebM. Safari plays WebM, but AV1 only on devices
 * with a hardware decoder (roughly iPhone 15 Pro and M3 Macs onwards). Told
 * only "video/webm", an older Safari would pick the file anyway and show a
 * blank banner; told the exact codec, it moves on to the MP4 fallback.
 *
 * Files are read from public/, where content paths such as
 * "/videos/cyh-intro-lights.webm" point. Anything this does not recognise
 * gets a plain MIME type from its extension, which still works for MP4.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
};

export function videoType(publicPath: string): string | undefined {
  const extension = publicPath.split('.').pop()?.toLowerCase() ?? '';
  const mime = MIME[extension];
  if (!mime) return undefined;
  if (mime !== 'video/webm') return mime;

  let head: Uint8Array;
  try {
    // The track descriptions sit at the start of the file.
    head = readFileSync(join(process.cwd(), 'public', publicPath)).subarray(0, 64 * 1024);
  } catch {
    return mime;
  }
  const codec = webmVideoCodec(head);
  return codec ? `${mime}; codecs="${codec}"` : mime;
}

/** The video codec of a WebM file, as a `codecs=` value: "vp8", "vp9" or "av01.P.LLT.DD". */
export function webmVideoCodec(head: Uint8Array): string | undefined {
  const text = new TextDecoder('latin1').decode(head);
  if (text.includes('V_VP8')) return 'vp8';
  if (text.includes('V_VP9')) return 'vp9';
  if (!text.includes('V_AV1')) return undefined;

  // AV1's CodecPrivate (element ID 0x63A2) holds an av1C record, whose
  // second and third bytes give the profile, level, tier and bit depth.
  const at = indexOf(head, [0x63, 0xa2]);
  if (at < 0) return 'av01';
  const { value: size, length } = readVint(head, at + 2);
  const av1c = head.subarray(at + 2 + length, at + 2 + length + size);
  if (av1c.length < 3) return 'av01';

  const profile = av1c[1]! >> 5;
  const level = av1c[1]! & 0x1f;
  const tier = av1c[2]! >> 7 ? 'H' : 'M';
  const highBitDepth = (av1c[2]! >> 6) & 1;
  const twelveBit = (av1c[2]! >> 5) & 1;
  const depth = profile === 2 && highBitDepth && twelveBit ? 12 : highBitDepth ? 10 : 8;
  return `av01.${profile}.${String(level).padStart(2, '0')}${tier}.${String(depth).padStart(2, '0')}`;
}

/** An EBML variable-length integer: its value and how many bytes it took. */
function readVint(bytes: Uint8Array, offset: number): { value: number; length: number } {
  const first = bytes[offset] ?? 0;
  let length = 1;
  let mask = 0x80;
  while (length <= 8 && !(first & mask)) {
    mask >>= 1;
    length += 1;
  }
  let value = first & (mask - 1);
  for (let i = 1; i < length; i += 1) value = value * 256 + (bytes[offset + i] ?? 0);
  return { value, length };
}

function indexOf(bytes: Uint8Array, pattern: number[]): number {
  outer: for (let i = 0; i <= bytes.length - pattern.length; i += 1) {
    for (let j = 0; j < pattern.length; j += 1) if (bytes[i + j] !== pattern[j]) continue outer;
    return i;
  }
  return -1;
}
