// Run after node build.mjs. Only report failures, never fail a build over a remote site.
import fs from 'node:fs'
import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import {BlockList, isIP} from 'node:net'

const html = fs.readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
const links = new Set()
for (const [, href] of html.matchAll(/\s(?:href|src)="(https?:\/\/[^"]+)"/gi)) {
  const url = new URL(href.replaceAll('&#39;', "'").replaceAll('&amp;', '&'))
  url.hash = ''
  links.add(url.href)
}

// Validate every destination, including redirects. Only connect to approved DNS results.
const blocked = new BlockList()
for (const range of ['0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16',
  '172.16.0.0/12','192.0.0.0/24','192.0.2.0/24','192.168.0.0/16','198.18.0.0/15',
  '198.51.100.0/24','203.0.113.0/24','224.0.0.0/3','2001::/23','2001:db8::/32','2002::/16','3fff::/20']) {
  const [ip, bits] = range.split('/')
  blocked.addSubnet(ip, Number(bits), isIP(ip) === 4 ? 'ipv4' : 'ipv6')
}
function publicAddress(ip) {
  if (isIP(ip) === 4) return !blocked.check(ip, 'ipv4')
  return /^[23][\da-f]{3}:/i.test(ip) && !blocked.check(ip, 'ipv6')
}
function lookup(host, options, done) {
  dns.lookup(host, {...options, all:true}, (error, addresses) => {
    if (error) return done(error)
    const safe = addresses.filter(a => publicAddress(a.address))
    if (!safe.length) return done(new Error('No public address'))
    if (options.all) return done(null, safe)
    done(null, safe[0].address, safe[0].family)
  })
}

async function status(url, method = 'HEAD') {
  const signal = AbortSignal.timeout(16000)
  for (let hops = 0; hops <= 5; hops++) {
    const host = url.hostname.replace(/^\[|\]$/g, '')
    if (!['http:', 'https:'].includes(url.protocol) || url.port || url.username || url.password ||
        (isIP(host) && !publicAddress(host))) return 'skipped'
    const client = url.protocol === 'https:' ? https : http
    const reply = await new Promise((resolve, reject) => {
      const headers = {'User-Agent':'HomepageLinkCheck/1.0'}
      const req = client.request(url, {method, headers, lookup, signal, agent:false}, resolve)
      req.on('error', reject)
      req.end()
    })
    reply.destroy() // GET fallback needs only the headers, even for large PDFs.
    const code = reply.statusCode
    if (![301,302,303,307,308].includes(code) || !reply.headers.location) return code
    url = new URL(reply.headers.location, url)
  }
  return 'too many redirects'
}

const pending = [...links]
let missing = 0, uncertain = 0
async function worker() {
  while (pending.length) {
    const url = new URL(pending.shift())
    let code
    try {
      code = await status(url)
      if ([400,401,403,404,405,406,410,501].includes(code)) code = await status(url, 'GET')
    } catch { code = 'network error or timeout' }
    if (code >= 200 && code < 300) continue
    const target = url.origin + url.pathname
    if (code === 404 || code === 410) {
      missing++
      console.warn('::warning::HTTP ' + code + ' for ' + target.replaceAll('%', '%25'))
    } else {
      uncertain++
      console.log('Unverified (' + code + ') ' + target)
    }
  }
}
await Promise.all(Array.from({length:4}, worker))
const summary = `Checked ${links.size} links. ${missing} returned 404/410. ${uncertain} could not be verified.`
console.log(summary)
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n')
