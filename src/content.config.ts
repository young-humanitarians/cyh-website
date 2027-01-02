import { defineCollection, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Every string that appears on the site is authored here, in src/content/, and
 * edited through Keystatic. Components only lay content out — they never carry
 * copy of their own. keystatic.config.ts mirrors these schemas field for field;
 * change one and you must change the other.
 *
 * Pages are composed from an ordered list of blocks (see `sections` below)
 * rather than from a fixed template. The 2026 revamp asks for too many
 * one-off arrangements — flip cards, a world map, layered circles, an
 * organigram — for a per-template field list to stay honest.
 */

/**
 * An optional string that treats "" as absent.
 *
 * Keystatic writes every field it knows about, including the ones an editor
 * left blank, so without this an untouched "Anchor" field would render as
 * `id=""` and an untouched heading as an empty <h2>. Used for every optional
 * string in this file.
 */
const optionalText = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().optional(),
);

/** A call-to-action button or text link. */
const link = z.object({
  label: z.string(),
  href: z.string(),
});

/** Which button tier a call to action renders as. See docs/design-rules.md §6. */
const actionTier = z.enum(['primary', 'secondary', 'tertiary']).default('primary');

const action = z.object({
  label: z.string(),
  href: z.string(),
  tier: actionTier,
  /**
   * A logo shown in place of the label, in its own colours (e.g. a payment
   * method's official mark): a path under public/images/logos/. The label
   * becomes its alt text. See ActionRow.astro.
   */
  logo: z.preprocess((value) => (value === '' || value === null ? undefined : value), z.string().optional()),
});

/**
 * Section colour theme. Only `white` and `black` are in use on the live site;
 * `bright` exists so a deliberate red band is possible without a code change.
 */
const theme = z.enum(['white', 'black', 'bright']).default('white');

/**
 * A section's background: the page header's options plus `light`, the
 * #F7F7F7 band (design-rules §3), used to set sections apart without black.
 */
const sectionTheme = z.enum(['white', 'light', 'black', 'bright']).default('white');

/** Fields every block shares. */
const blockBase = {
  theme: sectionTheme,
  /** Anchor target, so navigation and in-page links can point at a section. */
  anchor: optionalText,
  heading: optionalText,
  /** Short lead-in under the heading. Inline markdown is allowed. */
  intro: optionalText,
  /**
   * Shown in place of the block's content while that content is still
   * missing — a report PDF, a partner logo, a video URL. Marked visibly as
   * unfinished so nothing incomplete can pass for finished copy.
   */
  placeholder: optionalText,
  /**
   * Leaves the section out of the built page while keeping its settings in
   * the file, so it can be switched back on without being rebuilt.
   */
  hidden: z.boolean().optional(),
};

const seo = z
  .object({
    title: optionalText,
    description: optionalText,
  })
  .optional();

/**
 * Body copy in blocks is an array of paragraphs carrying a restricted inline
 * markdown subset (**bold**, *italic*, [text](href)) rendered by
 * src/lib/inline.ts. Block-level markdown stays in the MDX body.
 */
const paragraphs = z.array(z.string()).default([]);

/** A speaker or coach on the Summit page: name, role and an optional portrait. */
const summitPerson = (image: SchemaContext['image']) =>
  z.object({
    name: z.string(),
    role: optionalText,
    photo: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
  });

/**
 * Sources a block's text cites as `[1](cite:<id>)`: a small red number that
 * opens the reference in a bubble on hover, focus and tap (see inline.ts).
 */
const citationList = z
  .array(
    z.object({
      /** What the text cites it by, as `[1](cite:<id>)`. */
      id: z.string(),
      /** The reference. Inline markup (*italic*, [links](…)) is allowed. */
      text: z.string(),
      linkLabel: optionalText,
      href: optionalText,
    }),
  )
  .default([]);

/**
 * One stage of a pathways diagram: a title, a sentence and an optional
 * illustration.
 *
 * The illustration is a path to a file, written as
 * `../../assets/icons/<file>.png`. In Keystatic it is a plain text field,
 * not an image field: Keystatic's image field only finds files in a folder
 * named after the page (`src/assets/icons/home/`), so it would read these
 * illustrations, which sit directly in `src/assets/icons/`, as missing and
 * drop them the next time the page was saved. A blank field means no
 * illustration. With no `alt`, the illustration is decorative: the title
 * beside it already says what it shows.
 */
const flowStage = (image: SchemaContext['image']) =>
  z.object({
    title: z.string(),
    text: optionalText,
    image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
    alt: optionalText,
  });

/**
 * One page section.
 *
 * Stored as `{ discriminant, value }` because that is the shape Keystatic's
 * conditional field reads and writes — keeping the two in the same shape is
 * what lets a volunteer edit a section in the UI without the file drifting
 * from the schema. Components receive the flattened `{ type, ...value }` form
 * via flattenSections() in src/lib/blocks.ts.
 */
/** One logo in a logo cloud (LogoCloud.astro): the home page's "Featured in". */
const cloudLogo = ({ image }: SchemaContext) =>
  z.object({
    /** The organisation's name, used as the logo's alt text. */
    name: z.string(),
    image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
    /** Display width in px, set by eye so the logos weigh the same. */
    width: z.number().default(110),
    /** "black" for logos with white parts that greyscale would lose. */
    tone: z.enum(['grey', 'black']).default('grey'),
    /** Start a new row with this logo. */
    newRow: z.boolean().default(false),
    /** The organisation's website; the logo links there when set. */
    href: optionalText,
  });

/**
 * One part of a narrative block, in reading order. Stored as
 * { discriminant, value }, the shape Keystatic's conditional field writes.
 */
