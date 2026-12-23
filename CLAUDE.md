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
| `index.html` | Home | Hero, "Currently building", dated "Latest" line, four cards |
| `about.html` | About | |
| `ai-safety.html` | Biosecurity & AI Safety | Positioning, focus areas, coursework, writing |
| `projects.html` | Projects | Case studies in a `CASE_STUDIES` array, opened in a modal |
| `work.html` | Experience | Filename stays `work.html`. Page heading stays "Selected work", on purpose. Same modal pattern |
| `writing.html` | Writing | Mirrors the headline shown on each Substack post, not its URL or preview title. Same titles in `ai-safety.html` |
| `contact.html` | Contact | Email and LinkedIn. No resume download until the new PDF is ready |
| `SAC/index.html` | Shared Air Check microsite | Self-contained, own design. Linked from Projects |
| `LA28/index.html` | LA28 microsite | Self-contained, own design. Linked from its case study on Projects. Still `noindex` |

Tutorials and explorations linked from Projects: `ai_video_course.html`, `airtable-hiring-workflow-tutorialv2.html`, `media-library-tutorial.html`, `medialibrary/`. They have their own styling; leave it alone unless asked.

## Projects
- **Shared Air Check** - formerly "Biosecurity Reality Check", then "Biosec Check". Use only the current name. Keep the `biosec-check` alias in `projects.html` so old links work. One standard 25-minute talk, nonpartisan, ending in a two-step ask: request the air quality plan, then run a one-room pilot. Main test: 15% ask for the plan within 30 days. Stretch: 25% sign up for a pilot.
- **Clean air for LA28** - in discovery. Don't state as fact that nobody owns indoor air at the Games; say it is still being confirmed. Planned co-owners are a cleantech partner and "the local health authority"; don't name the agency or partner.
- **Governance Hub** - concept and scoping.

When a project changes, update all of these together: its case study, its chart in `img/toc-*.png`, the "Currently building" and "Latest" lines on Home, mentions in `ai-safety.html`, and its microsite.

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
- Main pages share `styles.css` and `nav.js`. The nav markup is copied into each page, so change it in all seven.
- Use the CSS variables in `styles.css`; they handle light and dark mode. Check both.
- `#chips .chip` is the larger filter chip on Projects and Experience. Writing uses `#wchips`, on purpose.
- Case studies deep-link by slug, e.g. `projects.html#shared-air-check`. Don't rename a slug without adding an alias.
- Internal links are relative. Main pages carry Open Graph tags; keep them in step with the copy.
- Photos go in `img/` as WebP, under about 300 KB. Blur names and addresses in screenshots before adding them. Charts stay PNG, reduced to a 256-color palette. Export them on a light background.
- These files aren't linked from the main pages and stay as they are: `airtable-hiring-workflow-tutorial.html` (v1), `RYOTGreenlightFlow.html`, `Docs/`, `medialibrary/test`.
- Mobile breakpoint is 700px. Check there for sideways scrolling.
- Preview with `python3 -m http.server`.

## Workflow
1. Start from the latest `main`. James sometimes edits directly on GitHub.
2. Work on a branch and open a pull request. Summarize it for James and ask whether to merge. Merge only after he confirms that pull request in chat, then check the live site.
3. Record any new decision in this file in the same pull request.

## Open questions for James
- [ ] Resume: James is supplying a new PDF. When it arrives, add it to `img/` and put the "Download resume" button (`btn-primary`) back on Contact.
