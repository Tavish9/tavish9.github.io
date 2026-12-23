// Desk pets: Claude and Codex wander along the bottom of the window and play together.
// Codex uses the official Codex pet spritesheet (resized). Claude is Clawd, the Claude Code
// mascot, drawn from its official 16 x 10 cell shape. See THIRD_PARTY.md.
// The pets stay off on narrow or touch screens and when the visitor prefers reduced motion.
(() => {
  'use strict'
  if (window.homepagePets) return
  const here = document.currentScript ? new URL('.', document.currentScript.src).href : new URL('pets/', location.href).href
  const off = matchMedia('(max-width: 840px), (hover: none)')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let started = false
  window.homepagePets = {}
  function start() {
    if (started || off.matches || reduce.matches) return
    started = true
    run()
  }
  start()
  off.addEventListener?.('change', start)
  reduce.addEventListener?.('change', start)

  function run() {
    const scoreKey = 'homepage.pets.score'
    let score = {claude: 0, codex: 0}
    try { score = {...score, ...JSON.parse(localStorage.getItem(scoreKey) || '{}')} } catch {}
    const saveScore = () => { try { localStorage.setItem(scoreKey, JSON.stringify(score)) } catch {} }
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const rand = (a, b) => a + Math.random() * (b - a)
    const pick = list => list[Math.floor(Math.random() * list.length)]
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
    // The header switch hides the pets and remembers the choice. Hidden pets do not load the sprite.
    const toggle = document.getElementById('pets-toggle')
    const hiddenKey = 'homepage.pets.hidden'
    let userHidden = false
    try { userHidden = localStorage.getItem(hiddenKey) === '1' } catch {}
    const paused = () => layer.hidden || off.matches || reduce.matches || document.hidden

    const LINES = {
      claude: {
        idle: ["You're absolutely right!", 'Hmm, interesting.', 'Happy to help!', 'Let me think step by step...'],
        work: ['Let me think step by step...', 'Reading the codebase...', 'Writing tests first.'],
        wait: ['Thinking...', 'Pondering...'],
        poke: ['Hi there!', 'Happy to help!', ':)'],
        win: ['Thoughtfully defeated.', 'As I was saying...'],
        lose: ['I apologize for the confusion.', 'You are absolutely right.'],
        thrown: ['Wheee!', 'Whoa!']
      },
      codex: {
        idle: ['Working...', 'Ask Codex to do anything', 'LGTM', '>_'],
        work: ['Running tests...', 'Applying patch...', 'npm install...'],
        wait: ['Waiting...', 'Still running...'],
        poke: ['Hello!', 'Ready.', '>_'],
        win: ['All tests passed.', 'Merged.'],
        lose: ['Build failed.', 'Exit code 1.'],
        thrown: ['Aaaa!', 'Segfault!']
      },
      argue: [
        ['Your code has a bug!', 'No, your prompt has a bug!'],
        ['Let me think first.', 'Already shipped.'],
        ['Tabs!', 'Spaces!'],
        ['I write better tests.', 'Tests? It compiles.'],
        ["That's not what I meant.", "That's what you wrote."]
      ]
    }

    // Codex: 8 columns x 9 rows. Rows follow the Codex CLI pet animations.
    const COLUMNS = 8
    const ROWS = 9
    let cellW = 144
    let cellH = 156
    const CODEX_ANIMS = {
      idle: {row: 0, durs: [1680, 660, 660, 840, 840, 1920], loop: true},
      right: {row: 1, n: 8, ms: 120, loop: true},
      left: {row: 2, n: 8, ms: 120, loop: true},
      wave: {row: 3, n: 4, ms: 140, last: 280},
      jump: {row: 4, n: 5, ms: 140, last: 280},
      sad: {row: 5, n: 8, ms: 140, last: 240, loop: true},
      angry: {row: 5, frames: [1, 2, 5, 6], ms: 150, loop: true},
      wait: {row: 6, n: 6, ms: 150, last: 260, loop: true},
      work: {row: 7, n: 6, ms: 120, last: 220, loop: true},
      cheer: {row: 8, n: 6, ms: 150, last: 280},
      sleep: {row: 0, frames: [1], durs: [1000], loop: true},
      dangle: {row: 4, frames: [2], durs: [1000], loop: true}
    }
    // Clawd: 16 x 10 cells. Two empty rows above the body leave room for raised arms.
    const CLAWD_HEAD = 2
    const CLAWD_ROWS = 12
    const ORANGE = '#D97757'
    const EYE = '#1f1510'
    const CLAWD_ANIMS = {
      idle: {durs: [900, 700, 900, 140], loop: true},
      right: {n: 4, ms: 140, loop: true},
      left: {n: 4, ms: 140, loop: true},
      wave: {n: 6, ms: 150},
      jump: {n: 5, ms: 130, last: 220},
      sad: {n: 4, ms: 220, loop: true},
      angry: {n: 4, ms: 140, loop: true},
      wait: {n: 4, ms: 380, loop: true},
      work: {n: 4, ms: 140, loop: true},
      cheer: {n: 6, ms: 150},
      sleep: {n: 2, ms: 900, loop: true},
      dangle: {n: 2, ms: 300, loop: true}
    }
    const count = meta => meta.durs ? meta.durs.length : meta.frames ? meta.frames.length : meta.n
    const dur = (meta, i) => meta.durs ? meta.durs[i] : (i === count(meta) - 1 && meta.last ? meta.last : meta.ms)

    function clawdPose(anim, i, face) {
      const pose = {dy: 0, legs: [0, 0, 0, 0], armL: 'side', armR: 'side', eyes: 'open', look: face, laptop: false, lift: 0}
      switch (anim) {
        case 'idle':
          pose.dy = i === 2 ? -0.5 : 0
          if (i === 3) pose.eyes = 'closed'
          break
        case 'right': case 'left':
          pose.legs = [[1, 0, 1, 0], [0, 0, 0, 0], [0, 1, 0, 1], [0, 0, 0, 0]][i]
          pose.dy = i % 2 === 0 ? -0.5 : 0
          pose.look = anim === 'right' ? 1 : -1
          break
        case 'wave':
          if (face < 0) pose.armL = i % 2 ? 'up' : 'out'
          else pose.armR = i % 2 ? 'up' : 'out'
          pose.eyes = i >= 2 ? 'happy' : 'open'
          break
        case 'jump':
          pose.lift = [0, 1.6, 2.4, 1.2, 0][i]
          pose.dy = i === 0 || i === 4 ? 0.5 : -0.5
          pose.armL = pose.armR = i === 1 || i === 2 ? 'up' : 'side'
          if (i === 1 || i === 2) pose.legs = [1, 1, 1, 1]
          break
        case 'sad':
          pose.eyes = i % 2 ? 'x' : 'closed'
          pose.armL = pose.armR = 'down'
          pose.dy = 0.5
          pose.look = 0
          break
        case 'angry':
          pose.eyes = i % 2 ? 'x' : 'open'
          pose.armL = i % 2 ? 'up' : 'side'
          pose.armR = i % 2 ? 'side' : 'up'
          pose.dy = i % 2 ? -0.5 : 0
          break
        case 'wait':
          pose.eyes = 'up'
          pose.look = i < 2 ? -1 : 1
          break
        case 'work':
          pose.laptop = true
          pose.eyes = 'down'
          pose.look = 0
          pose.armL = i % 2 ? 'out' : 'side'
          pose.armR = i % 2 ? 'side' : 'out'
          break
        case 'cheer':
          pose.eyes = 'happy'
          pose.armL = pose.armR = i % 2 ? 'up' : 'side'
          pose.lift = i % 2 ? 0.9 : 0
          if (i % 2) pose.legs = [1, 1, 1, 1]
          pose.look = 0
          break
        case 'sleep':
          pose.eyes = 'closed'
          pose.dy = i ? 0.3 : 0
          pose.look = 0
          break
        case 'dangle':
          pose.armL = pose.armR = 'up'
          pose.eyes = i ? 'open' : 'x'
          break
      }
      return pose
    }
    function armRect(left, state, dy) {
      const c = left ? 0 : 14
      if (state === 'up') return [c, -1 + dy, 2, 4]
      if (state === 'down') return [c, 6 + dy, 2, 2]
      if (state === 'out') return [c, 5 + dy, 2, 1]
      return [c, 4 + dy, 2, 2]
    }
    function eyeRects(state, col) {
      switch (state) {
        case 'up': return [[col, 2, 1, 1]]
        case 'down': return [[col, 3, 1, 1]]
        case 'closed': return [[col - 0.6, 3.1, 2.2, 0.55]]
        case 'happy': return [[col - 1, 3, 1, 1], [col, 2, 1, 1], [col + 1, 3, 1, 1]]
        case 'x': return [[col - 1, 1, 1, 1], [col + 1, 1, 1, 1], [col, 2, 1, 1], [col - 1, 3, 1, 1], [col + 1, 3, 1, 1]]
        default: return [[col, 2, 1, 2]]
      }
    }
    function roundRect(target, x, y, w, h, r) {
      if (target.roundRect) target.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2))
      else target.rect(x, y, w, h)
    }
    function drawClawd(p) {
      const ctx = p.ctx
      const pose = clawdPose(p.anim, p.frame, p.face)
      p.lift = pose.lift * p.u
      const unit = p.u * dpr
      const dy = pose.dy
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, p.canvas.width, p.canvas.height)
      const R = ([c, r, w, h]) => [c * unit, (r + CLAWD_HEAD) * unit, w * unit, h * unit]
      const shape = [[2, dy, 12, 8], armRect(true, pose.armL, dy), armRect(false, pose.armR, dy)]
      ;[3, 5, 10, 12].forEach((col, k) => {
        const top = 8 + dy
        shape.push([col, top, 1, Math.max(0.5, 10 - pose.legs[k] - top)])
      })
      const look = pose.look || 0
      const eyes = [...eyeRects(pose.eyes, 4 + look), ...eyeRects(pose.eyes, 11 + look)].map(([c, r, w, h]) => [c, r + dy, w, h])
      const body = new Path2D()
      for (const rect of shape) roundRect(body, ...R(rect), 0.3 * unit)
      const top = R([0, -1, 0, 0])[1]
      const bottom = R([0, 10, 0, 0])[1]
      const fill = ctx.createLinearGradient(0, top, 0, bottom)
      fill.addColorStop(0, '#EEA083')
      fill.addColorStop(0.55, ORANGE)
      fill.addColorStop(1, '#B9593A')
      ctx.fillStyle = fill
      ctx.fill(body)
      const [hx, hy, hw, hh] = R([2.5, dy + 0.35, 11, 1.1])
      ctx.fillStyle = 'rgba(255, 255, 255, .22)'
      ctx.beginPath()
      roundRect(ctx, hx, hy, hw, hh, hh / 2)
      ctx.fill()
      for (const rect of eyes) {
        const [x, y, w, h] = R(rect)
        ctx.fillStyle = EYE
        ctx.beginPath()
        roundRect(ctx, x, y, w, h, Math.min(w, h) * 0.38)
        ctx.fill()
        if (pose.eyes === 'open' && h > unit) {
          ctx.fillStyle = 'rgba(255, 255, 255, .85)'
          ctx.fillRect(x + w * 0.2, y + h * 0.12, w * 0.32, w * 0.32)
        }
      }
      if (pose.laptop) {
        for (const [color, rect] of [['#2a2d34', [4, 4 + dy, 8, 4]], ['#4f86d6', [5, 5 + dy, 6, 2]], ['#a7adb5', [3, 8, 10, 1]]]) {
          ctx.fillStyle = color
          ctx.beginPath()
          roundRect(ctx, ...R(rect), 0.25 * unit)
          ctx.fill()
        }
      }
    }

    const sheet = new Image()
    sheet.decoding = 'async'
    let codexBox = null
    function measureCodex() {
      cellW = sheet.naturalWidth / COLUMNS
      cellH = sheet.naturalHeight / ROWS
      codexBox = {x: cellW * 0.125, y: cellH * 0.145, w: cellW * 0.75, h: cellH * 0.82}
      try {
        const c = document.createElement('canvas')
        c.width = Math.round(cellW)
        c.height = Math.round(cellH)
        const g = c.getContext('2d', {willReadFrequently: true})
        g.drawImage(sheet, 0, 0, cellW, cellH, 0, 0, c.width, c.height)
        const d = g.getImageData(0, 0, c.width, c.height).data
        let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
          if (d[(y * c.width + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
        }
        if (x1 > x0 && y1 > y0) codexBox = {x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1}
      } catch {}
    }
    function drawCodex(p) {
      const meta = CODEX_ANIMS[p.anim]
      const col = meta.frames ? meta.frames[p.frame] : p.frame
      const ctx = p.ctx
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, p.canvas.width, p.canvas.height)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(sheet, col * cellW, meta.row * cellH, cellW, cellH, 0, 0, p.canvas.width, p.canvas.height)
      p.lift = 0
    }

    const layer = document.createElement('div')
    layer.className = 'pets'
    layer.setAttribute('aria-hidden', 'true')
    layer.hidden = userHidden
    document.body.append(layer)
    let ground = innerHeight - 10
    let mouseX = null

    function makePet(kind, name) {
      const el = document.createElement('div')
      el.className = 'pet pet--' + kind
      el.title = name
      const canvas = document.createElement('canvas')
      const shadow = document.createElement('div')
      shadow.className = 'pet-shadow'
      const bubble = document.createElement('div')
      bubble.className = 'pet-bubble'
      el.append(shadow, canvas, bubble)
      layer.append(el)
      const p = {
        kind, name, el, canvas, ctx: canvas.getContext('2d'), shadow, bubble,
        x: 0, y: ground, vx: 0, vy: 0, dir: 1, face: 0, mode: 'walk', timer: 1, target: null,
        speed: kind === 'codex' ? 88 : 70, boost: 1, anim: 'idle', frame: 0, frameT: 0, done: false, onDone: null,
        dirty: true, lift: 0, u: 4, cssW: 10, cssH: 10, anchorX: 5, footPad: 0, headTop: 0, visW: 10, visH: 10, sayTimer: 0
      }
      p.say = (text, ms = 2400) => {
        clearTimeout(p.sayTimer)
        bubble.textContent = text
        bubble.classList.add('on')
        placeBubble(p)
        const other = p === claude ? codex : claude
        if (other.bubble.classList.contains('on')) placeBubble(other)
        p.sayTimer = setTimeout(() => bubble.classList.remove('on'), ms)
      }
      p.hush = () => { clearTimeout(p.sayTimer); bubble.classList.remove('on') }
      attachPointer(p)
      return p
    }
    // Keep a bubble on screen. When the pets stand close and both talk, each bubble opens outward.
    function placeBubble(p) {
      const other = p === claude ? codex : claude
      const center = p.x - p.anchorX + p.cssW / 2
      const half = p.bubble.offsetWidth / 2
      let nudge = 0
      if (other.bubble.classList.contains('on') && Math.abs(p.x - other.x) < half + other.bubble.offsetWidth / 2 + 12) {
        nudge = (p.x <= other.x ? -1 : 1) * (half - 16)
      }
      const left = center + nudge - half
      const right = center + nudge + half
      if (left < 8) nudge += 8 - left
      else if (right > innerWidth - 8) nudge -= right - (innerWidth - 8)
      p.bubble.style.setProperty('--nudge', nudge + 'px')
    }
    const claude = makePet('claude', 'Claude')
    const codex = makePet('codex', 'Codex')
    const pets = [claude, codex]
    const anims = p => p.kind === 'codex' ? CODEX_ANIMS : CLAWD_ANIMS
    const minX = p => p.visW / 2 + 6
    const maxX = p => innerWidth - p.visW / 2 - 6

    // Both pets show the same visible area. Codex is 62px tall; Clawd keeps its 16 x 10 shape.
    function layout() {
      ground = innerHeight - 10
      const b = codexBox
      const s = 62 / b.h
      codex.cssW = cellW * s
      codex.cssH = cellH * s
      codex.canvas.width = Math.round(codex.cssW * dpr)
      codex.canvas.height = Math.round(codex.cssH * dpr)
      codex.anchorX = (b.x + b.w / 2) * s
      codex.footPad = (cellH - b.y - b.h) * s
      codex.headTop = b.y * s
      codex.visW = b.w * s
      codex.visH = b.h * s
      const u = Math.sqrt(codex.visW * codex.visH / 160)
      claude.u = u
      claude.cssW = 16 * u
      claude.cssH = CLAWD_ROWS * u
      claude.canvas.width = Math.round(claude.cssW * dpr)
      claude.canvas.height = Math.round(claude.cssH * dpr)
      claude.anchorX = 8 * u
      claude.footPad = 0
      claude.headTop = CLAWD_HEAD * u
      claude.visW = 16 * u
      claude.visH = 10 * u
      for (const p of pets) {
        p.el.style.width = p.cssW + 'px'
        p.el.style.height = p.cssH + 'px'
        p.canvas.style.width = p.cssW + 'px'
        p.canvas.style.height = p.cssH + 'px'
        p.bubble.style.bottom = p.cssH - p.headTop + 8 + 'px'
        p.shadow.style.bottom = p.footPad - 3 + 'px'
        p.shadow.style.width = p.visW * 0.8 + 'px'
        if (p.mode === 'enter' || p.entering) { p.dirty = true; continue }
        p.x = clamp(p.x || 0, minX(p), maxX(p))
        if (p.mode !== 'air' && p.mode !== 'drag') p.y = ground
        p.dirty = true
      }
    }

    function play(p, anim, onDone = null) {
      if (p.anim === anim && !p.done && anims(p)[anim].loop && !onDone) return
      p.anim = anim
      p.frame = 0
      p.frameT = 0
      p.done = false
      p.onDone = onDone
      p.dirty = true
    }
    function animate(p, ms) {
      if (p.done) return
      const meta = anims(p)[p.anim]
      p.frameT += ms
      let d = dur(meta, p.frame)
      while (p.frameT >= d) {
        p.frameT -= d
        if (p.frame < count(meta) - 1) p.frame++
        else if (meta.loop) p.frame = 0
        else { p.done = true; p.frameT = 0; break }
        p.dirty = true
        d = dur(meta, p.frame)
      }
      if (p.done && p.onDone) { const next = p.onDone; p.onDone = null; next() }
    }
    function rest(p) {
      p.entering = false
      p.arrived = false
      p.mode = 'idle'
      p.target = null
      p.boost = 1
      p.face = 0
      p.timer = rand(1.2, 3)
      play(p, 'idle')
    }

    function move(p, dt) {
      if (p.mode === 'drag') return
      if (p.mode === 'air') {
        if (!p.float) p.vy += 2600 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        // An entering pet may start off screen, so walls and ceiling apply only after it lands.
        if (!p.entering) {
          if (p.x < minX(p)) { p.x = minX(p); p.vx = Math.abs(p.vx) * 0.45 }
          if (p.x > maxX(p)) { p.x = maxX(p); p.vx = -Math.abs(p.vx) * 0.45 }
          if (p.y < p.visH + 70) { p.y = p.visH + 70; p.vy = Math.abs(p.vy) * 0.3 }
        }
        if (p.y >= ground) {
          // The first touch ends the entrance, so any bounce stays inside the walls.
          if (p.entering) { p.entering = false; p.arrived = true }
          p.impact = Math.max(p.impact || 0, p.vy)
          p.y = ground
          if (p.vy > 520) { p.vy = -p.vy * 0.32; p.vx *= 0.6 } else land(p)
        }
        return
      }
      if (p.target === null) return
      const dx = p.target - p.x
      if (Math.abs(dx) <= 2) {
        p.x = p.target
        p.target = null
        p.boost = 1
        if (p.mode === 'walk') { p.mode = 'idle'; p.timer = rand(1.5, 3.5) }
        play(p, 'idle')
        return
      }
      p.dir = Math.sign(dx)
      p.x += p.dir * Math.min(Math.abs(dx), p.speed * p.boost * dt)
      play(p, p.dir > 0 ? 'right' : 'left')
    }
    function land(p) {
      const hard = (p.impact || 0) > 1300
      p.vx = p.vy = 0
      p.impact = 0
      if (p.arrived) {
        p.arrived = false
        rest(p)
        if (Math.random() < 0.5) p.say(pick(LINES[p.kind].poke), 1300)
        return
      }
      if (!hard) return rest(p)
      p.mode = 'react'
      play(p, 'sad')
      p.say(pick(['Ouch!', 'Oof.']), 1400)
      setTimeout(() => { if (p.mode === 'react') rest(p) }, 1500)
    }

    // Each pet picks its next activity at random when the current one ends.
    function brain(p, dt) {
      if (!['idle', 'walk', 'sit', 'sleep'].includes(p.mode)) return
      if (p.mode === 'walk' && p.target !== null) return
      p.timer -= dt
      if (p.timer > 0) return
      const r = Math.random()
      if (r < 0.36) { p.mode = 'walk'; p.target = rand(minX(p), maxX(p)) }
      else if (r < 0.46 && mouseX !== null) { p.mode = 'walk'; p.target = clamp(mouseX + rand(-80, 80), minX(p), maxX(p)) }
      else if (r < 0.6) { p.mode = 'sit'; play(p, 'work'); p.timer = rand(5, 9); if (Math.random() < 0.6) p.say(pick(LINES[p.kind].work), 2600) }
      else if (r < 0.7) { p.mode = 'sit'; play(p, 'wait'); p.timer = rand(3, 5); p.say(pick(LINES[p.kind].wait), 2000) }
      else if (r < 0.77) { p.mode = 'sleep'; play(p, 'sleep'); p.timer = rand(6, 10); p.say('z z z', 3000) }
      else { p.mode = 'idle'; p.face = 0; play(p, 'idle'); p.timer = rand(2, 4); if (Math.random() < 0.35) p.say(pick(LINES[p.kind].idle)) }
    }

    const SVG = {
      heart: '<svg viewBox="0 0 24 22" width="18" height="16"><path d="M12 21S2 14.5 2 7.8A5.3 5.3 0 0 1 12 5a5.3 5.3 0 0 1 10 2.8C22 14.5 12 21 12 21z" fill="#ef4565"/></svg>',
      crown: '<svg viewBox="0 0 24 16" width="24" height="16"><path d="M2 14h20l-2-10-5 4-3-7-3 7-5-4z" fill="#f5b301" stroke="#8f6200" stroke-width="1.4" stroke-linejoin="round"/></svg>',
      spark: '<svg viewBox="0 0 12 12" width="12" height="12"><path d="M6 0l1.5 4.5L12 6 7.5 7.5 6 12 4.5 7.5 0 6l4.5-1.5z" fill="#ffd43b"/></svg>',
      gpu: '<svg viewBox="0 0 40 24" width="40" height="24"><rect x="1" y="2" width="38" height="17" rx="3" fill="#2f343c" stroke="#16191d" stroke-width="1.5"/><circle cx="12" cy="10.5" r="5.5" fill="#596170"/><circle cx="12" cy="10.5" r="1.6" fill="#2f343c"/><circle cx="28" cy="10.5" r="5.5" fill="#596170"/><circle cx="28" cy="10.5" r="1.6" fill="#2f343c"/><rect x="8" y="19" width="22" height="3" fill="#d4a72c"/></svg>'
    }
    const puffs = [[30, 44, 20], [52, 30, 24], [78, 32, 22], [94, 48, 18], [66, 54, 20], [40, 58, 16], [22, 56, 13]]
    const circles = puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')
    SVG.cloud = `<svg viewBox="0 0 120 80"><g class="o">${circles}</g><g class="f">${circles}</g></svg>` +
      ['#', '@', '$', '%', '!', '*'].map((s, i) => `<b style="--i:${i}">${s}</b>`).join('') +
      '<i class="limb limb--claude"></i><i class="limb limb--codex"></i>'

    const effects = new Set()
    const sceneEffects = new Set()
    function effect(cls, html, opts = {}) {
      const el = document.createElement('div')
      el.className = 'pet-fx ' + cls
      el.innerHTML = html
      layer.append(el)
      const f = {el, x: opts.x || 0, y: opts.y || 0, follow: opts.follow || null, dy: opts.dy || 0, until: opts.ms ? performance.now() + opts.ms : 0, center: !!opts.center, update: opts.update || null}
      effects.add(f)
      if (opts.scene) sceneEffects.add(f)
      return f
    }
    function dropEffect(f) { f.el.remove(); effects.delete(f); sceneEffects.delete(f) }
    function effectsTick(dt) {
      const now = performance.now()
      for (const f of effects) {
        if (f.until && now > f.until) { dropEffect(f); continue }
        if (f.follow) { f.x = f.follow.x; f.y = f.follow.y - f.follow.visH - f.follow.lift + f.dy }
        if (f.update) f.update(dt, f)
        f.el.style.transform = `translate3d(${f.x}px, ${f.y}px, 0) translate(-50%, ${f.center ? '-50%' : '-100%'})`
      }
    }
    const heart = p => effect('pet-heart', SVG.heart, {follow: p, dy: -6, ms: 1000})
    function burst(x, y) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        const f = effect('pet-burst', SVG.spark, {x, y, ms: 750, center: true})
        f.el.style.setProperty('--dx', Math.cos(a) * 34 + 'px')
        f.el.style.setProperty('--dy', Math.sin(a) * 26 + 'px')
      }
    }
    function tween(ms, fn) {
      return new Promise(resolve => {
        const t0 = performance.now()
        const step = now => {
          const t = Math.min(1, (now - t0) / ms)
          fn(t)
          if (t < 1) requestAnimationFrame(step); else resolve()
        }
        requestAnimationFrame(step)
      })
    }

    // Shared scenes start at random intervals. Grabbing a pet cancels the current one.
    const CANCEL = Symbol('cancel')
    let scene = null
    let nextSceneAt = performance.now() + rand(6000, 9000)
    function cancelScene() { if (scene) { scene.cancelled = true; scene = null } }
    async function runScene(kind) {
      if (!SCENES[kind] && !SOLO[kind]) return
      cancelScene()
      const token = {kind, cancelled: false}
      scene = token
      const wait = async ms => { await sleep(ms); if (token.cancelled) throw CANCEL }
      const until = async (test, max = 9000) => {
        const t0 = performance.now()
        while (!test() && performance.now() - t0 < max) { await sleep(40); if (token.cancelled) throw CANCEL }
      }
      for (const p of pets) {
        if (p.mode === 'drag' || p.mode === 'air') { scene = null; return }
        p.mode = 'scene'
        p.target = null
        p.hush()
      }
      const [a, b] = claude.x <= codex.x ? [claude, codex] : [codex, claude]
      try {
        if (SOLO[kind]) await SOLO[kind](wait, until)
        else {
          const gap = (a.visW + b.visW) / 2 + {five: 0, fight: 4, play: 150, pair: 18, watch: 24}[kind]
          await meet(a, b, gap, until)
          await SCENES[kind](a, b, wait, () => { if (token.cancelled) throw CANCEL })
        }
      } catch (error) {
        if (error !== CANCEL) console.error(error)
      } finally {
        for (const f of [...sceneEffects]) dropEffect(f)
        for (const p of pets) {
          p.el.style.visibility = ''
          if (p.mode === 'scene') rest(p)
        }
        if (scene === token) scene = null
        nextSceneAt = performance.now() + rand(14000, 24000)
      }
    }
    async function meet(a, b, gap, until) {
      const lo = Math.max(minX(a), minX(b)) + gap / 2
      const hi = Math.min(maxX(a), maxX(b)) - gap / 2
      const mid = clamp((a.x + b.x) / 2, lo, Math.max(lo, hi))
      a.target = clamp(mid - gap / 2, minX(a), maxX(a))
      b.target = clamp(mid + gap / 2, minX(b), maxX(b))
      a.boost = b.boost = 1.4
      await until(() => a.target === null && b.target === null)
      a.face = 1
      b.face = -1
      play(a, 'idle')
      play(b, 'idle')
    }
    const head = p => p.y - p.visH - p.lift
    const SCENES = {
      async five(a, b, wait) {
        play(a, 'jump')
        play(b, 'jump')
        await wait(330)
        burst((a.x + b.x) / 2, Math.min(head(a), head(b)) + 6)
        claude.say('High five!', 1500)
        await wait(250)
        codex.say('Ship it!', 1500)
        await wait(700)
        play(a, 'cheer')
        play(b, 'cheer')
        await wait(1100)
      },
      async play(a, b, wait, check) {
        const ball = effect('pet-ball', '{}', {center: true, scene: true})
        let thrower = a
        let catcher = b
        for (let i = 0; i < 5; i++) {
          play(thrower, 'wave')
          if (i === 0) thrower.say('Catch!', 1200)
          await wait(180)
          const side = Math.sign(catcher.x - thrower.x)
          const from = {x: thrower.x + side * thrower.visW * 0.35, y: thrower.y - thrower.visH * 0.55}
          const to = {x: catcher.x - side * catcher.visW * 0.35, y: catcher.y - catcher.visH * 0.55}
          let jumped = false
          await tween(760, t => {
            ball.x = from.x + (to.x - from.x) * t
            ball.y = from.y + (to.y - from.y) * t - 110 * 4 * t * (1 - t)
            if (t > 0.55 && !jumped) { jumped = true; play(catcher, 'jump') }
          })
          check()
          if (i === 4) catcher.say('Got it!', 1200)
          ;[thrower, catcher] = [catcher, thrower]
          await wait(260)
        }
        dropEffect(ball)
        play(a, 'cheer')
        play(b, 'cheer')
        await wait(1000)
      },
      async fight(a, b, wait) {
        const [first, second] = pick(LINES.argue)
        play(claude, 'angry')
        claude.say(first, 1500)
        await wait(1500)
        play(codex, 'angry')
        codex.say(second, 1500)
        await wait(1500)
        const mid = (a.x + b.x) / 2
        const cloud = effect('pet-cloud', SVG.cloud, {x: mid, y: ground - Math.max(a.visH, b.visH) * 0.55, center: true, scene: true})
        cloud.el.style.setProperty('--w', (a.visW + b.visW) * 1.15 + 'px')
        for (const p of pets) { p.el.style.visibility = 'hidden'; p.hush() }
        await wait(2600)
        dropEffect(cloud)
        for (const p of pets) p.el.style.visibility = ''
        const winner = Math.random() < 0.5 ? claude : codex
        const loser = winner === claude ? codex : claude
        score[winner.kind]++
        saveScore()
        play(winner, 'cheer')
        play(loser, 'sad')
        effect('pet-crown', SVG.crown, {follow: winner, dy: 6, ms: 3400, scene: true})
        effect('pet-dizzy', '<span></span><span></span><span></span>', {follow: loser, dy: -2, ms: 3200, scene: true})
        winner.say(pick(LINES[winner.kind].win), 2000)
        await wait(700)
        loser.say(pick(LINES[loser.kind].lose), 2000)
        effect('pet-score', `Claude ${score.claude} : ${score.codex} Codex`, {x: mid, y: Math.min(head(a), head(b)) - 46, ms: 2800, scene: true})
        await wait(2600)
      },
      async pair(a, b, wait) {
        play(a, 'work')
        play(b, 'work')
        const lines = [[claude, 'Let me think step by step...'], [codex, 'Running tests...'], [claude, 'Found it. Off by one.'], [codex, 'Patch applied.'], [claude, "You're absolutely right!"]]
        for (const [p, line] of lines) { p.say(line, 1700); await wait(1800) }
        play(a, 'cheer')
        play(b, 'cheer')
        await wait(1100)
      }
    }
    // One pet codes while the other comes over to comment.
    SCENES.watch = async (a, b, wait) => {
      const coder = Math.random() < 0.5 ? a : b
      const viewer = coder === a ? b : a
      play(coder, 'work')
      coder.say(pick(LINES[coder.kind].work), 1600)
      await wait(900)
      play(viewer, 'wait')
      viewer.say(pick(['Is that a bug?', 'Ooh, what is that?', 'Missing semicolon.', 'Can I see?']), 1700)
      await wait(1900)
      coder.say(pick(['It works on my machine.', 'Trust me.', 'Ship it!']), 1600)
      await wait(1800)
      if (Math.random() < 0.5) {
        play(coder, 'cheer')
        play(viewer, 'wave')
        viewer.say('LGTM!', 1500)
      } else {
        play(coder, 'sad')
        coder.say('Build failed.', 1500)
        await wait(500)
        play(viewer, 'cheer')
        viewer.say('Told you.', 1400)
      }
      await wait(1700)
    }
    // Scenes that move the pets themselves instead of meeting first.
    const SOLO = {
      gpu: gpuRace,
      // One falls asleep, the other sneaks up and startles it.
      async prank(wait, until) {
        const victim = Math.random() < 0.5 ? claude : codex
        const prankster = victim === claude ? codex : claude
        play(victim, 'sleep')
        victim.say('z z z', 2400)
        await wait(1500)
        const side = Math.sign(prankster.x - victim.x) || 1
        const spot = clamp(victim.x + side * ((victim.visW + prankster.visW) / 2 + 6), minX(prankster), maxX(prankster))
        // Hurry over, then tiptoe the last stretch.
        if (Math.abs(prankster.x - spot) > 140) {
          prankster.target = spot + side * 120
          prankster.boost = 1.6
          await until(() => prankster.target === null, 8000)
        }
        prankster.say('Shh...', 1500)
        prankster.target = spot
        prankster.boost = 0.5
        await until(() => prankster.target === null, 8000)
        prankster.face = -side
        play(prankster, 'idle')
        await wait(400)
        prankster.say('Boo!', 1300)
        play(victim, 'jump')
        victim.say('!!!', 900)
        await wait(900)
        play(victim, 'angry')
        victim.say(pick(['Not funny!', 'Hey!', 'I was compiling!']), 1500)
        play(prankster, 'cheer')
        await wait(300)
        prankster.say('Gotcha!', 1300)
        await wait(1600)
      },
      // Tag: the runner turns at the edges until it is caught or the chaser gives up.
      async chase(wait) {
        const runner = Math.random() < 0.5 ? claude : codex
        const chaser = runner === claude ? codex : claude
        const away = () => runner.x < chaser.x ? minX(runner) + 10 : maxX(runner) - 10
        runner.say("Can't catch me!", 1400)
        runner.boost = 1.8
        runner.target = away()
        await wait(500)
        chaser.say(pick(['Come back!', 'Wait!']), 1200)
        chaser.boost = runner.speed * 1.8 * 1.25 / chaser.speed
        const t0 = performance.now()
        let caught = false
        while (performance.now() - t0 < 5000) {
          chaser.target = runner.x
          if (runner.target === null) runner.target = away()
          if (Math.abs(chaser.x - runner.x) < (chaser.visW + runner.visW) / 2) { caught = true; break }
          await wait(80)
        }
        for (const p of pets) { p.target = null; p.boost = 1 }
        if (caught) {
          play(chaser, 'cheer')
          chaser.say("Tag! You're it!", 1500)
          play(runner, 'sad')
        } else {
          play(chaser, 'sad')
          chaser.say('Too fast...', 1400)
          play(runner, 'wave')
        }
        await wait(1700)
      }
    }
    async function gpuRace(wait, until) {
      const gpu = effect('pet-gpu', SVG.gpu, {x: rand(80, innerWidth - 80), y: 90, scene: true})
      gpu.vy = 0
      gpu.update = dt => {
        if (gpu.landed) return
        gpu.vy += 1800 * dt
        gpu.y += gpu.vy * dt
        if (gpu.y >= ground) { gpu.y = ground; gpu.vy = 0; gpu.landed = true }
      }
      claude.say('GPU!', 1200)
      codex.say('GPU!!', 1200)
      for (const p of pets) {
        p.target = clamp(gpu.x, minX(p), maxX(p))
        p.boost = rand(1.5, 2)
      }
      let winner = null
      await until(() => {
        winner = gpu.landed ? pets.find(p => Math.abs(p.x - gpu.x) < 14) || null : null
        return winner !== null
      }, 12000)
      dropEffect(gpu)
      if (!winner) return
      const loser = winner === claude ? codex : claude
      for (const p of pets) { p.target = null; p.boost = 1 }
      play(winner, 'cheer')
      play(loser, 'sad')
      winner.say('Mine!', 1600)
      await wait(500)
      loser.say('Hey!', 1400)
      await wait(1800)
    }

    // Click to pet, drag to carry, release to throw.
    function attachPointer(p) {
      const el = p.el
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return
        e.preventDefault()
        el.setPointerCapture(e.pointerId)
        const now = performance.now()
        p.press = {x: e.clientX, y: e.clientY, offX: e.clientX - p.x, offY: e.clientY - p.y, lx: e.clientX, ly: e.clientY, lt: now, vx: 0, vy: 0, dragging: false}
      })
      el.addEventListener('pointermove', e => {
        const s = p.press
        if (!s) return
        if (!s.dragging && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 5) {
          s.dragging = true
          if (scene) cancelScene()
          p.entering = false
          p.arrived = false
          p.enterToken = null
          p.mode = 'drag'
          p.target = null
          p.hush()
          play(p, 'dangle')
        }
        if (!s.dragging) return
        const now = performance.now()
        const dtm = Math.max(1, now - s.lt)
        s.vx = s.vx * 0.5 + (e.clientX - s.lx) / dtm * 1000 * 0.5
        s.vy = s.vy * 0.5 + (e.clientY - s.ly) / dtm * 1000 * 0.5
        s.lx = e.clientX
        s.ly = e.clientY
        s.lt = now
        p.x = clamp(e.clientX - s.offX, minX(p), maxX(p))
        p.y = clamp(e.clientY - s.offY, p.visH + 70, ground)
      })
      const release = () => {
        const s = p.press
        if (!s) return
        p.press = null
        if (s.dragging) {
          p.mode = 'air'
          p.vx = clamp(s.vx, -1800, 1800)
          p.vy = clamp(s.vy, -1800, 1800)
          p.impact = 0
          if (Math.hypot(p.vx, p.vy) > 600) p.say(pick(LINES[p.kind].thrown), 1100)
          return
        }
        heart(p)
        // A click may show a heart, but must not interrupt a jump or entrance.
        if (['scene', 'enter', 'exit', 'air', 'gone'].includes(p.mode)) return
        p.say(p.mode === 'sleep' ? '!' : pick(LINES[p.kind].poke), 1500)
        p.mode = 'react'
        p.target = null
        play(p, 'wave', () => rest(p))
      }
      el.addEventListener('pointerup', release)
      el.addEventListener('pointercancel', release)
    }

    let last = performance.now()
    let ready = false
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (ready && !paused()) {
        for (const p of pets) {
          animate(p, dt * 1000)
          move(p, dt)
          brain(p, dt)
          if (p.dirty) { p.kind === 'codex' ? drawCodex(p) : drawClawd(p); p.dirty = false }
          p.el.style.transform = `translate3d(${p.x - p.anchorX}px, ${p.y - (p.cssH - p.footPad) - p.lift}px, 0)`
          const above = ground - p.y + p.lift
          p.shadow.style.transform = `translate(-50%, ${above}px) scale(${clamp(1 - above / 180, 0.35, 1)})`
          p.shadow.style.opacity = clamp(1 - above / 260, 0, 1)
        }
        effectsTick(dt)
        if (!scene && now > nextSceneAt) {
          if (pets.every(p => ['idle', 'walk', 'sit', 'sleep'].includes(p.mode))) {
            runScene(pick(['fight', 'fight', 'play', 'play', 'five', 'pair', 'gpu', 'watch', 'prank', 'chase']))
          } else nextSceneAt = now + 2000
        }
      }
      requestAnimationFrame(tick)
    }
    addEventListener('resize', () => { if (ready) layout() })
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouseX = e.clientX }, {passive: true})
    document.documentElement.addEventListener('mouseleave', () => { mouseX = null })

    // Entrances: random sides and order. Each pet peeks from an edge and jumps down,
    // drops from the top, or walks or runs in, landing at a random spot.
    function entrance() {
      cancelScene()
      const sides = Math.random() < 0.5 ? [-1, 1] : [1, -1]
      const order = Math.random() < 0.5 ? [claude, codex] : [codex, claude]
      order.forEach((p, i) => enter(p, sides[i], i ? rand(700, 2200) : rand(0, 300)))
      nextSceneAt = performance.now() + rand(9000, 13000)
    }
    async function enter(p, side, delay) {
      const token = {}
      p.enterToken = token
      const alive = () => p.enterToken === token && p.mode === 'enter'
      const slide = (from, to, ms) => tween(ms, t => {
        if (alive()) p.x = from + (to - from) * (1 - (1 - t) ** 3)
      })
      const hiddenX = side < 0 ? -p.visW / 2 - 8 : innerWidth + p.visW / 2 + 8
      p.mode = 'enter'
      p.entering = true
      p.target = null
      p.vx = p.vy = 0
      p.face = -side
      p.hush()
      p.x = hiddenX
      p.y = ground
      play(p, 'idle')
      await sleep(delay)
      if (!alive()) return
      // Land somewhere on the pet's own side of the window.
      const reach = rand(0.1, 0.55) * innerWidth
      const landX = clamp(side < 0 ? reach : innerWidth - reach, minX(p) + 20, maxX(p) - 20)
      const kind = pick(['peek', 'peek', 'peek', 'drop', 'walk', 'run'])
      if (kind === 'walk' || kind === 'run') {
        p.entering = false
        p.mode = 'walk'
        p.target = landX
        p.boost = kind === 'run' ? 1.8 : 1
        return
      }
      if (kind === 'drop') {
        p.x = landX
        p.y = -10
        p.vx = rand(-60, 60)
        p.mode = 'air'
        play(p, 'dangle')
        return
      }
      // Peek out from the edge partway up the window, look around, then jump down.
      p.y = Math.max(p.visH + 100, ground - rand(0.25, 0.55) * (innerHeight - 160))
      const peekX = side < 0 ? p.visW * 0.12 : innerWidth - p.visW * 0.12
      play(p, 'wait')
      await slide(hiddenX, peekX, 450)
      if (!alive()) return
      if (Math.random() < 0.5) p.say(pick(['?', '...', 'Hello?']), 1100)
      await sleep(rand(700, 1300))
      if (!alive()) return
      if (Math.random() < 0.35) {
        await slide(peekX, hiddenX, 260)
        if (!alive()) return
        await sleep(rand(400, 900))
        if (!alive()) return
        await slide(hiddenX, peekX, 320)
        if (!alive()) return
        await sleep(450)
        if (!alive()) return
      }
      const vy0 = -rand(450, 750)
      const time = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * 2600 * (ground - p.y))) / 2600
      p.vx = (landX - p.x) / time
      p.vy = vy0
      p.mode = 'air'
      play(p, 'dangle')
      if (Math.random() < 0.5) p.say(pick(LINES[p.kind].thrown), 900)
    }

    // Exits: run to the nearest edge, hop off the side, or fly up out of the window.
    // The pet remembers where it stood and comes back the same way.
    const offscreen = p => p.x < -p.visW || p.x > innerWidth + p.visW || p.y < -p.cssH
    async function leave(p) {
      if (p.mode === 'drag' || p.press) return
      const token = {}
      p.enterToken = token
      const side = p.x < innerWidth / 2 ? -1 : 1
      // A pet that is off the ground (peeking or mid-jump) flies away instead.
      const kind = p.y < ground - 2 ? 'up' : pick(['run', 'run', 'hop', 'up'])
      p.exitInfo = {kind, side, x: p.x}
      p.hush()
      p.say(pick(['Bye!', 'See you!', 'Brb!']), 900)
      p.mode = 'exit'
      p.target = null
      if (kind === 'run') {
        p.target = side < 0 ? -p.visW - 20 : innerWidth + p.visW + 20
        // Fast enough to be gone in about 1.2 seconds from anywhere.
        p.boost = Math.max(2, Math.abs(p.target - p.x) / (p.speed * 1.2))
      } else {
        play(p, 'jump')
        await sleep(200)
        if (p.enterToken !== token) return
        p.mode = 'air'
        p.entering = true
        p.float = kind === 'up'
        p.vy = kind === 'up' ? -900 : -rand(700, 900)
        // A side hop must clear the edge before it would land.
        const toEdge = side < 0 ? p.x + p.visW : innerWidth - p.x + p.visW
        p.vx = kind === 'up' ? rand(-40, 40) : side * Math.max(450, toEdge / (-2 * p.vy / 2600) * 1.2)
        play(p, 'dangle')
      }
      const t0 = performance.now()
      while (!offscreen(p) && performance.now() - t0 < 3000 && p.enterToken === token) await sleep(50)
      if (p.enterToken !== token) return
      p.target = null
      p.vx = p.vy = 0
      p.float = false
      p.mode = 'gone'
    }
    function comeBack(p) {
      const info = p.exitInfo
      if (!info) {
        if (['idle', 'walk', 'sit', 'sleep'].includes(p.mode)) p.say('Hi!', 1200)
        return
      }
      p.enterToken = null
      p.float = false
      p.exitInfo = null
      p.say(pick(['Hi!', "I'm back!"]), 1200)
      const home = clamp(info.x, minX(p), maxX(p))
      if (!offscreen(p)) {
        // Still on its way out: turn around where it is.
        if (p.mode === 'air' || p.y < ground - 2) {
          p.mode = 'air'
          p.vx = 0
          p.entering = true
          return
        }
        p.entering = false
        p.mode = 'walk'
        p.target = home
        p.boost = 1.6
        return
      }
      if (info.kind === 'up') {
        // Drop back in above the old spot.
        p.x = home
        p.y = -10
        p.vx = 0
        p.vy = 0
        p.mode = 'air'
        p.entering = true
        play(p, 'dangle')
        return
      }
      // Walk back in from the side it left by.
      p.entering = false
      p.x = info.side < 0 ? -p.visW / 2 : innerWidth + p.visW / 2
      p.y = ground
      p.vx = p.vy = 0
      p.mode = 'walk'
      p.target = home
      p.boost = Math.max(1.6, Math.abs(home - p.x) / (p.speed * 2))
    }

    let loading = false
    function load() {
      if (loading) return
      loading = true
      sheet.src = here + 'codex-spritesheet.webp'
      sheet.decode().then(() => {
        measureCodex()
        layout()
        ready = true
        entrance()
        // Console access, for example homepagePets.scene('fight').
        window.homepagePets = {scene: runScene, pets: {claude, codex}}
      }).catch(() => {
        layer.remove()
        if (toggle) toggle.hidden = true
      })
    }

    function syncToggle() {
      if (!toggle) return
      const label = userHidden ? 'Show pets' : 'Hide pets'
      toggle.hidden = false
      toggle.title = label
      toggle.setAttribute('aria-label', label)
      toggle.classList.toggle('off', userHidden)
    }
    toggle?.addEventListener('click', () => {
      userHidden = !userHidden
      try { localStorage.setItem(hiddenKey, userHidden ? '1' : '0') } catch {}
      syncToggle()
      if (userHidden) {
        cancelScene()
        if (!ready) { layer.hidden = true; return }
        // Each pet leaves its own way, then the layer hides.
        Promise.all(pets.map(leave)).then(() => { if (userHidden) layer.hidden = true })
      } else {
        layer.hidden = false
        // The first appearance plays an entrance. Later, each pet returns the way it left.
        load()
        if (!ready) return
        nextSceneAt = performance.now() + rand(6000, 10000)
        for (const p of pets) comeBack(p)
      }
    })
    syncToggle()
    if (!userHidden) load()
    requestAnimationFrame(tick)
  }
})()