const narrativePart = (image: SchemaContext['image']) => z.discriminatedUnion('discriminant', [
  z.object({
    discriminant: z.literal('paragraph'),
    /**
     * `centred`: e.g. the question that closes a centred focus.
     * `inset`: indented on both sides, e.g. the sentence that closes Our
     * Theory of Change.
     */
    value: z.object({
      text: z.string(),
      centred: z.boolean().default(false),
      inset: z.boolean().default(false),
    }),
  }),
  /** Larger and red; `**Our mission**` sets the opening words bolder. */
  z.object({ discriminant: z.literal('statement'), value: z.object({ text: z.string() }) }),
  /** An animated SVG from src/assets/animations/, by file name. */
  z.object({
    discriminant: z.literal('animation'),
    value: z.object({ file: z.string() }),
  }),
  /** Equal columns, each under a top rule; stacked on narrow screens. */
  z.object({
    discriminant: z.literal('columns'),
    value: z.object({
      /** Last column's rule and heading in red (the second of two phases). */
      accentLast: z.boolean().default(false),
      /** Justify the column texts; off where narrow columns gape. */
      justify: z.boolean().default(true),
      /**
       * Break long words at line ends. The site otherwise never hyphenates
       * (design-rules §4); the owner allowed it for the Mission & Vision
       * example columns only.
       */
      hyphenate: z.boolean().default(false),
      items: z.array(z.object({ heading: z.string(), text: z.string() })).default([]),
    }),
  }),
  /**
   * Columns that each open with an illustration and then set out points,
   * each a small heading over a paragraph (What is being lost? on Theory of
   * Change). The illustrations are drawn at one scale: see NarrativeBlock.
   */
  z.object({
    discriminant: z.literal('illustratedColumns'),
    value: z.object({
      items: z
        .array(
          z.object({
            heading: z.string(),
            image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
            alt: z.string().default(''),
            points: z.array(z.object({ heading: z.string(), text: z.string() })).default([]),
          }),
        )
        .default([]),
    }),
  }),
  /**
   * A centred composition around one large red phrase: a short lead-in, the
   * phrase under a red rule, a definition, an aside and a small static
   * illustration. Everything but the phrase is optional.
   */
  z.object({
    discriminant: z.literal('focus'),
    value: z.object({
      intro: z.string().default(''),
      title: z.string(),
      text: z.string().default(''),
      aside: z.string().default(''),
      image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
      alt: z.string().default(''),
    }),
  }),
  /**
   * Large red figures, each beside a short line, set against each other
   * with a connecting word between them ("6 in 10 … yet 58% …", Our Theory
   * of Change). Words between numbers in a figure ("in") are set smaller.
   */
  z.object({
    discriminant: z.literal('figures'),
    value: z.object({
      items: z.array(z.object({ figure: z.string(), text: z.string() })).default([]),
      between: z.string().default(''),
    }),
  }),
  /**
   * A heading and a paragraph beside an animated SVG from
   * src/assets/animations/, by file name. The animation plays when it
   * scrolls into view, and again each time it comes back, after any
   * counting figures above it have landed (We can all be humanitarians, Our
   * Theory of Change).
   */
  z.object({
    discriminant: z.literal('premise'),
    value: z.object({ heading: z.string(), text: z.string().default(''), file: z.string().default('') }),
  }),
  /**
   * The interactive path from a starting point through a series of stages
   * (From helplessness to systemic change, Our Theory of Change). The stages
   * are grouped by mechanism (Humanitarian Lens, Skill Activation), and
   * within a mechanism by method (Educate, Exchange, Empower), shown as red
   * bars over their stages. Each stage carries the challenge and the
   * response for the step that leads into it; selecting the stage shows
   * them. `start` is the first stage, which no step leads into.
   */
  z.object({
    discriminant: z.literal('journey'),
    value: z.object({
      heading: z.string().default(''),
      text: z.string().default(''),
      start: z.string(),
      hint: z.string().default(''),
      phoneHint: z.string().default(''),
      challengeLabel: z.string().default(''),
      responseLabel: z.string().default(''),
      mechanisms: z
        .array(
          z.object({
            name: z.string(),
            text: z.string().default(''),
            icon: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
            methods: z
              .array(
                z.object({
                  name: z.string(),
                  stages: z
                    .array(
                      z.object({
                        name: z.string(),
                        challenge: z.string().default(''),
                        response: z.string().default(''),
                      }),
                    )
                    .default([]),
                }),
              )
              .default([]),
          }),
        )
        .default([]),
    }),
  }),
  /** Three small dots, red between black: a pause before what follows. */
  z.object({ discriminant: z.literal('pause'), value: z.unknown().optional() }),
  /** A bold closing paragraph. */
  z.object({ discriminant: z.literal('closing'), value: z.object({ text: z.string() }) }),
  z.object({
    discriminant: z.literal('actions'),
    value: z.object({ actions: z.array(action).default([]) }),
  }),
]);

