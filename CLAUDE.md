# Website – Circle of Young Humanitarians

Public website of the Circle of Young Humanitarians, a Swiss non-profit youth
humanitarian organization. Static site built with Astro, deployed via GitHub
Actions (see "Branches and deployment" below). Content is edited by
non-technical volunteers through Keystatic.

## Architecture rules

- **All editable content lives in `src/content/`** as Markdown/MDX or YAML,
  managed through Astro content collections with schemas in
  `src/content.config.ts`. Never hardcode page text, news items, event data,
  or people/board information inside components or pages.
- Images uploaded by editors go to `src/assets/` (processed) or
  `public/images/` (as-is). Do not reference external image URLs for content
  images.
- Video goes in `public/videos/` and is published as-is: Astro does not
  process video, so compress it before committing (short and silent, ideally
  under about 15 MB; GitHub rejects files over 100 MB). Reference it from
  content as `/videos/<file>` and build its URL with `href()`. A WebM in AV1
  needs an MP4 `videoFallback`: older Safari cannot decode AV1.
- Keystatic config (`keystatic.config.ts`) must stay in sync with the content
  collection schemas. When adding a collection or field, update both.
- The site must build fully static (`output: 'static'`). No server-side
  rendering, no runtime backend assumptions.
- **Pages are composed from `sections`**, an ordered list of blocks, rather
  than from per-page templates. Blocks are stored as `{ discriminant, value }`
  because that is the shape Keystatic's conditional field reads and writes;
  `flattenSections()` in `src/lib/blocks.ts` converts them to `{ type, ... }`
  for components. Adding a block type means changing four things: the schema
  in `src/content.config.ts`, a component in `src/components/blocks/`, a case
  in `src/components/Blocks.astro`, and a field in `keystatic.config.ts`.

## Design rules

- **`docs/design-rules.md` is the binding design specification.** Read it
  before writing or changing any CSS, component styling or page layout. It is
  derived from the live site at https://circleofyounghumanitarians.ch/, which
  is the source of truth for the visual design.
- The palette is four colours, `#000000`, `#FFFFFF`, `#ED000C`, `#B10000`,
  plus `#F7F7F7` used only as a section background. Black backgrounds are
  for the footer and, where a page asks for it, the page header; any other
  section that needs a different background is `#F7F7F7` (§3 of the rule
  book). No other greys, no uppercase text, no negative letter-spacing.
- **Subtle scroll animations are welcome and encouraged** — this is a
  deliberate departure from the static live site. Follow the motion rules in
  section 10 of `docs/design-rules.md`: CSS scroll-driven animations only
  (`animation-timeline: view()`, never scroll listeners), 20–40px of travel,
  longhand properties only, guarded by `@supports` and
  `prefers-reduced-motion: no-preference`. Nothing that flies in, bounces,
  spins or zooms.
- `src/styles/global.css` conforms to the spec. Section 13 of the rule book
  records what was changed to get there — do not reintroduce any of it. The
  only open item is the heading font (Inter stands in for Adobe `acumin-pro`,
  which is licensed per-domain).

## Security rules — non-negotiable

- **Never write credentials, tokens, API keys, or passwords into any file**,
  including examples, comments, and documentation. Reference environment
  variables or GitHub Actions secrets by name only.
- Never weaken, disable, or bypass the secret-scanning workflow
  (`.github/workflows/secret-scan.yml`) or add ignore rules to it.
- Do not modify files under `.github/workflows/` unless the task explicitly
  asks for it.
- Anything shipped in the built site is public. Treat every file in this repo
  as if the repo were public.

## Working conventions

- Run `npm run build` and make sure it succeeds before considering a task
  done. Fix all build errors and Astro type warnings you introduce.
- Keep dependencies minimal. Prefer Astro built-ins over new packages; ask
  before adding a dependency that isn't clearly necessary.
