import { config, collection, fields } from '@keystatic/core';
import { COUNTRY_NAMES } from './src/lib/countries';

/**
 * Keystatic in local mode: the editor at /keystatic reads and writes the files
 * in src/content/ directly, and changes show up as ordinary git edits.
 *
 * This file must stay in step with src/content.config.ts — same collections,
 * same fields, same names. If you add a field in one, add it in the other.
 */

const linkFields = {
  label: fields.text({ label: 'Link text', validation: { isRequired: true } }),
  href: fields.text({
    label: 'Link target',
    description: 'An internal path like /events, or a full https:// URL.',
    validation: { isRequired: true },
  }),
};

const linkObject = (label: string) =>
  fields.array(fields.object(linkFields), {
    label,
    itemLabel: (props) => props.fields.label.value || 'Link',
  });

/** A call to action, with the button tier it renders as. */
const actionArray = (label = 'Buttons') =>
  fields.array(
    fields.object({
      ...linkFields,
      tier: fields.select({
        label: 'Button style',
        description: 'Primary is the filled red button. Use one per section at most.',
        options: [
          { label: 'Primary (filled)', value: 'primary' },
          { label: 'Secondary (outlined)', value: 'secondary' },
          { label: 'Tertiary (plain link)', value: 'tertiary' },
        ],
        defaultValue: 'primary',
      }),
      logo: fields.image({
        label: 'Logo (optional)',
        description:
          'Shows this logo in its own colours instead of the button, e.g. a payment method’s official mark. The link text becomes its description for screen readers. SVG works best.',
        directory: 'public/images/logos',
        publicPath: '/images/logos/',
      }),
    }),
    { label, itemLabel: (props) => props.fields.label.value || 'Button' },
  );

/**
 * Fields every section shares.
 *
 * "Background" maps to the colour themes in docs/design-rules.md §3. Only
 * white and black are used on the live site; red exists for a deliberate
 * exception, not as a third option to reach for.
 */
const sectionBase = {
  theme: fields.select({
    label: 'Background',
    options: [
      { label: 'White', value: 'white' },
      { label: 'Light grey (#F7F7F7)', value: 'light' },
      { label: 'Black', value: 'black' },
      { label: 'Red (use sparingly)', value: 'bright' },
    ],
    defaultValue: 'white',
  }),
  heading: fields.text({ label: 'Heading' }),
  intro: fields.text({
    label: 'Intro',
    description: 'One or two sentences under the heading. **bold** and [links](/path) work.',
    multiline: true,
  }),
  anchor: fields.text({
    label: 'Anchor',
    description: 'Optional id, so other pages can link straight to this section.',
  }),
  placeholder: fields.text({
    label: 'Placeholder note',
    description:
      'Shown, clearly marked as unfinished, while this section has no content yet. Delete it once the content is in.',
    multiline: true,
  }),
  hidden: fields.checkbox({
    label: 'Hide this section',
    description:
      'Leaves it off the page but keeps its settings, so it can be switched back on. Remove any menu or "On this page" link to it as well.',
    defaultValue: false,
  }),
};

const statsArray = fields.array(
  fields.object({
    value: fields.text({ label: 'Number', validation: { isRequired: true } }),
    label: fields.text({ label: 'What it counts', validation: { isRequired: true } }),
  }),
  { label: 'Numbers', itemLabel: (props) => props.fields.value.value || 'Number' },
);

/** Sources cited in the text as [1](cite:<id>); see src/lib/inline.ts. */
const citationsField = () =>
  fields.array(
    fields.object({
      id: fields.text({ label: 'Id', description: 'Short and unique, e.g. hijazi. Text cites it as [1](cite:hijazi).' }),
      text: fields.text({ label: 'Reference', multiline: true, description: '*italic* and [links](https://…) work, e.g. for a report title or a DOI.' }),
      linkLabel: fields.text({ label: 'Link text', description: 'e.g. Read the report (PDF)' }),
      href: fields.text({ label: 'Link address' }),
    }),
    { label: 'Citations', itemLabel: (props) => props.fields.id.value || 'Citation' },
  );

const paragraphArray = (label = 'Paragraphs') =>
  fields.array(fields.text({ label: 'Paragraph', multiline: true }), {
    label,
    description:
      'One entry per paragraph. **bold**, *italic*, ==red== and [links](/path) work.',
    itemLabel: (props) => props.value?.slice(0, 60) || 'Paragraph',
  });

/**
 * One stage of a pathways diagram. Mirrors `flowStage` in
 * src/content.config.ts.
 *
 * The illustration is a text field holding a file path, not an image field,
 * on purpose: Keystatic's image field only finds files in a folder named
 * after the page (src/assets/icons/home/), so it would read the diagram's
 * illustrations, which sit directly in src/assets/icons/, as missing and drop
 * them the next time the page was saved.
 */
/** A logo cloud's logos: the home page's "Featured in". */
const cloudLogos = (nameLabel: string, nameDescription: string) =>
  fields.array(
    fields.object({
      name: fields.text({
        label: nameLabel,
        description: nameDescription,
        validation: { isRequired: true },
      }),
      // A path, not an image field, for the same reason as flowStage below.
      image: fields.text({
        label: 'Logo file',
        description:
          'Path to the file, e.g. ../../assets/media-logos/nzz.png. Upload new logos to src/assets/media-logos/ first.',
      }),
      width: fields.integer({
        label: 'Width in pixels',
        description:
          'Set by eye so that every logo looks about as heavy as the others: wide, thin wordmarks wider, compact marks narrower. Most sit between 70 and 150.',
        defaultValue: 110,
      }),
      tone: fields.select({
        label: 'Shown as',
        options: [
          { label: 'Grey', value: 'grey' },
          { label: 'Solid black (for logos with white lettering)', value: 'black' },
        ],
        defaultValue: 'grey',
      }),
      newRow: fields.checkbox({ label: 'Start a new row with this logo' }),
      href: fields.text({
        label: 'Website',
        description: 'Optional. A full https:// address; the logo links there, opening in a new tab.',
      }),
    }),
    { label: 'Logos', itemLabel: (props) => props.fields.name.value || 'Logo' },
  );

const flowStage = (label: string, description?: string) =>
  fields.object(
    {
      title: fields.text({ label: 'Title', validation: { isRequired: true } }),
      text: fields.text({
        label: 'Text',
        description: '**bold**, *italic* and [links](/path) work.',
        multiline: true,
      }),
      image: fields.text({
        label: 'Illustration',
        description:
          'Path to the file, e.g. ../../assets/icons/humanitarian-lens-512.png. Upload new illustrations to src/assets/icons/ first. Leave blank for none.',
      }),
      alt: fields.text({
        label: 'Illustration description',
        description:
          'Leave blank when the title already says what the illustration shows: it is then treated as decorative.',
      }),
    },
    { label, description },
  );

/**
 * Page sections.
 *
 * Stored as { discriminant, value }, which is both what this conditional
 * field writes and what src/content.config.ts validates.
 */
/** The kinds of part a "Text with illustrations" section is made of. */
const NARRATIVE_PARTS = [
  { label: 'Paragraph', value: 'paragraph' },
  { label: 'Red statement', value: 'statement' },
  { label: 'Animation', value: 'animation' },
  { label: 'Columns', value: 'columns' },
  { label: 'Columns with illustrations', value: 'illustratedColumns' },
  { label: 'Centred focus (large red phrase)', value: 'focus' },
  { label: 'Two large figures', value: 'figures' },
  { label: 'Heading and text beside an animation', value: 'premise' },
  { label: 'Path of stages (interactive)', value: 'journey' },
  { label: 'Pause (three dots)', value: 'pause' },
  { label: 'Closing paragraph (bold)', value: 'closing' },
  { label: 'Buttons', value: 'actions' },
] as const;