const block = ({ image }: SchemaContext) =>
  z.discriminatedUnion('discriminant', [
    /** Running copy, optionally as a large standalone statement. */
    z.object({
      discriminant: z.literal('text'),
      value: z.object({
        ...blockBase,
        variant: z.enum(['default', 'statement', 'lead', 'columns']).default('default'),
        /**
         * A short opening line above the body, set bolder and a little
         * larger ("A movement of Zuversicht."). Takes inline markup, so a
         * glossary term in it keeps its pop-up.
         */
        opening: optionalText,
        /**
         * `large`: the opening line at --t-lg, between the page title and
         * body text, e.g. the line under the Summit page's hero.
         */
        openingSize: z.enum(['default', 'large']).default('default'),
        body: paragraphs,
        /** Justify the body paragraphs (not the opening line). */
        justify: z.boolean().default(false),
        /**
         * Two-column style only: how many paragraphs go in the left column,
         * the rest going in the right. 0 lets the browser balance them.
         */
        columnSplit: z.number().int().min(0).default(0),
        /**
         * A small picture under the last paragraph, centred in its column
         * (the CYH logo under Our Story). Kept modest in size: it balances
         * the text, it does not illustrate it.
         */
        figure: z
          .object({
            image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
            alt: optionalText,
          })
          .optional(),
        items: z.array(z.string()).default([]),
        actions: z.array(action).default([]),
        /** Centre the buttons under the text rather than aligning them left. */
        centreActions: z.boolean().default(false),
        /**
         * A YouTube video beside the text: right of it on wide screens,
         * below it on narrow ones. Only shown when `embedUrl` is set. The
         * thumbnail is stored locally and YouTube's player loads only when
         * the reader presses play (see VideoEmbed.astro).
         */
        video: z
          .object({
            /** Privacy-mode embed URL: https://www.youtube-nocookie.com/embed/<id> */
            embedUrl: optionalText,
            title: optionalText,
            credit: optionalText,
            thumbnail: image().nullish(),
          })
          .optional(),
      }),
    }),

    /**
     * A term the reader can open for a definition — "Zuversicht",
     * "humanitarian culture". Renders as a native <details>, so it works
     * without JavaScript and is announced correctly by screen readers.
     */
    z.object({
      discriminant: z.literal('explainer'),
      value: z.object({
        ...blockBase,
        term: z.string(),
        summary: z.string(),
        body: paragraphs,
      }),
    }),

    /**
     * A grid of cards. `variant` picks the presentation:
     *   plain    — a plain card
     *   flip     — reveals `back` on hover and on focus
     *   numbered — an ordered sequence of steps
     *   bubbles  — circular, for three-up conceptual splits
     *   layers   — stacked/nested, for Values / Practices / Institutions
     */
    z.object({
      discriminant: z.literal('cards'),
      value: z.object({
        ...blockBase,
        variant: z.enum(['plain', 'flip', 'numbered', 'bubbles', 'layers']).default('plain'),
        items: z
          .array(
            z.object({
              title: z.string(),
              subtitle: optionalText,
              text: optionalText,
              /** Shown on the reverse of a flip card. */
              back: optionalText,
              href: optionalText,
            }),
          )
          .default([]),
        actions: z.array(action).default([]),
      }),
    }),

    /** Impact numbers. */
    z.object({
      discriminant: z.literal('stats'),
      value: z.object({
        ...blockBase,
        items: z
          .array(z.object({ value: z.string(), label: z.string() }))
          .default([]),
        actions: z.array(action).default([]),
      }),
    }),

    /** Sourced evidence, with the source as a link rather than a bracket. */
    z.object({
      discriminant: z.literal('evidence'),
      value: z.object({
        ...blockBase,
        items: z
          .array(
            z.object({
              text: z.string(),
              source: z.string(),
              href: optionalText,
            }),
          )
          .default([]),
      }),
    }),

    /**
     * Running copy with a compact interactive chart between its paragraphs:
     * a stacked area chart of up to four series over the years, revealed
     * left to right the first time it comes into view, with a readout of
     * each year on hover, tap and arrow keys. See ChartBlock.astro.
     */
    z.object({
      discriminant: z.literal('chart'),
      value: z.object({
        ...blockBase,
        /** Paragraphs above the chart and below it. */
        before: paragraphs,
        after: paragraphs,
        justify: z.boolean().default(false),
        /** Sources the paragraphs and the chart title cite as `[1](cite:<id>)`. */
        citations: citationList,
        chart: z.object({
          /** Shown above the chart. May end in a citation, `[1](cite:<id>)`. */
          title: optionalText,
          /** What the chart shows, for screen readers ("State-based conflicts"). */
          label: optionalText,
          /** Series names, bottom of the stack first. At most four. */
          series: z.array(z.string()).max(4).default([]),
          /**
           * One line per year: the year, then one whole number per series,
           * comma-separated ("2025, 0, 8, 22, 35").
           */
          data: z.string().default(''),
          /** First years of the date-range buttons; each runs to the last year. */
          ranges: z.array(z.number().int()).default([]),
          /** The figures in words, for readers without JavaScript. */
          summary: optionalText,
          /** How to explore the chart. */
          note: optionalText,
          /** The source, under the chart. Inline markup and links allowed. */
          source: optionalText,
        }),
      }),
    }),

    /**
     * The CYH Effect (Theory of Change, Section 4): a formula of illustrated
     * terms ("Humanitarian Lens + Skill Activation + Sphere of Influence =
     * The CYH Effect"), then two short passages beside Rhea Schmid's
     * illustration, which paints itself as a 56-second animation with a
     * player and opens larger once finished. See EffectBlock.astro. The
     * animation's artwork is fixed in the component, not chosen here: the
     * engine is registered to those exact images.
     */
    z.object({
      discriminant: z.literal('effect'),
      value: z.object({
        ...blockBase,
        /** The whole formula in words, for screen readers. */
        formulaLabel: optionalText,
        /** The formula's terms, in order; the last one is the result, after "=". */
        terms: z
          .array(
            z.object({
              label: z.string(),
              image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
            }),
          )
          .default([]),
        /** Short passages beside the illustration: a heading and a paragraph each. */
        story: z.array(z.object({ heading: z.string(), text: z.string() })).default([]),
        /** The finished illustration, described (also shown without JavaScript). */
        illustrationAlt: optionalText,
        /** The animation, described for screen readers. */
        animationLabel: optionalText,
        /** Alt texts in the enlarged viewer: the full circle, the full journey. */
        circleAlt: optionalText,
        journeyAlt: optionalText,
      }),
    }),

    /**
     * A centred closing band: heading, a short line, a row of small
     * illustrations with labels, and buttons. The illustrations come from
     * one sprite sheet, a grid of equal cells (`columns` × `rows`); each item
     * names its cell, counted from 1 along the top row, then the next. See
     * ContextsBlock.astro.
     */
    z.object({
      discriminant: z.literal('contexts'),
      value: z.object({
        ...blockBase,
        sprite: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
        columns: z.number().int().min(1).default(3),
        rows: z.number().int().min(1).default(2),
        /** For screen readers: what the row of illustrations is. */
        listLabel: optionalText,
        items: z
          .array(
            z.object({
              /** A line break in the label is kept. */
              label: z.string(),
              cell: z.number().int().min(1),
            }),
          )
          .default([]),
        actions: z.array(action).default([]),
      }),
    }),

    /**
     * One initiative on the Initiatives page: a lead line, paragraphs, an
     * optional note, buttons, and a picture beside the text, with optional
     * people (round portraits) and a list of outside links below. See
     * InitiativeBlock.astro.
     */
    z.object({
      discriminant: z.literal('initiative'),
      value: z.object({
        ...blockBase,
        /** A large first line under the heading. */
        lead: optionalText,
        body: paragraphs,
        /** A short marked line under the text, e.g. "More to come in 2027." */
        note: optionalText,
        /**
         * Rows that open one by one under the text (CYH Lab): a title, then
         * paragraphs, a bulleted list and a small note, each optional.
         */
        disclosures: z
          .array(
            z.object({
              title: z.string(),
              body: paragraphs,
              items: z.array(z.string()).default([]),
              note: optionalText,
            }),
          )
          .default([]),
        actions: z.array(action).default([]),
        /** A small line under the buttons, e.g. a file's edition and size. */
        actionNote: optionalText,
        media: z
          .object({
            image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
            alt: optionalText,
            /** Inline markdown; a line break is kept. */
            caption: optionalText,
            /** A bold line above the caption, with a date beside it. */
            captionTitle: optionalText,
            captionDate: optionalText,
            /** start: the picture left of the text; end: right of it. */
            position: z.enum(['start', 'end']).default('end'),
            /**
             * photo: fills its column; illustration: up to 455px, drawn on the
             * background; cover: a square up to 290px; narrow: a photo in a
             * narrower column (60/40 with the text), centred on the section
             * heading and text, the heading then sitting in the text column
             * on one line.
             */
            size: z.enum(['photo', 'illustration', 'cover', 'narrow']).default('photo'),
          })
          .optional(),
        people: z
          .object({
            heading: optionalText,
            items: z
              .array(
                z.object({
                  name: z.string(),
                  role: optionalText,
                  photo: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
                  /** A short biography, opened from the name and the portrait. */
                  bio: optionalText,
                }),
              )
              .default([]),
          })
          .optional(),
        links: z
          .object({
            heading: optionalText,
            items: z
              .array(z.object({ title: z.string(), description: optionalText, href: z.string() }))
              .default([]),
          })
          .optional(),
      }),
    }),

    /**
     * The Initiatives page's Events section: the intro, the upcoming events
     * from the events collection, each
     * as a large feature, then a short section per event format. A format
     * with a `filter` links to the Past Events archive with that category
     * selected. See EventsBlock.astro.
     */
    z.object({
      discriminant: z.literal('events'),
      value: z.object({
        ...blockBase,
        upcomingHeading: optionalText,
        /** A line under "Upcoming events". */
        upcomingNote: optionalText,
        /** The link from "Upcoming events" to the whole archive. */
        pastLinkLabel: optionalText,
        /** The anchor of the Past Events section the links jump to. */
        archiveAnchor: z.string().default('past-events'),
        /** Small line above an upcoming event's title, e.g. "Our flagship event". */
        featureLabel: optionalText,
        /** The button to an upcoming event's own page. */
        featureAction: optionalText,
        formatsHeading: optionalText,
        formats: z
          .array(
            z.object({
              anchor: optionalText,
              title: z.string(),
              text: optionalText,
              image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
              alt: optionalText,
              /** Shown, marked as missing, while there is no photo. */
              placeholder: optionalText,
              /** The archive category the link selects; none, no link. */
              filter: z.enum(['', 'summit', 'challenge', 'enrichment', 'other']).default(''),
              linkLabel: optionalText,
            }),
          )
          .default([]),
      }),
    }),

    /**
     * The Initiatives page's Past Events archive: every past event in the
     * events collection as a card in a row that scrolls
     * sideways, with category filters, arrows, and automatic advancing that
     * pauses on hover, focus and request. A card opens the event's full text
     * and photos; a past Summit links to its edition page instead. See
     * EventArchiveBlock.astro.
     */
    z.object({
      discriminant: z.literal('eventArchive'),
      value: z.object({
        ...blockBase,
        /** For screen readers: the filter buttons, and the row of cards. */
        filtersLabel: optionalText,
        listLabel: optionalText,
        /** "All" and one per category, in the order shown. */
        filters: z
          .array(
            z.object({
              category: z.enum(['all', 'summit', 'challenge', 'enrichment', 'other']),
              label: z.string(),
            }),
          )
          .default([]),
        /** Read out after filtering. Keep {count}. */
        countOne: z.string().default('{count} past event'),
        countMany: z.string().default('{count} past events'),
        emptyText: optionalText,
        /** A past Summit's link. Keep {year}. */
        editionLabel: z.string().default('View Summit {year}'),
        closeLabel: z.string().default('Close event details'),
      }),
    }),

    /**
     * Partner logos, pulled from the `partners` collection by category.
     * `variant` picks the presentation:
     *   grid     — a logo per box, for long lists such as Summit partners
     *   featured — one card per partner: logo, the block's heading and intro,
     *              and a button to the partner's own website
     *   strip    — a compact row of smaller logos, no boxes
     * `lift` makes linked logos rise slightly on hover and focus.
     */
    z.object({
      discriminant: z.literal('logos'),
      value: z.object({
        ...blockBase,
        variant: z.enum(['grid', 'featured', 'strip']).default('grid'),
        lift: z.boolean().default(false),
        category: z.enum(['founding', 'strategic', 'summit', 'general']).optional(),
        actions: z.array(action).default([]),
      }),
    }),

    /** Embedded video. `embedUrl` must be a privacy-mode embed URL. */
    z.object({
      discriminant: z.literal('videos'),
      value: z.object({
        ...blockBase,
        items: z
          .array(
            z.object({
              title: z.string(),
              text: optionalText,
              embedUrl: z.string(),
            }),
          )
          .default([]),
      }),
    }),

    /** Photography. */
    z.object({
      discriminant: z.literal('gallery'),
      value: z.object({
        ...blockBase,
        items: z
          .array(
            z.object({
              image: image(),
              alt: z.string(),
              caption: optionalText,
            }),
          )
          .default([]),
      }),
    }),

    /**
     * World map of the countries CYH members come from, built at build time
     * from the `country` field on team entries. No client-side map library.
     */
    z.object({
      discriminant: z.literal('map'),
      value: z.object({
        ...blockBase,
        note: optionalText,
        stats: z
          .array(z.object({ value: z.string(), label: z.string() }))
          .default([]),
      }),
    }),

    /** The CYH organigram: departments, teams, people. */
    z.object({
      discriminant: z.literal('organigram'),
      value: z.object({
        ...blockBase,
        note: optionalText,
      }),
    }),

    /** Lists entries from another collection. */
    z.object({
      discriminant: z.literal('collection'),
      value: z.object({
        ...blockBase,
        source: z.enum([
          'events-upcoming',
          'events-past',
          'events-category',
          'team',
          'advisory-board',
          'directory',
          'press',
          'podcast',
          'summits',
          'impact-stories',
          'reports',
          'initiatives',
        ]),
        /** Only for source "events-category". */
        category: z.enum(['enrichment', 'challenge', 'other']).optional(),
        /** Cap the number shown; 0 means all. */
        limit: z.number().default(0),
        /**
         * Only for source "advisory-board": "carousel" shows the portraits in
         * a scrolling row that opens one profile at a time beneath it.
         */
        layout: z.enum(['grid', 'carousel', 'cards']).default('grid'),
        /**
         * Only for source "directory": text shown under the filters while
         * this department or team is selected. Groups without an entry get
         * none.
         */
        groupDescriptions: z
          .array(z.object({ group: z.string(), heading: optionalText, text: z.string() }))
          .default([]),
        actions: z.array(action).default([]),
      }),
    }),

    /** Ways to give. */
    z.object({
      discriminant: z.literal('donation'),
      value: z.object({
        ...blockBase,
        methods: z
          .array(
            z.object({
              title: z.string(),
              text: optionalText,
              details: z
                .array(z.object({ label: optionalText, value: z.string() }))
                .default([]),
              action: link.optional(),
            }),
          )
          .default([]),
      }),
    }),

    /**
     * A centred diagram that flows down the page: a starting stage, a
     * central stage drawn inside a ring, two parallel pathways and the
     * outcome they share, joined by a red line (the home page's Skill
     * Activation). Always on the light #F7F7F7 background, so it has no
     * `theme`. See PathwaysBlock.astro.
     */
    z.object({
      discriminant: z.literal('pathways'),
      value: z.object({
        anchor: optionalText,
        /** Centred line above the diagram, set like a text block's opening line. */
        heading: optionalText,
        start: flowStage(image),
        /** Shown inside the ring, at the centre of the diagram. */
        centre: flowStage(image),
        /** Small label where the line splits, e.g. "Two pathways". */
        branchLabel: optionalText,
        /** Exactly two: the line splits into two columns and joins again. */
        pathways: z.array(flowStage(image)).length(2),
        outcome: z.object({ title: z.string(), text: optionalText }),
        /** Statement under the diagram, above the buttons. */
        closing: optionalText,
        actions: z.array(action).default([]),
      }),
    }),

    /**
     * One edition of the Young Humanitarian Summit on the Previous Editions
     * page: the title, its theme, dates and place, an introduction beside a
     * photo, and five subsections that open one by one (speakers, programme,
     * recap video, photo gallery, partners). The subsections' content is
     * added edition by edition; until then each says it is still to come.
     * See SummitEditionBlock.astro.
     */
    z.object({
      discriminant: z.literal('summitEdition'),
      value: z.object({
        ...blockBase,
        /** The edition's theme, under the title. */
        subheading: optionalText,
        /** Dates and place, e.g. "27–29 March 2026 · Geneva & online". */
        meta: optionalText,
        body: paragraphs,
        /**
         * Up to three photos beside the introduction, shown as prints
         * (EditionPostcards.astro). Each is cropped to 4:3 around its focal
         * point (percent from the left and from the top); an entry without
         * an image shows a marked gap until a photo is chosen.
         */
        photos: z
          .array(
            z.object({
              image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
              alt: optionalText,
              focusX: z.number().int().min(0).max(100).nullish().transform((v) => v ?? 50),
              focusY: z.number().int().min(0).max(100).nullish().transform((v) => v ?? 50),
            }),
          )
          .max(3)
          .default([]),
        /**
         * Speakers & Moderators, in the order shown. Roles are as they were
         * at that edition and are not updated later.
         */
        speakers: z
          .array(
            z.object({
              name: z.string(),
              role: optionalText,
              photo: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
              /** Photographer credit, shown under the role. */
              credit: optionalText,
            }),
          )
          .default([]),
        /**
         * Programme & Workshops: one card per workshop, in the order shown,
         * and links to the printed programmes (e.g. PDFs in
         * public/downloads/). `format` is kept for reference; the cards
         * are not grouped by it.
         */
        workshops: z
          .array(
            z.object({
              title: z.string(),
              facilitator: optionalText,
              description: optionalText,
              image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
              imageAlt: optionalText,
              /** `contain` shows the whole image (artwork with text, collages) instead of cropping it to 4:3. */
              imageFit: z.enum(['cover', 'contain']).default('cover'),
              format: z.enum(['in-person', 'online']).optional(),
            }),
          )
          .default([]),
        /**
         * Evening Events: special events beside the workshops (a screening,
         * a performance), shown as the same cards under their own heading in
         * Programme & Workshops. `subtitle` is what and when, e.g.
         * "Film screening and Q&A · Friday, 21 March 2025".
         */
        events: z
          .array(
            z.object({
              title: z.string(),
              subtitle: optionalText,
              description: optionalText,
              image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
              imageAlt: optionalText,
              imageFit: z.enum(['cover', 'contain']).default('cover'),
            }),
          )
          .default([]),
        programmeLinks: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
        /**
         * Photo Gallery: the name of a folder in
         * src/assets/pages/previous-editions/, e.g. gallery-2026. Every
         * photo in it is shown, in file-name order.
         */
        galleryFolder: optionalText,
        /** Shows the gallery's photos last file name first, e.g. Sunday before Saturday. */
        galleryReverse: z.boolean().default(false),
        /** A small line under the gallery, e.g. the photographer. Inline markdown, links included. */
        galleryCredit: optionalText,
        /**
         * Partners & Supporters: one logo per partner, in this order, each
         * linking to the partner's website. Shown in greyscale until hovered
         * or focused. `tone: light` darkens a pale logo (e.g. a pastel
         * wordmark) so it stays legible in greyscale.
         */
        partners: z
          .array(
            z.object({
              name: z.string(),
              logo: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
              href: optionalText,
              tone: z.enum(['normal', 'light']).default('normal'),
            }),
          )
          .default([]),
        /**
         * Recap Video. A video file in public/videos/recaps/ (`video`, with an MP4
         * `videoFallback` for a WebM in AV1) takes precedence; until there is
         * one, `embed` shows a hosted player (e.g. LinkedIn) and `link` opens
         * the video where it is hosted.
         */
        recap: z
          .object({
            title: optionalText,
            video: optionalText,
            videoFallback: optionalText,
            /* Keystatic saves an empty URL field as null. */
            embed: z.preprocess((value) => (value === '' || value === null ? undefined : value), z.string().optional()),
            link: z.preprocess((value) => (value === '' || value === null ? undefined : value), z.string().optional()),
            linkLabel: optionalText,
          })
          .optional(),
      }),
    }),

    /**
     * Key facts about something still being planned: a centred heading and
     * text, a row of labelled fields (Date, Venue, Theme) between two rules,
     * and a closing note. The Summit page's Young Humanitarian Summit 2027.
     * See FactsBlock.astro.
     */
    z.object({
      discriminant: z.literal('facts'),
      value: z.object({
        ...blockBase,
        body: paragraphs,
        items: z
          .array(z.object({ label: z.string(), value: z.string() }))
          .default([]),
        /** A smaller line under the fields. */
        note: optionalText,
      }),
    }),
    /**
     * The coming Summit edition on the Summit page (YHS 2027): heading and
     * dates, an opening statement beside the introduction, the preliminary
     * programme as a timeline of sessions, speakers, coaches, the Skill
     * Activation Fair, what follows the Summit, and how to join. Every part
     * is optional and shows only when filled in. See SummitUpcomingBlock.astro.
     */
    z.object({
      discriminant: z.literal('summitUpcoming'),
      value: z.object({
        ...blockBase,
        /** Lines set on the right of the heading on wide screens, e.g. the dates and the place. */
        meta: z.array(z.string()).default([]),
        /**
         * An animated SVG from src/assets/animations/, by file name, drawn
         * above the small red line. It plays when it scrolls into view.
         */
        animation: optionalText,
        /** Small red line above the statement, e.g. "YHS 2027: Skill Activation". */
        eyebrow: optionalText,
        /** Large statement beside the introduction. `==red==` sets words in red. */
        statement: optionalText,
        body: paragraphs,
        programme: z
          .object({
            heading: optionalText,
            days: z
              .array(
                z.object({
                  /** e.g. "Friday, 12 March · Evening". */
                  date: z.string(),
                  /** `==red==` sets words in red. */
                  headline: optionalText,
                  intro: optionalText,
                  sessions: z
                    .array(
                      z.object({
                        title: z.string(),
                        description: optionalText,
                        /** Confirmed speakers, shown under the title even while the entry is closed. */
                        speakers: z
                          .array(z.object({ name: z.string(), role: optionalText }))
                          .default([]),
                      }),
                    )
                    .default([]),
                }),
              )
              .default([]),
          })
          .default({ days: [] }),
        speakers: z
          .object({
            heading: optionalText,
            people: z.array(summitPerson(image)).default([]),
          })
          .default({ people: [] }),
        groups: z
          .object({
            heading: optionalText,
            body: paragraphs,
            coachesHeading: optionalText,
            coaches: z.array(summitPerson(image)).default([]),
          })
          .default({ body: [], coaches: [] }),
        fair: z
          .object({
            heading: optionalText,
            body: paragraphs,
            challengesTitle: optionalText,
            challengesText: optionalText,
            skillsTitle: optionalText,
            skillsText: optionalText,
            /** The red line the two columns lead to. */
            result: optionalText,
            organisationsHeading: optionalText,
            organisations: z
              .array(
                z.object({
                  name: z.string(),
                  logo: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
                  href: optionalText,
                }),
              )
              .default([]),
          })
          .default({ body: [], organisations: [] }),
        beyond: z
          .object({
            heading: optionalText,
            body: paragraphs,
            steps: z.array(z.object({ title: z.string(), text: optionalText })).default([]),
            /** Set smaller, e.g. that the rules are still being finalised. */
            note: optionalText,
          })
          .default({ body: [], steps: [] }),
        closing: z
          .object({
            heading: optionalText,
            body: paragraphs,
          })
          .default({ body: [] }),
      }),
    }),

    /**
     * A heading and text about partnering, a captioned row of partner logos
     * in greyscale that take their colours on hover, and links under them.
     * The Summit page's "Partner with the Summit". See
     * PartnerHighlightBlock.astro.
     */
    z.object({
      discriminant: z.literal('partnerHighlight'),
      value: z.object({
        ...blockBase,
        body: paragraphs,
        justify: z.boolean().default(false),
        /** Small line above the logos. */
        caption: optionalText,
        logos: z.array(cloudLogo({ image })).default([]),
        links: z.array(link).default([]),
      }),
    }),

    /**
     * A compact, centred row of media logos ("Featured in"), shown muted in
     * greyscale, with a quiet text link under them. Always on the light
     * #F7F7F7 background, so it has no `theme`. See PressBlock.astro.
     */
    z.object({
      discriminant: z.literal('press'),
      value: z.object({
        anchor: optionalText,
        heading: optionalText,
        logos: z.array(cloudLogo({ image })).default([]),
        link: link.optional(),
      }),
    }),

    /**
     * Partners side by side, in equal columns: the partnership ("Founding
     * Partner"), logo, name, description and a "Visit <domain> →" link. The Who We Are page's founding and
     * strategic partners. See PartnerColumnsBlock.astro.
     */
    z.object({
      discriminant: z.literal('partnerColumns'),
      value: z.object({
        ...blockBase,
        /**
         * A heading under the columns that introduces the next group of
         * partners. With it, the red line between the columns runs on down
         * and branches into an upside-down T above it.
         */
        bridge: optionalText,
        /** Body text under the bridge heading, as wide as the two columns. */
        bridgeText: optionalText,
        /**
         * Partner logos under that text, in a carousel (LogoCarousel.astro),
         * in their own colours at one shared height.
         */
        logos: z
          .array(
            z.object({
              /** The organisation's name, used as the logo's alt text. */
              name: z.string(),
              image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
            }),
          )
          .default([]),
        /**
         * A closing feature under the logos and the red line: a heading,
         * text and link on the left, photos on the right in a loose
         * collage (PhotoCollage.astro) that open larger on click.
         */
        feature: z
          .object({
            heading: optionalText,
            text: optionalText,
            link: link.optional(),
            photos: z.array(z.object({ image: image(), alt: z.string() })).default([]),
          })
          .optional(),
        /**
         * The section's last word, centred: a heading, an animated SVG from
         * src/assets/animations/ (named by file) and buttons.
         */
        closing: z
          .object({
            heading: optionalText,
            /** A file name in src/assets/animations/, e.g. cyh-handshake-animated.svg. */
            animation: optionalText,
            actions: z.array(action).default([]),
          })
          .optional(),
        partners: z
          .array(
            z.object({
              /** The kind of partnership, at the head of the column. */
              label: optionalText,
              /** The partner's full name: the logo's alt text. */
              name: z.string(),
              logo: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
              /** Display width in px, set by eye so the logos weigh the same. */
              width: z.number().default(220),
              /**
               * Sideways shift in px, set by eye, for a logo whose weight
               * sits off its centre (a heavy emblem on one side) and so
               * looks off-centre though it is not. Positive moves it right.
               */
              nudge: z.number().default(0),
              text: z.string(),
              /** The partner's website; the link reads "Visit <domain> →". */
              href: optionalText,
            }),
          )
          .default([]),
      }),
    }),

    /**
     * A section that reads top to bottom as one piece: paragraphs, red
     * statements, animated illustrations, columns, a pause and buttons, in
     * the order given (Mission & Vision on Who We Are). Paragraphs can cite
     * a source as `[1](cite:<id>)`, which opens the matching citation in a
     * bubble.
     */
    z.object({
      discriminant: z.literal('narrative'),
      value: z.object({
        ...blockBase,
        /**
         * `large` (body + 2px, justified) is Who We Are's text; `body` (the
         * site's body size, ragged right) matches the chart section above it
         * on Theory of Change.
         */
        text: z.enum(['large', 'body']).default('large'),
        parts: z.array(narrativePart(image)).default([]),
        citations: citationList,
      }),
    }),

    /**
     * Volunteering on Get Involved: an introduction with the application
     * button, an optional team quiz on a #F7F7F7 band, and the teams as
     * expandable cards. Three sections in one block, because the quiz's
     * results open the cards. See VolunteerBlock.astro.
     */
    /**
     * Routes: equal columns, each a heading, a small illustration, a short
     * text, an optional text link and a button. Borderless and centred; the
     * Partner section of Get Involved. See RoutesBlock.astro.
     */
    z.object({
      discriminant: z.literal('routes'),
      value: z.object({
        ...blockBase,
        items: z
          .array(
            z.object({
              heading: z.string(),
              image: z.preprocess((value) => (value === '' ? undefined : value), image().optional()),
              /** Alt text; leave empty when the drawing only decorates the heading. */
              alt: optionalText,
              text: optionalText,
              link: z.object({ label: z.string(), href: z.string() }).optional(),
              action: action.optional(),
            }),
          )
          .default([]),
      }),
    }),

    z.object({
      discriminant: z.literal('volunteer'),
      value: z.object({
        ...blockBase,
        body: paragraphs,
        /** The application button. Its href is the one place to change when the form exists. */
        apply: action.optional(),
        /** The line under the button, e.g. "**Not sure which team to join?** [Take our quiz](#cyh-quiz) or …". */
        explore: optionalText,
        quiz: z.object({
          anchor: z.string().default('cyh-quiz'),
          heading: z.string(),
          intro: optionalText,
          /** "8 questions · 2 minutes · No wrong answers". */
          meta: optionalText,
          noscript: optionalText,
          start: z.string(),
          next: z.string(),
          finish: z.string(),
          back: z.string(),
          /** "Question {n} of {total}". */
          progress: z.string(),
          exploreTeams: z.string(),
          questions: z
            .array(
              z.object({
                prompt: z.string(),
                options: z.array(
                  z.object({
                    label: z.string(),
                    /** Ids of the teams this answer gives a point to. */
                    teams: z.array(z.string()).default([]),
                  }),
                ),
              }),
            )
            .default([]),
          bonus: z.object({
            progress: z.string(),
            heading: z.string(),
            intro: optionalText,
            prompt: z.string(),
            /** "Show more possibilities ({count})". */
            more: z.string(),
            surprise: z.string(),
          }),
          result: z.object({
            primary: z.string(),
            secondary: z.string(),
            /** "Explore {team}". */
            exploreTeam: z.string(),
            noteHeading: z.string(),
            note: optionalText,
            exploreAll: z.string(),
            retake: z.string(),
          }),
        }),
        teams: z.object({
          anchor: z.string().default('teams'),
          heading: z.string(),
          intro: optionalText,
          /** How many cards show before "See all teams". */
          initial: z.number().int().positive().default(6),
          showAll: z.string(),
          showFewer: z.string(),
          close: z.string(),
          items: z
            .array(
              z.object({
                /** Stable id: the card is #team-<id>, and quiz answers name it. */
                id: z.string(),
                name: z.string(),
                department: z.string(),
                teaser: z.string(),
                description: paragraphs,
                archetype: z.string(),
                /** The quiz result text. */
                result: z.string(),
                /** The team's answer in the quiz's bonus question. */
                bonus: z.string(),
              }),
            )
            .default([]),
        }),
      }),
    }),

    /** A closing call to action, usually on a black band. */
    z.object({
      discriminant: z.literal('cta'),
      value: z.object({
        ...blockBase,
        body: paragraphs,
        actions: z.array(action).default([]),
      }),
    }),
  ]);

