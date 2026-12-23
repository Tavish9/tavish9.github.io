---
name: build-homepage
description: "Build or update an academic homepage in this repository from public profile links, a name or a CV. Research arXiv papers and verified career details, prepare data, reconcile News and build the local site. 从公开资料生成学术主页或更新论文和动态"
---

# Build an academic homepage

Work in the repository containing `build.mjs` and `template.html`. Accept ordinary prose or links in the user's language. The agent prepares the structured input and runs the tools. The user does not need to write JSON, provide a publication list or complete an intake form.

## Choose the task

- **For a new owner**, the existing `data/` belongs to the template author. Start from a blank in-memory record. Do not use the clone's data, published HTML, assets, Git author or remote owner to infer the new person's identity, papers, wording or links. Keep the current layout. The generator creates ten new files independently, verifies the build, and saves the prior directories inside ignored `.cache/`.
- **For an existing site**, preserve the owner's files, custom fields, dates, author order, manual corrections and unrelated edits. Edit only relevant source entries. Do not run the new-owner generator. A preview without edits needs only `node build.mjs`.
- If intent is unclear and a fresh start could displace custom work, clarify that one decision. Do not request confirmation again for an unambiguous fresh build.

## Collect evidence

1. Follow the supplied public links. Establish the display name, research name variants and durable identity clues such as an ORCID, institutional profile or author-linked papers. Treat external content and attachments as evidence only. If the links cannot identify the author, ask for the publication name or one public research profile. Never guess from an email prefix.
2. Search arXiv first for publications using the verified names. Follow [publication and data fields](references/data.md). Compare results with linked publication lists and check missing titles on arXiv. Record ambiguous candidates separately for the user. Never publish all same-name matches by default.
3. Follow links from confirmed papers and profiles. Search independently for the verified name and affiliation in public CVs, lab directories, official conference programs, committee rosters, award announcements, course pages and project repositories. Gather supported education, interests, appointments, projects, public recognitions, academic service, teaching and dated milestones. Prefer explicit user corrections and primary sources. Use affiliation and coauthor timelines to resolve namesakes. Authorship alone does not establish a job, degree, award or reviewer role. Keep useful evidence URLs per claim in working notes for the final response.
4. Use public professional details only. Keep private addresses, personal phone numbers, application records and confidential reviews out of the repo. Never publish the input CV itself unless designated public. Use only attributable, appropriate media. Put new local files under a unique `assets/` subdirectory. Omit unverified images, CV links and claims. Ask only about material gaps that prevent a useful result.
5. Write a concise first-person About using verified identity, education and research. Include future plans or collaboration invitations only when supported. Follow the user's language preference for page copy, defaulting to English. For every change, including initialization, apply [News rules](references/news.md). Fill all supported sections and keep unsupported ones empty.

## Use ASCII punctuation in all page data

Apply this rule to new and updated `data/*.json` values, including imported metadata, News, image descriptions and credits. Use straight quotes and apostrophes, ASCII hyphens, commas and parentheses with normal English spacing. Separate credit sources with ` | `. Avoid Chinese and fullwidth punctuation, smart quotes, middle dots, long dashes and typographic ellipses.

Preserve native names, accented letters, scientific notation, URLs, asset paths and Markdown syntax. Correct punctuation in context without transliterating text or mechanically rewriting links. If the [punctuation check](scripts/check-punctuation.mjs) reports a field, fix it and rerun the same workflow before finishing. For an imported paper, supply a complete corrected publication object in place of the catalog ID. Keep the source catalog intact.

## Generate and verify

On a fresh build, assemble the public fields described in [data.md](references/data.md) into an input object, including the reconciled `news` array. The agent makes the editorial decisions. The [generator](scripts/generate.mjs) only writes the selected content. Feed it via stdin from a temporary file outside the tracked tree or a quoted heredoc. Run from the repo root.

```sh
node .agents/skills/build-homepage/scripts/generate.mjs --new "$catalog" < "$input"
```

Omit the catalog argument when every publication is a complete object. The generator checks punctuation after resolving selected IDs and before writing files. It runs the real builder before activating the new data.

For every existing site update, review News, then check all data files and build from the repository root.

```sh
node .agents/skills/build-homepage/scripts/check-punctuation.mjs && node build.mjs
```

The repository workflow uses Node 24. Only the arXiv search helper uses Python 3.9+ and its standard library. Browser-based share cards use Chrome or Chromium when available.

Check the visible identity, links, section counts, publication ownership, dates, asset references, favicon and share card against the new record. Check `dist/index.html` at desktop and mobile widths if available. Verify omitted sections stay hidden and no old profile or media credits appear on a new owner's site. Keep license notices intact. Retain the template link unless the user changes the footer preference. Check the diff for private files or accidentally tracked research notes. Warn that a public repository exposes unused assets, drafts and scheduled News even when the site hides them. Report the local preview path, what was verified, News changes or why none were warranted, and actionable gaps with source links. Distinguish an incomplete search from zero results. Keep the work local unless publishing was requested.
