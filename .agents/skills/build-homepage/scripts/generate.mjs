// A fresh dataset is built and validated separately before the clone is changed.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { checkPunctuation } from '../../../scripts/check-punctuation.mjs'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const sections = [
  {id:'about', title:'About Me', nav:'About', anchor:'about-me'},
  {id:'news', title:'News', nav:true, minItems:5, recentMonths:3},
  {id:'publications', title:'Publications', nav:true, badgeStyle:'soft', mobileOrder:['authors','resources','teaser']},
  {id:'projects', title:'Projects', nav:true},
  {id:'experience', title:'Experience', nav:true},
  {id:'awards', type:'list', title:'Honors & Awards', nav:false},
  {id:'service', type:'list', title:'Academic Service', nav:false},
  {id:'teaching', type:'list', title:'Teaching', nav:false}
]
function check(ok, msg) {
  if (!ok) throw new Error(msg)
}
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const here = name => path.join(root, name)
const exists = name => fs.lstatSync(here(name), {throwIfNoEntry:false})
const [mode, catalogPath, ...extra] = process.argv.slice(2)
check(mode === '--new' && !extra.length && !process.stdin.isTTY,
  'Usage: node generate.mjs --new [arxiv-catalog.json] < public-input.json')
const input = read(0)
check(typeof input?.profile?.name === 'string' && input.profile.name.trim(), 'Provide a public display name.')
const allowed = new Set(['profile', ...sections.map(s => s.id)])
for (const key of Object.keys(input)) check(allowed.has(key), 'Unknown section: ' + key)
const files = {profile:input.profile, sections}
for (const {id} of sections) {
  files[id] = input[id] ?? []
  check(Array.isArray(files[id]), id + ' must be an array')
}
// A catalog contains candidates. Only explicitly selected IDs enter the site.
const catalog = catalogPath ? read(catalogPath) : {}
files.publications = files.publications.map(p => {
  if (typeof p !== 'string') return p
  check(Object.hasOwn(catalog, p), 'Missing verified arXiv record for ' + p)
  return catalog[p]
})
checkPunctuation(files)

for (const name of ['.cache', 'data', 'dist']) {
  const stat = exists(name)
  check(!stat || stat.isDirectory(), 'Expected a regular directory: ' + name)
}
check(!exists('dist') || exists('dist/.homepage-build')?.isFile(), 'Refusing to move a non-generated dist/.')
fs.mkdirSync(here('.cache'), {recursive:true})
const stage = fs.mkdtempSync(here('.cache/homepage-'))
const staged = name => path.join(stage, name)
const backup = path.join(stage, 'previous')
const moved = [], installed = []
try {
  fs.mkdirSync(staged('data'))
  for (const [key, value] of Object.entries(files)) {
    fs.writeFileSync(staged('data/' + key + '.json'), JSON.stringify(value, null, 2) + '\n')
  }
  // Use the real builder in isolation, without reading the clone's data or previous output.
  for (const name of ['build.mjs','template.html','LICENSE','THIRD_PARTY.md','theme','scripts','icons','vendor','assets']) {
    if (exists(name)) fs.cpSync(here(name), staged(name), {recursive:true, verbatimSymlinks:true})
  }
  const result = spawnSync(process.execPath, ['build.mjs'], {cwd:stage, stdio:'inherit'})
  if (result.error) throw result.error
  check(result.status === 0, 'Build failed. The active site has not changed.')
  fs.mkdirSync(backup)
  for (const name of ['data', 'dist']) {
    if (exists(name)) {
      fs.renameSync(here(name), path.join(backup, name))
      moved.push(name)
    }
    fs.renameSync(staged(name), here(name))
    installed.push(name)
  }
} catch (err) {
  for (const name of installed.reverse()) fs.renameSync(here(name), staged(name))
  for (const name of moved.reverse()) fs.renameSync(path.join(backup, name), here(name))
  throw err
} finally {
  // Clean only our staging files. A previous directory is always retained for recovery.
  for (const name of fs.readdirSync(stage)) {
    if (name !== 'previous') fs.rmSync(staged(name), {recursive:true, force:true})
  }
  if (fs.existsSync(backup) && !fs.readdirSync(backup).length) fs.rmdirSync(backup)
  if (!fs.readdirSync(stage).length) fs.rmdirSync(stage)
}
if (moved.length) console.log('Previous directories saved under ' + path.relative(root, backup))
console.log('Preview ' + here('dist/index.html'))