/** Editorial pages. Prose lives in the MDX body; structure lives in `sections`. */
const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '**/*.mdx' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      /**
       * `home` gets its own route; everything else renders at /<id>.
       * `utility` is for legal pages (Imprint, Data Protection): the plain
       * title and body copy in a narrower 720px column, nothing else.
       */
      template: z.enum(['home', 'default', 'utility']).default('default'),
      seo,
      /** Hides the page from the build. Used for unfinished revamp pages. */
      draft: z.boolean().default(false),
      hero: z
        .object({
          eyebrow: optionalText,
          heading: optionalText,
          lead: optionalText,
          image: image().optional(),
          /** Required whenever an image is set; describes it for screen readers. */
          imageAlt: optionalText,
          /**
           * A silent looping video in place of the image, as a path under
           * public/, e.g. /videos/cyh-intro-lights.mp4. Takes precedence over
           * `image`. Shown at a 3:1 band, uncropped for a 3:1 file.
           */
          video: optionalText,
          /**
           * The same video as an MP4, for browsers that cannot play `video`.
           * Needed when `video` is a WebM in AV1, which older Safari cannot
           * decode. Browsers take the first file they can play.
           */
          videoFallback: optionalText,
          /**
           * What the video shows, for screen readers. Leave empty only if the
           * video is purely decorative; it is then hidden from them.
           */
          videoLabel: optionalText,
          /**
           * Which part of the hero image stays visible. The banner is a slim
           * band across a tall photo, so most of the frame is cropped away;
           * this says what the band should be centred on. See PageHeader.astro.
           */
          focus: z
            .enum([
              'top',
              'upper',
              'upper-middle',
              'middle',
              'lower-middle',
              'lower',
              'bottom',
            ])
            .default('middle'),
          /**
           * An exact focal point in percent, across and down the photo.
           * Either one set overrides `focus`. See PageHeader.astro.
           */
          focusX: z.number().int().min(0).max(100).nullish(),
          focusY: z.number().int().min(0).max(100).nullish(),
          /**
           * The page title in white over the bottom of a taller photo band,
           * instead of a slim band with the title below it. Photos only,
           * not video.
           */
          titleOnImage: z.boolean().default(false),
          /**
           * With the title on the image: white text on a dark wash (`dark`,
           * for photographs) or black text on a white wash (`light`, for
           * drawings on a white ground).
           */
          overlayTone: z.enum(['dark', 'light']).default('dark'),
          /** Holds the hero image still instead of drifting on scroll. */
          still: z.boolean().default(false),
          actions: z.array(action).default([]),
          /**
           * Optional attention strip laid across the hero image, repeating
           * its text as it scrolls. See docs/design-rules.md §10 — this is a
           * recorded exception to the no-marquee rule, carried over from the
           * live site. Leave `text` empty and no strip is rendered.
           */
          ticker: z
            .object({
              text: optionalText,
              href: optionalText,
            })
            .optional(),
          theme,
        })
        .optional(),
      /** Renders the MDX body. Omit to use `sections` only. */
      showBody: z.boolean().default(true),
      /**
       * A floating list of the page's sections beside them, highlighting the
       * one being read. Each entry names a section by its `anchor`.
       */
      sideNav: z.array(z.object({ label: z.string(), anchor: z.string() })).default([]),
      sections: z.array(block({ image })).default([]),
      order: z.number().default(0),
    }),
});

