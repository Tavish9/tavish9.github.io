// Run with "node build.mjs". Only the generated dist/ directory is published.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import Mustache from './vendor/mustache.mjs'
import { projectStars, projectType, refreshProjectStars } from './scripts/stars.mjs'
import { renderCard } from './scripts/share-card.mjs'

process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const read = file => fs.readFileSync(file, 'utf8')
const assets = new Set()
const credits = []
const icons = Object.create(null)
let source = 'data/profile.json'

function check(ok, message) {
  if (!ok) throw new Error(source + ': ' + message)
}
function data(id) {
  source = 'data/' + id + '.json'
  try { return JSON.parse(read(source)) }
  catch (error) { throw new Error(source + ': ' + error.message) }
}
function rows(items, field) {
  check(Array.isArray(items), 'Expected an array for ' + field)
  return items
}
function text(value, field) {
  check(typeof value === 'string' && value.trim(), 'Missing or empty ' + field)
  return value.trim()
}
function initials(value) {
  return value.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase()
}
function icon(name, size) {
  check(typeof name === 'string' && /^[a-zA-Z][\w-]*$/.test(name), 'Invalid icon name: ' + name)
  if (!icons[name]) {
    const file = 'icons/' + name + '.svg'
    check(fs.readdirSync('icons').includes(name + '.svg'), 'Missing ' + file)
    icons[name] = read(file).trim()
  }
  return size ? icons[name].replace(/width="\d+"/, 'width="' + size + '"')
    .replace(/height="\d+"/, 'height="' + size + '"') : icons[name]
}

// Only copy files actually referenced by active content. Keep all paths relative for project sites.
function link(value, {copy = true} = {}) {
  const url = text(value, 'URL')
  check(!/[\u0000-\u001f\\]/.test(url), 'Invalid URL: ' + url)
  if (/^https?:\/\//i.test(url)) {
    check(URL.canParse(url) && new URL(url).hostname, 'Invalid URL: ' + url)
  } else if (url.startsWith('assets/')) {
    const parts = url.split('/')
    let parent = '.'
    for (const part of parts) {
      check(!/[?#%]/.test(part) && !part.startsWith('.') && fs.readdirSync(parent).includes(part),
        'Missing or invalid asset, check spelling and case: ' + url)
      parent = path.join(parent, part)
      check(!fs.lstatSync(parent).isSymbolicLink(), 'Use a regular file: ' + url)
    }
    check(fs.statSync(url).isFile(), 'Expected a file: ' + url)
    if (copy) assets.add(url)
  } else {
    check(/^(mailto:|tel:|#)\S+$/i.test(url), 'Use https://, mailto:, tel:, # or assets/: ' + url)
  }
  return url
}
function optional(value) { return value ? link(value) : '' }

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char])
Mustache.escape = escape

// Tiny inline vocabulary for bios, news and lists. JSON text is never interpreted as raw HTML.
function inline(value = '', linkOptions) {
  check(typeof value === 'string', 'Expected a text string')
  const token = /\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*|\{interests\}/g
  let result = '', start = 0
  for (const match of value.matchAll(token)) {
    const [raw, label, url, bold] = match
    result += escape(value.slice(start, match.index))
    if (url) {
      const target = url.startsWith('#') ? '' : ' target="_blank" rel="noopener noreferrer"'
      result += '<a href="' + escape(link(url, linkOptions)) + '"' + target + '>' + escape(label) + '</a>'
    } else if (bold) {
      result += '<strong>' + escape(bold) + '</strong>'
    } else {
      result += interestPhrase
    }
    start = match.index + raw.length
  }
  return result + escape(value.slice(start))
}
function month(value) {
  check(/^\d{4}-(0[1-9]|1[0-2])$/.test(value), 'Expected YYYY-MM, received ' + value)
  return new Date(value + '-01T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short', year: 'numeric', timeZone: 'UTC'
  })
}

const user = data('profile')
const name = text(user.name, 'name')
// A custom SVG is published at the same path as the generated initials.
if (user.favicon) check(/^assets\/.+\.svg$/i.test(user.favicon), 'Use a local SVG in assets/ for favicon')
const favicon = user.favicon
  ? read(link(user.favicon, {copy: false}))
  : Mustache.render(read('theme/favicon.svg'), {initials: initials(name)})
