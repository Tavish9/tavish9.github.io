# Review News on every change

During initialization, derive the timeline from the new person's verified evidence. On subsequent edits inspect the changed facts alongside the existing News, including archived entries. Compare events, dates, links and wording. A review can end with zero edits.

| Evidence | Action |
| --- | --- |
| First arXiv release | Use the original `published` month and link to the work. One event per unversioned arXiv ID, independent of the later publication. |
| Formal publication | Use the confirmed publication or conference month. Merge all works from the same conference edition into one item. Update its count, links, Oral or Spotlight distinctions in place. Distinct editions stay separate. |
| Appointment, graduation, award, competition result, significant research demo or public launch | Include a brief dated milestone if supported. A planned end date does not establish completion. Check for the same event under another section. |
| Service or teaching | Include exceptional, public milestones such as a new chair role when warranted. Routine reviewing, course lists and private assignments stay out of News. |
| Revision, repository creation, GitHub stars, code release alone, link, teaser, metadata, UI or typo edit | No new item. Correct affected links or facts in an existing item if needed. |

- Use the event month, never the crawl or edit date. Do not invent an exact month. Preserve later scheduled items already supplied by the user. The site hides future months.
- Use `{"date":"YYYY-MM","text":"One concise sentence with a [link](https://example.org/)." }`. Keep the page language and editorial voice. Avoid icons. When helpful, add a stable `event` key such as `arxiv:<id>` or `conference:<venue>:<year>` to assist future matching. Existing entries without keys are equally valid.
- For a title change, correction or deletion, reconcile links and affected conference counts. Preserve valid history and manually written wording. Do not repost the same event. If identity or status is uncertain, leave it out and flag it for review.
- Store the full timeline newest first. Keep `minItems: 5` and `recentMonths: 3`. The renderer shows the union of the newest five entries and the current and previous two calendar months, then offers Show all. Do not truncate the JSON to the visible subset.