/** Press coverage, broadcasts and podcast appearances. */
const news = defineCollection({
  loader: glob({ base: './src/content/news', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    outlet: optionalText,
    /** Free text as printed, e.g. "May 2025". */
    dateLabel: z.string(),
    /** Machine-readable date, used only for sorting. */
    date: z.coerce.date(),
    section: z.enum(['press', 'podcast']),
    links: z.array(link).default([]),
  }),
});

/**
 * Every CYH event, upcoming and past: the one source for the Initiatives
 * page (its upcoming features and the Past Events archive) and for the old
 * events pages. One MDX file each; the body is the full description.
 * Seeded in Pass 3 of the Initiatives page (December 2026) from the owner's
 * events.json, merged with the entries that were already here.
 *
 * - `status` says upcoming or past; `category` the format. Retiring an
 *   event means setting status to past (see CLAUDE.md).
 * - `date` is only for sorting and may be unknown: an unknown date stays
 *   empty rather than guessed. `order` sets the archive's order, 1 first;
 *   entries without one follow, newest date first.
 * - `summary` is the card's text; the full description is the body.
 * - A past Summit's card links to `editionUrl` instead of opening details.
 * - `inArchive: false` keeps an entry out of the Initiatives archive (the
 *   2024 panel discussion, which belongs with talks on the Impact page).
 */