const faviconVersion = createHash('sha256').update(favicon).digest('hex').slice(0, 12)
const photoShape = user.photoShape ?? 'portrait'
check(['portrait', 'square', 'circle'].includes(photoShape), 'photoShape must be portrait, square or circle')
// Optional desk pets from theme/pets/. They stay off on phones and with reduced motion.
check(user.pets === undefined || typeof user.pets === 'boolean', 'pets must be true or false')
const pets = user.pets === true && fs.existsSync('theme/pets/pets.js')
// A copy has its own Pages URL, but the footer should still lead to the original template.
const templateUrl = optional(user.templateUrl ?? 'https://github.com/Tavish9/tavish9.github.io')
const publicUrl = user.siteUrl || process.env.SITE_URL
const siteUrl = publicUrl ? link(publicUrl.replace(/\/+$/, '') + '/') : ''
// "auto" follows the profile. A path or URL overrides it, and false disables it.
const shareSetting = user.shareImage ?? 'auto'
const customImage = shareSetting === 'auto' ? '' : optional(shareSetting)
const profile = {
  name, initials: initials(name), language: user.language || 'en',
  tabTitle: user.tabTitle?.trim() || name + (user.secondaryName ? ' (' + user.secondaryName + ')' : '') +
    (user.field ? ' | ' + user.field : ''),
  siteUrl,
  secondaryName: user.secondaryName, secondaryLang: user.secondaryLang || 'zh-Hans',
  field: user.field, role: user.role, shortRole: user.shortRole, affiliation: user.affiliation,
  description: user.description || [name, user.role, user.affiliation].filter(Boolean).join(', '),
  photo: optional(user.photo), photoShape, cv: optional(user.cv)
}
const contacts = rows(user.contacts ?? [], 'contacts').map(item => {
  const url = link(item.url)
  const label = text(item.label, 'contact label')
  const key = item.icon || 'Link'
  return {url, label, icon: key, svg: icon(key), description: item.description || label,
    external: /^https?:/.test(url)}
})
const interests = rows(user.interests ?? [], 'interests').map(item => {
  if (typeof item === 'string') item = {name: item}
  const name = text(item.name, 'interest name')
  const phrase = item.phrase || name.replace(/\b[A-Z][a-z]+\b/g, word => word.toLowerCase())
  return {name, phrase, svg: icon(item.icon || 'BookOpen')}
})
const interestPhrase = new Intl.ListFormat(profile.language, {type:'conjunction'})
  .format(interests.map(item => '<strong>' + escape(item.phrase) + '</strong>'))
const selfNames = new Set([name, ...rows(user.authorAliases ?? [], 'authorAliases')])
for (const key of ['Moon', 'Sun', 'Menu', 'Close', 'ArrowUp', 'ArrowUpRight', 'ChevronDown', 'Star']) icon(key)
if (pets) icon('PawPrint')

