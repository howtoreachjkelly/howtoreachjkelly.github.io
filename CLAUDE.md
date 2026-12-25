# zentropic.co - site guide

James Kelly's professional website. This file is the single record of decisions about the site. If a decision made in a chat isn't written here, it isn't settled.

**This repo and everything in it is public.** Never commit interview prep, application or grant status, contact names from conversations, or notes about a specific employer. That applies to this file, commit messages and pull request descriptions too.

## Audience and positioning
- **For:** biosecurity and AI safety organizations hiring for operations and program roles, plus collaborators and funders for James's projects. Not aimed at media or general operations employers (confirmed Dec 2026). Every page, Contact included, is written for this audience.
- **Core line:** "I build the operations that turn biosecurity and AI safety ideas into deployed reality."
- **Stance:** an operator, not a researcher. The bottleneck is execution, not science.
- **Vision line:** clean indoor air should be treated like clean water.
- Biosecurity leads; AI safety follows. The section is called "Biosecurity & AI Safety" everywhere.

## Pages
Nav order, identical on every main page: About, Biosecurity & AI Safety, Projects, Experience, Writing, Contact, Substack.

| File | Page | Notes |
|---|---|---|
| `index.html` | Home | Headline, "Currently building" panel with a dated "Latest" line, vision line, four cards |
| `about.html` | About | Small round headshot only (see Design) |
| `ai-safety.html` | Biosecurity & AI Safety | Positioning, focus areas, coursework, writing. The nine explanations sit behind "+" and all start closed |
| `projects.html` | Projects | Three project sections, then smaller builds. No filters. Case studies open in place |
| `work.html` | Experience | Filename stays `work.html`. Page heading stays "Selected work", on purpose. Filters, and case studies that open in place |
| `writing.html` | Writing | Mirrors the headline shown on each Substack post, not its URL or preview title. Same titles in `ai-safety.html` |
| `contact.html` | Contact | Email and LinkedIn. No resume download until the new PDF is ready |
| `SAC/index.html` | Shared Air Check microsite | Self-contained, own design. Linked from Projects |
| `LA28/index.html` | LA28 microsite | Self-contained, own design. Linked from its case study on Projects. Still `noindex` |
| `meet/index.html` | Meeting polls | Group scheduling tool. Self-contained files in `meet/`, using the site's colors and font. `noindex`, and not linked from any page |

Tutorials and explorations linked from Projects: `ai_video_course.html`, `airtable-hiring-workflow-tutorialv2.html`, `media-library-tutorial.html`, `medialibrary/`. They have their own styling; leave it alone unless asked.

## Projects
- **Shared Air Check** - formerly "Biosecurity Reality Check", then "Biosec Check". Use only the current name. Keep the `biosec-check` and `biosecurity-reality-check` aliases in `site.js` so old links work. One standard 25-minute talk, nonpartisan, ending in a two-step ask: request the air quality plan, then run a one-room pilot. Main test: 15% ask for the plan within 30 days. Stretch: 25% sign up for a pilot.
- **Clean air for LA28** - in discovery. Don't state as fact that nobody owns indoor air at the Games; say it is still being confirmed. Planned co-owners are a cleantech partner and "the local health authority"; don't name the agency or partner.
- **Governance Hub** - concept and scoping.

When a project changes, update all of these together: its case study, its chart in `img/toc-*.png`, the "Currently building" and "Latest" lines on Home, mentions in `ai-safety.html`, and its microsite.

## Design (redesigned Dec 2026)
- Cobalt, peach and coral, with bold bands of color and flat drawings. It is a relative of the Shared Air Check microsite, not a copy.
- No large photo of James on any page. The only one is the small round headshot on About.
- Keep it compact: no big empty areas. The six-room building drawing was tried on Home and rejected as too playful and busy.
- Light and dark follow the visitor's device. There is no switch on the page.

## Writing rules
- Plain and direct. No hype.
- Use a regular dash "-", not an em dash, in new or edited copy. Older copy still has em dashes.
- No invented quotes, testimonials, numbers or credentials. If a figure isn't already on the site or supplied by James, ask.
- Stay inside the evidence: filtration works now; far-UVC still needs field data.
- Nonpartisan framing. Lead with clean air, not masks or mandates.
- Copy James supplies goes in verbatim unless he asks for edits.
- Cassette title stays "Co-Founder & Chief Operating Officer", and the dealer-of-record license is described as current.
- The public resume lists email, not a phone number.

## Technical
- Plain HTML, CSS and JavaScript on GitHub Pages. No build step. Merging to `main` publishes the site.
- The seven main pages share `site.css` and `site.js`. So does the governance article, `AI/govproposal.html`, which adds a few styles of its own. The nav markup is copied into each page, so change it in all eight (the article's links start with `../`).
- `styles.css` and `nav.js` are the old design. Only `airtable-hiring-workflow-tutorial.html` (v1) still uses them, so don't delete them.
- Colors are variables at the top of `site.css`. Give a section its background with an `.s-*` class (`s-paper`, `s-navy`, `s-coral` and so on), which also sets readable text for light and dark mode. Check both.
- Case studies are plain HTML in `projects.html` and `work.html`: a block whose `id` is the slug, containing `<details data-case>`.
- Filters on Experience and Writing use `data-tags` on each item. A `data-group` section hides when nothing in it matches.
- Case studies deep-link by slug, e.g. `projects.html#shared-air-check`. Don't rename a slug without adding it to `SLUG_ALIASES` in `site.js`. `MOVED_TO_PROJECTS` there forwards old Experience links.
- `AI/AIGovernance/index.html` only forwards an old address to `AI/govproposal.html`. Keep it.
- Internal links are relative. Main pages carry Open Graph tags; keep them in step with the copy.
- Photos go in `img/` as WebP, under about 300 KB. Blur names and addresses in screenshots before adding them. Charts stay PNG, reduced to a 256-color palette. Export them on a light background.
- These files aren't linked from the main pages and stay as they are: `airtable-hiring-workflow-tutorial.html` (v1), `RYOTGreenlightFlow.html`, `Docs/`, `medialibrary/test`.
- The menu button replaces the nav links at 900px and below. Check at phone and tablet widths for sideways scrolling.
- `meet/` stores its data and sends its email through a Google Apps Script in James's account. The script's address is in `meet/config.js`. The organizer key is private: never put it in this repo. Guests don't need an account. Co-organizers get a private link to one poll; only the organizer key can create or delete polls.
- Preview with `python3 -m http.server`.

## Workflow
1. Start from the latest `main`. James sometimes edits directly on GitHub.
2. Work on a branch and open a pull request. Summarize it for James and ask whether to merge. Merge only after he confirms that pull request in chat, then check the live site.
3. Record any new decision in this file in the same pull request.

## Open questions for James
- [ ] Resume: James is supplying a new PDF. When it arrives, add it to `img/` and put the "Download resume" button (`btn-primary`) back on Contact.
