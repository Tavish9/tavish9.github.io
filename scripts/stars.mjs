// Refresh on every build. Visitors only see the static counts in the HTML.
import fs from 'node:fs'

const root = new URL('../', import.meta.url)
const read = file => JSON.parse(fs.readFileSync(new URL(file, root), 'utf8'))
const cache = '.cache/stars.json'
const counts = new Map()
const valid = n => Number.isSafeInteger(n) && n >= 0
try {
  for (const [repo, n] of Object.entries(read(cache))) if (valid(n)) counts.set(repo, n)
} catch { /* A missing or damaged cache is safe to ignore. */ }

function repository(url) {
  return /^https?:\/\/github\.com\/([\w-]+\/[\w.-]+)\/?(?:[?#].*)?$/i.exec(url?.trim())?.[1]
    .replace(/\.git$/i, '').toLowerCase()
}

// Keep existing GitHub entries working when the optional type is omitted.
export function projectType(item) {
  return item.type ?? (repository(item.url) ? 'repository' : 'project')
}

function formatStars(n) {
  // Round down so the displayed milestone never overstates the fetched count.
  if (n >= 1000) return (Math.floor(n / 100) / 10).toFixed(1) + 'k+'
  if (n >= 100) return Math.floor(n / 10) * 10 + '+'
  return String(n)
}

// Sort on the raw count. Only interpret compact labels when the API and cache are unavailable.
export function projectStars(url, fallback) {
  if (fallback === false) return {count: -1, label: ''}
  const n = counts.get(repository(url)) ?? fallback
  if (valid(n)) return {count: n, label: formatStars(n)}
  const label = typeof n === 'string' ? n.trim() : ''
  const match = /^(\d+(?:\.\d+)?)\s*([km]?)\+?$/i.exec(label.replaceAll(',', ''))
  const scale = {'': 1, k: 1000, m: 1000000}
  const count = match ? Math.round(Number(match[1]) * scale[match[2].toLowerCase()]) : -1
  return {count: valid(count) ? count : -1, label}
}

export async function refreshProjectStars() {
  const projects = read('data/sections.json')
    .filter(s => s.enabled !== false && (s.type || s.id) === 'projects' && /^[a-z][a-z0-9-]*$/.test(s.id))
    .flatMap(s => read('data/' + s.id + '.json'))
  const repos = new Set(projects
    .filter(p => !p.draft && projectType(p) === 'repository' && p.stars !== false)
    .map(p => repository(p.url)).filter(Boolean))
  const headers = {Accept:'application/vnd.github+json'}
  if (process.env.GH_TOKEN) headers.Authorization = 'Bearer ' + process.env.GH_TOKEN
  for (const repo of repos) {
    try {
      const response = await fetch('https://api.github.com/repos/' + repo, {
        headers, redirect:'error', signal:AbortSignal.timeout(5000)
      })
      if (!response.ok) throw new Error('GitHub unavailable')
      const data = await response.json()
      if (!data.private && valid(data.stargazers_count)) counts.set(repo, data.stargazers_count)
    } catch {
      console.warn('Could not refresh stars for ' + repo + '. Using the cache or project data.')
    }
  }
  const active = [...counts].filter(([repo]) => repos.has(repo))
  try {
    fs.mkdirSync(new URL('.cache/', root), {recursive:true})
    fs.writeFileSync(new URL(cache, root), JSON.stringify(Object.fromEntries(active), null, 2) + '\n')
  } catch {
    console.warn('Cannot save GitHub star counts. Continuing with in-memory values.')
  }
}

if (import.meta.main) await refreshProjectStars()
