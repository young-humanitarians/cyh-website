/**
 * The browser side of the count-up (see countup.ts): counts each number
 * from zero to its value when the element around it is mostly in view, and
 * resets it once that element has left the screen entirely, so it counts
 * again every time the reader comes back to it. Shared by the home page's
 * stats (StatsBlock.astro) and the figures on Theory of Change
 * (NarrativeBlock.astro), so they count alike.
 *
 * An IntersectionObserver, not a scroll listener: the browser reports when
 * an element crosses the thresholds, and nothing runs while the reader
 * scrolls. This is the one piece of motion on the site that is time-based
 * rather than scroll-driven; see design-rules §10.
 *
 * Each number is a `.count__live` element carrying `data-count-to` and,
 * optionally, `data-count-sep`, `data-count-before` and `data-count-after`.
 *
 * When a number has finished counting, the element around it gets
 * `data-counted` (until it is reset) and sends a `countup:done` event; when
 * it is reset on leaving the screen it sends `countup:reset`. Both bubble.
 * Theory of Change's map waits for them, so each time it draws only once
 * the figures above it have landed (NarrativeBlock.astro).
 */
import { countAt, formatCount } from '~/lib/countup';

const DURATION = 2200;
const START_AT = 0.6;

interface Counter {
  card: Element;
  el: HTMLElement;
  to: number;
  frame: number;
  armed: boolean;
}

/** Starts counting the `.count__live` numbers inside each `closest` ancestor. */
export function countUpOnView(closest: string) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const show = (counter: Counter, n: number) => {
    const { countBefore = '', countSep = '', countAfter = '' } = counter.el.dataset;
    counter.el.textContent = countBefore + formatCount(n, countSep) + countAfter;
  };

  const done = (counter: Counter) => {
    counter.card.setAttribute('data-counted', '');
    counter.card.dispatchEvent(new CustomEvent('countup:done', { bubbles: true }));
  };

  const run = (counter: Counter) => {
    cancelAnimationFrame(counter.frame);
    if (reduceMotion.matches) {
      show(counter, counter.to);
      done(counter);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - start) / DURATION, 1);
      show(counter, countAt(t, counter.to));
      if (t < 1) counter.frame = requestAnimationFrame(step);
      else done(counter);
    };
    counter.frame = requestAnimationFrame(step);
  };

  const reset = (counter: Counter, left = false) => {
    cancelAnimationFrame(counter.frame);
    counter.armed = true;
    counter.card.removeAttribute('data-counted');
    show(counter, reduceMotion.matches ? counter.to : 0);
    if (left) counter.card.dispatchEvent(new CustomEvent('countup:reset', { bubbles: true }));
  };

  const counters = new Map<Element, Counter>();
  for (const el of document.querySelectorAll<HTMLElement>('.count__live[data-count-to]')) {
    const card = el.closest(closest);
    if (card) counters.set(card, { card, el, to: Number(el.dataset.countTo), frame: 0, armed: true });
  }

  if (counters.size === 0 || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const counter = counters.get(entry.target);
        if (!counter) continue;
        if (!entry.isIntersecting) {
          reset(counter, true);
        } else if (entry.intersectionRatio >= START_AT && counter.armed) {
          counter.armed = false;
          run(counter);
        }
      }
    },
    { threshold: [0, START_AT] },
  );
  for (const [card, counter] of counters) {
    reset(counter);
    observer.observe(card);
  }
}
