// The building kit: rounded cartoon shapes with an ink outline, canvas labels and sounds.
// Same shapes as the VR room, so both worlds look like one place.
import * as THREE from 'three'

export const PINK = '#ff98a2', INK = '#150c0f', WHITE = '#f8efec', SIDE = '#a94f5b', DARK = '#2a2024'
export const FONT = { display: 'Milany, "Bowlby One", sans-serif', body: 'Poppins, system-ui, sans-serif' }
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const rand = (a, b) => a + Math.random() * (b - a)
export const pick = (l) => l[Math.floor(Math.random() * l.length)]
export const smooth = (k) => (k = clamp(k, 0, 1), k * k * (3 - 2 * k))
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const at = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))

function ringPoints(w, d, r, n) {
  const out = []
  r = Math.min(r, w / 2, d / 2)
  for (let s = 0; s < 4; s++) for (let a = 0; a <= n; a++) {
    const t = (s + a / n) * Math.PI / 2, c = Math.cos(t), h = Math.sin(t)
    out.push([(s === 0 || s === 3 ? 1 : -1) * (w / 2 - r) + c * r, (s < 2 ? 1 : -1) * (d / 2 - r) + h * r, c, h])
  }
  return out
}

export class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = [] }
  rings(list, color, m, key = 0, seg = 5) {
    const col = new THREE.Color(color), base = this.p.length / 3, per = 4 * (seg + 1)
    const rot = m ? new THREE.Matrix4().extractRotation(m) : null
    const push = (x, y, z, nx, ny, nz) => {
      const v = V(x, y, z), n = V(nx, ny, nz).normalize()
      if (m) { v.applyMatrix4(m); n.applyMatrix4(rot) }
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b); this.k.push(key)
    }
    for (const [y, w, d, r, out, up] of list) for (const [x, z, nx, nz] of ringPoints(w, d, r, seg)) push(x, y, z, nx * out, up, nz * out)
    for (let a = 0; a < list.length - 1; a++) for (let b = 0; b < per; b++) {
      const g = base + a * per + b, h = base + a * per + (b + 1) % per
      this.i.push(g, g + per, h, h, g + per, h + per)
    }
    for (const [ring, up] of [[list[0], -1], [list[list.length - 1], 1]]) {
      const [y, w, d, r] = ring, c = this.p.length / 3
      push(0, y, 0, 0, up, 0)
      for (const [x, z] of ringPoints(w, d, r, seg)) push(x, y, z, 0, up, 0)
      for (let b = 0; b < per; b++) up > 0 ? this.i.push(c, c + 1 + (b + 1) % per, c + 1 + b) : this.i.push(c, c + 1 + b, c + 1 + (b + 1) % per)
    }
    return this
  }
  box(w, h, d, bevel, color, m, r = bevel * 1.4) {
    const list = [], n = 4
    for (let a = n; a >= 0; a--) {
      const t = a / n * Math.PI / 2, g = 2 * bevel * (1 - Math.cos(t))
      list.push([-h / 2 + bevel * (1 - Math.sin(t)), w - g, d - g, Math.max(.002, r - g / 2), Math.cos(t), -Math.sin(t)])
    }
    for (let a = 0; a <= n; a++) {
      const t = a / n * Math.PI / 2, g = 2 * bevel * (1 - Math.cos(t))
      list.push([h / 2 - bevel * (1 - Math.sin(t)), w - g, d - g, Math.max(.002, r - g / 2), Math.cos(t), Math.sin(t)])
    }
    return this.rings(list, color, m)
  }
  round(prof, color, m, seg = 9) {
    const list = []
    for (let a = 0; a < prof.length - 1; a++) {
      const [r1, y1] = prof[a], [r2, y2] = prof[a + 1], len = Math.hypot(r2 - r1, y2 - y1) || 1
      const out = (y2 - y1) / len, up = -(r2 - r1) / len
      list.push([y1, r1 * 2, r1 * 2, r1, out, up], [y2, r2 * 2, r2 * 2, r2, out, up])
    }
    return this.rings(list, color, m, 0, seg)
  }
  geo() {
    const g = new THREE.BufferGeometry(), count = this.p.length / 3, map = new Map()
    const id = (a) => [0, 1, 2].map((l) => Math.round(this.p[a * 3 + l] * 500)).join() + '|' + this.k[a]
    for (let a = 0; a < count; a++) {
      if (!map.has(id(a))) map.set(id(a), V())
      map.get(id(a)).add(V(this.n[a * 3], this.n[a * 3 + 1], this.n[a * 3 + 2]))
    }
    const sn = []
    for (let a = 0; a < count; a++) { const v = map.get(id(a)).clone().normalize(); sn.push(v.x, v.y, v.z) }
    for (const [name, arr, size] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['sn', sn, 3], ['ki', this.k, 1]])
      g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(arr), size))
    g.setIndex(new THREE.BufferAttribute(count > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1))
    return g
  }
}

