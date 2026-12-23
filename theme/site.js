// Optional enhancements for the static page. No data requests are needed.
(() => {
  'use strict'
  const root = document.documentElement
  const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector))
  root.classList.remove('no-js')
  root.classList.add('js')

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)')

  const theme = document.getElementById('theme')
  if (theme) {
    // template.html applies the same choice before the first paint.
    const key = 'homepage.theme:' + location.pathname.replace(/index\.html$/, '')
    const system = matchMedia('(prefers-color-scheme: dark)')
    function applyTheme(mode) {
      const dark = mode === 'dark'
      root.classList.toggle('dark', dark)
      root.classList.toggle('light', !dark)
      theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode'
      theme.setAttribute('aria-label', theme.title)
    }
    // Storage may be disabled when opening the page from disk.
    let saved
    try { saved = localStorage.getItem(key) } catch {}
    applyTheme(saved || (system.matches ? 'dark' : 'light'))
    system.addEventListener?.('change', event => { if (!saved) applyTheme(event.matches ? 'dark' : 'light') })
    theme.addEventListener('click', () => {
      const mode = root.classList.contains('dark') ? 'light' : 'dark'
      function commit() {
        applyTheme(mode)
        saved = mode
        try { localStorage.setItem(key, mode) } catch {}
      }
      if (!document.startViewTransition || reduceMotion.matches) return commit()
      // Reveal the new theme as a circle that grows from the switch.
      const box = theme.getBoundingClientRect()
      const x = box.left + box.width / 2
      const y = box.top + box.height / 2
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
      document.startViewTransition(commit).ready.then(() => root.animate(
        {clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]},
        {duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)'}
      )).catch(() => {})
    })
  }

  const nav = document.getElementById('site-nav')
  const menu = document.getElementById('menu')
  const links = document.getElementById('navigation')
  if (nav && menu && links) {
    function closeMenu() {
      nav.classList.remove('open')
      // Keep fading links out of the tab order until they reopen or the desktop nav returns.
      links.inert = menu.getClientRects().length > 0
      menu.setAttribute('aria-expanded', 'false')
    }
    let openedAt = 0
    menu.addEventListener('click', event => {
      if (nav.classList.contains('open')) return closeMenu()
      nav.classList.add('open')
      links.inert = false
      openedAt = scrollY
      menu.setAttribute('aria-expanded', 'true')
      links.scrollTop = 0
      if (event.detail === 0) {
        all('a[href]', links).find(link => link.getClientRects().length)?.focus({preventScroll: true})
      }
    })
    document.addEventListener('click', event => {
      if (!nav.contains(event.target) || event.target.closest('a')) closeMenu()
    })
    document.addEventListener('focusin', event => {
      if (!nav.contains(event.target)) closeMenu()
    })
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        closeMenu()
        menu.focus()
      }
    })
    window.addEventListener('resize', closeMenu)
    // Scrolling the page closes the open menu. Scrolling inside the menu does not reach here.
    window.addEventListener('scroll', () => {
      if (nav.classList.contains('open') && Math.abs(scrollY - openedAt) > 24) closeMenu()
    }, {passive: true})
  }

  const jumps = all('a[data-jump][href^="#"]').map(link => {
    link.removeAttribute('aria-current')
    const section = document.getElementById(link.hash.slice(1))
    return {link, section}
  }).filter(({link, section}) => section && !link.closest('[hidden]'))

  function setCurrent() {
    const visible = jumps.filter(({section}) => section.getClientRects().length)
    const inset = parseFloat(getComputedStyle(root).scrollPaddingTop) || nav?.offsetHeight || 0
    let current = visible[0]
    for (const entry of visible) {
      if (entry.section.getBoundingClientRect().top <= inset + 20) current = entry
    }
    if (scrollY > 0 && Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 2) {
      // Several destinations can share one scroll position at the end of the page.
      const requested = visible.find(({link}) => link.hash === location.hash)
      current = requested && requested.section.getBoundingClientRect().top >= inset - 2
        ? requested : visible[visible.length - 1]
    }
    for (const entry of jumps) {
      if (entry === current) entry.link.setAttribute('aria-current', 'location')
      else entry.link.removeAttribute('aria-current')
    }
    placeIndicator(current?.link)
  }

  // One marker slides between the desktop navigation links.
  const masthead = document.querySelector('.masthead')
  const indicator = masthead && links && document.createElement('span')
  if (indicator) {
    indicator.className = 'nav-indicator instant'
    indicator.setAttribute('aria-hidden', 'true')
    masthead.append(indicator)
    masthead.classList.add('has-indicator')
  }
  function placeIndicator(link) {
    if (!indicator) return
    const box = link && link.getClientRects().length && link.getBoundingClientRect()
    if (!box || !box.width || innerWidth <= 840) return indicator.classList.remove('on')
    indicator.style.setProperty('--x', box.left - masthead.getBoundingClientRect().left + 'px')
    indicator.style.setProperty('--w', box.width)
    indicator.classList.add('on')
    if (indicator.classList.contains('instant')) {
      requestAnimationFrame(() => requestAnimationFrame(() => indicator.classList.remove('instant')))
    }
  }
  for (const link of all('a[href="#top"], a[href="#about-me"]')) {
    if (link.hash === '#about-me' && !document.querySelector('.page > #about-me:first-child')) continue
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      try { history.replaceState(history.state, '', location.href.split('#')[0]) } catch {}
      window.scrollTo({top: 0})
    })
  }
  // After a navigation jump settles, briefly highlight the heading it reached.
  function flash(section) {
    if (reduceMotion.matches) return
    const head = section.querySelector('.section-head') || section.querySelector('h2')
    if (!head || !head.getClientRects().length) return
    const t0 = performance.now()
    let last = scrollY
    let moved = false
    let still = 0
    const watch = () => {
      const elapsed = performance.now() - t0
      if (Math.abs(scrollY - last) > 0.5) { moved = true; still = 0 } else still++
      last = scrollY
      if ((moved && still >= 6) || (!moved && elapsed > 400) || elapsed > 2500) {
        head.classList.remove('arrived')
        void head.offsetWidth
        head.classList.add('arrived')
        setTimeout(() => head.classList.remove('arrived'), 1500)
      } else requestAnimationFrame(watch)
    }
    requestAnimationFrame(watch)
  }
  for (const {link, section} of jumps) {
    link.addEventListener('click', event => {
      if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) flash(section)
    })
  }
  window.addEventListener('resize', setCurrent)
  window.addEventListener('hashchange', setCurrent)
  window.addEventListener('scroll', setCurrent, {passive: true})
  window.addEventListener('load', setCurrent)

  // The native archive also works without JS. Refresh the cutoff between builds.
  const currentMonth = new Date().toISOString().slice(0, 7)
  for (const section of all('.updates')) {
    const recent = section.querySelector('ul')
    const archive = section.querySelector('details')
    const items = all('li', section)
    const count = Math.max(Number(section.dataset.minItems), items.filter(item => item.dataset.until > currentMonth).length)
    if (recent.children.length !== Math.min(count, items.length)) {
      const earlier = items.slice(count)
      recent.replaceChildren(...items.slice(0, count))
      archive.querySelector('ul').replaceChildren(...earlier)
      archive.hidden = !earlier.length
    }
    archive.addEventListener('toggle', setCurrent)
    // Animate the archive open and closed. Without JS or with reduced motion it toggles at once.
    const summary = archive.querySelector('summary')
    const older = archive.querySelector('ul')
    summary?.addEventListener('click', event => {
      if (reduceMotion.matches || !older?.animate) return
      event.preventDefault()
      if (archive.classList.contains('closing')) return
      if (archive.open) {
        archive.classList.add('closing')
        older.style.overflow = 'hidden'
        older.animate([{height: older.offsetHeight + 'px', opacity: 1}, {height: '0px', opacity: 0}],
          {duration: 300, easing: 'cubic-bezier(.4, 0, .2, 1)'}).finished.then(() => {
          archive.open = false
          archive.classList.remove('closing')
          older.style.overflow = ''
        })
      } else {
        archive.open = true
        older.style.overflow = 'hidden'
        older.animate([{height: '0px'}, {height: older.offsetHeight + 'px'}],
          {duration: 380, easing: 'cubic-bezier(.22, .8, .24, 1)'}).finished.then(() => { older.style.overflow = '' })
        Array.from(older.children).forEach((item, i) => item.animate(
          [{opacity: 0, transform: 'translateY(-6px)'}, {opacity: 1, transform: 'none'}],
          {duration: 320, delay: Math.min(i, 12) * 35, easing: 'ease-out', fill: 'backwards'}))
      }
    })
  }

  // Measure the actual glyphs, including equal-contribution marks and bold names.
  function fitByline(row) {
    const authors = all(':scope > span:not([hidden])', row)
    if (!authors.length) return () => {}
    const full = authors.map(author => author.textContent.trim()).join(', ')
    const self = authors.find(author => author.querySelector('b, strong'))
    const last = authors[authors.length - 1]
    const tail = document.createElement('span')
    tail.className = 'last-author'
    tail.append('et al., ', last.cloneNode(true))
    function show(names) {
      const fragment = document.createDocumentFragment()
      names.forEach((name, i) => {
        if (i) fragment.append(', ')
        fragment.append(name)
      })
      row.replaceChildren(fragment)
    }
    let previous
    return function measure(force = false) {
      const style = getComputedStyle(row)
      const key = [row.getBoundingClientRect().width, style.fontSize, style.lineHeight].join(':')
      if (!force && previous === key) return
      previous = key
      if (!row.clientWidth) return
      const limit = 2 * (parseFloat(style.lineHeight) || 1.5 * parseFloat(style.fontSize)) + 1
      const fits = () => row.getBoundingClientRect().height <= limit && row.scrollWidth <= row.clientWidth + 1
      show(authors)
      if (fits()) {
        row.removeAttribute('title')
        row.removeAttribute('aria-label')
        return
      }
      row.title = full
      row.setAttribute('aria-label', full)
      // Keep the longest prefix that still leaves room for the owner and last author.
      function tryPrefix(length) {
        const visible = authors.slice(0, length)
        if (self && self !== last && !visible.includes(self)) visible.push(self)
        if (visible.length >= authors.length - 1) return false
        show([...visible, tail])
        return fits()
      }
      let low = 1, high = authors.length - 2, best = 0
      while (low <= high) {
        const mid = Math.floor((low + high) / 2)
        if (tryPrefix(mid)) {
          best = mid
          low = mid + 1
        } else high = mid - 1
      }
      if (best) return tryPrefix(best)

      // A very long name can exceed a whole line. Keep the complete text available.
      const minimum = authors.length > 2 ? [self && self !== last ? self : authors[0], tail] : authors
      const lines = minimum.map((author, i) => {
        const line = document.createElement('span')
        line.style.cssText = 'display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'
        line.append(author)
        if (i === 0 && minimum.length > 1) line.append(', ')
        return line
      })
      row.replaceChildren(...lines)
    }
  }
  const rows = all('.authors')
  const fitters = rows.map(fitByline)
  const measureAll = (force = false) => fitters.forEach(measure => measure(force))
  measureAll()
  if (document.fonts) document.fonts.ready.then(() => measureAll(true))
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => measureAll())
    rows.forEach(row => observer.observe(row))
  }
  window.addEventListener('resize', () => measureAll())

  // Decorative effects below. Each one checks for its element and the visitor's settings.

  // Header border, reading progress and grid alignment follow the scroll position.
  const progress = document.querySelector('.progress')
  const backdrop = document.querySelector('.backdrop')
  let scrollFrame = 0
  function onScroll() {
    if (scrollFrame) return
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0
      const max = root.scrollHeight - innerHeight
      progress?.style.setProperty('--progress', max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0)
      masthead?.classList.toggle('scrolled', scrollY > 4)
      backdrop?.style.setProperty('--sy', -(scrollY % 22) + 'px')
    })
  }
  window.addEventListener('scroll', onScroll, {passive: true})
  window.addEventListener('resize', onScroll)
  onScroll()

  // Content below the first screen rises in once. Anything already visible stays put.
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    const revealer = new IntersectionObserver(entries => {
      let order = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.style.setProperty('--delay', Math.min(order++, 4) * 70 + 'ms')
        entry.target.classList.add('in')
        revealer.unobserve(entry.target)
      }
    }, {rootMargin: '0px 0px -6% 0px'})
    const items = '.page > .block > :is(h2, .section-head), .pub-year > .year, .paper-box, .project, .appointment, .honors p'
    for (const item of all(items)) {
      if (item.getBoundingClientRect().top < innerHeight) continue
      item.classList.add('reveal')
      revealer.observe(item)
    }
  }

  // Mouse effects: grid highlight and row glow.
  if (finePointer.matches) {
    let pointer = null
    let pointerFrame = 0
    function trackPointer() {
      pointerFrame = 0
      const {clientX: x, clientY: y, target} = pointer
      if (backdrop) {
        backdrop.style.setProperty('--mx', x + 'px')
        backdrop.style.setProperty('--my', y + 'px')
        backdrop.classList.add('lit')
      }
      const row = target instanceof Element && target.closest('.paper-box, .project, .appointment')
      if (row) {
        const box = row.getBoundingClientRect()
        row.style.setProperty('--mx', x - box.left + 'px')
        row.style.setProperty('--my', y - box.top + 'px')
      }
    }
    document.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return
      pointer = event
      if (!pointerFrame) pointerFrame = requestAnimationFrame(trackPointer)
    }, {passive: true})
    root.addEventListener('mouseleave', () => backdrop?.classList.remove('lit'))
  }

  // Motion package: a growing News timeline, counting stars and a slower background.
  // All of it is skipped with reduced motion.
  const calm = reduceMotion.matches

  // The News timeline grows when it comes into view.
  for (const section of all('.updates')) {
    all(':scope > ul > li', section).forEach((item, i) => item.style.setProperty('--i', i))
    if (calm || !('IntersectionObserver' in window)) continue
    section.classList.add('pending')
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      section.classList.add('play')
      watch.disconnect()
    })
    watch.observe(section)
  }

  // Star counts tick up from zero when they scroll into view.
  function countUp(el) {
    const node = Array.from(el.childNodes).reverse().find(n => n.nodeType === 3 && n.textContent.trim())
    const match = node && /^(\d+(?:\.\d+)?)(.*)$/.exec(node.textContent.trim())
    if (!match) return
    const end = parseFloat(match[1])
    const decimals = (match[1].split('.')[1] || '').length
    el.style.minWidth = el.offsetWidth + 'px'
    const t0 = performance.now()
    const step = now => {
      const p = Math.min(1, (now - t0) / 1100)
      node.textContent = (end * (1 - Math.pow(1 - p, 3))).toFixed(decimals) + match[2]
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  if (!calm && 'IntersectionObserver' in window) {
    const counters = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        counters.unobserve(entry.target)
        countUp(entry.target)
      }
    }, {threshold: 0.6})
    for (const stars of all('.stars')) counters.observe(stars)
  }

  // The top glow scrolls slower than the page for a little depth.
  const aurora = document.querySelector('.aurora')
  if (!calm && aurora) {
    let drift = 0
    window.addEventListener('scroll', () => {
      if (drift) return
      drift = requestAnimationFrame(() => {
        drift = 0
        if (scrollY < 1400) aurora.style.transform = `translate3d(0, ${(scrollY * 0.35).toFixed(1)}px, 0)`
      })
    }, {passive: true})
  }

  if (document.fonts) document.fonts.ready.then(setCurrent)
  setCurrent()
})()
