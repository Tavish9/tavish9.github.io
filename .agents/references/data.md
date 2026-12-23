# Homepage data

Use UTF-8 JSON. Each field below corresponds to `data/<field>.json`. The `profile` file holds an object. Content sections hold arrays. Layout, visibility and navigation live in `data/sections.json`.

## Use ASCII punctuation in all page data

Apply this rule to new and updated `data/*.json` values, including imported metadata, News, image descriptions and credits. Use straight quotes and apostrophes, ASCII hyphens, commas and parentheses with normal English spacing. Separate credit sources with ` | `. Avoid Chinese and fullwidth punctuation, smart quotes, middle dots, long dashes and typographic ellipses.

Preserve native names, accented letters, scientific notation, URLs, asset paths and Markdown syntax. Correct punctuation in context without transliterating text or mechanically rewriting links. If the [punctuation check](../scripts/check-punctuation.mjs) reports a field, fix it and rerun the same workflow before finishing.

## Section fields

- Only `name` is required in `profile`. Optional fields include `secondaryName`, `secondaryLang`, `language`, `field`, `role`, `shortRole`, `affiliation`, `secondaryAffiliation`, `authorAliases` (exact alternate bylines), `photo`, `photoShape` (portrait, square, circle), `cv`, `contacts`, `interests`. Omit unsupported fields. A missing photo yields initials. Use `siteUrl` only for a confirmed deployment URL. Share cards default to automatic.
- Leave `templateUrl` unset to link to the original template in the footer. A custom URL overrides the link and `false` hides it.
- Use `favicon` for the owner's local SVG in `assets/`. Omit it to generate a favicon from their initials.
- Use `tabTitle` for a custom browser tab title. Otherwise the build uses the name, optional secondary name and field.
- The optional `pets` boolean enables the [desk pets](../../THIRD_PARTY.md#desk-pets) on desktop. Omit it for new profiles unless requested. Preserve the owner's choice on updates.
- `contacts` entries use `label`, `url` and optional `icon` from the filename stems in `icons/`. Keep two-column labels short, e.g. `Email`, `Scholar`, `GitHub`. Put addresses and full links in `url`, including `mailto:` for email. Typical icons include `Mail`, `GraduationCap`, `GitHub`, `LinkedIn`, `x`, `rednote`, `Globe`. Interests can be strings or objects with `name` and `icon`.
- `about` accepts paragraph strings or objects with `desktop`, `mobile` and a shared `text` suffix. Education fits here. About, News and list text support `**bold**` and `[label](url)`.
- For `publications`, [verify each work](publications.md#verify-publications). Required fields are `title`, `authors` (ordered array of names, trailing `*` for equal contributions, existing comma-separated strings are supported), `date` (YYYY, YYYY-MM or YYYY-MM-DD) and `venue` without year (`arXiv` for preprints). Optional fields include `feature`, `arxiv` (abstract URL), `conference` (landing URL), `paper` (direct PDF), `project`, `code`, `model`, `dataset`, `teaser`, `alt`, `credit`.
- Each entry in `projects` requires `name`, `url` and a suitable `type` from `repository`, `competition`, `blog`, `project`. Optional `date` (YYYY-MM), `description`, `meta`, `result`, `image`, `alt`, `credit`, `resources` (label, url, icon). The builder handles repository stars and sorting.
- Each entry in `experience` requires `name`, `role`, `start` (YYYY-MM). Omit `end` only for a confirmed current appointment. Include known `url`, `team`, `shortTeam`, `location`, `logo`, `credit`, `projects` (name and url). List newest first. Keep year-only facts in prose when a month is unknown.
- `awards`, `service` and `teaching` are arrays of strings or objects with `text` and optional `icon`. Preserve publicly documented roles and years. Use distinct existing icons where available. Reuse a matching `{{placeholder}}` row when filling it and keep unrelated placeholders. Incomplete list rows and items marked `draft: true` stay hidden.
- Build `news` from verified events using the [News rules](news.md).

Local media references start with `assets/`. Copy only approved public files. Keep raw downloads, the full candidate catalog and unconfirmed information outside the source tree. The build copies only referenced media to `dist/`.