// ink outline: the same shape, a little bigger, seen from the inside
export function ink(t, extra = '', uniforms = {}) {
  const [head, body] = extra.split('@@')
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uT: { value: t }, uC: { value: new THREE.Color(INK) }, ...uniforms },
    vertexShader: `attribute vec3 sn; attribute float ki; uniform float uT; ${head || ''}
      void main(){ vec3 transformed = position + sn * uT; ${body || ''} gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0); }`,
    fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.0);\n#include <colorspace_fragment>\n }`,
  })
}

let base = null
export const setBase = (m) => { base = m }
export const getBase = () => base
export function solid(shape, line = .028, mat = null) {
  const g = shape.geo ? shape.geo() : shape, body = new THREE.Mesh(g, mat || base), group = new THREE.Group()
  body.castShadow = body.receiveShadow = true
  group.add(body)
  if (line) group.add(new THREE.Mesh(g, ink(line)))
  group.body = body
  return group
}

export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
export function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
export function label(c, w, h, opt = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, toneMapped: false, ...opt }))
  m.tex = m.material.map
  return m
}
export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r) }
export function fit(c, text, size, font, max, weight = '') {
  do { c.font = `${weight} ${size}px ${font}`.trim(); size -= 2 } while (size > 12 && c.measureText(text).width > max)
  return size + 2
}
export function wrap(c, text, x, y, max, line, limit = 9) {
  let row = '', n = 0
  const words = String(text || '').split(/\s+/)
  for (let i = 0; i < words.length; i++) {
    const next = row ? row + ' ' + words[i] : words[i]
    if (c.measureText(next).width > max && row) {
      if (++n >= limit) {
        while (row && c.measureText(row + '…').width > max) row = row.slice(0, -1)
        c.fillText(row.replace(/[\s,.;:]+$/, '') + '…', x, y); return y
      }
      c.fillText(row, x, y); y += line; row = words[i]
    } else row = next
  }
  if (row) c.fillText(row, x, y)
  return y
}

// one key cap with a word on it. press() pushes it down.
export function keycap(text, w, d, tone = 'white', h = .42, size = 78) {
  const top = { pink: PINK, white: WHITE, dark: '#33262b' }[tone], side = { pink: SIDE, white: '#a8989a', dark: '#6b3740' }[tone]
  const g = new THREE.Group(), under = solid(new Shape().box(w, h * .7, d, .05, side, at(0, h * .35, 0), .16), .03), cap = new THREE.Group()
  cap.add(solid(new Shape().box(w, h * .5, d, .07, top, at(0, h * .72, 0), .16), .03))
  const [c, x] = canvas(Math.round(w * 200), Math.round(d * 200))
  const draw = (t) => {
    x.clearRect(0, 0, c.width, c.height); x.fillStyle = tone === 'dark' ? PINK : INK; x.textAlign = 'center'; x.textBaseline = 'middle'
    fit(x, t, size, FONT.body, c.width - 44, '700'); x.fillText(t, c.width / 2, c.height / 2 + 4); lab.tex.needsUpdate = true
  }
  const lab = label(c, w, d)
  lab.rotation.x = -Math.PI / 2; lab.position.y = h * .972; cap.add(lab)
  g.add(under, cap); draw(text)
  return Object.assign(g, { cap, setText: draw, w, d, h, k: 0, v: 0, hov: 0 })
}