const events = defineCollection({
  loader: glob({ base: './src/content/events', pattern: '**/*.mdx' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      category: z.enum(['summit', 'challenge', 'enrichment', 'other']),
      status: z.enum(['upcoming', 'past']).default('upcoming'),
      /** Free text as printed, e.g. "5 September 2026". */
      dateLabel: z.string(),
      date: z.preprocess((value) => (value === '' || value === null ? undefined : value), z.coerce.date().optional()),
      order: z.preprocess((value) => (value === null ? undefined : value), z.number().optional()),
      summary: optionalText,
      image: z.preprocess((value) => (value === '' || value === null ? undefined : value), image().optional()),
      /** Shown with the photo, e.g. "2026 photograph". */
      imageNote: optionalText,
      /** Credit for a photo the CYH did not take, e.g. "Photo: Ed Hinchliffe / Unsplash+". Shown under the photos in a past event's details. */
      imageCredit: optionalText,
      /** Further photos, shown after the card's photo in the event's details. */
      gallery: z.array(image()).default([]),
      /** A past Summit's edition page. */
      editionUrl: optionalText,
      /** An upcoming event's own page. */
      detailsUrl: optionalText,
      location: optionalText,
      details: z
        .array(z.object({ label: z.string(), value: z.string() }))
        .default([]),
      note: optionalText,
      /**
       * Keystatic stores this behind a "Has a registration link" checkbox,
       * as { discriminant, value }; a plain { label, href } works too.
       */
      registration: z.preprocess(
        (value) =>
          value && typeof value === 'object' && 'discriminant' in value
            ? (value as { discriminant: boolean; value?: unknown }).discriminant
              ? (value as { value?: unknown }).value
              : undefined
            : value,
        link.optional(),
      ),
      inArchive: z.boolean().default(true),
    }),
});

