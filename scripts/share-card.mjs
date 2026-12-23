// Use the system browser locally and on GitHub's Ubuntu runner. This is a build step only.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import Mustache from '../vendor/mustache.mjs'

function localPortrait(photo) {
  if (!photo) return ''
  const types = {'.png':'png', '.jpg':'jpeg', '.jpeg':'jpeg', '.webp':'webp', '.avif':'avif', '.gif':'gif', '.svg':'svg+xml'}
  const type = types[path.extname(photo).toLowerCase()]
  if (!photo.startsWith('assets/') || !type) {
    console.warn('Use a local photo in assets/ for the share card. Using initials instead.')
    return ''
  }
  return 'data:image/' + type + ';base64,' + fs.readFileSync(photo).toString('base64')
}

function browsers() {
  if (process.env.CHROME_PATH) return [process.env.CHROME_PATH]
  if (process.platform === 'darwin') return [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
  ]
  if (process.platform === 'win32') {
    return [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]
      .filter(Boolean).flatMap(dir => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe']
        .map(file => path.join(dir, file)))
  }
  return ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
}

export function renderCard(profile) {
  const template = fs.readFileSync('theme/share-card.html', 'utf8')
  const html = Mustache.render(template, {...profile, portrait:localPortrait(profile.photo)})
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'homepage-card-'))
  try {
    const page = path.join(tmp, 'card.html')
    const png = path.join(tmp, 'card.png')
    fs.writeFileSync(page, html)
    let problem = 'Chrome or Chromium not found.'
    for (const browser of browsers()) {
      const result = spawnSync(browser, [
        '--headless', '--hide-scrollbars', '--disable-background-networking', '--no-first-run',
        '--user-data-dir=' + path.join(tmp, 'browser'), '--force-device-scale-factor=1',
        '--window-size=1200,630', '--screenshot=' + png, pathToFileURL(page).href
      ], {timeout:30000, encoding:'utf8', windowsHide:true})
      if (result.error?.code === 'ENOENT') continue
      if (result.error || result.status !== 0 || !fs.existsSync(png)) {
        const reason = result.error?.message || result.stderr?.trim().slice(-600) || result.signal || 'exit ' + result.status
        problem = 'Cannot render share card with ' + browser + ' (' + reason + ').'
        continue
      }
      const image = fs.readFileSync(png)
      if (image.toString('ascii', 1, 4) !== 'PNG' || image.readUInt32BE(16) !== 1200 || image.readUInt32BE(20) !== 630) {
        throw new Error('Expected a 1200 × 630 PNG share card.')
      }
      return image
    }
    const message = problem + ' Set CHROME_PATH to the browser executable.'
    if (process.env.GITHUB_ACTIONS === 'true') throw new Error(message)
    console.warn(message + ' Skipping the local share-card preview.')
    return null
  } finally {
    fs.rmSync(tmp, {recursive:true, force:true, maxRetries:3})
  }
}
