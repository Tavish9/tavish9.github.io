# Academic Homepage

[![Use this template](https://img.shields.io/badge/Use_this_template-162D47?style=flat&logo=github&logoColor=white)](https://github.com/Tavish9/tavish9.github.io/generate)
[![Live demo](https://img.shields.io/badge/Live_demo-915D1D?style=flat)](https://tavish9.github.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-34604F?style=flat)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/Tavish9/tavish9.github.io?style=flat&label=Stars&color=B77A2F)](https://github.com/Tavish9/tavish9.github.io/stargazers)

**Build a personal academic website from your public profiles with one prompt.** Use [build-homepage](.agents/skills/build-homepage/SKILL.md) for first-time setup and [update-homepage](.agents/skills/update-homepage/SKILL.md) for later edits. You can also edit the JSON files by hand. All three options use one [HTML template](template.html) and the same [GitHub Pages workflow](.github/workflows/pages.yml).

[![Qizhi Chen's homepage with two desk pets high-fiving on desktop and the publications list in mobile dark mode](.github/preview.png)](https://tavish9.github.io/)

[Build with one prompt](#build-with-one-prompt) | [Update an existing site](#update-an-existing-site) | [Edit the data](#edit-the-data) | [Preview locally](#preview-locally) | [Deploy to GitHub Pages](#deploy-to-github-pages)

## Build with one prompt

1. Click [**Use this template**](https://github.com/Tavish9/tavish9.github.io/generate) and create a repository named `your-username.github.io` using your GitHub username in lowercase. Other [repository names](#set-up-your-repository) work too.
2. Clone **your new repository** and open its root folder in a coding agent with web, file editing and terminal access.
3. Replace the two `<URL>` placeholders and paste either prompt. You can also use a lab profile, ORCID or personal website.

```text
Follow .agents/skills/build-homepage/SKILL.md to build and preview my new academic homepage using GitHub <URL> and Google Scholar <URL>.
```

```text
请按照 .agents/skills/build-homepage/SKILL.md 根据我的 GitHub <URL> 和 Google Scholar <URL> 从零构建学术主页并提供本地预览
```

These prompts point directly to the skill file. If your agent discovers repository skills automatically, you can refer to `build-homepage` by name. The [local build](#preview-locally) uses Node.js, and the arXiv search helper uses Python.

**What happens on the first run**

1. The agent searches arXiv using your published name and its variants, cross-checks papers against your profiles and official proceedings, and flags uncertain matches.
2. It uses public sources to draft your bio, News, publications, projects, experience, awards, service and teaching. Sections without verified content stay hidden.
3. It builds the new site in a temporary directory. After a successful build, it moves the original `data/` and any existing `dist/` into `.cache/homepage-*/previous/` and installs the new directories. Git ignores this local backup. If the build fails, your original files stay in place.
4. You get a local preview. Check authorship, dates, contact links and media before [publishing](#deploy-to-github-pages).

> **Review the files in your copy.** The generator leaves `assets/` intact. Only referenced media appear in `dist/`, but a public repository exposes committed files, including unused assets, drafts and scheduled News. Remove the original author's CV, photo and figures from your copy if you no longer need them.

## Update an existing site

Use [update-homepage](.agents/skills/update-homepage/SKILL.md) to add a paper, correct an author list, record an award or change your profile. The agent edits the affected records in place and preserves your other content and layout settings.

```text
Follow .agents/skills/update-homepage/SKILL.md to add <paper URL> to my homepage and show a local preview.
```

```text
请按照 .agents/skills/update-homepage/SKILL.md 把这篇论文 <URL> 加到我的主页并提供本地预览
```

For a paper, the agent [checks publication details](.agents/references/publications.md), prioritizes the final title and author list, compares overview and pipeline figures, and updates an existing preprint in place. Each update includes a [News review](.agents/references/news.md), a [punctuation check](.agents/references/data.md#use-ascii-punctuation-in-all-page-data) and a local build. A correction can leave News unchanged.

## Edit the data

On a fresh clone, replace the sample profile and review **every** content file in [`data/`](data/). Set unused content arrays to `[]` to remove the examples. Keep `sections.json` for the layout.

| File | What to edit |
| --- | --- |
| [profile.json](data/profile.json) | Name, role, affiliations, contacts, research interests, photo and CV |
| [about.json](data/about.json) | One paragraph per array item. Use strings or `desktop`, `mobile` and shared `text` fields. |
| [publications.json](data/publications.json) | One record per paper, including authors, venue, links and an optional teaser |
| [news.json](data/news.json) | Dated updates with `date` in `YYYY-MM` format and a short `text` |
| [projects.json](data/projects.json) | `repository`, `competition`, `blog` or `project` entries with a name and URL |
| [experience.json](data/experience.json) | Organization `name`, `role`, `start` and optional `end` in `YYYY-MM`. Omit `end` for a current role. |
| [awards.json](data/awards.json), [service.json](data/service.json), [teaching.json](data/teaching.json) | Short strings or objects with `text` and an optional `icon` |
| [sections.json](data/sections.json) | Section order, headings, navigation, visibility and display options |

### Start with your profile

This example is a complete `data/profile.json`. Only `name` is required.

```json
{
  "name": "Alex Lin",
  "role": "PhD Student in Computer Science",
  "shortRole": "PhD Student in CS",
  "affiliation": "Example University",
  "contacts": [
    { "label": "Email", "icon": "Mail", "url": "mailto:alex@example.org" },
    { "label": "Website", "icon": "Globe", "url": "https://example.org/" }
  ],
  "interests": ["Robotics", "Computer Vision"]
}
```

- To display your name in a second language, add `secondaryName` and set `secondaryLang` to the corresponding language tag, such as `zh-Hans`.
- Put public files in [`assets/`](assets/). Set `photo` and `cv` to your own files, such as `assets/alex.jpg` and `assets/alex-cv.pdf`. Match the filename case exactly. Omit either field if you do not want to display it.
- Choose `portrait`, `square` or `circle` for `photoShape`. Without a photo, the page uses initials.
- Set `favicon` to a local SVG such as `assets/gripper.svg`, or omit it to generate an icon from your initials.
- Set `tabTitle` to customize the browser tab independently of the name on the page and share card.
- Set `"pets": true` for the two desk pets shown in the preview. The paw button remembers each visitor's choice. The pets stay hidden on narrow screens, devices without hover and when reduced motion is enabled. Omit `pets` or set it to `false` to exclude the feature from the build.
- Icon names match files in [`icons/`](icons/) without `.svg`. Use `mailto:` for email links.
- The footer links to the [original template](https://github.com/Tavish9/tavish9.github.io) by default. Set `templateUrl` to change its destination. Set it to `false` to hide the link.

### Add a publication

Add one object inside the array in `data/publications.json`. The example below shows the whole file for a single paper.

```json
[
  {
    "title": "Mapping Indoor Spaces with Sparse Depth",
    "authors": ["Alex Lin*", "Sam Kim*", "Taylor Reed"],
    "venue": "ExampleConf",
    "date": "2025-06-15",
    "project": "https://example.org/mapping/",
    "paper": "https://example.org/mapping/paper.pdf"
  }
]
```

- Use `YYYY`, `YYYY-MM` or `YYYY-MM-DD`. Papers sort newest first. The page adds the year to the venue.
- A trailing `*` marks equal contributions. Add alternate spellings of your name to `authorAliases` in `profile.json` for author highlighting.
- For a preprint, use `"venue": "arXiv"`, the first submission date and an `arxiv` abstract URL. Update the same record when it is published. Duplicate titles or arXiv IDs fail the build.
- The title links to `project` first, then falls back to `conference`, `arxiv` and finally `paper`. Use `paper` for the PDF. Optional fields include `code`, `model`, `dataset`, `teaser`, `alt` and `credit`.

### Manage News and section visibility

When editing by hand, add milestones directly to `news.json`. About, News and short lists support `**bold**` and `[label](url)`.

```json
[
  {
    "date": "2025-06",
    "text": "Our [mapping paper](https://example.org/mapping/) appeared at **ExampleConf**."
  }
]
```

The page shows the latest five updates plus all entries from the current and previous two calendar months. Keep older items for **Show all**. Future entries appear on the first build after their month begins.

The agent can announce a first arXiv release and formal publication separately. It groups papers from the same conference edition and skips revisions and repository updates. Running the build alone only renders saved entries.

In `awards.json` and `service.json`, fill in the `{{placeholders}}` to publish an entry. Rows with unfilled placeholders stay hidden. Keep the existing `icon` or choose another one from [icons/](icons/).

In `sections.json`, set `"enabled": false` to hide a section or `"nav": false` to keep it on the page without a navigation link. To show Teaching, add entries to `teaching.json` and remove `"enabled": false` if present. See the [field reference](.agents/references/data.md) for more options.

## Preview locally

Use Node.js 24 to match the deployment workflow. The template bundles its dependencies, so you can skip `npm install`. The agent's arXiv helper uses Python 3.9+. Chrome or Chromium generates the optional share card.

Run the build from the repository root. Chrome runs in the background to create the share image. If the browser is unavailable, you can still preview the page locally. Set `CHROME_PATH` to the browser executable to enable the image.

```sh
node build.mjs
```

To preview the bundled fonts as they appear on GitHub Pages, serve the generated files over HTTP. With Python 3 installed, run the following command and open `http://127.0.0.1:8000/`. Stop the server with Ctrl+C.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

For a quick look, open **`dist/index.html`** directly. Some browsers block fonts on `file://` pages and use fallback fonts instead.

| Platform | Open the generated page |
| --- | --- |
| macOS | `open dist/index.html` |
| Windows PowerShell | `Start-Process .\dist\index.html` |
| Linux | `xdg-open dist/index.html` |

On macOS, combine both steps with `node build.mjs && open dist/index.html`. After editing, rebuild and refresh the browser. Each build recreates `dist/`, so keep your edits in the source files.

## Deploy to GitHub Pages

### Set up your repository

If you already created and cloned your repository, skip to [Publish and update](#publish-and-update). Otherwise, [create a repository from this template](https://github.com/Tavish9/tavish9.github.io/generate). On GitHub Free, use a public repository. Choose a name based on the [GitHub Pages URL](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) you want.

| Repository name | Default site URL |
| --- | --- |
| `your-username.github.io` | `https://your-username.github.io/` |
| `research` | `https://your-username.github.io/research/` |

Clone your copy using your GitHub username and repository name.

```sh
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git homepage
cd homepage
```

Keep `build.mjs`, `.github/` and `.agents/` at the repository root. The workflow supplies the site URL automatically. Leave `siteUrl` unset in `profile.json` unless you need to override it.

### Publish and update

1. In your GitHub repository, open **Settings > Pages > Build and deployment** and set **Source** to [**GitHub Actions**](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). The [Publish homepage workflow](.github/workflows/pages.yml) is already included.
2. Check that `origin` points to your copy. Stage your data and any new public assets. Files committed to a public repository are visible even when the page omits them.

   ```sh
   git remote -v
   git status --short
   git add data/
   git add -u assets/  # Include changes and deletions to tracked media
   # For a new photo, use its actual path, e.g. git add assets/alex.jpg
   git diff --cached --stat
   ```

3. Commit and push to the **default branch**. If you use a feature branch, merge it into the default branch to deploy. Git ignores `dist/` and `.cache/`.

   ```sh
   git commit -m "Update homepage"
   git push
   ```

4. Open **Actions > Publish homepage** to follow the build and deployment. The workflow runs `node build.mjs` and publishes `dist/`. Find the live URL under **Settings > Pages**.

Subsequent pushes to the default branch rebuild the site automatically. To rebuild without a new commit, use [**Actions > Publish homepage > Run workflow**](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) and select the default branch. This also refreshes repository star counts and makes eligible future-dated News visible.

## License and credits

The [MIT License](LICENSE) covers the original template code, build scripts, agent skills and documentation. Keep the copyright and license notices when you reuse the template.

The author's personal content in `data/`, files in `assets/`, the README preview and [third-party pet artwork](THIRD_PARTY.md#desk-pets) are excluded from that grant. Replace the example content with your own. Photos, logos and research figures remain subject to their respective owners' terms. Media sources are listed in the relevant data files and collected in `dist/credits.txt` at build time. Disabling pets omits them from `dist/` but leaves the source files in `theme/pets/`.

The layout draws on [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io) and the color palette on [PRISM](https://github.com/xyjoey/PRISM). See [third-party notices](THIRD_PARTY.md) for the licenses of bundled components.