/** Volunteers. `level` and `team` drive the organigram; `country` the map. */
const team = defineCollection({
  loader: glob({ base: './src/content/team', pattern: '**/*.mdx' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string(),
      /** Must match one of the department names on the team page. */
      department: z.string(),
      /** Sub-team within the department, if any. */
      team: optionalText,
      /** Position in the organigram. */
      level: z.enum(['board', 'director', 'head', 'member']).default('member'),
      credentials: optionalText,
      /** One-line personal note, shown when a role is opened. */
      note: optionalText,
      quote: optionalText,
      /**
       * Country the member comes from, spelled exactly as in
       * src/lib/countries.ts so the world map can fill the right shape.
       */
      country: optionalText,
      photo: image().optional(),
      order: z.number().default(0),
    }),
});

/**
 * People in the "Meet the CYH" directory on Who We Are, one YAML file each.
 * The Advisory Board joins them from its own collection. The file name is the
 * portrait's name: src/assets/people/CYH-Team-portraits-webp/<file>.webp is
 * used when no photo is set, so an uploaded portrait shows without an edit.
 */
const directory = defineCollection({
  loader: glob({ base: './src/content/directory', pattern: '**/*.yaml' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      /** Under the name on the card, e.g. "Co-Head" or "Consultant — Legal". */
      displayTitle: z.string(),
      /**
       * Where the person sits. Each entry is matched as a whole by the
       * filters, so Finance + Board never pairs with the wrong role.
       */
      affiliations: z
        .array(
          z.object({
            department: z.string(),
            /** Empty for someone who leads a whole department. */
            team: optionalText,
            /** The role filter's terms, e.g. "Team Head" for a Co-Head. */
            roles: z.array(z.string()).min(1),
          }),
        )
        .min(1),
      background: optionalText,
      whyCYH: optionalText,
      email: optionalText,
      photo: image().optional(),
    }),
});

/** Advisory board members. */
const advisoryBoard = defineCollection({
  loader: glob({ base: './src/content/advisory-board', pattern: '**/*.mdx' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string(),
      /** Shown under the name, e.g. the chair's term. */
      note: optionalText,
      quote: optionalText,
      photo: image().optional(),
      /**
       * Contrast of the black-and-white portrait in the advisory board
       * carousel, 1 = as converted. Lower it for a photo that turns harsh in
       * greyscale; the file itself is never edited.
       */
      portraitContrast: z.number().min(0.5).max(1.5).optional(),
      order: z.number().default(0),
    }),
});

/** Organisations CYH works with. */
const partners = defineCollection({
  loader: glob({ base: './src/content/partners', pattern: '**/*.mdx' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      /**
       * founding  — the ICRC
       * strategic — MSF
       * summit    — partners of the most recent Young Humanitarian Summit
       * general   — everyone else, across events, courses and CYH Labs
       */
      category: z.enum(['founding', 'strategic', 'summit', 'general']),
      href: optionalText,
      logo: image().optional(),
      order: z.number().default(0),
    }),
});

/** The CYH's formats. Drives the flip-card showcase and the Initiatives page. */
const initiatives = defineCollection({
  loader: glob({ base: './src/content/initiatives', pattern: '**/*.mdx' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** One line, shown on the front of the card. */
      tagline: z.string(),
      /** Shown on the back of the card when it flips. */
      summary: z.string(),
      href: z.string(),
      image: image().optional(),
      imageAlt: optionalText,
      order: z.number().default(0),
    }),
});

/** Skill Activation made visible: problem → action → shift. */
const impactStories = defineCollection({
  loader: glob({ base: './src/content/impact-stories', pattern: '**/*.mdx' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      person: z.string(),
      personRole: optionalText,
      problem: z.string(),
      action: z.string(),
      shift: z.string(),
      /** Privacy-mode embed URL, if the story has a video. */
      embedUrl: optionalText,
      photo: image().optional(),
      /** Keeps unfinished stories out of the published site. */
      draft: z.boolean().default(false),
      order: z.number().default(0),
    }),
});

/** Annual reports and data analyses. */
const reports = defineCollection({
  loader: glob({ base: './src/content/reports', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    year: z.number(),
    summary: optionalText,
    /** Path under /public, e.g. /downloads/CYH-Annual-Report-202324.pdf */
    file: optionalText,
    webHref: optionalText,
  }),
});

/** One entry per Young Humanitarian Summit. */
const summits = defineCollection({
  loader: glob({ base: './src/content/summits', pattern: '**/*.mdx' }),
  schema: z.object({
    year: z.number(),
    title: z.string(),
    navLabel: z.string(),
    description: z.string(),
    /** Shown on the Summit overview page. */
    teaser: optionalText,
    /** Upcoming summits show ticket and registration details instead of an archive. */
    upcoming: z.boolean().default(false),
    facts: z
      .array(z.object({ label: z.string(), value: z.string() }))
      .default([]),
    tickets: z
      .object({
        heading: z.string(),
        text: optionalText,
        note: optionalText,
        action: link.optional(),
      })
      .optional(),
    stats: z
      .array(z.object({ value: z.string(), label: z.string() }))
      .default([]),
    aftermovieUrl: optionalText,
    speakersHeading: optionalText,
    speakers: z
      .array(z.object({ name: z.string(), role: optionalText }))
      .default([]),
    speakersNote: optionalText,
    workshopsHeading: optionalText,
    workshops: z
      .array(
        z.object({
          title: z.string(),
          organisation: optionalText,
          format: optionalText,
          description: optionalText,
          link: link.optional(),
        }),
      )
      .default([]),
    /** Free-form closing sections: venue, charity concert, statistics … */
    sections: z
      .array(
        z.object({
          heading: z.string(),
          text: optionalText,
          items: z.array(z.string()).default([]),
        }),
      )
      .default([]),
    outro: z
      .object({
        text: optionalText,
        actions: z.array(link).default([]),
      })
      .optional(),
  }),
});

