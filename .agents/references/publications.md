# Publication research and verification

## Retrieve candidate papers

Use a private temporary directory outside the repository for `$catalog`. The catalog is a JSON object keyed by arXiv ID. Run the [arXiv search helper](../scripts/arxiv.py) with one or more verified author names. For a single paper, use `--id "$id"` in place of the author name to retrieve just that work. Use Python 3.9+ from the repository root.

```sh
python3 .agents/scripts/arxiv.py "$author" > "$catalog.tmp" &&
  mv "$catalog.tmp" "$catalog"
```

The helper accepts repeated `--id` arguments, uses the [arXiv Atom API](https://info.arxiv.org/help/api/user-manual.html), paginates sequentially and spaces requests per [arXiv's rate limits](https://info.arxiv.org/help/api/tou.html). Avoid concurrent calls. If a request times out or returns 429, respect Retry-After, continue independent research, then retry once when allowed. Keep the last successful catalog until a new search succeeds. If unavailable, use arXiv author search and individual abstract pages with available browsing tools. Report unresolved coverage. Never silently erase existing publications on a failed refresh.

## Verify publications

Apply these checks to new entries and existing papers under review. Confirm ownership using author-linked records, ORCID, paper contacts or corroborating collaborators and affiliations. Check for namesakes, revisions and withdrawals. Match versions using the unversioned arXiv ID (strip `vN`, query strings and PDF suffixes), DOI, project links and the work itself, even if the title or byline changed. Keep one entry per work. A paper can have a formal record without an arXiv ID.

### Title and authors

1. Look for the final conference or journal paper. Read the title and full byline on the published PDF or verified camera-ready copy. If the PDF is unavailable, check the official proceedings or publisher record, including any corrections. Use the final spelling, order and verified equal-contribution marks. Never sort or abbreviate names. Never merge author lists across versions.
2. If the final title or full byline is unavailable, use the corresponding field from the latest matching arXiv version. An abbreviated citation cannot establish the complete byline. Keep the **first** arXiv submission date for preprints. Do not infer acceptance from arXiv. Use the official venue, date and PDF for published papers. Flag missing details without guessing.
3. Respect explicit owner corrections. If sources are inaccessible or conflict, keep previously verified final data and report unresolved fields with source links. Do not let an arXiv refresh overwrite a verified final record. Check the saved title and complete author list before the page shortens the visible byline.

### Record and links

- Save the complete [publication fields](data.md#section-fields) in `data/publications.json`. Preserve the arXiv link when a final version appears. Keep track of both the first submission and formal publication months for [News](news.md).
- Use the conference start or journal publication date for the final record. Set `venue` without the year and `feature` only for verified distinctions such as Oral or Spotlight.
- Check that the title leads to the project page, then official proceedings, arXiv or the PDF in that order of availability. Set `paper` to the final PDF when available. Verify that resource links belong to the same work.

### Teaser

- Compare candidates across all available sources for the same work, including the final paper, arXiv, supplementary material, project page, official GitHub README and assets, and demos. Inspect the images and captions even if the first source already has a usable figure. No source or figure number has automatic priority.
- Choose a static overview or pipeline that makes the task, system or method clear at thumbnail size. A small results panel is fine within a genuine overview. Exclude standalone tables, plots, ablations, leaderboards and result-only image grids. A demo still qualifies only if it explains the task or method.
- For an existing entry, compare the current teaser too. Prefer a clear, legible image that fits the page without cropping important labels. Save the selected image under `assets/`, write descriptive `alt`, and record the exact source URL and figure, asset or timestamp in `credit`. Check the rendered desktop and mobile previews.
- If no suitable image is available, omit `teaser`, `alt` and `credit` and flag the gap. Keep an existing suitable image when other sources cannot be reached.