// ── sound ────────────────────────────────────────────────
let ctx = null
export const audio = () => {
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume() } catch { ctx = null }
  return ctx
}
const PENTA = [0, 2, 4, 7, 9]
export const note = (n) => 440 * 2 ** ((57 + 12 * Math.floor(n / 5) + PENTA[(n % 5 + 5) % 5] - 69) / 12)
let noiseBuf = null
export const sfx = {
  tone(f, len = .35, vol = .1, type = 'triangle', to = f, delay = 0, out = null) {
    const a = ctx; if (!a || a.state !== 'running') return
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(1e-4, t + len)
    o.connect(g).connect(out || a.destination); o.start(t); o.stop(t + len + .02)
  },
  noise(len, f, vol, to = f, delay = 0, out = null) {
    const a = ctx; if (!a || a.state !== 'running') return
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
    const t = a.currentTime + delay, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain()
    s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + len)
    s.connect(b).connect(g).connect(out || a.destination); s.start(t); s.stop(t + len + .02)
  },
  key(n = 4, v = 1) { this.noise(.035, 2100, .16 * v); this.tone(150, .07, .12 * v, 'sine', 70); this.tone(note(n), .5, .055 * v) },
  hop() { this.tone(320, .14, .05, 'sine', 620) },
  boing() { this.tone(180, .32, .12, 'sine', 520); this.tone(362, .3, .04, 'sine', 1040) },
  win() { [0, 2, 4, 5, 7].forEach((n, i) => this.tone(note(n + 5), .5, .07, 'triangle', note(n + 5), i * .075)) },
  spin() { this.noise(1.1, 300, .12, 2600); this.tone(70, 1.1, .06, 'sawtooth', 210) },
  scratch(v) { const n = performance.now(); if (n - (this.sc || 0) < 45) return; this.sc = n; const f = clamp(500 + Math.abs(v) * 420, 500, 3600); this.noise(.07, f, clamp(Math.abs(v) * .05, 0, .2), v > 0 ? f * 1.5 : f * .6) },
  thud() { this.tone(120, .28, .3, 'sine', 42); this.noise(.1, 380, .22, 160) },
  lift(up) { this.tone(up ? 90 : 210, .75, .09, 'sine', up ? 300 : 70); this.noise(.7, up ? 260 : 900, .05, up ? 1200 : 200) },
  talk(n) { for (let i = 0; i < Math.min(7, n); i++) this.tone(rand(420, 640), .07, .03, 'sine', rand(420, 720), i * .085) },
}
// the speaker: a short loop that plays until you tap it again
export const music = {
  on: false, step: 0, next: 0, t0: 0, out: null,
  toggle(v = !this.on) {
    const a = audio(); if (!a) return (this.on = false)
    if (v) { this.out = a.createGain(); this.out.gain.value = .75; this.out.connect(a.destination); this.next = this.t0 = a.currentTime + .08; this.step = 0 }
    else if (this.out) { const o = this.out; o.gain.setTargetAtTime(0, a.currentTime, .05); setTimeout(() => o.disconnect(), 400) }
    return (this.on = v)
  },
  tick() {
    if (!this.on || !ctx || ctx.state !== 'running') return
    if (this.next < ctx.currentTime - .5) { this.next = ctx.currentTime + .05 }
    while (this.next < ctx.currentTime + .18) {
      const d = this.next - ctx.currentTime, s = this.step % 32, bar = Math.floor(this.step / 16) % 4, o = this.out, root = [0, -2, 1, -1][bar]
      if (s % 8 === 0) sfx.tone(120, .22, .34, 'sine', 42, d, o)
      if (s % 8 === 4) sfx.noise(.12, 1500, .12, 900, d, o)
      if (s % 2 === 1) sfx.noise(.03, 7000, .035, 7000, d, o)
      if (s % 4 === 0 || s % 16 === 6) sfx.tone(note(root - 5), .24, .12, 'triangle', note(root - 5), d, o)
      if ([0, 3, 6, 10, 12, 19, 22, 24, 27].includes(s)) sfx.tone(note(root + 5 + [0, 2, 4, 3, 1, 4, 5, 2, 3][s % 9]), .3, .045, 'square', undefined, d, o)
      this.next += .132; this.step++
    }
  },
  beat() { if (!this.on || !ctx) return 0; const p = ((ctx.currentTime - this.t0) / (.132 * 8)) % 1; return p < 0 ? 0 : (1 - p) ** 3 },
}

// a picture painted into its own small canvas, cropped to fill
export function cover(x, im, l, t, w, h, fy = .5) { const s = Math.max(w / im.width, h / im.height); x.drawImage(im, l + (w - im.width * s) / 2, t + (h - im.height * s) * fy, im.width * s, im.height * s) }
export function plate(text, w, h = .5, tone = WHITE) { const [c, x] = canvas(Math.round(w * 220), Math.round(h * 220)), W = c.width, H = c.height; x.fillStyle = INK; rr(x, 0, 0, W, H, H * .36); x.fill(); x.fillStyle = tone; rr(x, 8, 8, W - 16, H - 16, H * .3); x.fill(); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, text.toUpperCase(), H * .5, FONT.display, W - H * .7); x.fillText(text.toUpperCase(), W / 2, H * .54); return label(c, w, h) }
export function noShade(o) { o.traverse((m) => { m.castShadow = false }) }
export const backOut = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2
