# Academic homepage

For a new homepage from personal links, an author name or a CV, use [build-homepage](.agents/skills/build-homepage/SKILL.md). Use the same skill for collecting publications or refreshing the site's content. The initial clone contains another person's data.

If the agent does not discover skills automatically, read `.agents/skills/build-homepage/SKILL.md` directly. Use the new-owner generator only for a fresh site. For later updates, edit the relevant files in `data/` in place.

For every homepage change, [review News](.agents/skills/build-homepage/references/news.md) before the final build. Preserve existing editorial content on updates. A review can result in no change. Edit source files only, as the build recreates `dist/`.

Use [ASCII punctuation](.agents/skills/build-homepage/SKILL.md#use-ascii-punctuation-in-all-page-data) in page data. The new-owner generator checks this automatically. After editing existing data, run `node .agents/skills/build-homepage/scripts/check-punctuation.mjs && node build.mjs`. Fix reported fields and retry.
