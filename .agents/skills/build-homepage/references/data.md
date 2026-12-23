# From evidence to page data

## Retrieve candidate papers

Use a private temporary directory outside the repository for `$catalog` and `$input`. The catalog is a JSON object keyed by arXiv ID. Run the [arXiv search helper](../scripts/arxiv.py) with one or more verified author names. Add known IDs from linked lists if needed.

```sh
python3 .agents/skills/build-homepage/scripts/arxiv.py "$author" > "$catalog.tmp" &&
  mv "$catalog.tmp" "$catalog"
```

The helper accepts repeated `--id` arguments, uses the [arXiv Atom API](https://info.arxiv.org/help/api/user-manual.html), paginates sequentially and spaces requests per [arXiv's rate limits](https://info.arxiv.org/help/api/tou.html). Avoid concurrent calls. If a request times out or returns 429, respect Retry-After, continue independent research, then retry once when allowed. Keep the last successful catalog until a new search succeeds. If unavailable, use arXiv author search and individual abstract pages with available browsing tools. Report unresolved coverage. Never silently erase existing publications on a failed refresh.

Cross-check each article against an author-linked title or ID, ORCID, paper contact, or multiple consistent clues such as known collaborators and institutional history. A matching name or topic alone is insufficient. Review titles, revisions, withdrawals and namesakes. Group versions by unversioned ID and normalized title, merging proceedings and preprints into one row. Include additional confirmed formal publications with official records. Use the proceedings' title, ordered author list, PDF and date where available. Preserve verified equal-contribution marks. Use a project page or the original arXiv record if no proceedings exist. Do not infer acceptance from an arXiv submission.

## Fresh input

Use an object with a required `profile` and optional arrays named below. The generator creates `sections.json` with the template's settings and a separate file for every section. Missing arrays become `[]`, which the renderer hides. Do not supply `sections`. Ordinary edits use the same field names directly in `data/<section>.json`. Use UTF-8 JSON, plain text, public URLs and [ASCII punctuation](../SKILL.md#use-ascii-punctuation-in-all-page-data) for both fresh and updated records. The following is a format illustration only.

```json
{
  "profile": {
    "name": "Example Researcher",
    "contacts": [{"label": "Website", "url": "https://example.org/"}]
  },
  "about": ["I study how people interact with software."]
}
```

- Only `name` is required in `profile`. Optional fields include `secondaryName`, `secondaryLang`, `language`, `field`, `role`, `shortRole`, `affiliation`, `secondaryAffiliation`, `authorAliases` (exact alternate bylines), `photo`, `photoShape` (portrait, square, circle), `cv`, `contacts`, `interests`. Omit unsupported fields. A missing photo yields initials. Use `siteUrl` only for a confirmed deployment URL. Share cards default to automatic.
- Leave `templateUrl` unset to link to the original template in the footer. A custom URL overrides the link and `false` hides it.
- Use `favicon` for the owner's local SVG in `assets/`. Omit it to generate a favicon from their initials.
- Use `tabTitle` for a custom browser tab title. Otherwise the build uses the name, optional secondary name and field.
- The optional `pets` boolean enables the [desk pets](../../../../THIRD_PARTY.md#desk-pets) on desktop. Omit it for new profiles unless requested. Preserve the owner's choice on updates.
- `contacts` entries use `label`, `url` and optional `icon` from the filename stems in `icons/`. Keep two-column labels short, e.g. `Email`, `Scholar`, `GitHub`. Put addresses and full links in `url`, including `mailto:` for email. Typical icons include `Mail`, `GraduationCap`, `GitHub`, `LinkedIn`, `x`, `rednote`, `Globe`. Interests can be strings or objects with `name` and `icon`.
- `about` accepts paragraph strings or objects with `desktop`, `mobile` and a shared `text` suffix. Education fits here. About, News and list text support `**bold**` and `[label](url)`.
- For new `publications`, supply verified catalog ID strings for plain preprints, or complete objects for enriched records. For updates, always write complete objects. Required fields are `title`, `authors` (ordered array of names, trailing `*` for equal contributions), `date` (YYYY, YYYY-MM or YYYY-MM-DD) and `venue` without year. Optional fields include `feature`, `arxiv` (abstract URL), `conference` (landing URL), `paper` (direct PDF), `project`, `code`, `model`, `dataset`, `teaser`, `alt`, `credit`. For a preprint use the first submission date and venue `arXiv`. For an overview image prefer the formal paper, then the preprint or demo. Omit results-only charts.
- Each entry in `projects` requires `name`, `url` and a suitable `type` from `repository`, `competition`, `blog`, `project`. Optional `date` (YYYY-MM), `description`, `meta`, `result`, `image`, `alt`, `credit`, `resources` (label, url, icon). The builder handles repository stars and sorting.
- Each entry in `experience` requires `name`, `role`, `start` (YYYY-MM). Omit `end` only for a confirmed current appointment. Include known `url`, `team`, `shortTeam`, `location`, `logo`, `credit`, `projects` (name and url). List newest first. Keep year-only facts in prose when a month is unknown.
- `awards`, `service` and `teaching` are arrays of strings or objects with `text` and optional `icon`. Preserve publicly documented roles and years. Use an existing icon or omit the field.
- Build `news` from verified events using the [News rules](news.md).

Local media references start with `assets/`. Copy only approved public files. Keep raw downloads, the full candidate catalog and unconfirmed information outside the source tree. The build copies only referenced media to `dist/`.
