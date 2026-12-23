import fs from 'node:fs'

// Check decoded strings, including JSON escapes. Keep Unicode names and scientific symbols.
const cjk = /[\u3000-\u3002\u3008-\u3011\u3014-\u301f\u3030\u303d\u30fb\ufe10-\ufe19\ufe30-\ufe52\ufe54-\ufe6b]/gu
const fullwidth = /[\uff01-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]/gu
const typography = /[\u00b7\u2010-\u2015\u2018-\u201f\u2022\u2025\u2026]/gu

export function checkPunctuation(files) {
  const issues = []
  function scan(value, field) {
    if (typeof value === 'string') {
      const marks = new Set([cjk, fullwidth, typography].flatMap(re => value.match(re) || []))
      if (marks.size) {
        const codes = [...marks].map(ch => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'))
        issues.push(field + ' ' + codes.join(', '))
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => scan(item, field + '[' + i + ']'))
    } else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) scan(item, field + '.' + key)
    }
  }
  for (const [file, value] of Object.entries(files)) scan(value, 'data/' + file + '.json')
  if (issues.length) throw new Error('Use ASCII punctuation in the following fields and retry.\n' + issues.join('\n'))
}

if (import.meta.main) {
  const dir = new URL('../../../../data/', import.meta.url)
  const files = fs.readdirSync(dir).filter(name => name.endsWith('.json'))
  checkPunctuation(Object.fromEntries(files.map(name =>
    [name.slice(0, -5), JSON.parse(fs.readFileSync(new URL(name, dir), 'utf8'))]
  )))
  console.log('Checked punctuation in ' + files.length + ' data files.')
}
