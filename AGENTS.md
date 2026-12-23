# Academic homepage

Choose by intent. A fresh clone already includes `data/`. If skills are not discovered automatically, read the linked file directly.

| Request | Workflow |
| --- | --- |
| First setup or an explicit fresh start | Use [build-homepage](.agents/skills/build-homepage/SKILL.md) to initialize the full dataset. Only this workflow uses the new-owner generator. |
| Update or check existing content, such as a new paper, byline correction or award | Use [update-homepage](.agents/skills/update-homepage/SKILL.md). Preserve existing data and edit only affected records. |
| Build or preview saved data | Run `node build.mjs` and show `dist/index.html`. A rebuild alone never implies a fresh start. |

Edit source files only. For every homepage change, [review News](.agents/references/news.md) before the final build. A review can result in no change. Use [ASCII punctuation](.agents/references/data.md#use-ascii-punctuation-in-all-page-data) in page data. The new-owner generator checks this automatically. After editing existing data, run `node .agents/scripts/check-punctuation.mjs && node build.mjs`.