- Accessibility matters: semantic HTML, alt texts, sufficient contrast,
  keyboard-navigable interactive elements.
  Nothing may work on hover alone: anything revealed on hover must also work
  on keyboard focus and on tap (see §11 of `docs/design-rules.md`).
- Site language: English, interface and content alike; pages are marked
  `lang="en"`. Keep all UI strings in one place (`ui` in
  `src/content/settings/site.yaml`) so translation stays feasible.
- Commit messages: short imperative summary line, e.g. `Add events
  collection`, `Fix mobile navigation overlap`. Unless the change is
  trivial, follow the summary with a blank line and a body in plain prose
  that explains **why**: what was wrong or missing, why this approach was
  chosen, and anything a later reader might otherwise undo by mistake. The
  diff already shows *what* changed, so don't just list the files.

## Content rules

- **Never invent content.** Don't make up facts, figures, quotes, names,
  dates, or how an event went. If a page needs information you don't have,
  leave it out or leave a clearly marked gap, and tell the owner what is
  missing and who would know (e.g. "needs someone who was at the event").
  Rewording, shortening and changing tense are fine; adding claims is not.
- **Retiring an event once it has taken place** (`src/content/events/`):
  1. Change `status` from `upcoming` to `past` ("Status" in Keystatic).
     Leave `category` ("Format": `summit`, `challenge`, `enrichment` or
     `other`) as it is; it no longer holds `upcoming`. Give it an `order`
     if it should sit at a particular place in the Initiatives page's Past
     Events archive.
  2. Rewrite the body copy in the past tense.
  3. Remove the `registration` link and any registration note ("Register
     here before …").
  4. Clear the logistics (`details: []`, no `location` or `note`), to match
     the other past entries.
  5. Don't add anything about how the event went (see the rule above).
- Work happens on feature branches and reaches `main` only via pull request.
  Never push directly to `main`.

## Source material

What the site is built from, and where it lives:

| Source | Where | Notes |
| --- | --- | --- |
| Live site, https://circleofyounghumanitarians.ch/ | Public web | Source of truth for the visual design; its values are recorded in `docs/design-rules.md`. Most page text was transcribed from it. |
| 2026 revamp draft | **Not in the repo** | The brief for the new site: which pages exist, what each contains, and features such as flashcards, the organigram, impact stories and sourced claims. Code comments that say "the draft asks for …" refer to it. It was shared with an earlier Claude session and never saved here. |
| `Wayfinder.docx` | **Not in the repo** | Referenced by the revamp draft as the new copy for the Humanitarian Wayfinder page, but never supplied. Until it arrives, that page carries text from the old site. Its "This page is awaiting its new text" band is a deliberate, visible gap; leave it in place until the new copy replaces it. |
| Image credits | `docs/image-credits.md` | Every photo the CYH did not take itself (stock or licensed), with photographer, licence and source. Add a row whenever such a photo is added. |
| PDFs (annual reports, press, ICRC magazines) | `public/downloads/` | Linked from the pages; carried over from the old site. |
| Photos and logos | `src/assets/` | Photos go here, not in `public/`, so the build resizes and compresses them. `pages/<page>/` holds each page's photos, in a folder named after the page's file in `src/content/pages/`; `people/` portraits only, one named person per photo, for team and Advisory Board entries (Keystatic saves their photos here; event and group photos go in the page's folder): `people/CYH-Team-portraits-webp/<name>.webp` is picked up by the directory entry `src/content/directory/<name>.yaml` of the same name without any edit, and `people/CYH-Advisory-Board-portraits-webp/` holds the Advisory Board's; `partners/<partner>/` one logo each; `media-logos/` the press and event logos in the home page's "Featured in" section; `brand/` the CYH logo; `icons/` icons and the four Skill Activation illustrations on the home page; `unused/` photos no page uses yet. `animations/` animated SVGs. Import one as a component (`import Mark from '~/assets/animations/<file>.svg'`, then `<Mark />`) so it is inlined and the page's CSS, including the motion rules in §10 of the rule book, can reach inside it; as an `<img>`, only the animation inside the file itself runs. Keystatic saves uploads into the same per-page folders. Event photos are the exception: `pages/initiatives-new/events/<event>/`, one folder per file in `src/content/events/`, named the way Keystatic names them (`image.jpg`, `gallery/0.jpg`, …). Keystatic renames any other file in an entry's folder on its first save, so keep those names, and never point a page at an event's photo: give the page its own copy. |
| Video | `public/videos/` | The home page hero video: `cyh-intro-lights.webm` (3072 × 1024, AV1), with `cyh-intro-lights.mp4` (3072 × 1024, H.264) as the fallback for browsers without AV1. `recaps/` holds the Summit editions' recap videos for Previous Editions (`/videos/recaps/<file>` in the edition's Recap Video field). |

If a task depends on the revamp draft or `Wayfinder.docx`, ask the owner for
them; don't reconstruct their contents from memory or from code comments. If
the owner provides them, store them in `docs/source/` and update this table.
Leave out anything confidential or containing personal details, because this
repo must be treated as public.

## Working with the project owner

- **Design changes are reviewed visually.** After any change to styling,
  layout or a block's appearance, tell the owner which pages to look at and
  what to look for, and keep the dev server (`npm run dev`) running so they
  can check it in the browser. A passing build is not sign-off on a design
  change.
- **The owner makes the commits.** Don't commit, merge or push on your own
  initiative — only when explicitly asked for that specific action.
- **Remind them to commit.** When a coherent piece of work is finished and
  has been reviewed, or when uncommitted changes have built up across several
  tasks, ask whether they want to commit now and suggest a commit message.
  Don't ask after every small edit.

## Branches and deployment

| Branch | Deploys to | Workflow | Base path |
| --- | --- | --- | --- |
| `main` | GitHub Pages: https://young-humanitarians.github.io/cyh-website/ | `.github/workflows/deploy.yml` (on push, or run manually) | `/cyh-website` |
| `dev` | Azure Static Web Apps preview: https://witty-bay-085d9b303.6.azurestaticapps.net | `.github/workflows/azure-static-web-apps-witty-bay-085d9b303.yml` (on push and on PRs into `dev`) | `/` |

- `dev` is the integration and preview branch. Feature branches are merged
  into `dev`; `dev` reaches `main` via pull request, and that publishes the
  site.
- Pull requests into `dev` get their own temporary Azure preview, which is
  removed when the PR closes.
- `staticwebapp.config.json` at the repo root configures the Azure preview.
  It exists because Azure served `.mp4` as `application/octet-stream`, which
  Safari, the browser the MP4 fallback is for, may refuse to play. It sits
  outside `public/` so it is not published to GitHub Pages.
- Every internal URL is built from `ASTRO_SITE` and `ASTRO_BASE`
  (`astro.config.mjs`). They default to the GitHub Pages values; the Azure
  workflow overrides them. Never hardcode the base path. Build internal
  links with `href()` from `src/lib/urls.ts` so that they work on both hosts.
- The Azure deployment authenticates with a GitHub Actions secret named
  `AZURE_STATIC_WEB_APPS_API_TOKEN_WITTY_BAY_085D9B303`. It is referenced by
  name only, and its value never belongs in any file.
- `.github/workflows/secret-scan.yml` scans for leaked secrets and must stay
  untouched (see Security rules).
- The production domain https://circleofyounghumanitarians.ch/ is still the
  old site, which is the visual reference. This repo does not deploy to it
  yet.
- Keystatic runs locally only (`npm run dev`, then `/keystatic`). Its routes
  need server rendering, so the integration is loaded in dev only and the
  production build stays fully static.
- A dev container (`.devcontainer/`) is provided for Codespaces, and
  `.vscode/` has launch and task configs for the Astro dev server.