// A publication title opens the landing page. The Paper icon always opens the full text.
function fullText(paper) {
  const direct = paper.paper || (/\.pdf(?:[?#]|$)/i.test(paper.conference) && paper.conference)
  const url = direct || paper.arxiv
  return url && url.replace(/^(https?:\/\/(?:www\.)?arxiv\.org)\/abs\//i, '$1/pdf/')
}
const publicationKeys = new Set()
function publications(items, {badgeStyle = 'soft', mobileOrder = ['authors', 'resources', 'teaser']}) {
  check(['plain','soft','solid','line'].includes(badgeStyle),
    'Use plain, soft, solid or line for badgeStyle in data/sections.json')
  check(Array.isArray(mobileOrder) && mobileOrder.length === 3 &&
    ['authors', 'resources', 'teaser'].every(key => mobileOrder.includes(key)),
    'List authors, resources and teaser once each in data/sections.json mobileOrder')
  // Use the conference start or first arXiv submission. Legacy year-only entries
  // follow dated entries in the same year. Equal dates keep their JSON order.
  const ordered = items.map(paper => {
    const date = paper.date ?? String(paper.year ?? '')
    check(typeof date === 'string' && /^[1-9]\d{3}(?:-\d{2}(?:-\d{2})?)?$/.test(date) &&
      Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date),
      'Expected YYYY, YYYY-MM or YYYY-MM-DD for ' + paper.title)
    const year = Number(date.slice(0, 4))
    check(paper.year == null || Number(paper.year) === year, 'Conflicting date and year for ' + paper.title)
    return {paper, date, year}
  }).sort((a, b) => b.date.localeCompare(a.date))
  const years = new Map()
  let equal = false
  for (const {paper, year} of ordered) {
    const title = text(paper.title, 'publication title')
    const keys = ['title:' + title.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ')]
    if (paper.arxiv) keys.push('arxiv:' + link(paper.arxiv).split(/[?#]/)[0]
      .replace(/^.*arxiv\.org\/(?:abs|pdf)\//i, '').replace(/(?:v\d+)?(?:\.pdf)?\/?$/i, ''))
    for (const key of keys) {
      check(!publicationKeys.has(key), 'Duplicate publication: ' + title)
      publicationKeys.add(key)
    }
    const names = typeof paper.authors === 'string' ? paper.authors.split(',') : paper.authors
    check(rows(names, 'authors').length, 'Missing authors for ' + title)
    const authors = names.map((value, index) => {
      const original = text(value, 'author')
      const name = original.replace(/\*$/, '').trim()
      const star = original.endsWith('*')
      if (star) equal = true
      return {name, star, self: selfNames.has(name), first: index === 0}
    })
    const conference = optional(paper.conference)
    const destination = optional(paper.project || conference || paper.arxiv || paper.paper)
    const venue = text(paper.venue, 'venue')
    // Conference papers often have an arXiv URL too. Only the listed venue sets the badge.
    const preprint = /^arxiv\b/i.test(venue)
    const links = [
      [fullText(paper), 'FileText', 'Paper'],
      [paper.project, 'Globe', 'Project'], [paper.code, 'GitHub', 'Code'],
      [paper.model, 'Box', 'Model'], [paper.dataset, 'Database', 'Dataset']
    ].filter(([url]) => url).map(([url, key, label]) => ({url:link(url), svg:icon(key,15), label}))
    for (const extra of rows(paper.resources ?? [], 'resources')) {
      links.push({url:link(extra.url), svg:icon(extra.icon || 'Link', 15), label:text(extra.label, 'resource label')})
    }
    if (!years.has(year)) years.set(year, [])
    years.get(year).push({
      title, authors, venue, preprint,
      feature: paper.feature, teaser: optional(paper.teaser), alt: paper.alt || title,
      destination, links, hasLinks: links.length > 0
    })
    if (paper.credit && paper.teaser) credits.push(title + ' | ' + paper.credit)
  }
  return {badgeStyle, mobileOrder: mobileOrder.join(' '), equal,
    years: Array.from(years, ([year, papers]) => ({year, papers}))}
}

// The main URL opens the report, article, repository or project site.
// Add optional resources in the same {label, icon, url} format as publications.
const projectDefaults = {
  competition: {label: 'Report', icon: 'FileText'},
  blog: {label: 'Read blog post', icon: 'BookOpen'},
  repository: {label: 'Repository', icon: 'GitHub'},
  project: {label: 'Project', icon: 'Globe'}
}

function project(item) {
  const name = text(item.name, 'project name')
  const type = projectType(item)
  check(Object.hasOwn(projectDefaults, type), 'Unknown project type for ' + name)
  const primary = projectDefaults[type]
  const url = link(item.url)
  // The repository name is its primary link. Keep explicitly labelled actions visible.
  const titleLink = type === 'repository' && !item.label
  const links = titleLink ? [] : [
    {url, label: item.label || primary.label, svg: icon(item.linkIcon || primary.icon, 15), primary:true}
  ]
  for (const extra of rows(item.resources ?? [], 'project resources')) {
    links.push({url: link(extra.url), label: text(extra.label, 'resource label'), svg: icon(extra.icon || 'Link', 15)})
  }
  const stars = type === 'repository' ? projectStars(url, item.stars) : null
  const date = item.date ? text(item.date, 'project date') : ''
  const dateLabel = date ? month(date) : ''
  // Keep venue names like "ICRA 2025" intact without printing the year twice.
  const showDate = date && !item.meta?.includes(date.slice(0, 4))
  if (item.image && item.credit) credits.push(name + ' | ' + item.credit)
  return {
    name, type, url, titleLink, links, hasLinks: links.length > 0,
    description: item.description, meta: item.meta, hasMeta: !!(item.meta || date),
    date, month: showDate ? dateLabel : '',
    mark: type === 'repository' && !item.image && icon(item.icon || item.linkIcon || primary.icon, 23),
    image: optional(item.image), alt: item.alt || '',
    svg: item.icon && (type !== 'repository' || item.image) ? icon(item.icon, 20) : '',
    result: type === 'competition' && item.result,
    trophy: type === 'competition' && icon('Trophy', 15),
    stars: stars?.label, starCount: stars?.count
  }
}

// Stable sorting keeps the JSON order for ties. Missing dates and counts come last in each group.
function projectOrder(a, b) {
  const aRepo = a.type === 'repository'
  const bRepo = b.type === 'repository'
  if (aRepo !== bRepo) return aRepo ? 1 : -1
  return aRepo ? b.starCount - a.starCount : b.date.localeCompare(a.date)
}

// News is dated by calendar month. The first minItems stay visible even after
// they age out. Later entries move into the archive on the first of the month.
const buildMonth = new Date().toISOString().slice(0, 7)
function news(items, {minItems = 5, recentMonths = 3}) {
  check([minItems, recentMonths].every(n => Number.isSafeInteger(n) && n > 0),
    'minItems and recentMonths must be positive integers')
  const ordered = items.map(item => {
    const date = text(item.date, 'news date')
    month(date)
    const [year, m] = date.split('-').map(Number)
    const until = new Date(Date.UTC(year, m - 1 + recentMonths, 1)).toISOString().slice(0, 7)
    // Validate scheduled links now, but publish their files only when the item is visible.
    return {date, until, label: date.replace('-', '.'),
      bodyHtml: inline(text(item.text, 'news text'), {copy: date <= buildMonth})}
  }).filter(item => item.date <= buildMonth).sort((a,b) => b.date.localeCompare(a.date))
  if (!ordered.length) return null
  const visible = Math.max(minItems, ordered.filter(item => item.until > buildMonth).length)
  const earlier = ordered.slice(visible)
  return {minItems, hasArchive: earlier.length > 0,
    groups: [{items: ordered.slice(0, visible)}, {archive: true, items: earlier}]}
}

const layouts = {
  about(items) {
    return {items: items.map(p => {
      if (typeof p === 'string') return {bodyHtml: inline(p)}
      return {variants: Boolean(p.desktop || p.mobile), desktopHtml: inline(p.desktop || p.mobile),
        mobileHtml: inline(p.mobile || p.desktop), bodyHtml: inline(p.text)}
    })}
  },
  news,
  publications,
  projects(items) { return {items: items.map(project).sort(projectOrder)} },
  experience(items) {
    return {items: items.map(item => {
      const name = text(item.name, 'institution')
      if (item.logo && item.credit) credits.push(name + ' | ' + item.credit)
      const links = rows(item.projects ?? [], 'projects').map(p => ({name:text(p.name,'project'),url:link(p.url)}))
      return {
        name, initials:initials(name), url:optional(item.url), logo:optional(item.logo),
        logoFit:item.logoFit, role:text(item.role, 'role'), team:item.team, shortTeam:item.shortTeam,
        start:item.start, end:item.end, from:month(item.start), to:item.end ? month(item.end) : '',
        location:item.location, links, hasLinks:links.length > 0
      }
    })}
  },
  list(items) {
    return {items:items.map(item => {
      if (typeof item === 'string') item = {text:item}
      return {svg:icon(item.icon || 'Award', 19), bodyHtml:inline(text(item.text, 'list item'))}
    })}
  }
}

await refreshProjectStars()
const sections = []
const navigation = []
const ids = new Set()
const anchors = new Set(['top','main','theme','menu','navigation','site-nav'])
for (const section of rows(data('sections'), 'sections')) {
  source = 'data/sections.json'
  if (section.enabled === false) continue
  const {id, type = id, anchor = id, nav} = section
  check(typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id) && !ids.has(id), 'Invalid or duplicate id: ' + id)
  check(/^[-a-zA-Z][\w-]*$/.test(anchor) && !anchors.has(anchor), 'Invalid or duplicate anchor: ' + anchor)
  check(Object.hasOwn(layouts, type), 'Unknown layout: ' + type)
  ids.add(id)
  anchors.add(anchor)
  const heading = text(section.title, 'title for ' + id)
  // List templates may contain {{fields to fill in}}. Publish only completed entries.
  const items = rows(data(id), id).filter(item => {
    if (!item || item.draft === true) return false
    if (type !== 'list') return true
    const label = typeof item === 'string' ? item : item.text
    return label?.trim() && !/\{\{[^}]+\}\}/.test(label)
  })
  if (!items.length) continue
  const content = layouts[type](items, section)
  if (!content) continue
  sections.push({id, anchor, heading, [type]: content})
  if (nav) navigation.push({anchor, label:nav === true ? heading : text(nav, 'navigation label')})
}

// Produce the card before replacing dist/. Change its public URL only when the PNG changes.
const card = shareSetting === 'auto' ? renderCard(profile) : null
const imagePath = card ? 'share.png?v=' + createHash('sha256').update(card).digest('hex').slice(0, 12) : customImage
if (siteUrl && imagePath) {
  profile.shareImage = new URL(imagePath, siteUrl).href
  profile.generatedCard = Boolean(card)
  profile.shareAlt = [name, profile.secondaryName, profile.role, profile.affiliation].filter(Boolean).join(', ')
}

const html = Mustache.render(read('template.html'), {
  profile, faviconVersion, templateUrl, navigation, hasNavigation: Boolean(navigation.length),
  affiliationLine: [profile.affiliation, user.secondaryAffiliation].filter(Boolean).join(', '),
  contacts, hasContacts: !!contacts.length, interests,
  hasInterests: !!interests.length, icons, sections, pets
})
source = 'template.html'
const renderedIds = new Set()
for (const [,id] of html.matchAll(/\sid="([^"]+)"/g)) {
  check(!renderedIds.has(id), 'Duplicate element id: ' + id)
  renderedIds.add(id)
}
for (const [,id] of html.matchAll(/\shref="#([^"]+)"/g)) {
  check(renderedIds.has(id), 'Missing section: #' + id)
}
const notices = [
  'Template code and documentation only. Personal content and media are excluded.',
  read('LICENSE').trim(),
  read('THIRD_PARTY.md').trim()
]
if (credits.length) notices.push('## Media sources', credits.join('\n'))
const out = 'dist'
if (fs.existsSync(out)) {
  check(fs.existsSync(out + '/.homepage-build'), 'dist/ already exists. Move non-generated files before building.')
  fs.rmSync(out, {recursive:true})
}
fs.mkdirSync(out)
fs.writeFileSync(out + '/.homepage-build', 'Generated from template.html and data/\n')
fs.writeFileSync(out + '/index.html', html)
if (card) fs.writeFileSync(out + '/share.png', card)
fs.writeFileSync(out + '/favicon.svg', favicon)
fs.writeFileSync(out + '/credits.txt', notices.join('\n\n') + '\n')
for (const file of ['site.css', 'site.js']) fs.copyFileSync('theme/' + file, out + '/' + file)
// site.css loads these by relative URL, so they also work under a GitHub Pages project path.
if (fs.existsSync('theme/fonts')) {
  fs.mkdirSync(out + '/fonts')
  for (const file of fs.readdirSync('theme/fonts')) {
    if (file.endsWith('.woff2')) fs.copyFileSync('theme/fonts/' + file, out + '/fonts/' + file)
  }
}
if (pets) {
  fs.mkdirSync(out + '/pets')
  for (const file of ['pets.js', 'pets.css', 'codex-spritesheet.webp']) fs.copyFileSync('theme/pets/' + file, out + '/pets/' + file)
}
for (const file of assets) {
  fs.mkdirSync(path.dirname(out + '/' + file), {recursive:true})
  fs.copyFileSync(file, out + '/' + file)
}
console.log('Built dist/index.html | ' + sections.length + ' sections | ' + assets.size + ' assets')
