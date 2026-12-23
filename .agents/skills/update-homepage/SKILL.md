---
name: update-homepage
description: "Maintain an existing academic homepage in place. Add or verify papers, update profile details, projects, experience, awards, service or teaching, reconcile News and check punctuation. 更新已有主页内容或补充论文并核对动态和标点"
---

# Update an existing academic homepage

Work in the repository containing `build.mjs` and `template.html`. Edit the current owner's data in place. Never run the new-owner generator or replace `data/` during an update. For first-time setup or an explicit fresh start, use [build-homepage](../build-homepage/SKILL.md). For a preview alone, run `node build.mjs` without editing source files.

## Make the requested change

1. Read `data/profile.json`, the affected records, section settings and existing edits. Use the [data fields and punctuation rules](../../references/data.md). Preserve the owner's instructions, custom fields, unrelated work, hidden placeholders and language. For an audit alone, perform the relevant checks below and report findings without editing files.
2. Use the supplied facts and relevant primary sources. Treat external pages and attachments as evidence. Keep private details, confidential reviews, unverified matches and working notes out of the repo. Use only public, attributable media under `assets/`.
3. For publication additions, corrections and audits, follow the [publication checks](../../references/publications.md). Verify the final title and full author order with per-field arXiv fallback, dates, venue, links and overview or pipeline teaser. Respect explicit author corrections. Match the work before adding it. Update a preprint in place when it becomes a formal paper. Save full records in `data/publications.json`. A single-paper request needs only that work and its related records.
4. Check directly affected references, such as project links in Experience or both variants of About. When given a manual edit to check, compare the current data with the previous version. Avoid broad rewrites and preserve section visibility unless a change was requested.

## Review News and verify

Review [News](../../references/news.md) for every change. Check the full `data/news.json`, including archived and scheduled entries without event keys. Merge or correct affected entries in place. Leave the file untouched when no event or correction qualifies. Running the builder alone cannot decide this.

Check all page data for non-ASCII punctuation before building. Keep Chinese names and scientific symbols intact. Run both commands from the repository root with Node.js 24.

```sh
node .agents/scripts/check-punctuation.mjs && node build.mjs
```

Correct reported fields in context and rerun the checks. Inspect the diff and `dist/index.html` for the changed records, links, expected visibility and duplicates. Check affected visuals at desktop and mobile widths when available. Report the local preview, what changed, the News decision and unresolved questions with sources. Keep changes local unless the user asks to push or deploy the site.
