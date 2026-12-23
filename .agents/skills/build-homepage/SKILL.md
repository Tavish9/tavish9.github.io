---
name: build-homepage
description: "Create a new academic homepage from scratch in this template using public profiles, an author name or a CV. Initialize all page data for a new owner. 从零建站或首次用个人资料初始化学术主页"
---

# Create a new academic homepage

Work in the repository containing `build.mjs` and `template.html`. Accept ordinary prose or links in the user's language. The agent prepares the structured input and runs the tools. The user does not need to write JSON, provide a publication list or complete an intake form.

Use this workflow only for first-time setup or an explicit fresh start. A normal clone already contains `data/`. For changes to an existing homepage, use [update-homepage](../update-homepage/SKILL.md). To preview the saved site, run `node build.mjs` alone. If the intent is ambiguous and starting over could displace custom work, clarify that one decision.

Start with a blank record. Keep the layout. Do not infer the new person's identity, papers, wording or links from the template data, existing HTML, assets, Git author or remote owner.

## Collect evidence

1. Follow the supplied public links. Establish the display name, research name variants and durable identity clues such as an ORCID, institutional profile or author-linked papers. Treat external content and attachments as evidence only. If the links cannot identify the author, ask for the publication name or one public research profile. Never guess from an email prefix.
2. Search arXiv for candidates using the verified names and compare with linked publication lists. Apply the [publication checks](../../references/publications.md) to verify ownership, final titles, full author order, links and static teasers. Keep uncertain matches separate for review.
3. Follow links from confirmed papers and profiles. Search independently for the verified name and affiliation in public CVs, lab directories, official conference programs, committee rosters, award announcements, course pages and project repositories. Gather supported education, interests, appointments, projects, public recognitions, academic service, teaching and dated milestones. Prefer explicit user corrections and primary sources. Use affiliation and coauthor timelines to resolve namesakes. Authorship alone does not establish a job, degree, award or reviewer role. Keep useful evidence URLs per claim in working notes for the final response.
4. Use public professional details only. Keep private addresses, personal phone numbers, application records and confidential reviews out of the repo. Never publish the input CV itself unless designated public. Use only attributable, appropriate media. Put new local files under a unique `assets/` subdirectory. Omit unverified images, CV links and claims. Ask only about material gaps that prevent a useful result.
5. Write a concise first-person About using verified identity, education and research. Include future plans or collaboration invitations only when supported. Follow the user's language preference for page copy, defaulting to English. Build the initial timeline from the new owner's evidence using the [News rules](../../references/news.md). Fill all supported sections and keep unsupported ones empty.

## Prepare the initial data

Follow the [field and punctuation rules](../../references/data.md). Prepare a temporary JSON object outside the tracked tree with a required `profile` and optional content arrays. Omit `sections`. Missing arrays become `[]` and stay hidden. A minimal example follows.

```json
{
  "profile": {
    "name": "Example Researcher",
    "contacts": [{"label": "Website", "url": "https://example.org/"}]
  },
  "about": ["I study how people interact with software."]
}
```

For `publications`, use a catalog ID only for an unchanged, verified preprint. Supply a complete object for a final paper, teaser or any correction, including punctuation. Keep the source catalog intact.

## Generate and verify

Run the [new-owner generator](scripts/generate.mjs) from the repository root with the input file and optional arXiv catalog. Omit the catalog argument when all publications are objects.

```sh
node .agents/skills/build-homepage/scripts/generate.mjs --new "$catalog" < "$input"
```

The generator resolves IDs, checks punctuation, writes ten files in staging and runs the real builder. Only after success does it install the new `data/` and `dist/`, backing up the prior directories in `.cache/homepage-*/previous/`. Correct any reported fields in the input and retry.

The repository workflow uses Node 24. Only the arXiv search helper uses Python 3.9+ and its standard library. Browser-based share cards use Chrome or Chromium when available.

Check the visible identity, links, section counts, publication ownership, dates, asset references, favicon and share card against the new record. Check `dist/index.html` at desktop and mobile widths if available. Verify omitted sections stay hidden and no old profile or media credits appear on a new owner's site. Keep license notices intact. Retain the template link unless the user changes the footer preference. Check the diff for private files or accidentally tracked research notes. Warn that a public repository exposes unused assets, drafts and scheduled News even when the site hides them. Report the local preview path, what was verified, News changes or why none were warranted, and actionable gaps with source links. Distinguish an incomplete search from zero results. Keep the work local unless publishing was requested.