const sectionsField = fields.array(
  fields.conditional(
    fields.select({
      label: 'Section type',
      options: [
        { label: 'Text', value: 'text' },
        { label: 'Explainer (click to open)', value: 'explainer' },
        { label: 'Cards', value: 'cards' },
        { label: 'Numbers', value: 'stats' },
        { label: 'Evidence with sources', value: 'evidence' },
        { label: 'Text with a chart', value: 'chart' },
        { label: 'The CYH Effect (formula and animated illustration)', value: 'effect' },
        { label: 'Closing row of illustrations', value: 'contexts' },
        { label: 'Initiative (text beside a picture)', value: 'initiative' },
        { label: 'Events: upcoming and formats', value: 'events' },
        { label: 'Past events archive', value: 'eventArchive' },
        { label: 'Partner logos', value: 'logos' },
        { label: 'Videos', value: 'videos' },
        { label: 'Photo gallery', value: 'gallery' },
        { label: 'World map of members', value: 'map' },
        { label: 'Organigram', value: 'organigram' },
        { label: 'List from a collection', value: 'collection' },
        { label: 'Ways to donate', value: 'donation' },
        { label: 'Pathways diagram', value: 'pathways' },
        { label: 'Media logos (“Featured in”)', value: 'press' },
        { label: 'Partners side by side', value: 'partnerColumns' },
        { label: 'Key facts (date, venue, theme)', value: 'facts' },
        { label: 'Upcoming Summit (programme, speakers, coaches)', value: 'summitUpcoming' },
        { label: 'Summit edition (Previous Editions)', value: 'summitEdition' },
        { label: 'Partnering, with past partners’ logos', value: 'partnerHighlight' },
        { label: 'Text with illustrations', value: 'narrative' },
        { label: 'Routes (columns with drawing, text, link and button)', value: 'routes' },
        { label: 'Volunteer (introduction, team quiz, team cards)', value: 'volunteer' },
        { label: 'Call to action', value: 'cta' },
      ],
      defaultValue: 'text',
    }),
    {
      text: fields.object({
        ...sectionBase,
        variant: fields.select({
          label: 'Style',
          options: [
            { label: 'Normal', value: 'default' },
            { label: 'Large statement', value: 'statement' },
            { label: 'Lead paragraph', value: 'lead' },
            { label: 'Two columns', value: 'columns' },
          ],
          defaultValue: 'default',
        }),
        opening: fields.text({
          label: 'Opening line',
          description:
            'Optional. A short line above the text, set bolder and a little larger, e.g. “A movement of Zuversicht.”',
        }),
        openingSize: fields.select({
          label: 'Opening line size',
          options: [
            { label: 'A little larger than the text', value: 'default' },
            { label: 'Large (between the page title and the text)', value: 'large' },
          ],
          defaultValue: 'default',
        }),
        body: paragraphArray(),
        justify: fields.checkbox({
          label: 'Justify the text',
          description: 'Lines the paragraphs up with both edges. The opening line stays as it is.',
        }),
        columnSplit: fields.integer({
          label: 'Paragraphs in the left column',
          description:
            'Two-column style only. The rest go in the right column. Leave at 0 to split them automatically.',
          defaultValue: 0,
          validation: { min: 0 },
        }),
        figure: fields.object(
          {
            image: fields.image({
              label: 'Picture',
              description: 'Shown small and centred under the last paragraph, e.g. the CYH logo.',
              directory: 'src/assets/pages',
              publicPath: '../../assets/pages/',
            }),
            alt: fields.text({
              label: 'Picture description',
              description: 'What the picture shows, for screen readers.',
            }),
          },
          { label: 'Picture under the text' },
        ),
        items: fields.array(fields.text({ label: 'Item', multiline: true }), {
          label: 'Bullet list',
          itemLabel: (props) => props.value?.slice(0, 60) || 'Item',
        }),
        actions: actionArray(),
        centreActions: fields.checkbox({
          label: 'Centre the buttons',
          description: 'Puts the buttons in the middle under the text rather than on the left.',
        }),
        video: fields.object(
          {
            embedUrl: fields.text({
              label: 'YouTube embed address',
              description:
                'Leave empty for no video. Use the privacy-mode address: https://www.youtube-nocookie.com/embed/ followed by the video ID.',
            }),
            title: fields.text({ label: 'Caption: title' }),
            credit: fields.text({
              label: 'Caption: credit',
              description: 'e.g. “Kay von Mérey · TEDxSchaan”.',
            }),
            thumbnail: fields.image({
              label: 'Thumbnail',
              description:
                'Shown with a play button until the reader presses play. 16:9, at least 1280 × 720.',
              directory: 'src/assets/pages',
              publicPath: '../../assets/pages/',
            }),
          },
          {
            label: 'Video beside the text',
            description:
              'Shown to the right of the text on wide screens and below it on phones. YouTube only loads when the reader presses play.',
          },
        ),
      }),

      explainer: fields.object({
        ...sectionBase,
        term: fields.text({ label: 'Term', validation: { isRequired: true } }),
        summary: fields.text({
          label: 'One-line summary',
          description: 'Shown next to the term before it is opened.',
          validation: { isRequired: true },
        }),
        body: paragraphArray('Definition'),
      }),

      cards: fields.object({
        ...sectionBase,
        variant: fields.select({
          label: 'Presentation',
          options: [
            { label: 'Plain cards', value: 'plain' },
            { label: 'Flip cards (reveal on hover)', value: 'flip' },
            { label: 'Numbered steps', value: 'numbered' },
            { label: 'Circles', value: 'bubbles' },
            { label: 'Layers (click to expand)', value: 'layers' },
          ],
          defaultValue: 'plain',
        }),
        items: fields.array(
          fields.object({
            title: fields.text({ label: 'Title', validation: { isRequired: true } }),
            subtitle: fields.text({ label: 'Subtitle' }),
            text: fields.text({ label: 'Text', multiline: true }),
            back: fields.text({
              label: 'Back of card',
              description: 'Flip cards only. Falls back to the text above.',
              multiline: true,
            }),
            href: fields.text({ label: 'Links to' }),
          }),
          { label: 'Cards', itemLabel: (props) => props.fields.title.value || 'Card' },
        ),
        actions: actionArray(),
      }),

      stats: fields.object({ ...sectionBase, items: statsArray, actions: actionArray() }),

      evidence: fields.object({
        ...sectionBase,
        items: fields.array(
          fields.object({
            text: fields.text({
              label: 'Claim',
              multiline: true,
              validation: { isRequired: true },
            }),
            source: fields.text({ label: 'Source', validation: { isRequired: true } }),
            href: fields.text({ label: 'Source link' }),
          }),
          { label: 'Claims', itemLabel: (props) => props.fields.source.value || 'Claim' },
        ),
      }),

      chart: fields.object({
        ...sectionBase,
        before: paragraphArray('Paragraphs above the chart'),
        after: paragraphArray('Paragraphs below the chart'),
        justify: fields.checkbox({ label: 'Justify the paragraphs' }),
        citations: citationsField(),
        chart: fields.object(
          {
            title: fields.text({
              label: 'Chart title',
              description: 'May end in a citation, e.g. "… 1946–2025[1](cite:ucdp)".',
            }),
            label: fields.text({
              label: 'What it shows, for screen readers',
              description: 'A short name, e.g. "State-based conflicts". The years are added automatically.',
            }),
            series: fields.array(fields.text({ label: 'Name' }), {
              label: 'Series (bottom of the stack first, at most four)',
              itemLabel: (props) => props.value || 'Series',
              validation: { length: { max: 4 } },
            }),
            data: fields.text({
              label: 'Figures',
              description:
                'One line per year: the year, then one whole number per series, separated by commas. E.g. "2025, 0, 8, 22, 35".',
              multiline: true,
            }),
            ranges: fields.array(fields.integer({ label: 'First year' }), {
              label: 'Date-range buttons',
              description: 'Each button runs from its first year to the last year in the figures.',
              itemLabel: (props) => String(props.value ?? 'Year'),
            }),
            summary: fields.text({
              label: 'The figures in words',
              description: 'Shown to readers whose browser cannot run the chart.',
              multiline: true,
            }),
            note: fields.text({ label: 'How to explore it' }),
            source: fields.text({
              label: 'Source',
              description: 'Shown under the chart. *Italic* and [links](https://…) allowed.',
              multiline: true,
            }),
          },
          { label: 'Chart' },
        ),
      }),

      effect: fields.object({
        ...sectionBase,
        formulaLabel: fields.text({
          label: 'The formula in words, for screen readers',
          description: 'e.g. "Humanitarian Lens plus Skill Activation plus Sphere of Influence equals the CYH Effect".',
        }),
        terms: fields.array(
          fields.object({
            label: fields.text({ label: 'Name', validation: { isRequired: true } }),
            image: fields.image({
              label: 'Illustration',
              description: 'A small drawing above the name, on white.',
              directory: 'src/assets/pages',
              publicPath: '../../assets/pages/',
            }),
          }),
          {
            label: 'Formula terms',
            description: 'In order. "+" goes between them and "=" before the last, which is the result and shown in red.',
            itemLabel: (props) => props.fields.label.value || 'Term',
          },
        ),
        story: fields.array(
          fields.object({
            heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
            text: fields.text({ label: 'Text', multiline: true }),
          }),
          {
            label: 'Passages beside the illustration',
            itemLabel: (props) => props.fields.heading.value || 'Passage',
          },
        ),
        illustrationAlt: fields.text({
          label: 'The illustration, described',
          description: 'Alt text for the finished illustration, also shown when the animation cannot run.',
          multiline: true,
        }),
        animationLabel: fields.text({ label: 'The animation, described for screen readers', multiline: true }),
        circleAlt: fields.text({ label: 'Enlarged viewer: alt text of the full circle', multiline: true }),
        journeyAlt: fields.text({ label: 'Enlarged viewer: alt text of the full journey', multiline: true }),
      }),

      contexts: fields.object({
        ...sectionBase,
        sprite: fields.image({
          label: 'Illustrations (one sheet)',
          description: 'One image holding all the small drawings in a grid of equal cells, on white.',
          directory: 'src/assets/pages',
          publicPath: '../../assets/pages/',
        }),
        columns: fields.integer({ label: 'Cells across the sheet', defaultValue: 3 }),
        rows: fields.integer({ label: 'Cells down the sheet', defaultValue: 2 }),
        listLabel: fields.text({ label: 'The row of drawings, for screen readers', description: 'e.g. Five life contexts' }),
        items: fields.array(
          fields.object({
            label: fields.text({ label: 'Label', description: 'A line break here is kept.', multiline: true, validation: { isRequired: true } }),
            cell: fields.integer({
              label: 'Drawing',
              description: 'Its cell on the sheet, counted from 1 along the top row, then the next row.',
              defaultValue: 1,
              validation: { isRequired: true, min: 1 },
            }),
          }),
          { label: 'Drawings', itemLabel: (props) => props.fields.label.value.replace(/\s+/g, ' ') || 'Drawing' },
        ),
        actions: actionArray(),
      }),

      initiative: fields.object({
        ...sectionBase,
        lead: fields.text({ label: 'Lead line', description: 'A large first line under the heading.', multiline: true }),
        body: paragraphArray(),
        note: fields.text({ label: 'Note', description: 'A short line marked in red, e.g. "Further information and updates to come in 2027."' }),
        disclosures: fields.array(
          fields.object({
            title: fields.text({ label: 'Row title', validation: { isRequired: true } }),
            body: paragraphArray(),
            items: fields.array(fields.text({ label: 'Point', multiline: true }), {
              label: 'Bullet points',
              description: '**bold** works.',
              itemLabel: (props) => props.value?.slice(0, 60) || 'Point',
            }),
            note: fields.text({ label: 'Small note under the points', multiline: true }),
          }),
          { label: 'Rows that open', itemLabel: (props) => props.fields.title.value || 'Row' },
        ),
        actions: actionArray(),
        actionNote: fields.text({ label: 'Line under the buttons', description: 'e.g. 2025 edition · PDF · 5.2 MB. A button to a .pdf downloads the file.' }),
        media: fields.object(
          {
            image: fields.image({
              label: 'Picture',
              directory: 'src/assets/pages',
              publicPath: '../../assets/pages/',
            }),
            alt: fields.text({ label: 'Alt text', multiline: true }),
            caption: fields.text({ label: 'Caption', description: '**bold** works; a line break is kept.', multiline: true }),
            captionTitle: fields.text({ label: 'Caption title', description: 'A bold line above the caption.' }),
            captionDate: fields.text({ label: 'Date beside the caption title' }),
            position: fields.select({
              label: 'Side',
              options: [
                { label: 'Right of the text', value: 'end' },
                { label: 'Left of the text', value: 'start' },
              ],
              defaultValue: 'end',
            }),
            size: fields.select({
              label: 'Kind',
              options: [
                { label: 'Photo (fills its column)', value: 'photo' },
                { label: 'Illustration on the background (up to 455px)', value: 'illustration' },
                { label: 'Square cover (up to 290px)', value: 'cover' },
                { label: 'Narrow photo beside the heading (40% of the width)', value: 'narrow' },
              ],
              defaultValue: 'photo',
            }),
          },
          { label: 'Picture beside the text' },
        ),
        people: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. The team behind the course' }),
            items: fields.array(
              fields.object({
                name: fields.text({ label: 'Name', validation: { isRequired: true } }),
                role: fields.text({ label: 'Role' }),
                photo: fields.image({
                  label: 'Portrait',
                  description: 'Shown round, 74px.',
                  directory: 'src/assets/pages',
                  publicPath: '../../assets/pages/',
                }),
                bio: fields.text({
                  label: 'Short biography',
                  description: 'Optional. A few sentences that open in a small window from the name and the portrait.',
                  multiline: true,
                }),
              }),
              { label: 'People', itemLabel: (props) => props.fields.name.value || 'Person' },
            ),
          },
          { label: 'People (round portraits)' },
        ),
        links: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. CYH in conversation' }),
            items: fields.array(
              fields.object({
                title: fields.text({ label: 'Title', validation: { isRequired: true } }),
                description: fields.text({ label: 'Line under the title' }),
                href: fields.text({ label: 'Link', validation: { isRequired: true } }),
              }),
              { label: 'Links', itemLabel: (props) => props.fields.title.value || 'Link' },
            ),
          },
          { label: 'List of links' },
        ),
      }),

      events: fields.object({
        ...sectionBase,
        upcomingHeading: fields.text({ label: 'Upcoming: heading', description: 'e.g. Upcoming events' }),
        upcomingNote: fields.text({ label: 'Upcoming: line under the heading', multiline: true }),
        pastLinkLabel: fields.text({ label: 'Upcoming: link to all past events' }),
        archiveAnchor: fields.text({
          label: 'Anchor of the Past Events section',
          description: 'Where the "past events" links jump to.',
          defaultValue: 'past-events',
        }),
        featureLabel: fields.text({ label: 'Upcoming: small line above each title', description: 'e.g. Our flagship event' }),
        featureAction: fields.text({ label: "Upcoming: button to the event's page", description: 'e.g. Explore the Summit' }),
        formatsHeading: fields.text({ label: 'Formats: heading', description: 'e.g. Additional event formats' }),
        formats: fields.array(
          fields.object({
            anchor: fields.text({ label: 'Anchor' }),
            title: fields.text({ label: 'Title', validation: { isRequired: true } }),
            text: fields.text({ label: 'Text', multiline: true }),
            image: fields.image({
              label: 'Photo',
              directory: 'src/assets/pages',
              publicPath: '../../assets/pages/',
            }),
            alt: fields.text({ label: 'Alt text', multiline: true }),
            placeholder: fields.text({ label: 'Note while there is no photo', description: 'Shown, marked as missing, until a photo is added.' }),
            filter: fields.select({
              label: 'Past events link',
              description: 'Links to the archive with this category selected.',
              options: [
                { label: 'No link', value: '' },
                { label: 'Summit', value: 'summit' },
                { label: 'Challenge', value: 'challenge' },
                { label: 'Enrichment', value: 'enrichment' },
                { label: 'Other', value: 'other' },
              ],
              defaultValue: '',
            }),
            linkLabel: fields.text({ label: 'Link text', description: 'e.g. View past events' }),
          }),
          { label: 'Event formats', itemLabel: (props) => props.fields.title.value || 'Format' },
        ),
      }),

      eventArchive: fields.object({
        ...sectionBase,
        filtersLabel: fields.text({ label: 'The filter buttons, for screen readers' }),
        listLabel: fields.text({ label: 'The row of cards, for screen readers' }),
        filters: fields.array(
          fields.object({
            category: fields.select({
              label: 'Category',
              options: [
                { label: 'All', value: 'all' },
                { label: 'Summit', value: 'summit' },
                { label: 'Challenge', value: 'challenge' },
                { label: 'Enrichment', value: 'enrichment' },
                { label: 'Other', value: 'other' },
              ],
              defaultValue: 'all',
            }),
            label: fields.text({ label: 'Button text', validation: { isRequired: true } }),
          }),
          { label: 'Filter buttons', itemLabel: (props) => props.fields.label.value || 'Filter' },
        ),
        countOne: fields.text({ label: 'Count after filtering, one', description: 'Keep {count}.', defaultValue: '{count} past event' }),
        countMany: fields.text({ label: 'Count after filtering, several', description: 'Keep {count}.', defaultValue: '{count} past events' }),
        emptyText: fields.text({ label: 'When a filter finds nothing' }),
        editionLabel: fields.text({ label: "A past Summit's link", description: 'Keep {year}.', defaultValue: 'View Summit {year}' }),
        closeLabel: fields.text({ label: 'Event details: close button, for screen readers', defaultValue: 'Close event details' }),
      }),

      logos: fields.object({
        ...sectionBase,
        variant: fields.select({
          label: 'Layout',
          description:
            'Grid: a box per logo. Featured: one card per partner with the heading and intro above and a button to their website. Strip: a compact row of small logos.',
          options: [
            { label: 'Grid', value: 'grid' },
            { label: 'Featured card', value: 'featured' },
            { label: 'Strip', value: 'strip' },
          ],
          defaultValue: 'grid',
        }),
        lift: fields.checkbox({
          label: 'Lift logos on hover',
          description: 'Linked logos rise slightly when pointed at or focused.',
          defaultValue: false,
        }),
        category: fields.select({
          label: 'Which partners',
          options: [
            { label: 'Founding partner', value: 'founding' },
            { label: 'Strategic partner', value: 'strategic' },
            { label: 'Summit partners', value: 'summit' },
            { label: 'All other partners', value: 'general' },
          ],
          defaultValue: 'general',
        }),
        actions: actionArray(),
      }),

      videos: fields.object({
        ...sectionBase,
        items: fields.array(
          fields.object({
            title: fields.text({
              label: 'Title',
              description: 'Also read out by screen readers, so describe the film.',
              validation: { isRequired: true },
            }),
            text: fields.text({ label: 'Caption', multiline: true }),
            embedUrl: fields.text({
              label: 'Embed URL',
              description:
                'Use the privacy-mode embed URL, e.g. https://www.youtube-nocookie.com/embed/XXXX',
              validation: { isRequired: true },
            }),
          }),
          { label: 'Videos', itemLabel: (props) => props.fields.title.value || 'Video' },
        ),
      }),

      gallery: fields.object({
        ...sectionBase,
        items: fields.array(
          fields.object({
            image: fields.image({
              label: 'Image',
              directory: 'src/assets/pages',
              publicPath: '../../assets/pages/',
              validation: { isRequired: true },
            }),
            alt: fields.text({
              label: 'Alt text',
              description: 'Describe what is in the picture. Required.',
              multiline: true,
              validation: { isRequired: true },
            }),
            caption: fields.text({ label: 'Caption' }),
          }),
          { label: 'Images', itemLabel: (props) => props.fields.alt.value?.slice(0, 60) || 'Image' },
        ),
      }),

      map: fields.object({
        ...sectionBase,
        stats: statsArray,
        note: fields.text({ label: 'Note under the map', multiline: true }),
      }),

      organigram: fields.object({
        ...sectionBase,
        note: fields.text({ label: 'Note under the chart', multiline: true }),
      }),

      collection: fields.object({
        ...sectionBase,
        source: fields.select({
          label: 'What to list',
          options: [
            { label: 'Upcoming events', value: 'events-upcoming' },
            { label: 'Past events', value: 'events-past' },
            { label: 'Events of one category', value: 'events-category' },
            { label: 'Team members', value: 'team' },
            { label: 'Advisory board', value: 'advisory-board' },
            { label: 'Directory (team and Advisory Board)', value: 'directory' },
            { label: 'Press coverage', value: 'press' },
            { label: 'Podcast appearances', value: 'podcast' },
            { label: 'Summits', value: 'summits' },
            { label: 'Impact stories', value: 'impact-stories' },
            { label: 'Reports', value: 'reports' },
            { label: 'Initiatives', value: 'initiatives' },
          ],
          defaultValue: 'events-upcoming',
        }),
        category: fields.select({
          label: 'Event category',
          description: 'Only used when listing events of one category.',
          options: [
            { label: 'Humanitarian Enrichment', value: 'enrichment' },
            { label: 'Humanitarian Challenge', value: 'challenge' },
            { label: 'Other', value: 'other' },
          ],
          defaultValue: 'challenge',
        }),
        limit: fields.integer({
          label: 'Maximum to show',
          description: '0 shows all of them.',
          defaultValue: 0,
        }),
        layout: fields.select({
          label: 'Layout',
          description:
            'Only used for the advisory board and reports. Advisory board: a carousel shows the portraits in a scrolling row and opens one profile at a time beneath it. Reports: cards show each report as a download card, four in a row; grid shows the older list with summaries.',
          options: [
            { label: 'Grid', value: 'grid' },
            { label: 'Carousel', value: 'carousel' },
            { label: 'Cards (reports)', value: 'cards' },
          ],
          defaultValue: 'grid',
        }),
        groupDescriptions: fields.array(
          fields.object({
            group: fields.text({
              label: 'Department or team',
              description: 'Spelled exactly as in the directory entries.',
              validation: { isRequired: true },
            }),
            heading: fields.text({ label: 'Heading' }),
            text: fields.text({ label: 'Text', multiline: true, validation: { isRequired: true } }),
          }),
          {
            label: 'Group descriptions',
            description:
              'Only used for the directory: shown under the filters while that department or team is selected.',
            itemLabel: (props) => props.fields.group.value || 'Group',
          },
        ),
        actions: actionArray(),
      }),

      donation: fields.object({
        ...sectionBase,
        methods: fields.array(
          fields.object({
            title: fields.text({ label: 'Title', validation: { isRequired: true } }),
            text: fields.text({ label: 'Description', multiline: true }),
            details: fields.array(
              fields.object({
                label: fields.text({ label: 'Label' }),
                value: fields.text({ label: 'Value', validation: { isRequired: true } }),
              }),
              { label: 'Details', itemLabel: (props) => props.fields.value.value || 'Detail' },
            ),
            action: fields.object(linkFields, { label: 'Button' }),
          }),
          { label: 'Ways to give', itemLabel: (props) => props.fields.title.value || 'Method' },
        ),
      }),

      summitEdition: fields.object({
        ...sectionBase,
        heading: fields.text({ label: 'Title', description: 'e.g. Young Humanitarian Summit 2026.' }),
        anchor: fields.text({
          label: 'Anchor',
          description: 'e.g. summit-2026. The floating menu and the Summit menu link here.',
        }),
        subheading: fields.text({ label: 'Theme', description: 'Shown under the title, e.g. The Future of Humanitarianism.' }),
        meta: fields.text({ label: 'Dates and place', description: 'e.g. 27–29 March 2026 · Geneva & online.' }),
        body: paragraphArray('Introduction'),
        photos: fields.array(
          fields.object({
            image: fields.image({
              label: 'Photo',
              description: 'Leave empty until a photo is chosen; the print shows that it is still to add.',
              directory: 'src/assets/pages/previous-editions',
              publicPath: '../../assets/pages/previous-editions/',
            }),
            alt: fields.text({ label: 'Photo description', description: 'What the photo shows, for screen readers.' }),
            focusX: fields.integer({
              label: 'Crop: across (%)',
              description: 'The print shows a 4:3 crop around this point. 0 is the left edge, 100 the right; 50 if left empty.',
              validation: { min: 0, max: 100 },
            }),
            focusY: fields.integer({
              label: 'Crop: down (%)',
              description: '0 is the top of the photo, 100 the bottom; 50 if left empty.',
              validation: { min: 0, max: 100 },
            }),
          }),
          {
            label: 'Photos beside the introduction',
            description: 'Up to three, shown as tilted prints: three staggered, two larger, or one on its own. Click opens the whole photo.',
            itemLabel: (props) => props.fields.alt.value || 'Photo',
            validation: { length: { max: 3 } },
          },
        ),
        speakers: fields.array(
          fields.object({
            name: fields.text({ label: 'Name' }),
            role: fields.text({
              label: 'Title and affiliation',
              description: 'As it was at this edition; it is not updated when the person changes jobs.',
              multiline: true,
            }),
            photo: fields.image({
              label: 'Portrait',
              description: 'Square, on the light grey (#E5E5E5) portrait background. Shown in black and white until hovered or focused.',
              directory: 'src/assets/pages/previous-editions/speakers',
              publicPath: '../../assets/pages/previous-editions/speakers/',
            }),
            credit: fields.text({
              label: 'Photo credit',
              description: 'Only where the photographer must be named, e.g. Photo: © Zoé Aubry. Shown small under the role.',
            }),
          }),
          {
            label: 'Speakers & Moderators',
            description: 'Shown as a scrolling row of portraits, in this order. Leave empty and the subsection says it is still to come.',
            itemLabel: (props) => props.fields.name.value || 'Speaker',
          },
        ),
        workshops: fields.array(
          fields.object({
            title: fields.text({ label: 'Title' }),
            facilitator: fields.text({ label: 'Facilitator', description: 'Who led it, e.g. Arno Tanner, Europe Cares.' }),
            description: fields.text({ label: 'Description', multiline: true }),
            image: fields.image({
              label: 'Image',
              description: 'Shown at 4:3; wider or taller images are cropped to fit.',
              directory: 'src/assets/pages/previous-editions/workshops',
              publicPath: '../../assets/pages/previous-editions/workshops/',
            }),
            imageAlt: fields.text({ label: 'Image description', description: 'What the image shows, for screen readers.' }),
            imageFit: fields.select({
              label: 'Image fit',
              description: 'Crop to fit fills the 4:3 frame. Show whole keeps artwork with text, or a collage, uncropped.',
              options: [
                { label: 'Crop to fit', value: 'cover' },
                { label: 'Show whole', value: 'contain' },
              ],
              defaultValue: 'cover',
            }),
            format: fields.select({
              label: 'Format',
              description: 'For reference only; the cards are not grouped by it.',
              options: [
                { label: 'In person', value: 'in-person' },
                { label: 'Online', value: 'online' },
              ],
              defaultValue: 'in-person',
            }),
          }),
          {
            label: 'Programme & Workshops',
            description: 'One card per workshop, in this order. Leave empty and the subsection says it is still to come.',
            itemLabel: (props) => props.fields.title.value || 'Workshop',
          },
        ),
        events: fields.array(
          fields.object({
            title: fields.text({ label: 'Title', description: 'e.g. We Dare to Dream.' }),
            subtitle: fields.text({ label: 'What and when', description: 'e.g. Film screening and Q&A · Friday, 21 March 2025.' }),
            description: fields.text({ label: 'Description', multiline: true }),
            image: fields.image({
              label: 'Image',
              directory: 'src/assets/pages/previous-editions/events',
              publicPath: '../../assets/pages/previous-editions/events/',
            }),
            imageAlt: fields.text({ label: 'Image description', description: 'What the image shows, for screen readers.' }),
            imageFit: fields.select({
              label: 'Image fit',
              description: 'Crop to fit fills the 4:3 frame. Show whole keeps artwork with text, or a collage, uncropped.',
              options: [
                { label: 'Crop to fit', value: 'cover' },
                { label: 'Show whole', value: 'contain' },
              ],
              defaultValue: 'cover',
            }),
          }),
          {
            label: 'Evening Events',
            description: 'Special events such as a screening or a performance. Shown under the workshops, under their own heading.',
            itemLabel: (props) => props.fields.title.value || 'Event',
          },
        ),
        programmeLinks: fields.array(
          fields.object({
            label: fields.text({ label: 'Link text', description: 'e.g. Original in-person programme.' }),
            href: fields.text({ label: 'Address', description: 'e.g. /downloads/YHS-2026-Programme-in-person.pdf' }),
          }),
          {
            label: 'Programme downloads',
            description: 'Shown under the workshop cards.',
            itemLabel: (props) => props.fields.label.value || 'Link',
          },
        ),
        galleryFolder: fields.text({
          label: 'Photo gallery folder',
          description:
            'A folder in src/assets/pages/previous-editions/, e.g. gallery-2026. Every photo uploaded there is shown, in file-name order. Leave empty and the subsection says it is still to come.',
        }),
        galleryReverse: fields.checkbox({
          label: 'Reverse photo order',
          description: 'Show the gallery last file name first, e.g. Sunday-80 before Saturday-6.',
          defaultValue: false,
        }),
        galleryCredit: fields.text({
          label: 'Photo gallery credit',
          description: 'A small line under the gallery, e.g. Photos by [Yarima Stark](https://www.yarimastark.ch/).',
        }),
        partners: fields.array(
          fields.object({
            name: fields.text({ label: 'Name', description: 'The organisation, as it should be read out, e.g. Médecins Sans Frontières (MSF).' }),
            logo: fields.image({
              label: 'Logo',
              description: 'Ideally a transparent WebP or PNG. Shown in greyscale until hovered or focused. Leave empty and the name is shown instead.',
              directory: 'src/assets/pages/previous-editions/partners',
              publicPath: '../../assets/pages/previous-editions/partners/',
            }),
            href: fields.text({ label: 'Website', description: 'Opens in a new tab, e.g. https://www.msf.ch/' }),
            tone: fields.select({
              label: 'Tone',
              description: 'Choose Light for a pale logo (e.g. a pastel wordmark), so it is darkened enough to read in greyscale.',
              options: [
                { label: 'Normal', value: 'normal' },
                { label: 'Light', value: 'light' },
              ],
              defaultValue: 'normal',
            }),
          }),
          {
            label: 'Partners & Supporters',
            description: 'One logo per partner, in this order. Leave empty and the subsection says it is still to come.',
            itemLabel: (props) => props.fields.name.value || 'Partner',
          },
        ),
        recap: fields.object(
          {
            title: fields.text({
              label: 'Video title',
              description: 'For screen readers, e.g. Young Humanitarian Summit 2026 — Recap Video.',
            }),
            video: fields.text({
              label: 'Video file',
              description: 'e.g. /videos/recaps/yhs-2026-recap.mp4, from public/videos/recaps/. When set, it replaces the embed below.',
            }),
            videoFallback: fields.text({
              label: 'Fallback video file (MP4)',
              description: 'Needed when the video file is a WebM in AV1: older Safari cannot play those.',
            }),
            embed: fields.url({
              label: 'Embedded player',
              description: 'Until there is a video file: the embed address of the hosted video, e.g. https://www.linkedin.com/embed/feed/update/…',
            }),
            link: fields.url({ label: 'Link to the video', description: 'Where the video is hosted, e.g. the LinkedIn post.' }),
            linkLabel: fields.text({ label: 'Link text', description: 'e.g. Watch on LinkedIn.' }),
          },
          { label: 'Recap Video', description: 'Leave empty and the subsection says it is still to come.' },
        ),
      }),

      facts: fields.object({
        ...sectionBase,
        body: paragraphArray(),
        items: fields.array(
          fields.object({
            label: fields.text({ label: 'Label', description: 'e.g. Date, Venue, Theme.', validation: { isRequired: true } }),
            value: fields.text({ label: 'Value', description: 'e.g. 12–13 March 2027, or “To be confirmed”.', validation: { isRequired: true } }),
          }),
          { label: 'Fields', itemLabel: (props) => props.fields.label.value || 'Field' },
        ),
        note: fields.text({
          label: 'Note under the fields',
          description: 'Optional. Set smaller, e.g. when programme and registration details will follow.',
          multiline: true,
        }),
      }),

      summitUpcoming: fields.object({
        ...sectionBase,
        meta: fields.array(fields.text({ label: 'Line' }), {
          label: 'Dates and place',
          description: 'Set on the right of the heading on wide screens, one line each, e.g. 12–13 March 2027 and Geneva & online.',
          itemLabel: (props) => props.value || 'Line',
        }),
        animation: fields.text({
          label: 'Animation above the statement',
          description:
            'The file name of an animated SVG in src/assets/animations/, e.g. cyh-humanitarian-culture-animation.svg. It plays when it scrolls into view, and again each time it comes back. Leave blank for none.',
        }),
        eyebrow: fields.text({ label: 'Small red line', description: 'Above the statement, e.g. YHS 2027: Skill Activation.' }),
        statement: fields.text({
          label: 'Statement',
          description: 'Large, beside the introduction. Put words between == to set them in red, e.g. This year, we’re taking ==the next step.==',
          multiline: true,
        }),
        body: paragraphArray(),
        programme: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. Preliminary programme.' }),
            days: fields.array(
              fields.object({
                date: fields.text({ label: 'Day', description: 'e.g. Friday, 12 March · Evening. No exact times yet.', validation: { isRequired: true } }),
                headline: fields.text({ label: 'Headline', description: 'Put words between == to set them in red.', multiline: true }),
                intro: fields.text({ label: 'Introduction', multiline: true }),
                sessions: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Session title', validation: { isRequired: true } }),
                    description: fields.text({ label: 'Description', description: 'Shown when the entry is opened.', multiline: true }),
                    speakers: fields.array(
                      fields.object({
                        name: fields.text({ label: 'Name', validation: { isRequired: true } }),
                        role: fields.text({ label: 'Title and affiliation' }),
                      }),
                      {
                        label: 'Confirmed speakers',
                        description: 'Shown under the title, even while the entry is closed.',
                        itemLabel: (props) => props.fields.name.value || 'Speaker',
                      },
                    ),
                  }),
                  { label: 'Sessions', description: 'In programme order.', itemLabel: (props) => props.fields.title.value || 'Session' },
                ),
              }),
              { label: 'Days', itemLabel: (props) => props.fields.date.value || 'Day' },
            ),
          },
          { label: 'Programme' },
        ),
        speakers: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. Speakers & Moderators.' }),
            people: fields.array(fields.object({
            name: fields.text({ label: 'Name', validation: { isRequired: true } }),
            role: fields.text({ label: 'Title and affiliation', description: 'e.g. Founder, Caring4YoungCarers.' }),
            photo: fields.image({
              label: 'Portrait',
              description: 'Square, on the light grey (#E5E5E5) portrait background. Leave empty and the initial is shown until a portrait arrives.',
              directory: 'src/assets/pages/summit/speakers',
              publicPath: '../../assets/pages/summit/speakers/',
            }),
          }), { label: 'People', itemLabel: (props) => props.fields.name.value || 'Person' }),
          },
          { label: 'Speakers & moderators' },
        ),
        groups: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. Skill Activation Groups.' }),
            body: paragraphArray(),
            coachesHeading: fields.text({ label: 'Heading above the coaches', description: 'e.g. Meet the coaches.' }),
            coaches: fields.array(fields.object({
            name: fields.text({ label: 'Name', validation: { isRequired: true } }),
            role: fields.text({ label: 'Title and affiliation', description: 'e.g. Founder, Caring4YoungCarers.' }),
            photo: fields.image({
              label: 'Portrait',
              description: 'Square, on the light grey (#E5E5E5) portrait background. Leave empty and the initial is shown until a portrait arrives.',
              directory: 'src/assets/pages/summit/speakers',
              publicPath: '../../assets/pages/summit/speakers/',
            }),
          }), { label: 'Coaches', itemLabel: (props) => props.fields.name.value || 'Coach' }),
          },
          { label: 'Skill Activation Groups' },
        ),
        fair: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. Skill Activation Fair.' }),
            body: paragraphArray(),
            challengesTitle: fields.text({ label: 'Left column: title', description: 'e.g. Real challenges.' }),
            challengesText: fields.text({ label: 'Left column: text', multiline: true }),
            skillsTitle: fields.text({ label: 'Right column: title', description: 'e.g. Your skills.' }),
            skillsText: fields.text({ label: 'Right column: text', multiline: true }),
            result: fields.text({ label: 'Red line below both', description: 'e.g. Real humanitarian action.' }),
            organisationsHeading: fields.text({ label: 'Heading above the organisations', description: 'e.g. Participating organisations.' }),
            organisations: fields.array(
              fields.object({
                name: fields.text({ label: 'Name', validation: { isRequired: true } }),
                logo: fields.image({
                  label: 'Logo',
                  description: 'Only once the organisation has approved it. Leave empty and the name is shown instead.',
                  directory: 'src/assets/pages/summit/organisations',
                  publicPath: '../../assets/pages/summit/organisations/',
                }),
                href: fields.text({ label: 'Website', description: 'Optional. Opens in a new tab.' }),
              }),
              { label: 'Participating organisations', itemLabel: (props) => props.fields.name.value || 'Organisation' },
            ),
          },
          { label: 'Skill Activation Fair' },
        ),
        beyond: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. Beyond the Summit.' }),
            body: paragraphArray(),
            steps: fields.array(
              fields.object({
                title: fields.text({ label: 'Step', description: 'e.g. At the Summit.', validation: { isRequired: true } }),
                text: fields.text({ label: 'Text', multiline: true }),
              }),
              { label: 'Timeline', itemLabel: (props) => props.fields.title.value || 'Step' },
            ),
            note: fields.text({ label: 'Note', description: 'Set smaller, e.g. that the rules are still being finalised.', multiline: true }),
          },
          { label: 'Beyond the Summit' },
        ),
        closing: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. Join us in Geneva or online.' }),
            body: paragraphArray(),
          },
          { label: 'Registration' },
        ),
      }),

      partnerHighlight: fields.object({
        ...sectionBase,
        body: paragraphArray(),
        justify: fields.checkbox({
          label: 'Justify the text',
          description: 'Lines the paragraphs up with both edges on wider screens.',
        }),
        caption: fields.text({
          label: 'Caption above the logos',
          description: 'e.g. “Selected partners from previous editions”.',
        }),
        logos: cloudLogos(
          'Organisation',
          'The partner’s name. Read out in place of the logo. Logos show in greyscale and take their colours on hover.',
        ),
        links: linkObject('Links under the logos'),
      }),

      press: fields.object({
        heading: fields.text({ label: 'Heading', description: 'Centred above the logos.' }),
        anchor: sectionBase.anchor,
        logos: cloudLogos('Outlet', 'The name of the paper, broadcaster or event. Read out in place of the logo.'),
        link: fields.object(
          {
            label: fields.text({ label: 'Link text' }),
            href: fields.text({ label: 'Link target', description: 'An internal path like /impact#featured.' }),
          },
          { label: 'Link under the logos', description: 'Leave both blank for none.' },
        ),
      }),

      partnerColumns: fields.object({
        ...sectionBase,
        bridge: fields.text({
          label: 'Heading for the next group',
          description:
            'Optional. Shown centred under the columns; the red line between them runs down and branches into an upside-down T above it.',
        }),
        bridgeText: fields.text({
          label: 'Text for the next group',
          description: 'Optional. Under that heading, as wide as the two columns, justified. **bold** and [links](/path) work.',
          multiline: true,
        }),
        logos: fields.array(
          fields.object({
            name: fields.text({
              label: 'Partner',
              description: 'Full name. Read out in place of the logo.',
              validation: { isRequired: true },
            }),
            // A path, not an image field, for the same reason as flowStage below.
            image: fields.text({
              label: 'Logo file',
              description:
                'Path to the file, e.g. ../../assets/media-logos/unhcr.png. Upload new logos to src/assets/media-logos/ first, cropped tight to the logo: every logo is shown at the same height.',
            }),
          }),
          {
            label: 'Partner logos',
            description: 'Shown in their own colours in a sliding row under the text for the next group.',
            itemLabel: (props) => props.fields.name.value || 'Logo',
          },
        ),
        feature: fields.object(
          {
            heading: fields.text({ label: 'Heading' }),
            text: fields.text({
              label: 'Text',
              description: '**bold** and [links](/path) work.',
              multiline: true,
            }),
            link: fields.object(
              {
                label: fields.text({ label: 'Link text', description: 'An arrow (→) is added after it.' }),
                href: fields.text({ label: 'Link target', description: 'An internal path like /summit.' }),
              },
              { label: 'Link', description: 'A red text link under the text. Leave both blank for none.' },
            ),
            photos: fields.array(
              fields.object({
                image: fields.image({
                  label: 'Photo',
                  directory: 'src/assets/pages',
                  publicPath: '../../assets/pages/',
                  validation: { isRequired: true },
                }),
                alt: fields.text({
                  label: 'Alt text',
                  description: 'Describe what is in the picture. Required.',
                  multiline: true,
                  validation: { isRequired: true },
                }),
              }),
              {
                label: 'Photos',
                description:
                  'Up to three, shown whole in tilted white frames: the first large on the left, the second top right, the third bottom right. Clicking one opens it larger.',
                itemLabel: (props) => props.fields.alt.value || 'Photo',
              },
            ),
          },
          {
            label: 'Closing feature',
            description:
              'Optional. Under the partner logos and the red line: heading, text and link on the left, photos on the right.',
          },
        ),
        closing: fields.object(
          {
            heading: fields.text({ label: 'Heading', description: 'e.g. “Let’s build together.”' }),
            animation: fields.text({
              label: 'Animation',
              description:
                'The file name of an animated SVG in src/assets/animations/, e.g. cyh-handshake-animated.svg. Leave blank for none.',
            }),
            actions: actionArray(),
          },
          {
            label: 'Closing call to action',
            description: 'Optional. The last thing in the section, centred: heading, animation, then buttons.',
          },
        ),
        partners: fields.array(
          fields.object({
            label: fields.text({
              label: 'Partnership',
              description: 'At the head of the column, e.g. Founding Partner.',
            }),
            name: fields.text({
              label: 'Partner',
              description: 'Full name. Read out in place of the logo; write it in bold in the description as well.',
              validation: { isRequired: true },
            }),
            // A path, not an image field, for the same reason as flowStage above.
            logo: fields.text({
              label: 'Logo file',
              description:
                'Path to a transparent PNG, e.g. ../../assets/media-logos/icrc.png. Upload it to src/assets/media-logos/ first.',
            }),
            width: fields.integer({
              label: 'Logo width in pixels',
              description: 'Set by eye so the logos look equally heavy side by side.',
              defaultValue: 220,
            }),
            nudge: fields.integer({
              label: 'Nudge sideways (px)',
              description:
                'Only if the logo looks off-centre although it is not, because its weight sits on one side. Positive moves it right. Usually 0.',
              defaultValue: 0,
            }),
            text: fields.text({
              label: 'Description',
              description: '**bold** and [links](/path) work.',
              multiline: true,
              validation: { isRequired: true },
            }),
            href: fields.text({
              label: 'Website',
              description: 'e.g. https://www.icrc.org/. The link reads "Visit icrc.org →".',
            }),
          }),
          { label: 'Partners', itemLabel: (props) => props.fields.name.value || 'Partner' },
        ),
      }),

      pathways: fields.object({
        heading: fields.text({
          label: 'Heading',
          description: 'Centred above the diagram, set like the opening line of a text section.',
        }),
        anchor: sectionBase.anchor,
        start: flowStage('First stage'),
        centre: flowStage('Centre stage', 'Shown inside the red ring at the centre of the diagram.'),
        branchLabel: fields.text({
          label: 'Label where the line splits',
          description: 'Short, e.g. “Two pathways”.',
        }),
        pathways: fields.array(flowStage('Pathway'), {
          label: 'Pathways',
          description: 'Exactly two: the line splits into two columns and joins again below them.',
          itemLabel: (props) => props.fields.title.value || 'Pathway',
          validation: { length: { min: 2, max: 2 } },
        }),
        outcome: fields.object(
          {
            title: fields.text({ label: 'Title', validation: { isRequired: true } }),
            text: fields.text({ label: 'Text', multiline: true }),
          },
          { label: 'Shared outcome', description: 'Where the two pathways join again.' },
        ),
        closing: fields.text({
          label: 'Closing statement',
          description: 'Set large under the diagram, above the buttons.',
          multiline: true,
        }),
        actions: actionArray(),
      }),
      narrative: fields.object({
        ...sectionBase,
        text: fields.select({
          label: 'Text size',
          description:
            'Larger and justified, as on Who We Are, or the site’s body size and ragged right, to match a chart section beside it (Theory of Change).',
          options: [
            { label: 'Larger, justified', value: 'large' },
            { label: 'Body size, ragged right', value: 'body' },
          ],
          defaultValue: 'large',
        }),
        parts: fields.array(
          fields.conditional(
            fields.select({
              label: 'Part',
              options: NARRATIVE_PARTS,
              defaultValue: 'paragraph',
            }),
            {
              paragraph: fields.object({
                text: fields.text({
                  label: 'Paragraph',
                  multiline: true,
                  description:
                    '**bold**, *italic*, ==red== and [links](/path) work. Cite a source with [1](cite:id), using the id of one of the citations below.',
                }),
                centred: fields.checkbox({
                  label: 'Centre it',
                  description: 'e.g. a closing question under a centred focus. Placed straight after one, it also sits closer to it.',
                }),
                inset: fields.checkbox({
                  label: 'Indent it on both sides',
                  description: 'Sets the paragraph in from both edges, e.g. a sentence that closes the section.',
                }),
              }),
              statement: fields.object({
                text: fields.text({
                  label: 'Statement',
                  multiline: true,
                  description: 'Set larger and in red. Put the opening words in **bold**, e.g. **Our mission** is to …',
                }),
              }),
              animation: fields.object({
                file: fields.text({
                  label: 'Animation',
                  description:
                    'The file name of an animated SVG in src/assets/animations/, e.g. cyh-crack-animation.svg. It plays when it scrolls into view, and again each time it comes back.',
                }),
              }),
              columns: fields.object({
                accentLast: fields.checkbox({
                  label: 'Last column in red',
                  description: 'Gives the last column a red line and heading, e.g. the second of two phases.',
                }),
                justify: fields.checkbox({
                  label: 'Justify the text',
                  description: 'Turn off where the columns are too narrow and justifying leaves gaps between words.',
                  defaultValue: true,
                }),
                hyphenate: fields.checkbox({
                  label: 'Allow hyphenation',
                  description:
                    'Breaks long words at line ends. The site never does this otherwise; it is on only for the Mission & Vision example columns, at the project owner’s request. Ask before turning it on elsewhere.',
                }),
                items: fields.array(
                  fields.object({
                    heading: fields.text({ label: 'Heading' }),
                    text: fields.text({ label: 'Text', multiline: true }),
                  }),
                  { label: 'Columns', itemLabel: (props) => props.fields.heading.value || 'Column' },
                ),
              }),
              illustratedColumns: fields.object({
                items: fields.array(
                  fields.object({
                    heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
                    image: fields.image({
                      label: 'Illustration',
                      description:
                        'Shown under the heading. Draw the illustrations of one row at the same scale: each is shown in proportion to its width in pixels, so the people in them come out the same size.',
                      directory: 'src/assets/pages',
                      publicPath: '../../assets/pages/',
                    }),
                    alt: fields.text({
                      label: 'Illustration description',
                      description: 'What the illustration shows, for screen readers.',
                    }),
                    points: fields.array(
                      fields.object({
                        heading: fields.text({ label: 'Heading' }),
                        text: fields.text({
                          label: 'Text',
                          multiline: true,
                          description:
                            '**bold**, *italic* and [links](/path) work. Cite a source with [2](cite:id), using the id of one of the citations below.',
                        }),
                      }),
                      { label: 'Points', itemLabel: (props) => props.fields.heading.value || 'Point' },
                    ),
                  }),
                  { label: 'Columns', itemLabel: (props) => props.fields.heading.value || 'Column' },
                ),
              }),
              focus: fields.object({
                intro: fields.text({ label: 'Lead-in', description: 'A short line above the phrase.' }),
                title: fields.text({
                  label: 'Phrase',
                  description: 'Set large and in red, centred, over a short red rule.',
                  validation: { isRequired: true },
                }),
                text: fields.text({
                  label: 'Definition',
                  multiline: true,
                  description: 'Under the rule. **bold** works.',
                }),
                aside: fields.text({ label: 'Aside', multiline: true, description: 'A line under the definition.' }),
                image: fields.image({
                  label: 'Illustration',
                  description: 'Small, static and centred at the bottom.',
                  directory: 'src/assets/pages',
                  publicPath: '../../assets/pages/',
                }),
                alt: fields.text({
                  label: 'Illustration description',
                  description: 'What the illustration shows, for screen readers.',
                }),
              }),
              figures: fields.object({
                items: fields.array(
                  fields.object({
                    figure: fields.text({
                      label: 'Figure',
                      description: 'Set large and in red, e.g. 58% or 6 in 10. A word between numbers ("in") is set smaller.',
                    }),
                    text: fields.text({ label: 'Text', multiline: true, description: 'The short line beside the figure.' }),
                  }),
                  { label: 'Figures', itemLabel: (props) => props.fields.figure.value || 'Figure' },
                ),
                between: fields.text({
                  label: 'Word between them',
                  description: 'Shown between the figures, e.g. "yet". Leave empty for none.',
                }),
              }),
              premise: fields.object({
                heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
                text: fields.text({ label: 'Text', multiline: true }),
                file: fields.text({
                  label: 'Animation',
                  description:
                    'The file name of an animated SVG in src/assets/animations/, e.g. cyh-map-journey.svg. Shown beside the text, it plays when it scrolls into view, and again each time it comes back; if the section has counting figures, it waits for them to finish first.',
                }),
              }),
              journey: fields.object({
                heading: fields.text({ label: 'Heading' }),
                text: fields.text({ label: 'Introduction', multiline: true }),
                start: fields.text({
                  label: 'Starting stage',
                  description: 'The first stage, which no step leads into, e.g. Helplessness. It opens the first method.',
                  validation: { isRequired: true },
                }),
                hint: fields.text({ label: 'Hint', description: 'A small line under the stages, e.g. "Select a stage to explore how change happens."' }),
                phoneHint: fields.text({ label: 'Hint on phones', description: 'Replaces the hint at 820px and narrower, where the stages run top to bottom and each opens when tapped. Leave empty to use the hint above.' }),
                challengeLabel: fields.text({ label: 'Label over the challenge', description: 'e.g. The challenge' }),
                responseLabel: fields.text({ label: 'Label over the response', description: 'e.g. The CYH’s response. Shown in red.' }),
                mechanisms: fields.array(
                  fields.object({
                    name: fields.text({ label: 'Name', description: 'e.g. Humanitarian Lens', validation: { isRequired: true } }),
                    text: fields.text({ label: 'Description', multiline: true }),
                    icon: fields.image({
                      label: 'Illustration',
                      description: 'A small drawing beside the name, on a transparent or white background, cropped close.',
                      directory: 'src/assets/pages',
                      publicPath: '../../assets/pages/',
                    }),
                    methods: fields.array(
                      fields.object({
                        name: fields.text({ label: 'Method', description: 'Shown on a red bar over its stages, e.g. Educate.', validation: { isRequired: true } }),
                        stages: fields.array(
                          fields.object({
                            name: fields.text({ label: 'Stage', validation: { isRequired: true } }),
                            challenge: fields.text({
                              label: 'The challenge',
                              multiline: true,
                              description: 'Of the step from the stage before this one to this one.',
                            }),
                            response: fields.text({
                              label: 'The response',
                              multiline: true,
                              description: 'What the CYH does about it.',
                            }),
                          }),
                          { label: 'Stages', itemLabel: (props) => props.fields.name.value || 'Stage' },
                        ),
                      }),
                      { label: 'Methods', itemLabel: (props) => props.fields.name.value || 'Method' },
                    ),
                  }),
                  { label: 'Mechanisms', itemLabel: (props) => props.fields.name.value || 'Mechanism' },
                ),
              }),
              pause: fields.empty(),
              closing: fields.object({
                text: fields.text({ label: 'Closing paragraph', multiline: true, description: 'Set in bold.' }),
              }),
              actions: fields.object({ actions: actionArray() }),
            },
          ),
          {
            label: 'Parts, in reading order',
            itemLabel: (props) =>
              NARRATIVE_PARTS.find((part) => part.value === props.discriminant)?.label ?? 'Part',
          },
        ),
        citations: citationsField(),
      }),
      routes: fields.object({
        ...sectionBase,
        items: fields.array(
          fields.object({
            heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
            image: fields.image({
              label: 'Illustration',
              description: 'A transparent drawing, shown about 120px high between the heading and the text.',
              directory: 'src/assets/pages',
              publicPath: '../../assets/pages/',
            }),
            alt: fields.text({ label: 'Illustration alt text', description: 'Leave empty if the drawing only decorates the heading.' }),
            text: fields.text({ label: 'Text', multiline: true }),
            link: fields.object(
              {
                label: fields.text({ label: 'Link text' }),
                href: fields.text({ label: 'Link target', description: 'e.g. /summit or /initiatives#cyh-lab.' }),
              },
              { label: 'Text link (optional)', description: 'Leave both empty for no link.' },
            ),
            action: fields.object(
              { ...linkFields, tier: fields.select({ label: 'Button style', options: [{ label: 'Primary (filled)', value: 'primary' }], defaultValue: 'primary' }) },
              { label: 'Button', description: 'For an email with a subject: mailto:info@young-humanitarians.ch?subject=Your%20subject' },
            ),
          }),
          { label: 'Columns', itemLabel: (props) => props.fields.heading.value || 'Column' },
        ),
      }),

      volunteer: fields.object({
        ...sectionBase,
        body: paragraphArray(),
        apply: fields.object(
          { ...linkFields, tier: fields.select({ label: 'Button style', options: [{ label: 'Primary (filled)', value: 'primary' }], defaultValue: 'primary' }) },
          { label: 'Application button', description: 'Change the link target here once the application form exists.' },
        ),
        explore: fields.text({
          label: 'Line under the button',
          description: 'e.g. **Not sure which team to join?** [Take our quiz](#cyh-quiz) or [read more about the teams](#teams).',
          multiline: true,
        }),
        quiz: fields.object(
          {
            anchor: fields.text({ label: 'Anchor', defaultValue: 'cyh-quiz' }),
            heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
            intro: fields.text({ label: 'Intro', multiline: true }),
            meta: fields.text({ label: 'Small line under the start button', description: 'e.g. 8 questions · 2 minutes · No wrong answers' }),
            noscript: fields.text({ label: 'Note when JavaScript is off', multiline: true }),
            start: fields.text({ label: 'Start button' }),
            next: fields.text({ label: 'Next button' }),
            finish: fields.text({ label: 'Button after the last question' }),
            back: fields.text({ label: 'Back button' }),
            progress: fields.text({ label: 'Progress', description: '{n} and {total} are filled in, e.g. Question {n} of {total}' }),
            exploreTeams: fields.text({ label: 'Link to the teams' }),
            questions: fields.array(
              fields.object({
                prompt: fields.text({ label: 'Question', validation: { isRequired: true } }),
                options: fields.array(
                  fields.object({
                    label: fields.text({ label: 'Answer', validation: { isRequired: true } }),
                    teams: fields.array(fields.text({ label: 'Team id' }), {
                      label: 'Teams it gives a point to',
                      description: 'The ids from the team cards below, e.g. logistics.',
                      itemLabel: (props) => props.value || 'Team id',
                    }),
                  }),
                  { label: 'Answers', itemLabel: (props) => props.fields.label.value || 'Answer' },
                ),
              }),
              { label: 'Questions', itemLabel: (props) => props.fields.prompt.value || 'Question' },
            ),
            bonus: fields.object(
              {
                progress: fields.text({ label: 'Progress line' }),
                heading: fields.text({ label: 'Heading' }),
                intro: fields.text({ label: 'Intro', multiline: true }),
                prompt: fields.text({ label: 'Question' }),
                more: fields.text({ label: 'Show more', description: '{count} is filled in.' }),
                surprise: fields.text({ label: 'Skip button' }),
              },
              { label: 'Bonus question', description: 'Asked only when several teams score close together. Its answers are the teams’ “Bonus answer” fields.' },
            ),
            result: fields.object(
              {
                primary: fields.text({ label: 'Small line above the first result' }),
                secondary: fields.text({ label: 'Small line above the second result' }),
                exploreTeam: fields.text({ label: 'Team button', description: '{team} is filled in.' }),
                noteHeading: fields.text({ label: 'Closing heading' }),
                note: fields.text({ label: 'Closing text', multiline: true }),
                exploreAll: fields.text({ label: 'Button to all teams' }),
                retake: fields.text({ label: 'Retake' }),
              },
              { label: 'Results' },
            ),
          },
          { label: 'Quiz' },
        ),
        teams: fields.object(
          {
            anchor: fields.text({ label: 'Anchor', defaultValue: 'teams' }),
            heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
            intro: fields.text({ label: 'Intro', multiline: true }),
            initial: fields.integer({ label: 'Cards shown before “See all teams”', defaultValue: 6 }),
            showAll: fields.text({ label: 'See all button' }),
            showFewer: fields.text({ label: 'Show fewer button' }),
            close: fields.text({ label: 'Close button' }),
            items: fields.array(
              fields.object({
                id: fields.text({ label: 'Id', description: 'Short and stable: the card is #team-<id>, and quiz answers name it.', validation: { isRequired: true } }),
                name: fields.text({ label: 'Team', validation: { isRequired: true } }),
                department: fields.text({ label: 'Department' }),
                teaser: fields.text({ label: 'Short description on the card', multiline: true }),
                description: paragraphArray('Full description'),
                archetype: fields.text({ label: 'Quiz result title', description: 'e.g. The Connector' }),
                result: fields.text({ label: 'Quiz result text', multiline: true }),
                bonus: fields.text({ label: 'Bonus answer', multiline: true }),
              }),
              { label: 'Teams', itemLabel: (props) => props.fields.name.value || 'Team' },
            ),
          },
          { label: 'Teams' },
        ),
      }),
      cta: fields.object({
        ...sectionBase,
        body: paragraphArray(),
        actions: actionArray(),
      }),
    },
  ),
  {
    label: 'Sections',
    description: 'The page, block by block. Drag to reorder.',
    itemLabel: (props) => {
      const heading = props.value?.fields?.heading?.value;
      return heading ? `${props.discriminant} — ${heading}` : String(props.discriminant);
    },
  },
);

