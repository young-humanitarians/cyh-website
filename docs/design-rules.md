# CYH Design Rules

Binding design specification for this site.

**Source of truth: the live site at <https://circleofyounghumanitarians.ch/>** (Squarespace 7.1).
Every value below was extracted from that site's served CSS and page context, not
invented. Where this repo currently disagrees with the live site, the live site
wins — see [§13 Known deviations](#13-known-deviations-in-this-repo).

Audience: whoever (human or agent) writes CSS, components or templates here.
Read §2, §4 and §13 before touching any styling.

---

## 1. How these values were obtained

So they can be re-checked when the live site changes:

```bash
curl -sL https://circleofyounghumanitarians.ch/ -o /tmp/cyh.html

# Design tokens live in the versioned site stylesheet linked from that HTML:
grep -oE 'versioned-site-css[^"]*' /tmp/cyh.html        # → site.css URL
curl -sL "https://static1.squarespace.com/static/versioned-site-css/.../site.css?nocustom=true" -o /tmp/site.css

grep -oE '\-\-[a-zA-Z0-9-]*hsl:[^;]*' /tmp/site.css | sort -u        # palette
grep -oE '\-\-(heading|body|meta)-font-[a-zA-Z-]*:[^;}]*' /tmp/site.css | sort -u
grep -oE '\-\-(primary|secondary|tertiary)-button-[a-zA-Z-]*:[^;}]*' /tmp/site.css | sort -u

# Layout + header settings come from the inline page context:
python3 -c "import re,json;h=open('/tmp/cyh.html').read();print(json.dumps(json.loads(re.search(r'Static\.SQUARESPACE_CONTEXT\s*=\s*(\{.*?\});',h,re.S).group(1))['tweakJSON'],indent=1))"
```

Last verified: 2026-09-16.

---

## 2. Colour

The live site uses **exactly four colours**. There is no grey scale, no tinted
surface, no secondary hue. This is the single most important rule in this
document: the design gets its force from black, white and one red.

**One addition, by decision of the project owner (December 2026):** a very
light neutral, `#F7F7F7`, as the background of a section that needs to stand
apart from the white ones (§3). It is a section background and nothing else:
never a text, border, divider, card or button colour. The site therefore has
five colours; there is still no grey scale.

| Role | Squarespace var | HSL (authoritative) | Hex |
| --- | --- | --- | --- |
| Accent red | `--accent-hsl` | `hsl(356.96 100% 46.47%)` | `#ED000C` |
| Dark accent red | `--darkAccent-hsl` | `hsl(0 100% 34.71%)` | `#B10000` |
| Black | `--black-hsl` | `hsl(0 0% 0%)` | `#000000` |
| White | `--white-hsl` / `--lightAccent-hsl` | `hsl(0 0% 100%)` | `#FFFFFF` |
| Very light neutral (this site only, not on the live site) | — | `hsl(0 0% 96.86%)` | `#F7F7F7` |

`--lightAccent-hsl` is white — i.e. the "light accent" slot is not a tinted
off-white, it is plain white. Do not introduce one.

### Rules

- **Body text and headings are pure black `#000000` on white.** Not `#141414`,
  not a soft grey. The live site sets both `--headingLargeColor` and
  `--paragraphMediumColor` to `hsla(var(--black-hsl),1)` on white sections.
- **Do not invent grey tokens** for muted text, card borders, dividers or sunk
  backgrounds. If something needs to be visually secondary, use size, weight or
  whitespace — not a grey. The one exception is `#F7F7F7` as a whole-section
  background (§3); it is not a licence for any other grey.
- **Red is for accent only**: primary buttons, links, active navigation state.
  It is never a text colour for body copy and never a large background fill
  outside a deliberate `bright` section (§3).
- **Links and other text-sized red use `#ED000C`**, on white and on
  `#F7F7F7` alike. The project owner decided this in December 2026: bright
  red is the default, and the dark accent `#B10000` appears only where the
  owner has asked for it, currently the initials that stand in for a missing
  photo in the Meet the CYH directory. Do not reach for `#B10000` as a
  contrast fix or a hover shade without asking. (`#ED000C` on white is
  4.56:1, which passes WCAG AA for normal text.)

### When a design calls for "a colour per category"

It does not get one. The 2026 draft asks for a colour block per department in
the organigram; with four colours there is no hue to spare. Departments
alternate between a red-filled and a black-filled header block instead. Apply
the same reasoning to any future request for a categorical palette: vary
fill, weight and border, not hue.

### Contrast reference

| Pair | Ratio | Verdict |
| --- | --- | --- |
| White on `#ED000C` | 4.56:1 | AA normal text (marginal), AA large text |
| Black on `#ED000C` | 4.61:1 | AA normal text (marginal) |
| White on `#B10000` | 7.32:1 | AAA large, AA normal comfortably |
| Black on `#B10000` | 2.87:1 | **Fails** — never do this |
| White on black | 21:1 | Maximum |
| Black on `#F7F7F7` | 19.6:1 | Maximum, in practice |
| `#B10000` on `#F7F7F7` | 6.8:1 | AA normal text comfortably |
| `#ED000C` on `#F7F7F7` | 4.3:1 | Below AA for normal text; used anyway at the owner's decision (see the link rule above) |

**One known exception:** the person's title in an opened Meet the CYH
profile (`.dir__profile-title` in `TeamDirectory.astro`) is `#ED000C` on
the section's `#F7F7F7`. The project owner chose it in December 2026 after
being told it fails WCAG 1.4.3 there. Don't extend it to other text, and
don't revert it without asking the owner.

**Red emphasis in running text** is written `==like this==` in a content
field (`inline.ts` renders it as `.text-accent`, `#ED000C`). It is used once,
for "So we built one." in Our Story on Who We Are, on a white section, where
it passes AA at 4.56:1. Use it on white sections only: on `#F7F7F7` it is
the failing pair above.

**Red statements and phase headings** in Mission & Vision on Who We Are
(on `#F7F7F7`, set by the section's brief): the two statements ("Our
mission is …", "Our vision is …") are at least 24px, where `#ED000C` on the
grey counts as large text and clears the 3:1 minimum. The red column
heading ("The multiplier", 22px at weight 500) and the citation number
after the Hijazi quotation are below that size, so they share the
exception above: kept at the brief's request, and not to be extended.

---

## 3. Section colour themes

Sections carry a theme that sets background, text and button colours together.
The live site uses only two of the ten available themes.

| Theme | Background | Headings | Body | Primary button | In use? |
| --- | --- | --- | --- | --- | --- |
| `white` (default) | white | black | black | red bg / white text | **yes** — nearly every section |
| `black` | black | white | white | white bg / black text | **yes** — one section per page |
| `light` | `#F7F7F7` | black | black | red bg / white text (secondary: white bg, see §6) | **the only alternative section background** (see the rule below) |
| `bright` | red | white | white | white bg / red text | available, unused |
| `dark`, `*-bold`, `bright-inverse` | — | — | — | — | unused |

**Rule (project owner, December 2026):** content sections are white. Where a
section needs a different background to set it apart, it is `light`
(`#F7F7F7`), never black. Black backgrounds are reserved for:

- **the footer**, and
- **the page header (hero), where a page indicates it**, as the home page
  does.

"Page header" here means the top section of a page's content: its title,
lead and buttons (`PageHeader.astro`). It is not the **site header**, the
floating bar with the logo and menu (`Header.astro`, §7). The site header is
always white, on every page, including over a black page header.

No content section in the body of a page is black. This replaces the live
site's rhythm of one black emphasis band per page, and the earlier rule here
that allowed one black band per page. The `light` theme sets text, headings
and links exactly as on white; only the background changes. Do not use the
other unused themes without a decision to change the design language.

**In use.** `global.css` defines `[data-theme='light']` (December 2026), and
the section `theme` field in the content schema and Keystatic offers it as
"Light grey (#F7F7F7)". Two light sections meeting drop the second one's top
padding, like two white ones. The Who We Are page alternates `light` and
white bands, one per section. The home page's Skill Activation diagram and
"Featured in" band set the same background in their own components.

**Not yet fully applied.** Some sections in the body of pages may still use
the `black` theme, and Keystatic still offers `black` for sections. Move them
to `light` or white as pages are reworked.

The home page header (title, lead and buttons under the video) is black, at
the project owner's request in December 2026. A black page header keeps the **red** primary button rather than the
white one in the table above, also at the owner's request; the secondary
button turns white as usual (`PageHeader.astro`).

---

## 4. Typography

### Families

| Role | Family | Weight | Line height | Letter spacing |
| --- | --- | --- | --- | --- |
| Headings (h1–h4, site title) | `acumin-pro` (Adobe Fonts) | 500 | 1.4 | 0 |
| Body | `Poppins` | **300** | **1.8** | 0 |
| Meta (dates, captions, categories) | `Poppins` | 400 | — | — |

Notes that matter:

- **Body weight is 300 (Light), not 400.** Poppins 300 at 1.8 line height is
  what gives the site its airy feel. Loading only 400+ changes the design.
- **Heading line height is 1.4 and tracking is 0.** Headings are *not* tight.
  Do not apply negative letter-spacing.
- `acumin-pro` is served via Adobe Fonts (Typekit kit `xCg1Gr1ce00…`), licensed
  per-domain. See §13 for what this means for the rebuild.

### Size scale

Squarespace resolves sizes from a unitless value `V` with this formula:

```css
/* ≥768px */
font-size: min(
  calc((V - 1) * 1.2vw + 1rem),
  max(calc((V - 1) * 0.012 * 1800px + 1rem), calc(V * 1rem))
);
/* <768px */
font-size: calc((V - 1) * calc(0.012 * min(100vh, 900px)) + 1rem);
```

| Role | `V` | ~390px | 768px | 1024px | 1280px | 1440px | ≥1800px |
| --- | --- | --- | --- | --- | --- | --- | --- |
| h1 | 4 | 44.8px | 43.6px | 52.9px | 62.1px | 67.8px | 80.8px |
| h2 | 2.8 | 33.3px | 32.6px | 38.1px | 43.6px | 47.1px | 54.9px |
| h3 | 2.2 | 27.5px | 27.1px | 30.7px | 34.4px | 36.7px | 41.9px |
| h4 | 1.6 | 21.8px | 21.5px | 23.4px | 25.2px | 26.4px | 29.0px |
| Large body | 1.5 | 20.8px | 20.6px | 22.1px | 23.7px | 24.6px | 26.8px |
| Body | 1.0 | 16px at every width (this repo uses 18px — see below) |
| Small body | 0.9 | 14.4px (treat as flat) |

**The h1 reaches ~81px, not 64px.** `4rem` is the *value*, not the rendered cap.
Do not cap headings at 3.5rem.

### Implementation for this repo

Plain-CSS equivalents, accurate to within a pixel of the live site:

```css
:root {
  --t-h1: clamp(2.8rem, 3.6vw + 1rem, 5.05rem);   /* 44.8 → 80.8px */
  --t-h2: clamp(2.08rem, 2.16vw + 1rem, 3.43rem); /* 33.3 → 54.9px */
  --t-h3: clamp(1.72rem, 1.44vw + 1rem, 2.62rem); /* 27.5 → 41.9px */
  --t-h4: clamp(1.36rem, 0.72vw + 1rem, 1.81rem); /* 21.8 → 29.0px */
  --t-lg: clamp(1.3rem, 0.6vw + 1rem, 1.68rem);   /* 20.8 → 26.8px */
  --t-base: 1rem;                                 /* UI text: nav, ticker */
  --t-body: 1.125rem;                             /* running copy: 18px */
  --t-sm: 0.9rem;
}
```

**Body copy is 18px, a deliberate departure from the live site's 16px.** With
text running the full 1600px column (§5), 16px read small. A fluid 16–20px
was tried; 20px was too large. `--t-body` sets the `body` font size and,
through `--t-button`, button labels. The header's menu (its sub-menus
included) and the section sidebar use it too, at the project owner's request
in December 2026, since 16px looked small on laptops; measured in Poppins,
the menu row still fits on one line at 62rem, where it first appears. Recheck
that if a top-level menu entry is added or renamed. The ticker and other UI
text stay on the flat 16px `--t-base`.

### Type rules

- Only h1–h4 are defined. There is no h5/h6 scale — if you need one, you are
  nesting too deep; restructure the page.
- One `h1` per page, matching the page title.
- No uppercase transform anywhere: every `text-transform` token on the live
  site is `none`. **Do not add uppercase eyebrows or all-caps meta labels.**
- No letter-spacing on headings or body. The only tracked text is the primary
  button (`0.1em`).
- **No `text-wrap: balance`** on headings or statement lines. Balancing splits
  a heading into lines of equal length, so a two-line heading broke near its
  middle and stopped far short of the right edge the body copy reaches.

---

**Line breaking (owner's rule, December 2026).**
- No automatic hyphenation, anywhere: `hyphens: manual` on `body`. Lines
  wrap at word boundaries and only hyphens written in the text appear.
  Don't set `hyphens: auto` on any element. The one exception, at the
  owner's request (December 2026): the three example columns in Mission &
  Vision on Who We Are (For individuals, For companies, Across sectors),
  which are justified and too narrow to justify cleanly without it. It is
  a per-columns setting ("Allow hyphenation") in the narrative block; don't
  turn it on elsewhere without asking the owner.
- Emergency breaks are allowed: `overflow-wrap: break-word` on `body`, so
  an unusually long string such as a URL can break mid-word rather than
  overflow its box.
- Justified text is justified from 48rem (768px) up. Below that, on phones,
  it is left-aligned: lines that narrow justify awkwardly. (The owner first
  rejected left alignment on phones, then chose it in December 2026; this
  is the current decision.)

## 5. Layout

| Token | Value |
| --- | --- |
| Content width | `1600px` (`--content: 100rem`), plus gutters |
| Page gutter | `3vw` |
| Mobile gutter | `6vw` |
| Content grid | 24 columns desktop / 8 columns mobile, `11px` gutter |
| Mobile breakpoint | `767px` / `768px` |

**Rule: one column per page, one left edge.** Every `.wrap` on a page
holds the same content column, centred in the window with the gutters
either side. The page title, section headings, text blocks and grids all
start at the same x, from top to bottom of the page. Section backgrounds
and the hero photo still run edge to edge; only the content inside them is
held to the column.

**Two widths.** Most pages use the **reading width**: a 1000px (62.5rem)
column, about 100 characters of body text a line. The home page, and the
old pages kept for comparison under the temporary "Placeholders" menu
folder, keep the **full width**, 1600px (100rem). `BaseLayout.astro` picks
the width from the page's address (`data-width="reading"` on `<main>`,
which redeclares `--content`, `--wrap` and `--measure`); a page leaves the
full width on its own once it is taken out of the Placeholders folder. The
site header and footer stay at the full width on every page, so on
reading-width pages the logo sits left of the column.

**Legal pages are narrower.** Imprint and Data Protection use
`template: utility`, a 720px (45rem) column (`data-width="utility"`), at the
owner's request. They have a plain left-aligned title, no photo, banner,
animation or side menu, and the text follows the title without the usual
section padding in between. Their headings are small and even, at the
owner's request: sections (h2) at `--t-lg`, about 21–27px, and
sub-sections (h3) at 18px. At the page-section sizes they dwarfed the
short passages under them, and long numbered headings ran to three lines.
Numbered headings take a full stop after the number ("3.", "3.1."). The Imprint's browser-tab title is
"Imprint | Circle of Young Humanitarians", as the owner specified; other
pages use "Page — Circle of Young Humanitarians".

The project owner chose the reading width in December 2026, after lines
of about 140 characters across the full column proved too long to read.
Before that, the rebuild had tried the live site's 1800px page with text in
a narrower centred column (body copy visibly indented from the page title),
a 1200px page, 1700px, and an "On this page" sidebar beside the text.

- **Running copy fills the column.** `--measure` equals the content width,
  so paragraphs end at the same right edge as grids. Don't centre a
  narrower text column inside the page's column: that brings two left
  edges back.
- **One centred section: the Skill Activation diagram** on the home page
  (`PathwaysBlock.astro`), at the project owner's request in December 2026.
  It is a diagram that flows down the middle of the page, so its heading,
  stages, closing statement and button are centred on the column's centre
  line. Everything else on the page keeps the single left edge; don't take
  this as licence to centre ordinary text sections.
- **A second: the volunteer quiz** on Get Involved (`VolunteerBlock.astro`,
  December 2026, from the owner's brief). Its start screen and results are
  centred in a 44rem column on the #F7F7F7 band; the questions themselves
  read left to right. The heading and intro of The CYH Teams below it are
  centred too, at the owner's request. The same brief gives the team cards a #F7F7F7
  background on hover, keyboard focus and when open, and the open card's
  full-width description panel the same grey: the one place that grey
  appears inside a section rather than as its whole background (§2).
- **Section padding** (`--section-pad`) is 80px above and below each
  section on a laptop, 48px on a phone. Where the colour changes, both
  paddings show; where two sections of the same colour meet, the second
  drops its top padding. It was 112px / 56px until December 2026, when the
  project owner found the gaps at colour changes (about 225px on a laptop)
  too large.
- **Page titles and section headings** (`.title-xl`, `.title-lg`) stop at
  90% of the column, so display-size lines break a little earlier than the
  body copy below them. They sit flush left.
- **The logo's visible edge** sits on the column edge. The PNG has a
  transparent margin (113px on a 2422px canvas), which `Header.astro`
  cancels with a negative margin scaled to the drawn size.

---

## 6. Buttons

Three tiers, all Poppins, all `6.4px` corner radius. **Not pills.** The
values live on `.button`, `.button--secondary` and `.button--tertiary` in
`global.css`; secondary inherits everything from `.button` except its border
and fill.

| | Primary | Secondary | Tertiary |
| --- | --- | --- | --- |
| Font size | `--t-button` (18px) | `--t-button` (18px) | `--t-button` (18px) |
| Weight | 500 | 500 | 300 |
| Letter spacing | `0.02em` | `0.02em` | `0` |
| Line height | 1.2 | 1.2 | 1.2 |
| Padding | `0.5em 1em` | `0.5em 1em` | `1.3rem 1.3rem` |
| Minimum width | none | none | none |
| Border width | `2px` | `1px` | — |
| Radius | `6.4px` | `6.4px` | `6.4px` |
| Background (white section) | `#ED000C` | theme-dependent | theme-dependent |
| Text (white section) | `#FFFFFF` | black | — |
| Background (black section) | `#FFFFFF` | — | — |
| Text (black section) | `#000000` | — | — |

At body size that makes a boxed button about 42–44px tall (9px above and
below the label, 18px beside it), a typical medium button, with its width
following the label.

**Secondary buttons on a light (`#F7F7F7`) section have a white
background**, at the project owner's request in December 2026, instead of
the transparent fill they have on white. The black border and label stay,
and so does the hover: black background, white label, as everywhere else.
Today this is set in `PathwaysBlock.astro`, the only light section; when the
`light` theme reaches `global.css` (§3), it belongs there.

### Making a new button

- **Use the existing classes.** A call to action is `<a class="button">`,
  plus `button--secondary` or `button--tertiary` for the lower tiers; in a
  block, render it through `ActionRow` so content picks the tier. A real
  `<button>` element takes the same classes. Don't restyle size, weight,
  tracking or padding per component; if a button looks wrong somewhere, fix
  the shared rule or raise it as a design question.
- **One tier per job.** Primary for the action the section exists for,
  secondary for "see more" style actions, tertiary for quiet links that
  happen to sit in a button row. Size never signals importance: the tiers
  do that through fill, outline and weight.
- **Label at body size**, the same as the text around it (see below).
- **Wider than tall.** Side padding is larger than the vertical padding, and
  both are in `em` so the shape holds if the label size ever changes.
- **No minimum width.** The side padding keeps short labels from looking
  cramped; a fixed minimum inflates short labels into large empty blocks.
- **Touch target about 42–44px tall, never below 24px** (WCAG 2.5.8, AA).
  The shared padding gives that at the 18px body size. Don't add padding to
  reach a fixed 44px or more: extra padding was tried at the old 16px body
  size and made buttons look oversized, especially inside cards.
- **Form fields beside a button match its height**: line height 1.2 and the
  same vertical padding. A field that inherits the body line height (1.8)
  comes out taller, and a flex row then stretches the button to match.
- **Keyboard.** Keep the global `:focus-visible` outline; never remove it
  from a button. Anything a button reveals on hover must also work on focus
  and tap (§11).
- **Contrast.** At 18px and weight 500 the label is normal-size text, not
  WCAG "large text". White on `#ED000C` is 4.56:1, just above the 4.5:1 AA
  minimum: do not lighten the red, and do not put white text on any lighter
  red.

### The one unboxed button: the small-screen menu toggle

The "Menu" / "Close Menu" toggle in the header (small screens only) has no
border, no fill and no side padding, at the project owner's request in
December 2026. It is a deliberate one-off: it stands in for the nav row and
ends on the page's right edge like it. Don't extend it to other buttons, and
don't box it again. It keeps its 44px touch target and the global focus
outline.

### How this departs from the live site, and why

The live site's buttons were tried first and changed on purpose. Don't
restore any of these:

| Property | Live site | Now | Why |
| --- | --- | --- | --- |
| Label size | Primary `V` 1.5 (20.8–26.8px); secondary `V` 1.1 (17–18.2px) | 16px | 1.3–1.68× the body text, pinned at its floor below ~800px, so buttons looked oversized on phones and did not shrink with the window |
| Primary weight | 800 | 500 | At 16px, 800 looked like a different typeface beside the 300 body text |
| Primary tracking | `0.1em` | `0.02em` | Tuned for the heavy 800 weight; at 500 it spread the label out and made it look loud |
| Padding | Primary `1em 0.6em`; secondary `1.1em 0em` | `0.5em 1em` for both | Taller than wide read as cartoonish; secondary labels with no side padding touched their border. `0.75em 1.25em` (~47px tall) was tried next and still looked oversized |
| Minimum width | `12rem` (added by this repo, not on the live site) | none | Turned "Register here" into a 192px red block, about 30px of empty fill each side |

**Rejected: a larger label for standalone buttons.** A one-step-larger label
for buttons that close a block on their own (after stats, cards, a
collection or a logo list) was tried at 20px and at 18px. A "see all" button
ended up larger than its siblings next to text, and the step read as
inconsistency rather than emphasis. If a larger size is ever reconsidered,
stay within one step of a modular scale (1.2 to 1.25×) and never past about
1.33× the adjacent text, where a label starts to compete with h4.

**Known effect: a filled button looks larger than an outlined one** of the
same size. If primary buttons still read as heavier than secondary ones,
the remedy is slightly less padding on the primary, not a different label
size.

---

## 7. Header and navigation

| Property | Value |
| --- | --- |
| Layout | Logo left, navigation right (`logoLeftNavRight`) |
| Width | Full bleed |
| Logo height | `117px` desktop, max `70px` mobile |
| Vertical padding | Live site: `2vw` desktop, `6vw` mobile. This repo: reduced so the header is about a quarter shorter, never below `0.75rem` (see `Header.astro`) |
| Background | White (`--solidHeaderBackgroundColor: #FFFFFF`) |
| Nav link colour | Black; red (`#ED000C`) for hover/active |
| Fixed / sticky | Live site: **no** (`tweak-fixed-header: false`). This repo: **yes**, floating and shrinking (see below) |
| Transparent | **No** (`tweak-transparent-header: false`) |

**The header floats: a deliberate departure from the live site**, asked for
by the project owner in December 2026. On the live site it scrolls away with
the page. Here it is sticky, and over the first 200px of scroll it shrinks
from its resting size (logo 117px desktop / 70px mobile, padding `2vw` /
`6vw`) to a compact bar (logo 60px, padding `0.625rem`, about 81px tall;
48px and `--s-2` at about 65px was too narrow), while
a 1px black hairline fades in along its bottom edge. At the top of any page
it looks exactly as the table above says.

- It is built as a scroll-driven animation (`animation-timeline:
  scroll(root)`) in the scroll motion section of `global.css`, behind both
  guards from §10. Where those don't apply (Firefox, reduced motion), the
  header is **not** sticky and scrolls away as before. Don't make it sticky
  outside the guards: pinned at full size it covers about 175px of every
  screen.
- `overflow-anchor: none` is set on `html` with it. The shrinking header
  pulls the page up as it scrolls; scroll anchoring would then move the
  scroll position, which resizes the header again, and the page judders.
- `scroll-padding-block-start: 6rem` keeps jump links (`#numbers` and the
  like) from landing under the bar.
- An open small-screen menu scrolls inside the header, so its last items
  stay reachable.
- The logo's size is the registered custom property `--logo-size`, which is
  what the animation changes; the logo's width and its edge-alignment margin
  (§5) both derive from it.

Navigation structure (mirrors `src/content/settings/site.yaml`), as the
project owner set it in December 2026:

```
Home · Who We Are ▾ · What We Do ▾ · Summit · Impact · Get Involved ▾

Who We Are     → Mission & Vision, Our Story, Meet the CYH, Partnerships
What We Do     → Theory of Change
                 Initiatives → Events, CYH Lab, HSG Master's Course,
                               Humanitarian Wayfinder, Podcast
Get Involved   → As a volunteer, As a partner, As a donor
```

A top-level item with a sub-menu is either a **page** (Who We Are, Get
Involved), whose label links to the page while the sub-menu opens beside
it, or a **folder** (What We Do), which is not a page but is still a
button, so it takes keyboard focus. On wide screens a sub-menu opens on
hover and on keyboard focus, so keyboard users get into it by tabbing to
its heading; Escape shuts it and returns focus to the heading, and it stays
shut until the pointer or focus leaves it (WCAG 1.4.13, §11). The last
item's sub-menu opens leftwards, so it stays inside the window, and each
sub-menu is as wide as its longest entry, so no entry wraps.

A sub-menu entry can list its page's sections as anchor links (What We Do
→ Initiatives → Events, CYH Lab, …). They are always shown when the
sub-menu is open, indented under their page and set off by a thin red rule:
no accordions and no second flyout. On small screens the whole hierarchy
shows in the open menu, the same nesting as on wide screens, and choosing
an anchor link closes the menu.

The old pages are out of the menu but keep their routes while the new ones
are written: the old About pages (`/about-us`, `/team`, `/advisory-board`,
`/partnerships`, `/theory-of-change-old`), the old Initiatives pages
(`/initiatives-old` and its five subpages), `/support` (now "As a donor"),
the old Summit page (`/summit-old`) and the Summit years (`/summit-2023` to
`/summit-2027`). The new pages have the plain addresses and the old ones
carry `-old` (1 January 2027): `/initiatives`, `/summit`,
`/get-involved` and `/theory-of-change` are the new pages, with their
photos in the matching `src/assets/pages/<page>/` folders; the old Theory
of Change's photos are in `src/assets/pages/theory-of-change-old/`. Retire nothing until the owner
has reviewed the new pages.

**Section menu.** A long page made of distinct sections (Who We Are, the
new Initiatives page) can list them (`SectionNav.astro`, the page's
`sideNav` field) in a small black "On this page" button floating at the
bottom right while the sections scroll, at every screen width. It opens
the list upwards on white: a thin black line with the entries beside it,
the section being read marked in red with a red bar, entries turning red on
hover. The button has a thin white edge so it shows over a black band, and
turns red on hover and while open. It never covers the footer. The
highlight is driven by an IntersectionObserver, not a scroll listener.

A sidebar beside the text on wide screens was tried in the left margin and
then the right, and dropped by the project owner in December 2026: it
looked wrong on either side. A full-width bar was rejected earlier. Pages
with the menu use the reading width, like other pages (§4).

---

**Placeholders (temporary).** The last item in the bar is a folder named
Placeholders that links every old page still served: the old About pages,
the old Initiatives pages and the Summit year pages, in three groups. The
owner reads them for content, so they must stay reachable from the menu
until the owner retires them; it was lost once in a menu rework, so don't
drop it again. It can be hidden from the bar without being removed (the
entry's "Hidden" box in Keystatic, `hidden: true` in `site.yaml`); the
owner hid it on 1 January 2027. Hidden, its pages are still served and
still keep the full width. A dropdown with three or more groups lays them out side by
side (`.site-nav__sub--columns` in `Header.astro`): stacked, this one ran
taller than a laptop window.

## 8. Footer and newsletter

Every page ends with the same black footer (Footer.astro), redesigned at the
project owner's request in December 2026:

1. **Two columns**, stacked on narrow screens. Left: the newsletter, heading
   "Stay connected.", a short line, then the Mailchimp form, one email field
   on black with a thin outline and the red Subscribe button. Right: the
   organisation's name, address, email, and the social channels (Instagram,
   LinkedIn, YouTube, Spotify) as underlined text links, not icons.
2. **Bottom row**, under a thin divider: copyright on the left; Imprint, Data
   Protection and Participation Conditions on the right.

The field outline, the divider and the underlines of the legal and social
links are the one place grey-looking lines are allowed: white at reduced
opacity (55% for the outline and underlines, 22% for the divider), so they
stay derived from the palette. Text in the footer stays white.

Where social icons are used instead (SocialLinks.astro still offers them),
they follow the live site: `24px`, `14px` gap, no border radius, no container,
plain monochrome glyphs.

---

## 9. Imagery

- Photography is documentary: real people at real CYH events. No stock imagery,
  no illustration, no icon sets beyond the social glyphs.
- **One exception: the Skill Activation illustrations**, four hand-drawn line
  drawings in black and red (`src/assets/icons/*-512.png`), used in the
  pathways diagram on the home page at the project owner's request in
  December 2026. They are 512px squares on a transparent background and are
  shown whole, scaled but never cropped or stretched. They stay inside that
  diagram; don't spread them to other sections as decoration.
- **One exception to "unfiltered": the "Featured in" media logos** at the end
  of the home page (`src/assets/media-logos/`, PressBlock.astro), at the
  project owner's request in December 2026. They show as muted greyscale
  (`grayscale(1)` at 58% opacity, `multiply` so white logo backgrounds take
  the section colour) and darken on hover; a logo with white lettering is
  turned solid black instead (`brightness(0)`). Each is sized by eye for equal
  visual weight, never cropped or stretched. Partner logos elsewhere keep
  their own colours.
- **One exception to "unfiltered": the past partners on the Summit page**
  ("Partner with the Summit", PartnerHighlightBlock.astro), at the project
  owner's request in December 2026. They use the same muted greyscale cloud
  as "Featured in" (LogoCloud.astro, `hover="colour"`), but take their own
  colours, at full opacity, while the pointer is over them. They mark past
  partners, not confirmed ones, which is why they stay quiet. The HEKS mark
  there is a crop of the co-branded file (`src/assets/pages/summit/heks-logo.png`);
  the original in `src/assets/partners/heks/` is unchanged.
- **One exception to "unfiltered": the Advisory Board portraits** on the Who
  We Are page (`AdvisoryCarousel.astro`), at the project owner's request in
  December 2026. In the scrolling row they are always black and white
  (`grayscale(1)`), on hover, focus and selection alike; only the portrait in
  an opened profile shows in colour. A photo that turns harsh in grey gets a
  lower `portraitContrast` on its entry (0.8 for four of them), applied as a
  CSS filter that is pinned to the files' shared 229/255 grey background, so
  only the subject softens and every background still matches. The files in
  `src/assets/people/CYH-Advisory-Board-portraits-webp/` are final, square
  and individually cropped by the owner: resize them, never recrop, retouch
  or replace them.
- **The same exception covers the "Meet the CYH" directory** on Who We Are
  (`TeamDirectory.astro`), which shows the team and the Advisory Board
  together: grey on the cards, colour in an opened profile, the Advisory
  Board's `portraitContrast` applied as in the carousel. Every portrait sits
  on `#E5E5E5`, the grey the supplied files were cut on, so a card without a
  photo (red initials on that grey) matches the ones with one. That grey is
  allowed only as this portrait backdrop. The files in
  `src/assets/people/CYH-Team-portraits-webp/` follow the same rule as the
  Advisory Board's: never recrop, retouch or replace them.
- **One exception to plain presentation: the photo collage** at the end of
  the partnerships section on Who We Are (`PhotoCollage.astro`), at the
  project owner's request in December 2026, after a reference layout they
  supplied. Up to three photos lie loosely over each other like prints, one
  large on the left and two stacked on the right, each tilted by 1.5–2.5°
  in a white frame with a soft black shadow (`rgb(0 0 0 / 0.18)`, the one soft
  shadow on the site). They are shown whole, never cropped, and each opens
  larger in a pop-up on click or keyboard. Keep it to this place.
- **One exception to plain presentation and to "uncropped": the edition
  photos on Previous Editions** (`EditionPostcards.astro`), at the project
  owner's request in December 2026. Beside each Summit edition's
  introduction, up to three photos lie as prints: three staggered, two
  larger, or one alone. On wide screens they fill the column from the theme
  line to the last line of the introduction. Each sits in a thin white border with a very faint
  shadow (`0 1px 2px rgb(0 0 0 / 0.08), 0 6px 16px rgb(0 0 0 / 0.06)`),
  tilted 3–4° in alternating directions, and shows a crop (between square
  and 3:2 to fit the column; 4:3 on phones) around a focal point set per
  photo; a click opens the whole, uncropped photo. No captions,
  perforations or other decoration. Keep it to that column.
- **A second soft shadow, at the owner's request (December 2026):** the
  biography windows of the HSG lecturers on the Initiatives page
  (`.initiative__bio` in `InitiativeBlock.astro`), `0 4px 20px
  rgb(0 0 0 / 0.14)`. Keep it to those windows.
- Images are presented **uncropped and unfiltered** — no duotone, no red
  overlay, no rounded corners on photos.
- Event thumbnails are **1:1 square**.
- **Every page opens with a full-bleed hero image** where it has one: a slim
  band running window edge to window edge, above the page title. The live site
  does this on the home page only; the 2026 revamp applies the same shape
  everywhere and drops the side-by-side title-and-photo hero.
- The band crops a portrait photo hard, so each page names a **focal point**
  (`hero.focus`) saying what has to survive the crop — usually the cardboard
  sign. `PageHeader.astro` compensates per breakpoint so the chosen point
  stays put as the window changes.
- **The title can sit on the photo** (`hero.titleOnImage`, at the project
  owner's request; Who We Are first). This is the "Lighter photograph"
  concept the owner chose in December 2026, one shape for every page that
  uses it. The band runs directly below the site header,
  `clamp(340px, 32vw, 560px)` tall. The title is white at its bottom left,
  in the page's own column, `clamp(36px, 3.5vw, 56px)`, with a red
  (`#ED000C`) rule 48 × 3px set 13px below it. Behind the title, a radial
  black wash from the bottom left corner (75% to 25% to clear by 65%) keeps
  the rest of the photo as photographed. Up to 620px wide: a
  `clamp(250px, 68vw, 365px)` band, a `clamp(32px, 8vw, 42px)` title and a
  37 × 2px rule 8px below it. Lead and buttons, if filled in, follow below
  the photo. If not, the photo runs straight into the first section, whose
  top padding then shrinks to `clamp(44px, 4.2vw, 66px)`. Photos only, not
  video. An exact focal point (`hero.focusX`, `hero.focusY`, in percent)
  sets the crop directly and overrides `hero.focus`; Who We Are uses
  50% 28%, Theory of Change 50% 52%. The lead, if filled in, sits on the
  image under the title and its rule (Theory of Change); only buttons then
  follow below the image. With a lead on the image, phones up to 620px get
  a dark wash rising from the bottom (72% to 45% to clear by 85%), because
  the text fills most of the band and the corner wash cannot reach its
  top. There the band shows the photo's full height, so the crop cannot
  move the faces clear of the text.
- **A drawing can carry the title in black** (`hero.overlayTone: light`;
  no page uses it at present). A dark wash would muddy
  a drawing on a white ground, so the title and subtitle are black over a
  white wash kept to the corner behind them (94% to 75% to clear by 60%).
  On phones the text fills most of the band, so the wash rises from the
  bottom instead and clears before the top of the image.
  `hero.still` holds the image centred and still, without the scroll drift
  of §10.
- **A hero can be a video instead of a photo** (`hero.video`). The home page
  uses one, `public/videos/cyh-intro-lights.webm`, in place of its photo band
  and the red ticker strip that ran across it. A video banner keeps its own
  3:1 shape instead of the photo band's fixed height, so nothing at its edges
  is cropped. On landscape screens it also grows when the reader zooms in,
  as the text does, until it fills 70% of the window's height, cropping its
  sides as it goes; phones held upright keep the plain strip. Browser zoom
  makes the window narrower in CSS pixels, so a width-based size alone never
  changes on screen and looked like a mistake next to the growing text. A
  width breakpoint was tried first and rejected: it cannot tell a zoomed
  laptop from a phone, which orientation can, and it made the video jump
  back to a strip past about 185% zoom. A WebM in AV1 needs an MP4 `videoFallback` alongside it, since
  Safari only plays AV1 on recent hardware; `src/lib/video.ts` labels each
  file with its exact codec so a browser skips one it cannot play. It plays
  silently on a loop, and has a pause/play button (see
  §10 for why that is required). Give it a `videoLabel` saying what it shows,
  unless it is purely decorative; without one it is hidden from screen
  readers.
- The home page also carries a multi-image gallery.
- The logo is the CYH seal (red circle mark). Never recolour it, never place it
  on red.
- Per `CLAUDE.md`: content images live in `src/assets/` or `public/images/`,
  never as external URLs.

---

## 10. Motion

**Global animations are disabled on the live site**:

```
tweak-global-animations-enabled = false
tweak-global-animations-type    = none
```

The 2026 revamp departs from this. The live site is static; the revamp adds a
layer of **subtle scroll-linked motion**, on the grounds that a page a reader
scrolls for a minute should feel alive. This section is the deliberate
exception to "everything comes from the live site", and it is bounded.

Rules:

- **Scroll motion is allowed where it expresses depth**, not where it
  announces itself. Things at different distances may travel at different
  rates; nothing may fly in, bounce, spin or zoom.
- **Budget: 20–40px of travel.** Large enough to register, small enough not to
  be the point. Err high rather than low: the first attempt at this used
  8–20px and was indistinguishable from the feature being broken. Watch
  percentage-based values — a photograph panned by `object-position` inside a
  heavily cropped frame moves roughly 3px per percentage point, so a "small"
  14% is 40px on the page.
- **Build it with CSS scroll-driven animations** (`animation-timeline: view()`),
  never a scroll listener. It runs off the main thread, so it cannot stutter,
  and a browser without support simply shows a still page.
- **Watch for `overflow: hidden` between the subject and the page.** It makes
  an element its own scroll container, so a `view()` on anything inside it is
  measured against that box rather than the page — giving an animation that
  runs but never advances. Name the timeline on the clipping element and
  reference it by name instead.
- **Never write these as the `animation` shorthand.** The CSS minifier folds
  `animation-timeline` into it, producing a value browsers reject, so the
  effects vanish in the built site while still working in dev. Longhands only.
- **Guard it twice**: inside `@supports (animation-timeline: view())` and
  inside `@media (prefers-reduced-motion: no-preference)`. A reader who has
  asked for less movement gets none of it.
- **Finish the motion a little above the middle of the viewport.** Late enough
  that the reader sees it happen, early enough that nothing shifts under their
  eye while they read. Use a viewport-relative range (`cover 0% cover 45vh`),
  never a percentage: percentages are a share of the *element's* travel, so a
  short section finishes below the fold where nobody is looking and a tall one
  is still arriving long after the reader has started reading it.
- No fade-ins from zero, no marquee-style attention grabbers on new work.
- Hover state changes on links and buttons are fine, but keep them instant or
  very short (the site's own animation duration token is `0.1s`, curve `ease`).
- Keep the `prefers-reduced-motion` block in `global.css` regardless.

**What is in place** (all in the "scroll motion" section of `global.css`):

| Effect | Travel |
| --- | --- |
| Hero banner lags the page as you scroll past it | 40px |
| Gallery photographs pan within their frames, alternate ones twice as far | 16px / 32px |
| White sections lift and fade in as they arrive | 24px, 0.25→1 |
| Themed bands rise over the section above them | 32px |
| Header shrinks to a compact floating bar over the first 200px of scroll (§7) | ~110px of height |
| The Skill Activation diagram's red line draws itself (see below) | — (no travel) |

**The Skill Activation line** draws itself as the reader scrolls, asked for
by the project owner in December 2026. It is a different kind of motion from
the rest of this table, nothing moves, so the 20–40px travel budget does not
apply; every other rule does. It is a CSS scroll-driven animation in
`PathwaysBlock.astro`, longhands, behind both guards. Each segment of the line
is revealed by a `clip-path` on its own `view()` timeline, from when its top
reaches 60% of the way down the screen to when its bottom reaches 55%, so the
drawn end follows a point just below the middle of the screen, like a pen.
At the fork it draws out to both pathways at once, and at the join it
reaches the centre from both sides together. It is tied to the scroll
position, so it never loops: scrolling back up undraws it. Without support,
or under reduced motion, the line is simply there in full. Don't add drawn
lines elsewhere without asking the project owner.

**Two more drawn lines on the Summit page**, both asked for by the project
owner in December 2026, in the YHS 2027 section
(`SummitUpcomingBlock.astro`):

- The bracket and arrow above "Real humanitarian action." draw on scroll,
  the same way as the Skill Activation line: both sides down and in to the
  centre together, then the arrow, from when the bracket is 80% of the way
  down the screen to just above the middle. Same guards, same fallback.
- The hand-drawn red oval around "Real humanitarian action." is time-based,
  not scroll-driven, because the owner asked for it to look as if someone
  is circling the words by hand, and to play once. It starts the moment
  the arrow has finished drawing: while the bracket is on screen (an
  `IntersectionObserver`), each frame reads the arrow's scroll-driven
  animation's progress; no scroll listener. It draws over 2.6s and does
  not play again. Without JavaScript, or
  under reduced motion, the oval is simply there.

**The stat count-up** is an exception to the scroll-driven rule, asked for
by the project owner in December 2026. The figures in a stats block (the home
page's "Four years, one growing movement.") count from zero to their value
over 2.2s (1.65s until January 2027, when the owner asked for a slower count) when a card is 60% in view, and reset once it has left the screen,
so they count again every time the reader returns. All figures land at the
same moment: large ones ease out, small ones count more steadily, so that
every figure is still changing until about 85% of the way through (a single
ease made "5" stop halfway while "72'000" was still counting). It is
time-based because a count tied to the scroll position, tried first as a
CSS odometer, did not work; a timed count cannot be started from CSS alone.
It is the one place the site's motion uses JavaScript: an
`IntersectionObserver` (`src/lib/countup-client.ts`), never a scroll
listener. The
final values are in the HTML, so without JavaScript, or under
`prefers-reduced-motion`, the numbers simply show. Screen readers get the
real value as visually hidden text; the counting number is `aria-hidden`. An
invisible copy of the final value holds the width, so nothing beside the
number shifts while it counts. Text around the number ("+", "million") and
its thousands separator stay as typed; a value without a whole number in it
does not count. Since December 2026, at the owner's request, the two UNICEF
figures on Theory of Change count up the same way, through the same code:
only the first number in each ("6" of "6 in 10", "58" of "58%"), the "10"
staying as it is. Digits there are of equal width (`tabular-nums`), as in
the stats, so "58%" does not shift while it counts. Don't extend this to
other numbers or text without asking the project owner.

**The hero video** is a further exception, asked for by the project owner in
December 2026: ambient motion that is not scroll-linked. It is allowed on
these terms, which must stay: it is silent; it never moves for a reader who
has asked for reduced motion (it has `autoplay`, so browsers start the loop
without waiting for a script, and a script pauses it on its first frame,
with a play button, when `prefers-reduced-motion` is `reduce`); and a
pause/play button sits in its corner, a bare white glyph with no box,
because motion that starts by itself and runs longer than five seconds must
be stoppable (WCAG 2.2.2). The button's labels are the `pauseVideo` and
`playVideo` interface strings. Below 48rem (phones) the glyph is half size and the button
sits 0.25rem from the bottom right corner, a 24px tap target (the WCAG 2.5.8
minimum), at the owner's request in January 2027; hiding it altogether is
not an option. On wider screens it keeps its full size (a 44px button) but
sits 0.5rem from the bottom right corner rather than in line with the page
margin.

**The Advisory Board carousel** is ambient motion of the same kind, asked for
by the project owner in December 2026. The row of portraits on the Who We Are
page drifts sideways at about 22px a second and turns back gently at either
end. It stops while the pointer is over it, while anything in it has keyboard
focus, for a few seconds after the reader scrolls it, swipes it or presses an
arrow, and whenever a profile is open. Under reduced motion it does not move
until the reader presses Play. A Pause/Play button sits beside the previous
and next arrows under the row, next to a thin black line whose red marker
shows the scroll position. It is driven by `requestAnimationFrame` only while
the row is on screen (an `IntersectionObserver`), never a scroll listener.
Opening a profile unfolds it beneath the row in 0.35s, an interaction like
the flashcards, and instantly under reduced motion. Don't reuse this for
other content without asking the project owner.

**The Meet the CYH directory** on the same page drifts too, also at the
project owner's request: the people sit in blocks of two rows side by side
in a horizontal scroller, which moves at 22px a second (the carousel's pace)
and turns back smoothly at either end, with no snapping or slide changes. It
starts once 15% of the grid is on screen and stops when it leaves. It does
**not** stop on hover, drag, swipe or wheel: the reader moves the row and it
drifts on from there. The arrows hold it for two seconds; Pause stops it.
An open profile sits between the two rows of its block and **locks** the
row: no drift, drag, swipe, wheel, scrollbar or arrows until it is closed.
On phones (32rem and below) it does not drift at all and the Play button is
hidden; the reader swipes or uses the arrows. Under reduced motion it does
not move until the reader presses Play. Its scrollbar is always visible.
Same mechanism as the carousel: `requestAnimationFrame` while on screen,
never a scroll listener to drive the motion.

**The partner logo carousel** under the partner columns on Who We Are
(`LogoCarousel.astro`) is ambient motion too, asked for by the project
owner in December 2026: one line of partner logos, in their own colours at
one shared height, sliding left at 30px a second without end (the list is
repeated, the copies `aria-hidden`). It has no visible buttons, at the
owner's request: a transparent button covers the whole line, so a click or
tap pauses and restarts it, and keyboard users reach the same toggle with
Tab (it has a focus ring and reads "Pause the partner logos" / "Play the
partner logos", the `logoCarouselPause` and `logoCarouselPlay` strings).
Under reduced motion it waits, paused, until the reader starts it; without
JavaScript it stands still. Under it, a red line like the bar of the
upside-down T above spreads out from the centre on scroll over the same
160px; it is a drawn line of the kind the Skill Activation line rules
cover. Don't reuse the carousel for other content without asking the
project owner.

**The handshake drawing** that closes the partnerships section on Who We
Are (`src/assets/animations/cyh-handshake-animated.svg`, supplied by the
project owner in December 2026) draws itself stroke by stroke in about
five seconds, then stands still. The timing is the file's own; it is
inlined so the page can hold it: a short inline script after it keeps it
blank until the drawing is 60% on screen and resets it once it has left
the screen, so it draws again each time the reader scrolls back to it, as
the owner asked (an `IntersectionObserver`, never a scroll listener). At
the end of the page it would otherwise have finished before anyone reached
it. Under reduced motion the file shows the finished drawing, and without
JavaScript it draws once on load. It never loops, so it has no pause
button.

**The conflict chart** on Theory of Change ("A world in crisis",
`ChartBlock.astro`) draws itself left to right over about two seconds the
first time it comes into view, at the owner's request, and does not replay
when the reader scrolls back (an `IntersectionObserver`, never a scroll
listener). Under reduced motion, or without that API, it is drawn at once.
Its colours are the palette's only: the four series are black cross-hatch,
black dots on white, dark red with red hatching, and red at 28% opacity.
Each has its own pattern, so they stay distinct in greyscale and for
colour-blind readers. These replace the greys and pink of the owner's
reference file. Its source is a citation bubble on a red "1" after the
chart title, the same as on Mission & Vision, rather than a footnote under the chart, at the owner's
request. The bubble behaviour is shared (`CiteBubbles.astro`).

**The three Mission & Vision drawings** on Who We Are (the crack, the
sphere of influence and the red thread, `cyh-crack-animation.svg`,
`cyh-sphere-of-influence-red-animation.svg` and
`cyh-humanitarian-culture-animation.svg`, supplied with the section's
brief in December 2026) follow the same pattern, in
`NarrativeBlock.astro`: each plays its own timing once it is half on
screen and resets once it has left the screen, so it plays again when the
reader comes back. They are inlined at half the column's width (never
narrower than 17rem), with `mix-blend-mode: multiply` so their white paper
takes on the grey band. Same fallbacks as the handshake. The artwork and
its timings are the files' own; don't change them in code.

**What is being lost?** on Theory of Change, also `NarrativeBlock.astro`
(`text: body`: the site's body size, ragged right, like the chart section
above it), is static but for one rule (below). Rhea's two column
illustrations (`CYH-Rhea-personal-level.jpeg`,
`CYH-Rhea-societal-level.jpeg`) are drawn at the same scale, so each is
shown at its share of the wider one's width and the people in them come out
the same size. Don't set them to the same width. Side by side, the
columns share one set of rows (`subgrid`), so headings, illustrations and
points start level. Under them, the centred focus sets "our humanitarian
culture" in lowercase `#ED000C` at 31–46px, on one line (it scales down
with the window on phones rather than wrapping), on white, with the small
cracked-ground motif beneath it (at most 315px wide). The 3px red rule under
the phrase is 80% of the phrase's width, from about the r of "our" to the l
of "culture", and blooms from its centre out (`scale` 0 → 1 on the x axis)
over 260px of scrolling as the phrase comes into view, at the owner's
request (200px at first, then 30% slower). Like the Partnerships bar, it is a line drawing itself, not
something flying in or zooming. Under reduced motion it is simply there. The
common-ground question that closes the section is centred, and follows the
motif with no extra space: the drawing's own white margin is the gap. The
illustrations, like the animations, use `mix-blend-mode: multiply`.

**Our Theory of Change** on Theory of Change, `NarrativeBlock.astro` again
(`text: body`), is a `light` band, following "What is being lost?" on white.
Being on `#F7F7F7`, the surfaces inside it are white: the stage tiles and
the panel that explains a step. That keeps to §2, where the preview it was
built from had grey tiles and a grey panel on white. Its motion:

- The two UNICEF figures (`#ED000C`, 38–80px) rise 24px into place as they
  arrive, scroll-driven, the second a little after the first, and their
  first numbers count up as the home page's stats do (see the stat
  count-up above). They sit
  between 1px black rules (the preview's were grey). "yet" between them is
  bold and centred in the gap from the end of the first figure's line to
  the start of "58%". A wrapped line's box is wider than its words, so a
  small script fits each line's box to its words.
  Without JavaScript "yet" sits a few pixels right of centre.
- The map (`cyh-map-journey.svg`) beside "We can all be humanitarians." is
  an inlined animation. Its red dotted path draws in dot by dot. Like the
  Mission & Vision animations, it plays when it is half on screen and
  replays each time it comes back, as the figures recount. It first played
  only once; the owner asked for both to repeat. Each time it also waits for
  the UNICEF figures above it to finish counting, so the two don't run at
  once (`data-after-count`, owner, December 2026). It waits only for figures
  far enough on screen to count (60%): a reader who has scrolled past them,
  or jumped to the map, sees it draw at once. Its `<title>`
  and `<desc>` ids and its keyframes are prefixed `cyh-map-` so they can't
  collide with anything else on the page.
- "From helplessness to systemic change" changes only on a click, tap or
  key press. Nothing in it moves by itself.

The path's layout: the two mechanisms stand side by side, each as wide as
its share of the seven stages, so every tile is the same width. Each
mechanism has a 2px red rule over its drawing, name and description. The
`#ED000C` method bars (Educate, Exchange, Empower) sit over the stages they
cover. The step shown has its starting stage outlined in black and its
destination in red. Below 56rem the mechanisms stack, each keeping its own
rule, description and bars, so Humanitarian Lens and Skill Activation stay
distinct. Below 30rem a mechanism's methods stack as well, each bar over its
own stages, so no stage name is broken mid-word. The previous/next arrows
are the directory's arrow buttons. Without JavaScript every step is listed
under the stages, and the arrows and hint are hidden. The drawings beside
the mechanism names are the site's existing Humanitarian Lens and Skill
Activation icons, cropped close
(`src/assets/pages/theory-of-change/humanitarian-lens.png`,
`skill-activation.png`).

**The CYH Effect** on Theory of Change (`EffectBlock.astro`, engine in
`src/lib/cyh-effect.js`) is the owner's approved handoff, integrated as
supplied (December 2026). It is a standing exception to this section and to
parts of §2 and §4. Don't bring it into line without asking the owner:

- Rhea Schmid's illustration paints itself on a canvas: a 50-second journey
  across three drawn panels, brushed in ink and then watercolour, and a
  6-second pull back to the full circle, where it stays. It starts once,
  when the canvas is 35% in view, and never loops. A player under it
  (play/pause, replay, a progress slider that scrubs both ways) is the
  reader's control. Under `prefers-reduced-motion` the finished circle
  shows at once and plays only on request. Without JavaScript the static
  circle shows. Once finished, the circle or "Expand illustration" opens a
  viewer with the full circle or the full journey, zoomable to 300%.
- Its text is at the site's sizes (owner, December 2026): the heading at the
  section heading size, the passage headings as "We can all be
  humanitarians.", body 18px. The formula labels (14–20px) and the player
  keep the handoff's sizes.
- Its controls are the handoff's: Arial, 12–13px, greys `#555`, `#303030`,
  `#cecece`, `#dedede`, `#ccc`, `#333`, small shadows, a 4px radius. The
  formula's rule is `#dedede`. The viewer has a translucent dark backdrop.
- The eight images in `src/assets/pages/theory-of-change/cyh-effect/`
  are served byte for byte (`.src`, never `<Image>`). The engine's
  registration is measured against them, and the canvas reads their pixels.
  Only the four formula icons are chosen in Keystatic; the animation's
  artwork is fixed in the component.
- Two edits to the handoff's CSS: the background is the section theme's,
  `white`, following "Our Theory of Change" on `light` (the handoff had
  `#F7F7F7`; the owner moved it to white to keep the sections alternating),
  and the viewer toolbar's phone
  rules carry the `.cyh-effect` prefix they lacked. Without it, the Close
  button sat off-screen on phones.

**Two further standing exceptions**, which predate the above and are about
interaction rather than scrolling.

The first is the hero ticker. The live site runs a repeating "Check our
upcoming events!" strip under its hero, and the revamp keeps it — laid across
the hero image rather than below it, through the middle of the full-bleed
banner. It is grandfathered in, not licence for new marquees: it pauses on
hover and on keyboard focus, it does not move at all under
`prefers-reduced-motion` (the repeated text simply sits still), the duplicated
copies are `aria-hidden` so the link announces its text once, and the focus
ring turns white because the strip is red. The text and its link target are
editor-controlled, under the page's Hero fields.

The second is the initiative flashcards. The 2026 revamp asks for cards that
turn over to reveal their description. That flip runs at 350ms, longer
than the 0.1s above. It is allowed because it is a direct interaction with a
control the user is pointing at, not an ambient effect — and under
`prefers-reduced-motion` the faces swap outright instead of rotating.

---

## 11. Accessibility

Non-negotiable, and mostly independent of the visual spec:

- Semantic HTML: real `<nav>`, `<main>`, `<header>`, `<footer>`, heading order
  without skips.
- Every image has a meaningful `alt`; decorative images get `alt=""`.
- Visible focus indicator on every interactive element. Never remove an outline
  without providing a replacement.
- All interactive elements reachable and operable by keyboard. Dropdown
  navigation must open on focus, not hover alone.
- Respect the contrast table in §2. Black on red is forbidden.
- Skip link to `#main` stays.
- **Nothing works on hover alone.** Anything that appears or changes on hover
  (tooltips, bubbles, hover cards, flip cards, menus) must also work on
  keyboard focus and on tap. Anything that pops up over the page must stay
  open while the pointer moves onto it and close with Escape — hoverable,
  dismissible and persistent, per WCAG 1.4.13.
- *Worked example:* **glossary bubbles** (`[term](term:slug)` in content) open
  on hover, keyboard focus and tap via CSS `:focus-within`. They sit flush
  against the word so the pointer can reach them, and the only script is
  Escape to dismiss.
- UI strings stay centralised in `src/content/settings/site.yaml` so the site
  can be translated (it is in English, per `CLAUDE.md`).

---

## 12. Page patterns

Observed section order, consistent across pages:

- **Home** — hero banner with the events ticker across it → h1 → mission
  statement → image gallery → ICRC collaboration callout → social feed →
  newsletter.
- **Content pages** (`about-us`, `impact`, `get-involved`, `support`) — hero
  banner where the page has a photo → h1 page title → 2–4 white content
  sections, any that need setting apart on `#F7F7F7` (§3) → newsletter.
  (The live site ends with one black emphasis band; this site does not,
  because black is reserved for the footer and the page header.)
- **Summit pages** — content sections → partners/supporters → social → terms →
  newsletter.

When adding a page, follow this shape rather than inventing a new one.

---

## 13. Deviations from the live site — resolved

`src/styles/global.css` used to encode a reinterpretation of the live design.
As of the 2026 revamp it has been rewritten to the values in this document.
All eighteen deviations below are **fixed**; the table is kept as a record of
what changed and why, so nobody reintroduces them.

| # | Area | Was | Now |
| --- | --- | --- | --- |
| 1 | Grey palette | `--c-ink-soft`, `--c-ink-mute`, `--c-paper-warm`, `--c-paper-sunk`, `--c-rule` | All removed; four colours only |
| 2 | Ink colour | `hsl(0 0% 8%)` | `#000000` |
| 3 | Body weight | Poppins 400 | Poppins 300 |
| 4 | Body line height | 1.65 | 1.8 |
| 5 | Heading font | Archivo 600 | Inter 500 (stand-in — see below) |
| 6 | Heading line height | 1.15 | 1.4 |
| 7 | Heading tracking | `-0.015em` | `0` |
| 8 | Type scale cap | h1 maxed at 3.5rem | h1 reaches 5.05rem (80.8px) |
| 9 | Button shape | `border-radius: 999px` | `6.4px` |
| 10 | Button fill | Ink background, red on hover | Red background, white text |
| 11 | Button type | `--t-sm`, weight 600, `0.01em` | 1.5 scale, weight 800, `0.1em` |
| 12 | Page width | `72rem` (1152px) | `1600px` single column, text flush left and full width (see §5) |
| 13 | Gutter | `clamp(1.25rem, 5vw, 3rem)` | `3vw` / `6vw` mobile |
| 14 | Uppercase eyebrow | Uppercase, `0.14em` tracked | Sentence case, red, no tracking |
| 15 | Card meta | Uppercase, `0.08em`, grey | Sentence case, no grey |
| 16 | Card borders | `1px solid var(--c-rule)` grey | 1px solid black hairline |
| 17 | Logo size | 84px / 64px | 117px / 70px |
| 18 | Section tinting | `.section--sunk` warm grey | `[data-theme="black"]` band; since December 2026 to become `light` (`#F7F7F7`), see §3 |

Verified against the built CSS at the time: the only colours the site
emitted were `#000`, `#fff`, `#ed000c`, `#b10000` and `transparent` (the
`#F7F7F7` section background in §3 was added to the rules later); the only font weights are 300,
400 and 500; there is no `text-transform` and no negative tracking.

Row 11 has since been revised on purpose: button labels are body size at
weight 500, with `0.02em` tracking and `0.5em 1em` padding (see §6, "How
this departs from the live site, and why"). That is a chosen departure, not a
regression; don't restore the 1.5 scale, weight 800 or the tall padding
without reading §6 first.

### The one thing still open: the heading font

`acumin-pro` is an Adobe Fonts face licensed per-domain via a Typekit kit
owned by the Squarespace site. It cannot be self-hosted from this repo.

**Inter 500 is shipping as the stand-in**, at line height 1.4 and tracking 0.
It is a closer neo-grotesque match than the Archivo it replaced. Everything
reads `--font-heading`, so switching to the real face is a single change in
the `fonts` array in `astro.config.mjs`.

To close this properly, CYH needs to provision an Adobe Fonts web project for
the new domain and allowlist it. Until then, Inter stands.

## 14. Conformance checklist

Before considering any styling task done:

- [ ] No colour used other than `#000000`, `#FFFFFF`, `#ED000C`, `#B10000`,
      and `#F7F7F7` as a section background only (§2, §3)
- [ ] No black background except the footer and a page header that asks
      for it (§3)
- [ ] No `text-transform: uppercase`
- [ ] No negative `letter-spacing`
- [ ] Any scroll motion is inside both `@supports (animation-timeline: view())`
      and `@media (prefers-reduced-motion: no-preference)`, travels 20–40px,
      and is written with longhand properties (§10)
- [ ] No grey text, grey borders or tinted backgrounds, apart from the
      `#F7F7F7` section background
- [ ] Buttons are `6.4px` radius, not pills
- [ ] Body copy is Poppins 300 / 1.8
- [ ] Headings are 500 / 1.4 / tracking 0
- [ ] Every interactive element has a visible focus style
- [ ] Anything revealed on hover also works on keyboard focus and on tap,
      and pop-ups close with Escape (§11)
- [ ] Contrast checked against §2; no black-on-red
- [ ] No new hue introduced for a category — vary fill and weight instead (§2)
- [ ] Any new block type exists in all four places: content schema, component,
      `Blocks.astro`, and `keystatic.config.ts`
- [ ] `npm run build` passes with no new warnings
- [ ] `npx astro check` reports no new errors or warnings
