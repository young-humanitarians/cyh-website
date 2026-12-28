import { href as withBase, isExternal } from '~/lib/urls';
import { GLOSSARY } from '~/lib/glossary';

/**
 * Renders the restricted inline markdown that structured content fields use:
 * `**bold**`, `*italic*`, `==red==`, `[text](/path)`, `[text](term:slug)`
 * and, where the caller passes citations, `[1](cite:id)`.
 *
 * Block-level markdown (headings, lists, tables) belongs in an MDX body, not
 * in a field — so this deliberately understands nothing else. Everything is
 * HTML-escaped first, then the three patterns are re-introduced, which means
 * an editor cannot inject markup through Keystatic.
 */

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);
}

/**
 * Ids have to be unique within a page for `aria-describedby` to resolve. A
 * module-level counter is enough: it only ever climbs during a build, so two
 * bubbles can never share one, including two uses of the same term on a page.
 */
let bubbleCount = 0;

/**
 * A term marked up as `[Zuversicht](term:zuversicht)`: the word itself, plus
 * the definition in a bubble that opens on hover and on keyboard focus.
 *
 * A <button> rather than a styled span, so it is focusable, announced as
 * operable, and openable by tap — hover alone would put the definition out of
 * reach of keyboard and touch users. The bubble is built from spans because
 * this markup is injected into a <p>, where only phrasing content is valid.
 */
function renderTerm(label: string, slug: string): string {
  const entry = GLOSSARY.get(slug);
  if (!entry) {
    console.warn(
      `inline(): no glossary entry "${slug}". Rendering "${label}" as plain text.`,
    );
    return label;
  }

  const id = `term-${slug}-${(bubbleCount += 1)}`;
  // Definitions render without term expansion, so a glossary entry that
  // mentions another term cannot recurse.
  const summary = entry.summary
    ? `<span class="term__summary">${inline(entry.summary, false)}</span>`
    : '';
  const body = entry.body
    .map((paragraph) => `<span class="term__para">${inline(paragraph, false)}</span>`)
    .join('');

  return (
    '<span class="term">' +
    `<button type="button" class="term__word" aria-describedby="${id}">${label}</button>` +
    `<span class="term__bubble" role="tooltip" id="${id}">` +
    `<span class="term__title">${escapeHtml(entry.term)}</span>` +
    summary +
    body +
    '</span>' +
    '</span>'
  );
}

/** A source a paragraph can cite as `[1](cite:id)` (narrative blocks). */
export interface Citation {
  text: string;
  linkLabel?: string | undefined;
  href?: string | undefined;
}

export interface Citations {
  entries: ReadonlyMap<string, Citation>;
  /** Read out before the number, e.g. "Source" → "Source 1" (ui.source). */
  label: string;
}

let citeCount = 0;

/**
 * A citation marker, `[1](cite:hijazi)`: a small red number right after the
 * quotation, which opens the reference in a bubble on hover, keyboard focus
 * and tap. A disclosure button rather than a tooltip, because the bubble
 * holds a link. The bubble is spans, as it sits inside a <p>. Styles are in
 * global.css (.cite); opening, closing and keeping the bubble on screen are
 * in NarrativeBlock.astro, with hover and focus in CSS as the fallback.
 */
function renderCite(label: string, id: string, citations: Citations | undefined): string {
  const entry = citations?.entries.get(id);
  if (!entry) {
    console.warn(`inline(): no citation "${id}". Rendering "${label}" as plain text.`);
    return label;
  }
  const bubbleId = `cite-${id}-${(citeCount += 1)}`;
  const link =
    entry.linkLabel && entry.href
      ? `<a class="cite__link" href="${safeHref(entry.href)}"` +
        (isExternal(entry.href) ? ' target="_blank" rel="noopener noreferrer"' : '') +
        `>${escapeHtml(entry.linkLabel)}</a>`
      : '';
  return (
    '<span class="cite">' +
    `<button type="button" class="cite__mark" aria-expanded="false" aria-controls="${bubbleId}"` +
    ` aria-label="${escapeHtml(`${citations?.label ?? ''} ${label}`.trim())}">${label}</button>` +
    `<span class="cite__bubble" id="${bubbleId}">` +
    `<span class="cite__text">${inline(entry.text, false)}</span>` +
    link +
    '</span>' +
    '</span>'
  );
}

/**
 * Only http(s), mailto, tel, root-relative and in-page targets are allowed.
 * Anything else (notably `javascript:`) collapses to "#".
 */
function safeHref(target: string): string {
  const trimmed = target.trim();
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (/^[#/]/.test(trimmed)) return withBase(trimmed);
  return '#';
}

export function inline(text: string, terms = true, citations?: Citations): string {
  let out = escapeHtml(text);

  // Links first, so emphasis inside a label still renders.
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, target: string) => {
    const term = /^term:(.+)$/.exec(target);
    if (term) return terms ? renderTerm(label, term[1] ?? '') : label;
    const cite = /^cite:(.+)$/.exec(target);
    if (cite) return renderCite(label, cite[1] ?? '', citations);

    const resolved = safeHref(target);
    const external = isExternal(target) && !target.startsWith('#');
    const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${resolved}"${attrs}>${label}</a>`;
  });

  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  // Red emphasis ("So we built one."): colour only, so it combines with bold.
  out = out.replace(/==([^=\n]+)==/g, '<span class="text-accent">$1</span>');

  return out;
}

/** Convenience for the common `paragraphs` field. */
export function inlineAll(texts: readonly string[]): string[] {
  // Not `texts.map(inline)`: that would pass the array index as `terms`.
  return texts.map((text) => inline(text));
}
