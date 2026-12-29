import { getCollection, type CollectionEntry } from 'astro:content';

type Event = CollectionEntry<'events'>;

/** Newest date first; an event with no known date after those with one. */
const byNewest = (a: Event, b: Event) =>
  (b.data.date?.getTime() ?? -Infinity) - (a.data.date?.getTime() ?? -Infinity) ||
  (a.data.order ?? Infinity) - (b.data.order ?? Infinity);

/** The archive's own order (`order`, 1 first), then newest first. */
const byArchiveOrder = (a: Event, b: Event) =>
  (a.data.order ?? Infinity) - (b.data.order ?? Infinity) || byNewest(a, b);

/** Upcoming events, soonest first; one with no date yet comes last. */
export async function upcomingEvents(): Promise<Event[]> {
  const events = await getCollection('events', ({ data }) => data.status === 'upcoming');
  return events.sort(
    (a, b) =>
      (a.data.date?.getTime() ?? Infinity) - (b.data.date?.getTime() ?? Infinity) ||
      (a.data.order ?? Infinity) - (b.data.order ?? Infinity),
  );
}

/** Past events for the Initiatives archive, in its order. */
export async function archiveEvents(): Promise<Event[]> {
  const events = await getCollection('events', ({ data }) => data.status === 'past' && data.inArchive);
  return events.sort(byArchiveOrder);
}

/**
 * Past events for the old events pages, newest first: all formats but the
 * Summit (which has its own pages there), or one format.
 */
export async function pastEvents(category?: 'enrichment' | 'challenge' | 'other'): Promise<Event[]> {
  const events = await getCollection('events', ({ data }) =>
    data.status === 'past' && (category ? data.category === category : data.category !== 'summit'),
  );
  return events.sort(byNewest);
}