/** Navigation, footer and the German interface strings. */
/**
 * Terms the site explains in place: an editor marks a word in running text as
 * `[Zuversicht](term:zuversicht)` and it becomes a hover-and-focus bubble
 * carrying the definition. Entries are shared, so a term defined once can be
 * marked on any page. See src/lib/inline.ts.
 */
const glossary = defineCollection({
  loader: glob({ base: './src/content/glossary', pattern: '**/*.yaml' }),
  schema: z.object({
    term: z.string(),
    /** One line under the term, e.g. "A German word English does not have." */
    summary: optionalText,
    /** The definition itself. Inline markdown only; this sits in a bubble. */
    body: z.array(z.string()).default([]),
  }),
});

const settings = defineCollection({
  loader: glob({ base: './src/content/settings', pattern: '**/*.yaml' }),
  schema: z.object({
    siteName: z.string(),
    shortName: z.string(),
    tagline: z.string(),
    logoAlt: z.string(),
    navigation: z.array(
      z.object({
        label: z.string(),
        href: optionalText,
        /** Set the label in the heavier weight (Summit). */
        bold: z.boolean().default(false),
        /** Kept in the list but left out of the menu (Placeholders, while hidden). */
        hidden: z.boolean().default(false),
        /** Leave the sub-menu out of the phone menu, where the page's own floating menu does its job (Impact). */
        hideChildrenOnMobile: z.boolean().default(false),
        /** Sub-menu entries; each can list its own sections (anchor links), shown indented. */
        children: z
          .array(link.extend({ children: z.array(link).default([]) }))
          .default([]),
      }),
    ),
    social: z.array(
      z.object({
        platform: z.enum(['instagram', 'linkedin', 'spotify', 'youtube']),
        label: z.string(),
        href: z.string(),
      }),
    ),
    newsletter: z.object({
      heading: z.string(),
      description: optionalText,
      emailLabel: z.string(),
      /** Hint text inside the empty email field. */
      placeholder: optionalText,
      buttonLabel: z.string(),
      actionUrl: z.string(),
    }),
    footer: z.object({
      addressLines: z.array(z.string()),
      email: z.string(),
      legalLinks: z.array(link).default([]),
      copyright: z.string(),
      /**
       * A credit after the copyright and year, set off by a bar
       * ("Illustrations by [Rhea Schmid](https://rheaschmid.com/)").
       * Links work.
       */
      credit: z.string().default(''),
    }),
    /** German interface strings — everything the templates say themselves. */
    ui: z.object({
      skipToContent: z.string(),
      openMenu: z.string(),
      closeMenu: z.string(),
      mainNavigation: z.string(),
      footerNavigation: z.string(),
      /** Label of the floating list of a page's sections (SectionNav). */
      sectionNavigation: z.string(),
      socialNavigation: z.string(),
      upcomingEvents: z.string(),
      pastEvents: z.string(),
      noUpcomingEvents: z.string(),
      backToOverview: z.string(),
      notFoundTitle: z.string(),
      notFoundText: z.string(),
      notFoundAction: z.string(),
      contentLanguageNote: z.string(),
      /** Organigram and map. */
      organigramZoomIn: z.string(),
      organigramZoomOut: z.string(),
      organigramReset: z.string(),
      organigramHint: z.string(),
      mapCountries: z.string(),
      readMore: z.string(),
      /** Partner cards: "Visit" + the partner's domain, e.g. "Visit msf.ch". */
      visitPartner: z.string(),
      /** The hero video's pause and play button. */
      pauseVideo: z.string(),
      playVideo: z.string(),
      /** Charts: the year's total, the range buttons, and how to explore. */
      chartTotal: z.string(),
      chartRanges: z.string(),
      chartExplore: z.string(),
      /** Theory of Change journey: the arrows that step back and forward. */
      journeyPrevious: z.string(),
      journeyNext: z.string(),
      /** Read out for a stage button: "{from} to {to}". */
      journeyStep: z.string(),
      /**
       * The CYH Effect animation's player and viewer (EffectBlock.astro).
       * effectTime and effectProgressText keep {now} and {total}, in seconds.
       */
      effectPlay: z.string(),
      effectPause: z.string(),
      effectPlayAgain: z.string(),
      effectReplay: z.string(),
      effectControls: z.string(),
      effectProgress: z.string(),
      effectProgressText: z.string(),
      effectTime: z.string(),
      effectExpand: z.string(),
      effectExpandLabel: z.string(),
      effectViewer: z.string(),
      effectFullCircle: z.string(),
      effectFullJourney: z.string(),
      effectZoom: z.string(),
      effectClose: z.string(),
      effectCloseLabel: z.string(),
      /** The advisory board carousel. */
      readLess: z.string(),
      carouselPrevious: z.string(),
      carouselNext: z.string(),
      photoPrevious: z.string().default('Previous photo'),
      photoNext: z.string().default('Next photo'),
      /** Keep {n} and {total}. */
      photoOpen: z.string().default('Enlarge photo {n} of {total}'),
      photoClose: z.string().default('Close photo'),
      /** Keep {n} and {total}. */
      photoCount: z.string().default('{n} / {total}'),
      carouselPause: z.string(),
      carouselPlay: z.string(),
      closeProfile: z.string(),
      /** Photos that open larger on click (PhotoCollage.astro). */
      enlargePhoto: z.string(),
      /** The five subsections of a Summit edition (SummitEditionBlock). */
      editionSpeakers: z.string(),
      editionProgramme: z.string(),
      /** Heading over an edition's evening events, inside Programme & Workshops. */
      editionEvents: z.string(),
      /** Previous Editions: open every section at once, and back to one at a time. */
      editionExpandAll: z.string(),
      editionCollapseAll: z.string(),
      editionVideo: z.string(),
      editionGallery: z.string(),
      editionPartners: z.string(),
      /** Shown in a subsection whose content has not been added yet. */
      editionEmpty: z.string(),
      /** A print beside an edition's introduction whose photo is not chosen yet. */
      editionPhotoToCome: z.string(),
      closePhoto: z.string(),
      /** The partner logo carousel on Who We Are. */
      logoCarouselPause: z.string(),
      logoCarouselPlay: z.string(),
      /** A citation marker, read out with its number: "Source 1". */
      source: z.string(),
      /** The "Meet the CYH" directory. */
      directorySearch: z.string(),
      directorySearchPlaceholder: z.string(),
      directoryFilterBy: z.string(),
      directoryDepartment: z.string(),
      directoryTeam: z.string(),
      directoryRole: z.string(),
      directoryAllDepartments: z.string(),
      directoryAllTeams: z.string(),
      directoryAllRoles: z.string(),
      directoryClearFilters: z.string(),
      /** {total} is filled in. */
      directoryCount: z.string(),
      directoryCountOne: z.string(),
      directoryNone: z.string(),
      directoryEmpty: z.string(),
      directoryScroller: z.string(),
      directoryPrevious: z.string(),
      directoryNext: z.string(),
      directoryPause: z.string(),
      directoryPlay: z.string(),
      directoryBackground: z.string(),
      directoryWhy: z.string(),
      directoryContact: z.string(),
      /** Department, team and role of the Advisory Board in the directory. */
      directoryAdvisoryGroup: z.string(),
      directoryAdvisoryRole: z.string(),
    }),
  }),
});

export const collections = {
  pages,
  glossary,
  news,
  events,
  team,
  directory,
  advisoryBoard,
  partners,
  initiatives,
  impactStories,
  reports,
  summits,
  settings,
};