export default config({
  storage: { kind: 'local' },
  ui: {
    brand: { name: 'Circle of Young Humanitarians' },
    navigation: {
      Content: ['pages', 'news', 'events', 'summits', 'initiatives', 'impactStories', 'reports'],
      People: ['team', 'advisoryBoard', 'partners'],
      Configuration: ['settings'],
    },
  },
  collections: {
    glossary: collection({
      label: 'Glossary',
      slugField: 'term',
      path: 'src/content/glossary/*',
      format: { data: 'yaml' },
      columns: ['term'],
      schema: {
        term: fields.slug({
          name: {
            label: 'Term',
            description: 'The word as it appears in the bubble heading.',
          },
          slug: {
            label: 'Reference',
            description:
              'What you write in the text. Mark a word as [Zuversicht](term:zuversicht) and it opens this definition on hover.',
          },
        }),
        summary: fields.text({
          label: 'One-line summary',
          description: 'Optional. Sits under the term, in italics.',
        }),
        body: fields.array(
          fields.text({ label: 'Paragraph', multiline: true }),
          {
            label: 'Definition',
            description: 'Keep it short — this has to fit in a bubble over the text.',
            itemLabel: (item) => item.value.slice(0, 60),
          },
        ),
      },
    }),
    pages: collection({
      label: 'Pages',
      slugField: 'title',
      path: 'src/content/pages/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title'],
      schema: {
        title: fields.slug({
          name: {
            label: 'Title',
            description: 'Also used as the page heading.',
            validation: { isRequired: true },
          },
        }),
        description: fields.text({
          label: 'Description',
          description: 'One sentence, used for search engines and link previews.',
          multiline: true,
          validation: { isRequired: true },
        }),
        template: fields.select({
          label: 'Template',
          description:
            'Leave this on "Standard page" unless you are editing the home page or a legal page.',
          options: [
            { label: 'Standard page', value: 'default' },
            { label: 'Legal page (Imprint, Data Protection): narrow text column', value: 'utility' },
            { label: 'Home page', value: 'home' },
          ],
          defaultValue: 'default',
        }),
        draft: fields.checkbox({
          label: 'Draft',
          description: 'Leaves this page out of the published site.',
          defaultValue: false,
        }),
        seo: fields.object(
          {
            title: fields.text({ label: 'Browser tab title' }),
            description: fields.text({ label: 'Meta description', multiline: true }),
          },
          { label: 'Search engine overrides', description: 'Leave empty to use the fields above.' },
        ),
        hero: fields.object(
          {
            eyebrow: fields.text({ label: 'Eyebrow' }),
            heading: fields.text({ label: 'Heading', multiline: true }),
            lead: fields.text({ label: 'Lead paragraph', multiline: true }),
            image: fields.image({
              label: 'Image',
              directory: 'src/assets/pages',
              publicPath: '../../assets/pages/',
            }),
            imageAlt: fields.text({
              label: 'Image alt text',
              description: 'Required whenever there is an image.',
              multiline: true,
            }),
            video: fields.file({
              label: 'Video',
              description:
                'Replaces the image. A short, silent loop, ideally 3:1 (e.g. 3072 × 1024) and under about 15 MB. WebM or MP4; for a WebM, add an MP4 fallback below.',
              directory: 'public/videos',
              publicPath: '/videos/',
            }),
            videoFallback: fields.file({
              label: 'Video (MP4 fallback)',
              description:
                'The same video as an MP4, for browsers that cannot play the one above (older iPhones and Macs cannot play AV1 WebM). Leave empty if the video above is an MP4.',
              directory: 'public/videos',
              publicPath: '/videos/',
            }),
            videoLabel: fields.text({
              label: 'Video description',
              description:
                'What the video shows, for screen readers. Leave empty only if it is purely decorative.',
              multiline: true,
            }),
            focus: fields.select({
              label: 'Focal point',
              description:
                'The hero is a slim band across a tall photo. Pick the part that must stay visible — usually the sign, or the face.',
              options: [
                { label: 'Top of the photo', value: 'top' },
                { label: 'Upper', value: 'upper' },
                { label: 'Upper middle', value: 'upper-middle' },
                { label: 'Middle', value: 'middle' },
                { label: 'Lower middle', value: 'lower-middle' },
                { label: 'Lower', value: 'lower' },
                { label: 'Bottom of the photo', value: 'bottom' },
              ],
              defaultValue: 'middle',
            }),
            focusX: fields.integer({
              label: 'Exact focal point: across (%)',
              description:
                'Optional. 0 is the left edge of the photo, 100 the right. Filling in either exact value replaces the focal point above; an empty one counts as 50.',
              validation: { min: 0, max: 100 },
            }),
            focusY: fields.integer({
              label: 'Exact focal point: down (%)',
              description:
                'Optional. 0 is the top of the photo, 100 the bottom. Who We Are uses 28.',
              validation: { min: 0, max: 100 },
            }),
            titleOnImage: fields.checkbox({
              label: 'Title on the photo',
              description:
                'Shows the page title in white over the bottom of a taller photo band. Photos only, not video. Off: a slim photo band with the title below it.',
            }),
            overlayTone: fields.select({
              label: 'Title colours on the image',
              description:
                'Only with "Title on the photo". Light suits drawings on a white background, which a dark wash would muddy.',
              options: [
                { label: 'White title on a dark wash (photos)', value: 'dark' },
                { label: 'Black title on a light wash (drawings)', value: 'light' },
              ],
              defaultValue: 'dark',
            }),
            still: fields.checkbox({
              label: 'Keep the image still',
              description: 'Off: the image drifts slightly as the page scrolls.',
            }),
            actions: actionArray(),
            ticker: fields.object(
              {
                text: fields.text({
                  label: 'Text',
                  description:
                    'Leave empty for no strip. The text repeats across the image as it scrolls.',
                }),
                href: fields.text({
                  label: 'Link',
                  description: 'Where the strip leads, e.g. /events.',
                }),
              },
              {
                label: 'Scrolling strip',
                description: 'A red strip laid across the hero image.',
              },
            ),
            theme: fields.select({
              label: 'Background',
              options: [
                { label: 'White', value: 'white' },
                { label: 'Black', value: 'black' },
                { label: 'Red (use sparingly)', value: 'bright' },
              ],
              defaultValue: 'white',
            }),
          },
          { label: 'Hero' },
        ),
        showBody: fields.checkbox({
          label: 'Show the body text',
          description: 'Turn off for pages built entirely from sections.',
          defaultValue: true,
        }),
        sideNav: fields.array(
          fields.object({
            label: fields.text({ label: 'Label', validation: { isRequired: true } }),
            anchor: fields.text({
              label: 'Section anchor',
              description: "The anchor of the section it jumps to, e.g. mission.",
              validation: { isRequired: true },
            }),
          }),
          {
            label: 'Sidebar',
            description:
              'Optional. A floating list beside the sections on wide screens, highlighting the one being read.',
            itemLabel: (props) => props.fields.label.value || 'Entry',
          },
        ),
        sections: sectionsField,
        order: fields.integer({ label: 'Sort order', defaultValue: 0 }),
        content: fields.mdx({ label: 'Body' }),
      },
    }),

    news: collection({
      label: 'Press & podcast mentions',
      slugField: 'title',
      path: 'src/content/news/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'dateLabel'],
      schema: {
        title: fields.slug({ name: { label: 'Title', validation: { isRequired: true } } }),
        outlet: fields.text({ label: 'Outlet' }),
        dateLabel: fields.text({
          label: 'Date as printed',
          description: 'Free text, e.g. "May 2025".',
          validation: { isRequired: true },
        }),
        date: fields.date({
          label: 'Date for sorting',
          validation: { isRequired: true },
        }),
        section: fields.select({
          label: 'Section',
          options: [
            { label: 'Press', value: 'press' },
            { label: 'Podcast', value: 'podcast' },
          ],
          defaultValue: 'press',
        }),
        links: linkObject('Links'),
        content: fields.mdx({ label: 'Summary' }),
      },
    }),

    /*
     * Every CYH event, upcoming and past: the Initiatives page's upcoming
     * features and Past Events archive, and the old events pages, all read
     * this one collection. Mirrors `events` in src/content.config.ts.
     */
    events: collection({
      label: 'Events',
      slugField: 'title',
      path: 'src/content/events/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'dateLabel'],
      schema: {
        title: fields.slug({ name: { label: 'Title', validation: { isRequired: true } } }),
        status: fields.select({
          label: 'Status',
          description: 'Set to Past once the event has taken place.',
          options: [
            { label: 'Upcoming', value: 'upcoming' },
            { label: 'Past', value: 'past' },
          ],
          defaultValue: 'upcoming',
        }),
        category: fields.select({
          label: 'Format',
          options: [
            { label: 'Young Humanitarian Summit', value: 'summit' },
            { label: 'Humanitarian Challenge', value: 'challenge' },
            { label: 'Humanitarian Enrichment', value: 'enrichment' },
            { label: 'Other', value: 'other' },
          ],
          defaultValue: 'other',
        }),
        dateLabel: fields.text({
          label: 'Date as printed',
          description: 'Free text, e.g. "26 September 2026" or "2027 · Date to be confirmed".',
          validation: { isRequired: true },
        }),
        date: fields.date({
          label: 'Date for sorting',
          description: 'Leave empty while the date is not known.',
        }),
        order: fields.integer({
          label: 'Position in the Past Events archive',
          description: '1 comes first. Leave empty to sort by date, after the numbered ones.',
        }),
        summary: fields.text({
          label: 'Card text',
          description: 'A short version for the archive card. The full text goes in the description below.',
          multiline: true,
        }),
        image: fields.image({
          label: 'Photo',
          directory: 'src/assets/pages/initiatives/events',
          publicPath: '../../assets/pages/initiatives/events/',
        }),
        imageNote: fields.text({ label: 'Note on the photo', description: 'e.g. "2026 photograph" on an upcoming event pictured with an older photo.' }),
        imageCredit: fields.text({ label: 'Photo credit', description: 'For a photo the CYH did not take, e.g. "Photo: Ed Hinchliffe / Unsplash+". Shown under the photos in a past event\'s details. Also record it in docs/image-credits.md.' }),
        gallery: fields.array(
          fields.image({
            label: 'Photo',
            directory: 'src/assets/pages/initiatives/events',
            publicPath: '../../assets/pages/initiatives/events/',
            validation: { isRequired: true },
          }),
          { label: 'More photos', description: 'Shown in the event details after the main photo.', itemLabel: (props) => props.value?.filename ?? 'Photo' },
        ),
        editionUrl: fields.text({ label: 'Summit edition page', description: 'For a past Summit: its card links here instead of opening details.' }),
        detailsUrl: fields.text({ label: "Upcoming: the event's own page", description: 'The button on the Initiatives page.' }),
        location: fields.text({ label: 'Location' }),
        details: fields.array(
          fields.object({
            label: fields.text({ label: 'Label', validation: { isRequired: true } }),
            value: fields.text({ label: 'Value', validation: { isRequired: true } }),
          }),
          { label: 'Details', itemLabel: (props) => props.fields.label.value || 'Detail' },
        ),
        note: fields.text({ label: 'Note', multiline: true }),
        registration: fields.conditional(
          fields.checkbox({ label: 'Has a registration link', defaultValue: false }),
          { true: fields.object(linkFields, { label: 'Registration link' }), false: fields.empty() },
        ),
        inArchive: fields.checkbox({
          label: 'Show in the Past Events archive',
          description: 'Untick for an event that belongs elsewhere, such as a talk listed on the Impact page.',
          defaultValue: true,
        }),
        content: fields.mdx({ label: 'Description' }),
      },
    }),

    summits: collection({
      label: 'Summits',
      slugField: 'title',
      path: 'src/content/summits/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'navLabel'],
      schema: {
        title: fields.slug({ name: { label: 'Title', validation: { isRequired: true } } }),
        year: fields.integer({ label: 'Year', validation: { isRequired: true } }),
        navLabel: fields.text({ label: 'Navigation label', validation: { isRequired: true } }),
        description: fields.text({
          label: 'Description',
          multiline: true,
          validation: { isRequired: true },
        }),
        teaser: fields.text({
          label: 'Teaser',
          description: 'One line, shown on the Summit overview page.',
          multiline: true,
        }),
        upcoming: fields.checkbox({
          label: 'Still to come',
          description: 'Shows tickets and key facts instead of an archive.',
          defaultValue: false,
        }),
        facts: fields.array(
          fields.object({
            label: fields.text({ label: 'Label', validation: { isRequired: true } }),
            value: fields.text({ label: 'Value', validation: { isRequired: true } }),
          }),
          { label: 'Key facts', itemLabel: (props) => props.fields.label.value || 'Fact' },
        ),
        tickets: fields.object(
          {
            heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
            text: fields.text({ label: 'Text', multiline: true }),
            note: fields.text({ label: 'Note', multiline: true }),
            action: fields.object(linkFields, { label: 'Button' }),
          },
          { label: 'Tickets' },
        ),
        stats: statsArray,
        aftermovieUrl: fields.text({
          label: 'Aftermovie embed URL',
          description: 'Privacy-mode embed URL.',
        }),
        speakersHeading: fields.text({ label: 'Speakers heading' }),
        speakers: fields.array(
          fields.object({
            name: fields.text({ label: 'Name', validation: { isRequired: true } }),
            role: fields.text({ label: 'Role', multiline: true }),
          }),
          { label: 'Speakers', itemLabel: (props) => props.fields.name.value || 'Speaker' },
        ),
        speakersNote: fields.text({ label: 'Note under the speakers', multiline: true }),
        workshopsHeading: fields.text({ label: 'Workshops heading' }),
        workshops: fields.array(
          fields.object({
            title: fields.text({ label: 'Title', validation: { isRequired: true } }),
            organisation: fields.text({ label: 'Organisation' }),
            format: fields.text({ label: 'Format', description: 'e.g. In-person, Online' }),
            description: fields.text({ label: 'Description', multiline: true }),
            link: fields.object(linkFields, { label: 'Link' }),
          }),
          { label: 'Workshops', itemLabel: (props) => props.fields.title.value || 'Workshop' },
        ),
        sections: fields.array(
          fields.object({
            heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
            text: fields.text({ label: 'Text', multiline: true }),
            items: fields.array(fields.text({ label: 'Item', multiline: true }), {
              label: 'List',
              itemLabel: (props) => props.value?.slice(0, 60) || 'Item',
            }),
          }),
          {
            label: 'Extra sections',
            itemLabel: (props) => props.fields.heading.value || 'Section',
          },
        ),
        outro: fields.object(
          {
            text: fields.text({ label: 'Text', multiline: true }),
            actions: linkObject('Buttons'),
          },
          { label: 'Closing section' },
        ),
        content: fields.mdx({ label: 'Introduction' }),
      },
    }),

    initiatives: collection({
      label: 'Initiatives',
      slugField: 'title',
      path: 'src/content/initiatives/*',
      format: { contentField: 'content' },
      columns: ['title'],
      schema: {
        title: fields.slug({ name: { label: 'Title', validation: { isRequired: true } } }),
        tagline: fields.text({
          label: 'Tagline',
          description: 'One line, shown on the front of the card.',
          multiline: true,
          validation: { isRequired: true },
        }),
        summary: fields.text({
          label: 'Summary',
          description: 'Shown on the back of the card when it flips.',
          multiline: true,
          validation: { isRequired: true },
        }),
        href: fields.text({ label: 'Page', validation: { isRequired: true } }),
        image: fields.image({
          label: 'Image',
          directory: 'src/assets/initiatives',
          publicPath: '../../assets/initiatives/',
        }),
        imageAlt: fields.text({ label: 'Image alt text', multiline: true }),
        order: fields.integer({ label: 'Sort order', defaultValue: 0 }),
        content: fields.mdx({ label: 'Notes' }),
      },
    }),

    impactStories: collection({
      label: 'Impact stories',
      slugField: 'title',
      path: 'src/content/impact-stories/*',
      format: { contentField: 'content' },
      columns: ['title', 'person'],
      schema: {
        title: fields.slug({ name: { label: 'Title', validation: { isRequired: true } } }),
        person: fields.text({ label: 'Who', validation: { isRequired: true } }),
        personRole: fields.text({ label: 'Their role' }),
        problem: fields.text({
          label: 'The problem',
          multiline: true,
          validation: { isRequired: true },
        }),
        action: fields.text({
          label: 'The action they took',
          multiline: true,
          validation: { isRequired: true },
        }),
        shift: fields.text({
          label: 'The shift that followed',
          multiline: true,
          validation: { isRequired: true },
        }),
        embedUrl: fields.text({
          label: 'Video embed URL',
          description: 'Privacy-mode embed URL, if the story has a film.',
        }),
        photo: fields.image({
          label: 'Photo',
          directory: 'src/assets/impact-stories',
          publicPath: '../../assets/impact-stories/',
        }),
        draft: fields.checkbox({
          label: 'Draft',
          description: 'Leaves this story out of the published site.',
          defaultValue: false,
        }),
        order: fields.integer({ label: 'Sort order', defaultValue: 0 }),
        content: fields.mdx({ label: 'Longer version' }),
      },
    }),

    reports: collection({
      label: 'Reports',
      slugField: 'title',
      path: 'src/content/reports/*',
      format: { contentField: 'content' },
      columns: ['title', 'year'],
      schema: {
        title: fields.slug({ name: { label: 'Title', validation: { isRequired: true } } }),
        year: fields.integer({ label: 'Year', validation: { isRequired: true } }),
        summary: fields.text({ label: 'Summary', multiline: true }),
        file: fields.text({
          label: 'PDF path',
          description: 'A path under /public, e.g. /downloads/CYH-Annual-Report-202324.pdf',
        }),
        webHref: fields.text({ label: 'Web version' }),
        content: fields.mdx({ label: 'Notes' }),
      },
    }),

    team: collection({
      label: 'Team members',
      slugField: 'name',
      path: 'src/content/team/*',
      format: { contentField: 'content' },
      columns: ['name', 'department', 'role'],
      schema: {
        name: fields.slug({ name: { label: 'Name', validation: { isRequired: true } } }),
        role: fields.text({ label: 'Role', validation: { isRequired: true } }),
        department: fields.text({
          label: 'Department',
          description: 'Must match a department heading on the Team page.',
          validation: { isRequired: true },
        }),
        team: fields.text({
          label: 'Team',
          description: 'Sub-team within the department, if any. Used by the organigram.',
        }),
        level: fields.select({
          label: 'Level',
          description: 'Where this person sits in the organigram.',
          options: [
            { label: 'Board', value: 'board' },
            { label: 'Director', value: 'director' },
            { label: 'Head', value: 'head' },
            { label: 'Member', value: 'member' },
          ],
          defaultValue: 'member',
        }),
        credentials: fields.text({
          label: 'Credentials',
          description: 'Studies or current position.',
          multiline: true,
        }),
        note: fields.text({
          label: 'Personal note',
          description: 'One line, shown when their role is opened in the organigram.',
          multiline: true,
        }),
        quote: fields.text({ label: 'Quote', multiline: true }),
        country: fields.select({
          label: 'Country of origin',
          description: 'Fills this country on the world map on the Team page.',
          options: [
            { label: '— not set —', value: '' },
            ...COUNTRY_NAMES.map((name) => ({ label: name, value: name })),
          ],
          defaultValue: '',
        }),
        photo: fields.image({
          label: 'Photo',
          directory: 'src/assets/people',
          publicPath: '../../assets/people/',
        }),
        order: fields.integer({ label: 'Sort order', defaultValue: 0 }),
        content: fields.mdx({ label: 'Longer biography' }),
      },
    }),

    directory: collection({
      label: 'Directory (Meet the CYH)',
      slugField: 'name',
      path: 'src/content/directory/*',
      format: { data: 'yaml' },
      columns: ['name', 'displayTitle'],
      schema: {
        name: fields.slug({
          name: { label: 'Name', validation: { isRequired: true } },
          slug: {
            label: 'File name',
            description:
              'Also the portrait’s file name: CYH-Team-portraits-webp/<file name>.webp is shown when no photo is set.',
          },
        }),
        displayTitle: fields.text({
          label: 'Title on the card',
          description: 'E.g. "Co-Head" or "Consultant — Legal".',
          validation: { isRequired: true },
        }),
        affiliations: fields.array(
          fields.object({
            department: fields.text({ label: 'Department', validation: { isRequired: true } }),
            team: fields.text({
              label: 'Team',
              description: 'Leave empty for someone who leads the whole department.',
            }),
            roles: fields.array(fields.text({ label: 'Role' }), {
              label: 'Roles for the filter',
              description:
                'Use the shared terms, e.g. "Team Head" for a Co-Head, "Consultant" for every consultant.',
              itemLabel: (props) => props.value || 'Role',
            }),
          }),
          {
            label: 'Department, team and roles',
            itemLabel: (props) =>
              [props.fields.department.value, props.fields.team.value].filter(Boolean).join(' · ') ||
              'Affiliation',
          },
        ),
        background: fields.text({ label: 'Background', multiline: true }),
        whyCYH: fields.text({ label: 'Why CYH', multiline: true }),
        email: fields.text({ label: 'Email' }),
        photo: fields.image({
          label: 'Photo',
          description: 'Only needed if the portrait is not named after the file name.',
          directory: 'src/assets/people/CYH-Team-portraits-webp',
          publicPath: '../../assets/people/CYH-Team-portraits-webp/',
        }),
      },
    }),

    advisoryBoard: collection({
      label: 'Advisory board',
      slugField: 'name',
      path: 'src/content/advisory-board/*',
      format: { contentField: 'content' },
      columns: ['name', 'role'],
      schema: {
        name: fields.slug({ name: { label: 'Name', validation: { isRequired: true } } }),
        role: fields.text({ label: 'Role', validation: { isRequired: true } }),
        note: fields.text({
          label: 'Note',
          description: 'Shown under the name, e.g. the chair\'s term.',
          multiline: true,
        }),
        quote: fields.text({ label: 'Quote', multiline: true }),
        photo: fields.image({
          label: 'Photo',
          directory: 'src/assets/people',
          publicPath: '../../assets/people/',
        }),
        portraitContrast: fields.number({
          label: 'Portrait contrast',
          description:
            'Black-and-white contrast of the portrait in the carousel. Leave empty for normal (1); lower it, e.g. 0.8, if the photo looks harsh in grey.',
          validation: { min: 0.5, max: 1.5 },
          step: 0.05,
        }),
        order: fields.integer({ label: 'Sort order', defaultValue: 0 }),
        content: fields.mdx({ label: 'Longer biography' }),
      },
    }),

    partners: collection({
      label: 'Partners',
      slugField: 'name',
      path: 'src/content/partners/*',
      format: { contentField: 'content' },
      columns: ['name', 'category'],
      schema: {
        name: fields.slug({ name: { label: 'Name', validation: { isRequired: true } } }),
        category: fields.select({
          label: 'Category',
          options: [
            { label: 'Founding partner', value: 'founding' },
            { label: 'Strategic partner', value: 'strategic' },
            { label: 'Summit partner', value: 'summit' },
            { label: 'Other partner', value: 'general' },
          ],
          defaultValue: 'general',
        }),
        href: fields.text({ label: 'Website' }),
        logo: fields.image({
          label: 'Logo',
          directory: 'src/assets/partners',
          publicPath: '../../assets/partners/',
        }),
        order: fields.integer({ label: 'Sort order', defaultValue: 0 }),
        content: fields.mdx({ label: 'Notes' }),
      },
    }),

    settings: collection({
      label: 'Site settings',
      slugField: 'siteName',
      path: 'src/content/settings/*',
      format: { data: 'yaml' },
      columns: ['siteName'],
      schema: {
        siteName: fields.slug({ name: { label: 'Site name', validation: { isRequired: true } } }),
        shortName: fields.text({ label: 'Short name', validation: { isRequired: true } }),
        tagline: fields.text({ label: 'Tagline', multiline: true, validation: { isRequired: true } }),
        logoAlt: fields.text({ label: 'Logo alt text', validation: { isRequired: true } }),
        navigation: fields.array(
          fields.object({
            label: fields.text({ label: 'Label', validation: { isRequired: true } }),
            href: fields.text({
              label: 'Link target',
              description:
                'Leave empty for a folder that only opens a sub-menu. With a sub-menu as well, the label links to the page and the sub-menu opens beside it.',
            }),
            bold: fields.checkbox({ label: 'Bold', description: 'Set this label in the heavier weight, to make it stand out in the menu.' }),
            hidden: fields.checkbox({
              label: 'Hidden',
              description: 'Leave this entry out of the menu without deleting it. Its pages stay online at their addresses.',
            }),
            hideChildrenOnMobile: fields.checkbox({
              label: 'Hide the sub-menu on phones',
              description: 'On phones, show only this label, without its sub-menu. Wide screens keep the sub-menu.',
            }),
            children: fields.array(
              fields.object({
                ...linkFields,
                children: linkObject('Sections (anchor links, shown indented)'),
              }),
              { label: 'Sub-menu', itemLabel: (props) => props.fields.label.value || 'Link' },
            ),
          }),
          { label: 'Navigation', itemLabel: (props) => props.fields.label.value || 'Item' },
        ),
        social: fields.array(
          fields.object({
            platform: fields.select({
              label: 'Platform',
              options: [
                { label: 'Instagram', value: 'instagram' },
                { label: 'LinkedIn', value: 'linkedin' },
                { label: 'YouTube', value: 'youtube' },
                { label: 'Spotify', value: 'spotify' },
              ],
              defaultValue: 'instagram',
            }),
            label: fields.text({
              label: 'Accessible label',
              validation: { isRequired: true },
            }),
            href: fields.text({ label: 'Profile URL', validation: { isRequired: true } }),
          }),
          { label: 'Social links', itemLabel: (props) => props.fields.platform.value },
        ),
        newsletter: fields.object(
          {
            heading: fields.text({ label: 'Heading', validation: { isRequired: true } }),
            description: fields.text({ label: 'Description', multiline: true }),
            emailLabel: fields.text({ label: 'Email field label', validation: { isRequired: true } }),
            placeholder: fields.text({ label: 'Hint inside the email field' }),
            buttonLabel: fields.text({ label: 'Button label', validation: { isRequired: true } }),
            actionUrl: fields.text({ label: 'Mailchimp form URL', validation: { isRequired: true } }),
          },
          { label: 'Newsletter' },
        ),
        footer: fields.object(
          {
            addressLines: fields.array(fields.text({ label: 'Line' }), {
              label: 'Address',
              itemLabel: (props) => props.value || 'Line',
            }),
            email: fields.text({ label: 'Email', validation: { isRequired: true } }),
            legalLinks: linkObject('Legal links'),
            copyright: fields.text({ label: 'Copyright', validation: { isRequired: true } }),
            credit: fields.text({
              label: 'Credit',
              description:
                'Shown after the copyright and year, set off by a bar. Links work: Illustrations by [Rhea Schmid](https://rheaschmid.com/)',
            }),
          },
          { label: 'Footer' },
        ),
        ui: fields.object(
          {
            skipToContent: fields.text({ label: 'Skip to content' }),
            openMenu: fields.text({ label: 'Open menu' }),
            closeMenu: fields.text({ label: 'Close menu' }),
            mainNavigation: fields.text({ label: 'Main navigation' }),
            footerNavigation: fields.text({ label: 'Footer navigation' }),
            sectionNavigation: fields.text({
              label: 'Section sidebar heading',
              description: 'Shown above a page’s list of sections, e.g. “On this page”.',
            }),
            socialNavigation: fields.text({ label: 'Social navigation' }),
            upcomingEvents: fields.text({ label: 'Upcoming events' }),
            pastEvents: fields.text({ label: 'Past events' }),
            noUpcomingEvents: fields.text({ label: 'No upcoming events', multiline: true }),
            backToOverview: fields.text({ label: 'Back to overview' }),
            notFoundTitle: fields.text({ label: '404 title' }),
            notFoundText: fields.text({ label: '404 text', multiline: true }),
            notFoundAction: fields.text({ label: '404 button' }),
            contentLanguageNote: fields.text({ label: 'Content language note', multiline: true }),
            organigramZoomIn: fields.text({ label: 'Organigram: zoom in' }),
            organigramZoomOut: fields.text({ label: 'Organigram: zoom out' }),
            organigramReset: fields.text({ label: 'Organigram: reset' }),
            organigramHint: fields.text({ label: 'Organigram: hint', multiline: true }),
            mapCountries: fields.text({ label: 'Map: countries label' }),
            readMore: fields.text({ label: 'Read more' }),
            pauseVideo: fields.text({ label: 'Hero video: pause button' }),
            chartTotal: fields.text({ label: 'Chart: after the year\'s total, e.g. "65 total"' }),
            chartRanges: fields.text({ label: 'Chart: name of the date-range buttons' }),
            chartExplore: fields.text({ label: 'Chart: how to explore it, for screen readers' }),
            journeyPrevious: fields.text({ label: 'Theory of Change path: previous step' }),
            journeyNext: fields.text({ label: 'Theory of Change path: next step' }),
            journeyStep: fields.text({
              label: 'Theory of Change path: a stage, for screen readers',
              description: 'Keep {from} and {to}, which become the two stages, e.g. "{from} to {to}".',
            }),
            effectPlay: fields.text({ label: 'CYH Effect animation: play button' }),
            effectPause: fields.text({ label: 'CYH Effect animation: pause button' }),
            effectPlayAgain: fields.text({ label: 'CYH Effect animation: play button once finished' }),
            effectReplay: fields.text({ label: 'CYH Effect animation: replay button' }),
            effectControls: fields.text({ label: 'CYH Effect animation: the player, for screen readers' }),
            effectProgress: fields.text({ label: 'CYH Effect animation: the progress slider, for screen readers' }),
            effectProgressText: fields.text({
              label: 'CYH Effect animation: the slider position, for screen readers',
              description: 'Keep {now} and {total}, which become seconds, e.g. "{now} of {total} seconds".',
            }),
            effectTime: fields.text({
              label: 'CYH Effect animation: the time beside the slider',
              description: 'Keep {now} and {total}, which become seconds, e.g. "{now} / {total} s".',
            }),
            effectExpand: fields.text({ label: 'CYH Effect animation: expand button' }),
            effectExpandLabel: fields.text({ label: 'CYH Effect animation: expand button, for screen readers' }),
            effectViewer: fields.text({ label: 'CYH Effect viewer: the view buttons, for screen readers' }),
            effectFullCircle: fields.text({ label: 'CYH Effect viewer: full circle button' }),
            effectFullJourney: fields.text({ label: 'CYH Effect viewer: full journey button' }),
            effectZoom: fields.text({ label: 'CYH Effect viewer: zoom slider' }),
            effectClose: fields.text({ label: 'CYH Effect viewer: close button' }),
            effectCloseLabel: fields.text({ label: 'CYH Effect viewer: close button, for screen readers' }),
            playVideo: fields.text({ label: 'Hero video: play button' }),
            readLess: fields.text({ label: 'Read less' }),
            carouselPrevious: fields.text({ label: 'Carousel: previous' }),
            carouselNext: fields.text({ label: 'Carousel: next' }),
            photoPrevious: fields.text({ label: 'Photos: previous' }),
            photoNext: fields.text({ label: 'Photos: next' }),
            photoOpen: fields.text({ label: 'Photos: enlarge', description: 'Read out for each photo. Keep {n} and {total}.' }),
            photoClose: fields.text({ label: 'Photos: close the enlarged photo' }),
            photoCount: fields.text({ label: 'Photos: counter', description: 'E.g. "3 / 10". Keep {n} and {total}.' }),
            carouselPause: fields.text({ label: 'Carousel: pause' }),
            carouselPlay: fields.text({ label: 'Carousel: play' }),
            closeProfile: fields.text({ label: 'Carousel: close profile' }),
            enlargePhoto: fields.text({ label: 'Photos: enlarge (read out, not shown)' }),
            editionSpeakers: fields.text({ label: 'Summit edition: speakers subsection' }),
            editionProgramme: fields.text({ label: 'Summit edition: programme subsection' }),
            editionEvents: fields.text({ label: 'Summit edition: evening events heading' }),
            editionExpandAll: fields.text({ label: 'Summit edition: open every section' }),
            editionCollapseAll: fields.text({ label: 'Summit edition: back to one section at a time' }),
            editionVideo: fields.text({ label: 'Summit edition: video subsection' }),
            editionGallery: fields.text({ label: 'Summit edition: photo subsection' }),
            editionPartners: fields.text({ label: 'Summit edition: partners subsection' }),
            editionEmpty: fields.text({ label: 'Summit edition: subsection not filled yet' }),
            editionPhotoToCome: fields.text({ label: 'Summit edition: photo not chosen yet' }),
            closePhoto: fields.text({ label: 'Photos: close the enlarged photo' }),
            logoCarouselPause: fields.text({ label: 'Partner logos: pause (read out, not shown)' }),
            logoCarouselPlay: fields.text({ label: 'Partner logos: play (read out, not shown)' }),
            source: fields.text({ label: 'Citation marker, read out with its number, e.g. "Source" 1' }),
            directorySearch: fields.text({ label: 'Directory: search label' }),
            directorySearchPlaceholder: fields.text({ label: 'Directory: search placeholder' }),
            directoryFilterBy: fields.text({ label: 'Directory: "Filter by"' }),
            directoryDepartment: fields.text({ label: 'Directory: department filter' }),
            directoryTeam: fields.text({ label: 'Directory: team filter' }),
            directoryRole: fields.text({ label: 'Directory: role filter' }),
            directoryAllDepartments: fields.text({ label: 'Directory: all departments' }),
            directoryAllTeams: fields.text({ label: 'Directory: all teams' }),
            directoryAllRoles: fields.text({ label: 'Directory: all roles' }),
            directoryClearFilters: fields.text({ label: 'Directory: clear filters' }),
            directoryCount: fields.text({
              label: 'Directory: count',
              description: '{total} is filled in.',
            }),
            directoryCountOne: fields.text({ label: 'Directory: count of one' }),
            directoryNone: fields.text({ label: 'Directory: count when nothing matches' }),
            directoryEmpty: fields.text({ label: 'Directory: nothing matches', multiline: true }),
            directoryScroller: fields.text({ label: 'Directory: scrolling grid label' }),
            directoryPrevious: fields.text({ label: 'Directory: previous arrow' }),
            directoryNext: fields.text({ label: 'Directory: next arrow' }),
            directoryPause: fields.text({ label: 'Directory: pause button' }),
            directoryPlay: fields.text({ label: 'Directory: play button' }),
            directoryBackground: fields.text({ label: 'Directory: Background heading' }),
            directoryWhy: fields.text({ label: 'Directory: Why CYH heading' }),
            directoryContact: fields.text({ label: 'Directory: Contact heading' }),
            directoryAdvisoryGroup: fields.text({
              label: 'Directory: Advisory Board department and team',
            }),
            directoryAdvisoryRole: fields.text({ label: 'Directory: Advisory Board role' }),
            visitPartner: fields.text({
              label: 'Partner card button',
              description: 'Followed by the partner’s domain, e.g. “Visit” → “Visit msf.ch”.',
            }),
          },
          {
            label: 'Interface strings',
            description: 'Everything the templates say themselves. German.',
          },
        ),
      },
    }),
  },
});
