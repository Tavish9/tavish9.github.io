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
      menu.setAttribute('aria-expanded', 'false')
    }
    menu.addEventListener('click', event => {
      if (nav.classList.contains('open')) return closeMenu()
      nav.classList.add('open')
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

  // Mouse effects: grid highlight, row glow and a tilting portrait.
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

    const avatar = document.querySelector('.author__avatar')
    if (avatar && !reduceMotion.matches) {
      avatar.addEventListener('pointermove', event => {
        const box = avatar.getBoundingClientRect()
        avatar.style.setProperty('--px', ((event.clientX - box.left) / box.width * 2 - 1).toFixed(3))
        avatar.style.setProperty('--py', ((event.clientY - box.top) / box.height * 2 - 1).toFixed(3))
        avatar.classList.add('tilt')
      })
      avatar.addEventListener('pointerleave', () => avatar.classList.remove('tilt'))
    }
  }

  if (document.fonts) document.fonts.ready.then(setCurrent)
  setCurrent()
})()
