// Reem's desk, small enough for a real table.
// 1 unit here = one key and a bit; app.js scales the whole thing down to about 60 cm wide.
import * as THREE from 'three'
import { PINK, INK, WHITE, SIDE, DARK, FONT, V, at, clamp, rand, pick, smooth, Shape, solid, ink, setBase, getBase, canvas, tex, label, rr, fit, wrap, keycap, sfx, music, note } from './kit.js'
import { Buddy, body } from './buddy.js'

const CORNER = V(-5.35, -.5, 2.6)
const S = .6, KW = 13 * S, KD = 6 * S // keyboard: key size, width, depth
const MOODS = {
  warm: { sky: 1.5, sun: 2.3, sunC: '#fff4ec', env: .4, under: .15, lamp: '#fff2d8', glow: .5 },
  night: { sky: .42, sun: .95, sunC: '#ffd7b4', env: .1, under: 1, lamp: '#ffe2b4', glow: 1.3 },
  party: { sky: .7, sun: 1.7, sunC: '#ffb0d0', env: .16, under: .9, lamp: '#ff9fd0', glow: 1.2 },
}

export class Desk {
  constructor(renderer, data, words, go) {
    this.data = data; this.words = words; this.go = go
    this.root = new THREE.Group(); this.hot = []; this.t = 0; this.mood = 'warm'; this.musicOn = false
    this.phase = 'idle'; this.cat = null; this.typed = ''; this.idle = 0; this.bits = []; this.rip = []; this.cards = []; this.pics = new Map()
    this.board = 1 // bigger on phones, so the text stays readable
    this.dirty = true; this.load = 0; this.eye = V(0, 9, 14)
    this.#light(renderer); this.#mat(); this.#keyboard(); this.#computer(); this.#discs(); this.#lamp(); this.#speaker(); this.#strip(); this.#confetti()
  }
  async wake() { this.buddy = new Buddy(this, await body(), this.words); this.hotBox('buddy', 1.35, 1.5, .9, V(), () => { this.buddy.poke() }, { follow: () => this.buddy.pos, up: .75 }) }

  // something you can press: an invisible box around it
  hotBox(id, w, h, d, pos, press, o = {}) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); box.visible = false; box.position.copy(pos)
    ;(o.parent || this.root).add(box)
    const e = { id, box, press, hov: 0, on: () => true, size: V(w, h, d), ...o }; this.hot.push(e); return e
  }

  #light(gl) {
    const s = new THREE.Scene(), p = new THREE.PMREMGenerator(gl); s.background = new THREE.Color('#5d4a4c')
    for (const [c, k, x, y, z, w, h] of [['#fff', 4, 0, 6, 2, 6, 4], ['#ffe6e2', 3, -6, 2, 3, 3, 6], ['#fff', 2.4, 6, 3, 2, 1.6, 6], [PINK, 2, 2, 1, -6, 8, 3], ['#160d10', 1, 0, -6, 0, 14, 14]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m)
    }
    this.env = p.fromScene(s, .04).texture; p.dispose()
    setBase(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .46, envMap: this.env, envMapIntensity: .4 }))
    this.sky = new THREE.HemisphereLight('#fff', '#ffb9bd', 1.5)
    this.sun = new THREE.DirectionalLight('#fff4ec', 2.3); this.sun.position.set(-7, 14, 7); this.sun.target.position.set(0, 0, -1.6)
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1536, 1536); this.sun.shadow.normalBias = .02; this.sun.shadow.bias = -5e-4; this.sun.shadow.radius = 3
    this.root.add(this.sky, this.sun, this.sun.target)
  }
  // shadows are measured in real metres, so they follow the size of the desk
  setScale(s) {
    this.root.scale.setScalar(s); const c = this.sun.shadow.camera
    Object.assign(c, { left: -9.5 * s, right: 9.5 * s, top: 11 * s, bottom: -8 * s, near: 2 * s, far: 32 * s }); c.updateProjectionMatrix(); this.sun.shadow.normalBias = .03 * s
  }

  #mat() {
    this.root.add(solid(new Shape().box(14, .34, 11.4, .12, '#ff9aa4', at(.4, -.67, -1.75), .7), .05))
    const under = new THREE.Mesh(new THREE.PlaneGeometry(24, 22), new THREE.ShadowMaterial({ color: '#1a0509', opacity: .34 }))
    under.rotation.x = -Math.PI / 2; under.position.set(.4, -.835, -1.75); under.receiveShadow = true; this.root.add(under); this.under = under
  }

  #keyboard() {
    const cats = this.data.cats, keys = this.keys = []
    const row = (r, list) => { let x = -KW / 2; for (const [text, w, tone, act] of list) { keys.push({ i: keys.length, text, w, tone, act, r, x: x + w * S / 2, z: -KD / 2 + (r + .5) * S, p: 0, v: 0, g: 0 }); x += w * S } }
    const abc = (s) => [...s].map((c) => [c, 1, 'white', c]), len = cats.map((c) => Math.max(3, c.title.length)), sum = len.reduce((a, b) => a + b, 0) || 1
    const wide = len.map((l) => Math.max(1, Math.round(l / sum * 14) / 2)); if (wide.length) wide[wide.length - 1] += 7 - wide.reduce((a, b) => a + b, 0)
    const blank = (w) => ['', w, 'quiet', '']
    row(0, [['ESC', 1.5, 'quiet', 'esc'], ...(cats.length ? cats.map((c, i) => [c.title, wide[i], 'pink', 'cat:' + c.slug]) : [blank(7)]), ['ABOUT', 2, 'pink', 'about'], ['JUMP IN', 2.5, 'dark', 'vr']])
    row(1, [...abc('1234567890'), ['DEL', 3, 'quiet', 'del']]); row(2, [blank(1.5), ...abc('QWERTYUIOP'), blank(1.5)])
    row(3, [blank(2), ...abc('ASDFGHJKL'), ['ENTER', 2, 'quiet', 'enter']]); row(4, [blank(1.5), ...abc('ZXCVBNM,.!'), blank(1.5)]); row(5, [blank(2.5), ['', 8, 'white', ' '], blank(2.5)])
    this.root.add(solid(new Shape().box(KW + .62, .4, KD + .62, .12, DARK, at(0, -.36, 0), .34), .045))
    this.glow = new THREE.MeshBasicMaterial({ color: PINK, toneMapped: false })
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(KW + .1, KD + .1), this.glow); pl.rotation.x = -Math.PI / 2; pl.position.y = -.155; this.root.add(pl)
    const uK = this.uK = { value: Array.from({ length: 80 }, () => new THREE.Vector2()) }, uG = this.uG = { value: new THREE.Color(PINK) }, uU = this.uU = { value: .2 }
    const move = 'vec2 K = uK[int(ki + .5)]; transformed.y -= K.x * .11;', shape = new Shape(), tone = { white: WHITE, pink: PINK, dark: '#33262b', quiet: '#f3dcd8' }
    for (const k of keys) { const w = k.w * S; shape.rings([[-.2, w - .05, S - .05, .07, 1, 0], [-.06, w - .085, S - .085, .085, .95, .25], [-.022, w - .12, S - .12, .085, .75, .66], [-.004, w - .165, S - .165, .075, .2, .98]], tone[k.tone], at(k.x, 0, k.z), k.i, 4) }
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, envMap: this.env, envMapIntensity: .45 })
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uK, uG, uU })
      s.vertexShader = 'attribute float ki; uniform vec2 uK[80]; varying vec2 vK;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; ${move} vK = vec2(K.y, position.y);`)
      s.fragmentShader = 'uniform vec3 uG; uniform float uU; varying vec2 vK;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += (vColor.rgb * .35 + uG * .75) * vK.x + uG * uU * .55 * smoothstep(-.03, -.2, vK.y);')
    }
    this.keyMat = m
    const g = shape.geo(), caps = new THREE.Mesh(g, m), line = new THREE.Mesh(g, ink(.016, `uniform vec2 uK[80];@@${move}`, { uK }))
    caps.castShadow = caps.receiveShadow = true; this.root.add(caps, line)
    // the letters, one picture for all keys
    const E = 150, [c, x] = canvas(13 * E, 6 * E), pos = [], uv = [], ki = [], ix = []
    this.legend = () => {
      x.clearRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle'
      for (const k of keys) {
        if (!k.text) continue; const word = k.text.length > 1
        x.fillStyle = k.tone === 'dark' ? PINK : k.tone === 'pink' ? INK : '#cf8f97'
        fit(x, k.text, word ? (k.tone === 'quiet' ? 38 : 50) : 66, word ? FONT.body : FONT.display, k.w * E - 58, word ? '700' : ''); x.fillText(k.text, (k.x + KW / 2) / S * E, (k.r + .5) * E + (word ? 3 : 5))
      }
      if (this.legendTex) this.legendTex.needsUpdate = true
    }
    this.legend(); this.legendTex = tex(c)
    for (const k of keys) {
      const w = k.w * S - .17, d = S - .17, n = pos.length / 3, cx = (k.x + KW / 2) / S * E, cy = (k.r + .5) * E, u0 = (cx - w / S / 2 * E) / (13 * E), u1 = (cx + w / S / 2 * E) / (13 * E), v0 = 1 - (cy - d / S / 2 * E) / (6 * E), v1 = 1 - (cy + d / S / 2 * E) / (6 * E)
      pos.push(k.x - w / 2, .004, k.z - d / 2, k.x + w / 2, .004, k.z - d / 2, k.x - w / 2, .004, k.z + d / 2, k.x + w / 2, .004, k.z + d / 2); uv.push(u0, v0, u1, v0, u0, v1, u1, v1); ki.push(k.i, k.i, k.i, k.i); ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lg.setAttribute('ki', new THREE.Float32BufferAttribute(ki, 1)); lg.setIndex(ix)
    const lm = new THREE.MeshBasicMaterial({ map: this.legendTex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    lm.onBeforeCompile = (s) => { s.uniforms.uK = uK; s.vertexShader = 'attribute float ki; uniform vec2 uK[80];\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; ${move}`) }
    this.root.add(new THREE.Mesh(lg, lm))
    this.hotBox('keyboard', KW, .3, KD, V(0, -.13, 0), (p) => this.press(this.keyAt(p.x, p.z)), { keyboard: true })
  }
  keyAt(x, z) { const r = clamp(Math.floor((z + KD / 2) / S), 0, 5); let best = null, d = 1e9; for (const k of this.keys) if (k.r === r) { const e = Math.max(0, Math.abs(x - k.x) - k.w * S / 2); if (e < d) { d = e; best = k } } return best }

  #computer() {
    const z = -4.1, s = new Shape()
    s.box(4.5, .95, 3, .1, WHITE, at(0, -.025, z - 1.5), .16).box(1.7, .3, 1.5, .05, '#d9ccc8', at(0, .55, z - 1.4)).box(3.8, 3.15, 2.2, .17, WHITE, at(0, 2.24, z - 1.3), .3)
    s.box(3.24, 2.56, .14, .05, DARK, at(0, 2.4, z - .2), .2).box(2, .17, .07, .03, DARK, at(.95, .17, z), .03).box(.3, .12, .1, .04, PINK, at(1.5, .87, z - .18), .05)
    for (let i = 0; i < 5; i++) s.box(.09, .4, .05, .02, '#cbbcb8', at(-1.75 + i * .2, .05, z))
    this.root.add(solid(s, .034))
    const [n, nx] = canvas(512, 80); this.plate = () => { nx.clearRect(0, 0, 512, 80); nx.fillStyle = SIDE; nx.font = `44px ${FONT.display}`; nx.textBaseline = 'middle'; nx.fillText('REEM 47', 6, 42); if (pl) pl.tex.needsUpdate = true }
    let pl = null; this.plate(); pl = label(n, .9, .14); pl.position.set(-1.2, .86, z - .19); this.root.add(pl)
    const [c, x] = canvas(1024, 800); this.scr = x; this.scrTex = tex(c)
    const g = new THREE.PlaneGeometry(2.96, 2.3, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .09 * (1 - (p.getX(i) / 1.48) ** 2) * (1 - (p.getY(i) / 1.15) ** 2))
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.scrTex, toneMapped: false })); m.position.set(0, 2.4, z - .125); this.root.add(m)
    this.tray = solid(new Shape().box(1.72, .06, 1.72, .02, '#3a2c31', null, .08).box(1.84, .13, .08, .03, WHITE, at(0, 0, .88), .04), .02); this.tray.position.set(.95, .17, z - .9); this.root.add(this.tray)
    Object.assign(this.tray, { k: 0, want: 0, z0: z - .9 })
    this.hotBox('computer', 4.5, 4.4, 3.1, V(0, 1.6, z - 1.5), () => { this.phase === 'live' ? this.eject() : (sfx.tone(note(9), .3, .08), this.buddy?.say(this.words.computer)) })
  }
  screen() {
    const c = this.scr, cat = this.cat; this.dirty = false
    c.fillStyle = '#1c0b12'; c.fillRect(0, 0, 1024, 800); const g = c.createRadialGradient(512, 400, 60, 512, 400, 640); g.addColorStop(0, 'rgba(255,152,162,.2)'); g.addColorStop(1, 'rgba(255,152,162,0)'); c.fillStyle = g; c.fillRect(0, 0, 1024, 800)
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = PINK
    if (cat && (this.phase === 'load' || this.phase === 'roll')) {
      fit(c, cat.title, 230, FONT.display, 860); c.fillText(cat.title, 512, 400); c.lineWidth = 8; c.strokeStyle = PINK; rr(c, 162, 500, 700, 74, 26); c.stroke()
      for (let i = 0; i < Math.floor(this.load * 14); i++) { rr(c, 180 + i * 48, 516, 38, 42, 9); c.fill() }
      c.font = `600 44px ${FONT.body}`; c.fillText('READING THE DISC', 512, 664)
    } else if (cat && this.phase === 'live') {
      fit(c, cat.title, 250, FONT.display, 880); c.fillText(cat.title, 512, 330); c.fillStyle = '#fff'; fit(c, (cat.subtitle || '').toUpperCase(), 54, FONT.body, 880, '600'); c.fillText((cat.subtitle || '').toUpperCase(), 512, 425)
      c.fillStyle = PINK; c.font = `500 46px ${FONT.body}`; c.fillText('Tap a project to open it.', 512, 545); c.fillText('Tap me to eject the disc.', 512, 610)
    } else if (this.typed) {
      c.font = `150px ${FONT.display}`; c.fillStyle = '#fff'; const rows = []; for (let i = 0; i < this.typed.length; i += 9) rows.push(this.typed.slice(i, i + 9))
      rows.slice(-2).forEach((r, i, l) => c.fillText(r + (i === l.length - 1 && Math.floor(this.t * 2) % 2 ? '_' : ''), 512, 360 + i * 170)); c.fillStyle = 'rgba(255,255,255,.65)'; c.font = `500 40px ${FONT.body}`; c.fillText('Try writing REEM or PARTY', 512, 690)
    } else {
      c.font = `176px ${FONT.display}`; c.fillText('PICK', 512, 330); c.fillText('A CD', 512, 500); c.fillStyle = '#fff'; c.font = `500 48px ${FONT.body}`; c.fillText('My projects jump out.', 512, 622)
    }
    c.fillStyle = 'rgba(10,3,6,.16)'; for (let y = 0; y < 800; y += 20) c.fillRect(0, y, 1024, 7)
    this.scrTex.needsUpdate = true
  }

  #discs() {
    const cats = this.data.cats.slice(0, 5), stands = new Shape(); this.discs = []; this.discPaint = []
    cats.forEach((cat, i) => {
      const a = .72 + (cats.length > 1 ? i / (cats.length - 1) : .5) * .92, x = Math.sin(a) * 6.15, z = 1.2 - Math.cos(a) * 6.15, yaw = Math.atan2(-x, 1.2 - z)
      stands.box(1.2, .26, .62, .08, i % 2 ? WHITE : DARK, at(x, -.37, z, 0, yaw, 0), .12)
      const o = new THREE.Group(), d = this.#disc(cat, i); o.add(d); this.root.add(o)
      const homeP = V(x, .5, z), homeQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.2, yaw, 0, 'YXZ')); o.position.copy(homeP); o.quaternion.copy(homeQ)
      const D = { cat, o, d, homeP, homeQ, k: 0, want: 0, hov: 0 }; this.discs.push(D)
      D.hot = this.hotBox('disc-' + cat.slug, 1.7, 1.8, .7, V(), () => this.play(cat), { parent: o, on: () => !D.want })
    })
    if (cats.length) this.root.add(solid(stands, .028))
  }
  #disc(cat, i) {
    const [n, c] = canvas(768, 768), top = [PINK, WHITE, DARK, '#ff6f80', WHITE][i % 5], txt = top === DARK ? PINK : INK, t = tex(n)
    this.discPaint.push(() => {
      c.fillStyle = top; c.beginPath(); c.arc(384, 384, 384, 0, 7); c.fill(); c.fillStyle = txt; c.textAlign = 'center'; fit(c, cat.title, 230, FONT.display, 560); c.fillText(cat.title, 384, 285)
      c.font = `600 40px ${FONT.body}`; c.fillText(`DISC ${i + 1}`, 384, 560); fit(c, cat.subtitle || '', 38, FONT.body, 430, '500'); c.fillText(cat.subtitle || '', 384, 622); t.needsUpdate = true
    }); this.discPaint[i]()
    return new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.ShaderMaterial({
      side: 2, transparent: true, uniforms: { m: { value: t } },
      vertexShader: 'varying vec2 v; varying vec3 e,n; void main(){ v = uv * 2. - 1.; vec4 w = modelMatrix * vec4(position,1.); e = cameraPosition - w.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D m; varying vec2 v; varying vec3 e,n; void main(){ float r = length(v), w = fwidth(r); if (r > 1. || r < .13) discard; float a = atan(v.y, v.x); vec3 E = normalize(e); float h = dot(E, normalize(n)) * 3.2 + r * 1.6 + cos(a * 2. + E.x * 5. + E.y * 4.) * .9;
        vec3 foil = mix(vec3(.95,.62,.68), .62 + .38 * cos(6.283 * (h + vec3(0.,.33,.62))), .62) * (.78 + .5 * pow(abs(cos(a + E.x * 3.)), 6.));
        vec4 L = texture2D(m, (v / .8) * .5 + .5); vec3 c = mix(foil, L.rgb, 1. - smoothstep(.79 - w, .79 + w, r)); c = mix(c, foil, 1. - smoothstep(.27 - w, .27 + w, r)); vec3 k = vec3(.012,.006,.008); c = mix(k, c, 1. - smoothstep(.955 - w, .955 + w, r)); c = mix(c, k, 1. - smoothstep(.17 - w, .17 + w, r));
        gl_FragColor = vec4(gl_FrontFacing ? c : foil, 1.);\n#include <colorspace_fragment>\n }`,
    }))
  }

  #lamp() {
    const s = new Shape(), foot = V(-4.95, -.5, -2.75), knee = V(-5.15, 4.1, -2.95), tip = V(-2.95, 5.35, -1.2)
    const bar = (a, b) => s.round([[.07, 0], [.07, a.distanceTo(b)]], WHITE, new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)), 4)
    s.round([[.85, -.5], [.85, -.38], [.7, -.26], [.14, -.22]], WHITE, at(foot.x, 0, foot.z), 9); bar(foot, knee); bar(knee, tip); s.box(.3, .3, .3, .12, PINK, at(knee.x, knee.y, knee.z)); this.root.add(solid(s, .024))
    const m = getBase().clone(); m.emissive = new THREE.Color(PINK); m.emissiveIntensity = .5; this.shadeMat = m
    this.shade = solid(new Shape().round([[1.02, -.72], [.98, -.62], [.42, .16], [.3, .26], [.14, .3], [.14, .42]], PINK, null, 9), .03, m); this.shade.position.copy(tip); this.shade.rotation.set(-.3, .5, .36)
    this.bulb = new THREE.Mesh(new THREE.SphereGeometry(.62, 24, 14), new THREE.MeshBasicMaterial({ color: '#fff2d8', toneMapped: false })); this.bulb.scale.set(1, .42, 1); this.bulb.position.y = -.68; this.shade.add(this.bulb); this.root.add(this.shade)
    this.hotBox('lamp', 2.2, 1.7, 2.2, V(-2.95, 5.2, -1.2), () => this.light(), { on: () => this.phase !== 'live' && !this.panel })
    this.hotBox('lampfoot', 1.7, 3.8, 1.2, V(-5.1, 1.4, -2.85), () => this.light())
  }
  light(m) { const l = ['warm', 'night', 'party']; this.mood = m || l[(l.indexOf(this.mood) + 1) % 3]; this.kick = 1; sfx.tone(this.mood === 'night' ? 190 : 520, .12, .1, 'square', this.mood === 'night' ? 120 : 760); if (this.mood === 'party') { sfx.win(); this.boom(0, 4, -2, 50, 1.2) } this.buddy?.say(this.words[this.mood]) }

  #speaker() {
    const o = new THREE.Group(); o.position.set(-3.75, -.5, -4.95); o.rotation.y = .42; this.root.add(o)
    o.add(solid(new Shape().box(1.75, 3, 1.5, .13, PINK, at(0, 1.5, 0), .2).round([[.66, 0], [.66, .07], [.58, .1]], WHITE, at(0, .98, .74, Math.PI / 2)).round([[.36, 0], [.36, .06], [.3, .09]], WHITE, at(0, 2.26, .74, Math.PI / 2)), .03))
    this.cones = [[.98, .56], [2.26, .29]].map(([y, r]) => { const c = solid(new Shape().round([[r, 0], [r * .45, -.07], [r * .42, .02], [r * .2, r * .22]], '#4a363d', at(0, 0, 0, Math.PI / 2)), 0); c.position.set(0, y, .87); o.add(c); return c })
    this.hotBox('speaker', 1.9, 3.1, 1.8, V(0, 1.5, 0), () => { this.musicOn = music.toggle(); this.buddy?.say(this.musicOn ? this.words.music : this.words.quiet) }, { parent: o })
  }

  // MOVE, SMALLER, BIGGER, TURN on the front edge
  #strip() {
    this.strip = []; const z = 3.05
    for (const [id, text, w, x, tone] of [['move', 'MOVE', 2.3, -3.1, 'dark'], ['small', 'SMALLER', 2.3, -.65, 'white'], ['big', 'BIGGER', 2.3, 1.8, 'white'], ['turn', 'TURN', 2, 4.1, 'white']]) {
      const k = keycap(text, w, .82, tone, .4); k.position.set(x - .4, -.5, z); this.root.add(k); this.strip.push(k)
      k.hot = this.hotBox('strip-' + id, w, .5, .9, V(x - .4, -.25, z), () => { k.v += 9; sfx.key(6, .8); this.onTool?.(id) }, { cap: k })
    }
  }

  #confetti() {
    this.bitN = 90; this.bitMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .08, .13), new THREE.MeshStandardMaterial({ roughness: .5, envMap: this.env, envMapIntensity: .4 }), this.bitN); this.bitMesh.frustumCulled = false; this.bitMesh.visible = false
    for (let i = 0; i < this.bitN; i++) this.bitMesh.setColorAt(i, new THREE.Color(pick([PINK, WHITE, '#ff5f73', '#ffd36b', DARK]))); this.root.add(this.bitMesh)
  }
  boom(x, y, z, n = 26, v = 1) { for (let i = 0; i < n; i++) { const a = rand(0, 6.3), s = rand(.5, 2.8) * v; this.bits.push({ p: V(x, y, z), v: V(Math.cos(a) * s, rand(3, 6.4) * v, Math.sin(a) * s), r: rand(0, 6), s: rand(4, 12), life: rand(1.6, 2.8) }) } if (this.bits.length > this.bitN) this.bits.splice(0, this.bits.length - this.bitN) }

  // ── what the keys do ──
  press(k) {
    if (!k) return; k.v += 9; k.g = .8; sfx.key(k.r * -2 + Math.round((k.x + 4) * 1.6) + 6, .7); this.rip.push({ x: k.x, z: k.z, a: .4, s: 5.5, t: 0 }); if (this.rip.length > 4) this.rip.shift()
    const a = k.act; if (!a) return; this.idle = 0
    if (a.length === 1) {
      this.typed = (this.typed + a).slice(-18); this.dirty = true
      const w = this.typed.replace(/[^A-Z]/g, '')
      if (w.endsWith('REEM')) { sfx.win(); this.boom(0, 4, -3, 50, 1.2); this.buddy?.say(this.words.reem); this.#clearSoon() } else if (w.endsWith('PARTY')) { this.light('party'); this.#clearSoon() }
    } else if (a === 'del') { this.typed = this.typed.slice(0, -1); this.dirty = true } else if (a === 'enter') { this.typed = ''; this.dirty = true }
    else if (a === 'esc') this.back(); else if (a === 'about') this.about(); else if (a === 'vr') { this.buddy?.say(this.words.vr); setTimeout(() => this.go('vr'), 1100) }
    else if (a.startsWith('cat:')) { const c = this.data.cats.find((c) => c.slug === a.slice(4)); c && this.play(c) }
  }
  #clearSoon() { setTimeout(() => { this.typed = ''; this.dirty = true }, 1600) }
  back() { if (this.panel) this.closePanel(); else if (this.phase === 'live') this.eject() }

  play(cat) {
    if (this.phase === 'roll' || this.phase === 'load') return
    if (this.panel) this.closePanel(true)
    if (this.phase === 'live') { if (this.cat === cat) return; this.eject(); this.queued = cat; return }
    this.cat = cat; this.phase = 'roll'; this.load = 0; this.typed = ''; this.dirty = true
    for (const d of this.discs) d.want = d.cat === cat ? 1 : 0
    this.tray.want = 1; sfx.tone(240, .5, .05, 'sine', 420); if (!this.discs.some((d) => d.want)) this.load = 0
  }
  eject() { if (this.phase === 'idle') return; this.phase = 'idle'; this.cat = null; this.dirty = true; this.tray.want = 1; this.outT = 1.3; for (const d of this.discs) d.want = 0; for (const c of this.cards) c.want = 0; sfx.tone(420, .4, .06, 'sine', 200); this.buddy?.goHome() }

  #burst() {
    const list = this.data.projects.filter((p) => p.category_slug === this.cat.slug); this.phase = 'live'; this.dirty = true
    this.boom(0, 3, -3.6, 30); sfx.win(); this.buddy?.hop(CORNER, { h: 2.4, d: .8, flip: 1 }); this.buddy?.say(list.length ? this.words.live : this.words.empty)
    list.slice(0, 9).forEach((p, i) => {
      const c = this.#card(p, i), per = 3, row = Math.floor(i / per), n = Math.min(per, list.length - row * per), x = (i % per - (n - 1) / 2) * 4.15
      c.end = V(x, 6.25 + row * 3.4 - Math.abs(x) * .05, .35 + Math.abs(x) * .16); c.k = 0; c.want = 1; c.wait = i * .13
      this.root.add(c.o); this.cards.push(c)
    })
  }
  #card(p, i) {
    const w = 1.42, h = 1.16, o = new THREE.Group(), top = new THREE.Group(), tone = i % 2 ? WHITE : PINK
    o.add(solid(new Shape().box(w + .1, .16, h + .1, .06, SIDE, at(0, 0, -.06, Math.PI / 2), .14), .024)); top.add(solid(new Shape().box(w, .14, h, .05, tone, at(0, 0, .07, Math.PI / 2), .12), .012))
    const [cv, x] = canvas(1000, 810), face = label(cv, w - .1, (w - .1) * .81); face.position.z = .146; top.add(face); o.add(top)
    const draw = (img) => {
      x.fillStyle = tone; x.fillRect(0, 0, 1000, 810); x.save(); rr(x, 14, 14, 972, 632, 34); x.clip(); x.fillStyle = DARK; x.fillRect(0, 0, 1000, 700); img && cover(x, img, 14, 14, 972, 632); x.restore()
      x.lineWidth = 9; x.strokeStyle = INK; rr(x, 14, 14, 972, 632, 34); x.stroke(); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, p.title.toUpperCase(), 80, FONT.display, 940); x.fillText(p.title.toUpperCase(), 500, 734); face.tex.needsUpdate = true
    }
    draw(); this.#pic(p.cover_url).then((im) => im && draw(im))
    noShade(o); const c = { p, o, top, hov: 0, d: 0, v: 0 }; o.scale.setScalar(.001)
    c.hot = this.hotBox('card-' + p.slug, 1.56, 1.3, .4, V(0, 0, .05), () => { c.v += 8; this.project(p) }, { parent: o, on: () => c.want && c.k > .7 && !this.panel })
    return c
  }
  #pic(u) {
    if (!u) return Promise.resolve(null)
    if (!this.pics.has(u)) this.pics.set(u, new Promise((ok) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u }))
    return this.pics.get(u)
  }

  // ── the big board: one project, or about ──
  #board(buttons) {
    if (this.panel) this.closePanel(true)
    const o = new THREE.Group(), W = 8.6, H = 7.3
    o.add(solid(new Shape().box(W + .3, .3, H + .3, .12, SIDE, at(0, 0, -.16, Math.PI / 2), .5), .07)); o.add(solid(new Shape().box(W, .26, H, .1, WHITE, at(0, 0, .1, Math.PI / 2), .44), .04))
    const [cv, x] = canvas(1720, 1460), face = label(cv, W - .1, (W - .1) * 1460 / 1720); face.position.z = .235; o.add(face)
    const hots = [], total = buttons.reduce((s, b) => s + b.w + .22, -.22); let bx = -total / 2
    for (const b of buttons) {
      const k = keycap(b.text, b.w, 1, b.tone || 'white', .5, b.text.length < 2 ? 190 : 84); k.rotation.x = Math.PI / 2; k.position.set(bx + b.w / 2, -H / 2 - .85, 0); o.add(k); bx += b.w + .22
      hots.push(this.hotBox('board-' + b.id, b.w + .1, 1.15, .7, V(k.position.x, k.position.y, .25), () => { k.v += 9; sfx.key(9, .8); b.run() }, { parent: o, cap: k, on: () => this.panel?.o === o }))
    }
    hots.push(this.hotBox('board', W, H, .3, V(0, 0, .08), () => this.panel?.tap?.(), { parent: o, on: () => this.panel?.o === o }))
    noShade(o); o.position.set(0, 2.95 + 3.65 * this.board, 1.1); o.scale.setScalar(.001); this.root.add(o)
    this.panel = { o, x, face, hots, k: 0, want: 1 }; for (const c of this.cards) c.hide = 1
    if (this.buddy) { this.buddy.queue.length = 0; if (this.buddy.pos.distanceTo(CORNER) > .3) this.buddy.hop(CORNER, { h: 2, d: .7 }) }
    return this.panel
  }
  closePanel(now) { const p = this.panel; if (!p) return; this.panel = null; p.want = 0; this.gone = [...(this.gone || []), p]; for (const c of this.cards) c.hide = 0; if (!now) { sfx.tone(420, .2, .06, 'sine', 240); this.phase !== 'live' && this.buddy?.goHome() } }

  project(p) {
    const pics = [p.cover_url, ...(p.gallery || [])].filter(Boolean); let n = 0
    const show = async (d) => { n = (n + d + pics.length) % pics.length; const at = n; draw(null); const im = await this.#pic(pics[at]); if (this.panel === b && at === n) draw(im) }
    const b = this.#board([...(pics.length > 1 ? [{ id: 'prev', text: '‹', w: 1.1, run: () => show(-1) }, { id: 'next', text: '›', w: 1.1, run: () => show(1) }] : []), { id: 'open', text: 'OPEN PROJECT', w: 3.7, tone: 'pink', run: () => this.go('project', p) }, { id: 'back', text: 'BACK', w: 2, tone: 'dark', run: () => this.closePanel() }]), x = b.x
    const draw = (im) => {
      paper(x); x.save(); rr(x, 34, 34, 1652, 930, 60); x.clip(); x.fillStyle = DARK; x.fillRect(0, 0, 1720, 1000)
      if (im) { x.save(); x.filter = 'blur(30px) brightness(.7)'; cover(x, im, -20, -20, 1760, 1040); x.restore(); const s = Math.min(1652 / im.width, 930 / im.height); x.drawImage(im, 34 + (1652 - im.width * s) / 2, 34 + (930 - im.height * s) / 2, im.width * s, im.height * s) }
      else { x.fillStyle = PINK; x.font = `600 46px ${FONT.body}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Loading the picture', 860, 500) }
      x.restore(); x.lineWidth = 11; x.strokeStyle = INK; rr(x, 34, 34, 1652, 930, 60); x.stroke()
      if (pics.length > 1) { const t = `${n + 1} / ${pics.length}`; x.font = `600 40px ${FONT.body}`; const w = x.measureText(t).width + 56; x.fillStyle = INK; rr(x, 1650 - w, 66, w, 70, 24); x.fill(); x.fillStyle = PINK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 1650 - w / 2, 103) }
      x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = INK; fit(x, p.title.toUpperCase(), 104, FONT.display, 1620); x.fillText(p.title.toUpperCase(), 50, 1100)
      x.fillStyle = SIDE; fit(x, [p.role, p.year].filter(Boolean).join(' · '), 48, FONT.body, 1620, '600'); x.fillText([p.role, p.year].filter(Boolean).join(' · '), 50, 1168); x.fillStyle = '#2b1d22'; x.font = `500 54px ${FONT.body}`; wrap(x, p.summary, 50, 1258, 1620, 70, 3); b.face.tex.needsUpdate = true
    }
    if (pics.length > 1) b.tap = () => show(1)
    show(0); if (pics[1]) this.#pic(pics[1])
  }
  about() {
    const p = this.data.profile, link = (n) => (p.socials || []).find((s) => s.label.toLowerCase().includes(n))?.url, be = link('behance'), li = link('linkedin')
    const b = this.#board([...(be ? [{ id: 'behance', text: 'BEHANCE', w: 2.5, tone: 'pink', run: () => this.go('link', be) }] : []), ...(li ? [{ id: 'linkedin', text: 'LINKEDIN', w: 2.5, tone: 'pink', run: () => this.go('link', li) }] : []), { id: 'site', text: 'PORTFOLIO', w: 2.7, run: () => this.go('home') }, { id: 'back', text: 'BACK', w: 1.9, tone: 'dark', run: () => this.closePanel() }]), x = b.x
    const draw = (im) => {
      paper(x); x.save(); rr(x, 50, 50, 560, 700, 60); x.clip(); x.fillStyle = PINK; x.fillRect(0, 0, 700, 800); im && cover(x, im, 50, 50, 560, 700, .25); x.restore(); x.lineWidth = 11; x.strokeStyle = INK; rr(x, 50, 50, 560, 700, 60); x.stroke()
      x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = INK; const [a, ...r] = p.name.toUpperCase().split(' '); fit(x, a, 250, FONT.display, 1000); x.fillText(a, 670, 270); x.fillStyle = PINK; x.strokeStyle = INK; fit(x, r.join(' '), 250, FONT.display, 1000); x.fillText(r.join(' '), 670, 490)
      x.fillStyle = INK; x.font = `600 64px ${FONT.body}`; x.fillText(p.role || '', 674, 610); x.fillStyle = SIDE; x.font = `500 42px ${FONT.body}`; wrap(x, p.availability, 674, 680, 990, 56, 2)
      x.fillStyle = '#2b1d22'; x.font = `500 56px ${FONT.body}`; wrap(x, p.bio, 50, 866, 1620, 78, 8); b.face.tex.needsUpdate = true
    }
    draw(); this.#pic(p.portrait_url).then((im) => im && draw(im)); this.buddy?.say(this.words.about)
  }

  repaint() { this.legend(); this.plate(); this.discPaint.forEach((f) => f()); this.dirty = true }

  hover(id, local) { this.hovId = id; this.hovKey = id === 'keyboard' && local ? this.keyAt(local.x, local.z) : null }

  update(dt, eye) {
    dt = Math.min(dt, .04); this.t += dt; const t = this.t; this.eye.copy(eye); music.tick(); this.musicOn = music.on; const beat = music.beat(), M = MOODS[this.mood], e = 1 - Math.exp(-3.5 * dt), party = this.mood === 'party'
    this.sky.intensity += (M.sky - this.sky.intensity) * e; this.sun.intensity += (M.sun - this.sun.intensity) * e; this.sun.color.lerp(party ? new THREE.Color().setHSL((.93 + Math.sin(t * .9) * .09 + 1) % 1, .9, .72) : new THREE.Color(M.sunC), e)
    const base = getBase(); base.envMapIntensity += (M.env - base.envMapIntensity) * e; this.keyMat.envMapIntensity = this.shadeMat.envMapIntensity = base.envMapIntensity; this.shadeMat.emissiveIntensity += (M.glow - this.shadeMat.emissiveIntensity) * e; this.bulb.material.color.lerp(new THREE.Color(M.lamp), e)
    this.uU.value += (M.under * (.85 + beat * .6) - this.uU.value) * Math.min(1, dt * 9); const gc = party ? new THREE.Color().setHSL((.89 + Math.sin(t * .9) * .09 + 1) % 1, .95, .66) : new THREE.Color(PINK); this.uG.value.copy(gc); this.glow.color.copy(gc).multiplyScalar(.25 + this.uU.value * .75)
    this.kick = (this.kick || 0) * Math.exp(-1.6 * dt); this.shade.rotation.z = .36 + this.kick * Math.sin(t * 9) * .12
    // keys
    for (let i = this.rip.length - 1; i >= 0; i--) if ((this.rip[i].t += dt) > 2.6) this.rip.splice(i, 1)
    for (const k of this.keys) {
      let z = 0; for (const r of this.rip) { const j = r.t * r.s - Math.hypot(k.x - r.x, k.z - r.z); if (j > 0 && j < 2.2) z -= Math.sin(j / 2.2 * Math.PI) * r.a * (1 - r.t / 2.6) } if (party) z -= (Math.sin(k.x * 1.2 + t * 1.6) * .5 + .5) * .18
      k.v += ((this.hovKey === k ? .12 : 0) - k.p) * 330 * dt - k.v * 21 * dt; k.p = clamp(k.p + k.v * dt, -.6, 1.25); k.g = Math.max(0, k.g - dt * 1.5); this.uK.value[k.i].set(k.p + z * .9, Math.max(k.g, this.hovKey === k ? .4 : 0, clamp(-z * .7, 0, 1)) * (this.mood === 'warm' ? .55 : 1))
    }
    // the disc rolls to the computer
    const tr = this.tray; if (this.outT > 0 && (this.outT -= dt) <= 0 && this.phase === 'idle') { tr.want = 0; if (this.queued) { const q = this.queued; this.queued = null; setTimeout(() => this.play(q), 150) } }
    tr.k += (tr.want - tr.k) * (1 - Math.exp(-7 * dt)); tr.position.z = tr.z0 + tr.k * 1.72
    for (const d of this.discs) {
      d.hov += ((this.hovId === d.hot.id && !d.want ? 1 : 0) - d.hov) * (1 - Math.exp(-10 * dt)); d.k = clamp(d.k + (d.want ? dt / 1.55 : -dt / 1.1), 0, 1); const o = d.o, k = d.k
      if (k === 0) { o.position.copy(d.homeP); o.position.y += d.hov * .16; o.quaternion.copy(d.homeQ); d.d.rotation.z = 0 } else {
        const a = smooth(k / .62), b = smooth((k - .56) / .44), mid = V(1.1, .22, -2.75), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(mid.x - d.homeP.x, mid.z - d.homeP.z) + Math.PI / 2, 0))
        o.position.lerpVectors(d.homeP, mid, a); o.position.y = THREE.MathUtils.lerp(o.position.y, .22, Math.min(1, k * 6)) + Math.abs(Math.sin(a * 9)) * .16 * (1 - a) + .1; if (b > 0) { o.position.lerp(V(.95, .225, tr.position.z), b); o.position.y += Math.sin(b * Math.PI) * 1.15 }
        o.quaternion.slerpQuaternions(d.homeQ, q, Math.min(1, k * 5)); if (b > 0) o.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), b); d.d.rotation.z = -a * 9 * (1 - b) + (k === 1 ? t * 6 : 0)
      }
      o.visible = !(k === 1 && tr.k < .12)
      if (d.want && k === 1 && this.phase === 'roll') { this.phase = 'load'; tr.want = 0; sfx.spin(); this.at = 0 }
    }
    if (this.phase === 'load') { this.load = Math.min(1, this.load + dt / 1.3); if ((this.at = (this.at || 0) + dt) > .09) { this.at = 0; this.dirty = true } if (this.load >= 1) this.#burst() }
    this.idle += dt; if (this.typed && this.idle > 14) { this.typed = ''; this.dirty = true } if (this.typed && (this.blinkT = (this.blinkT || 0) + dt) > .5) { this.blinkT = 0; this.dirty = true }
    if (this.dirty) this.screen()
    // project cards jump out of the screen and look at you
    for (const c of this.cards) {
      if (c.want) c.wait -= dt; const out = c.want && c.wait <= 0 && !c.hide; c.k = clamp(c.k + (out ? dt / .85 : -dt / .4), 0, 1); const back = 1 + 2.2 * (c.k - 1) ** 3 + 1.2 * (c.k - 1) ** 2, m = smooth(c.k)
      c.hov += ((this.hovId === c.hot.id ? 1 : 0) - c.hov) * (1 - Math.exp(-11 * dt)); c.v += -c.d * 380 * dt - c.v * 20 * dt; c.d += c.v * dt
      c.o.position.lerpVectors(V(0, 2.4, -4), c.end, m); c.o.position.y += Math.sin(t * 1.3 + c.end.x) * .05 * m; c.o.scale.setScalar(Math.max(.001, (out ? back : m) * 2.65 * (1 + c.hov * .07))); this.#face(c.o, dt, .75); c.top.position.z = -clamp(c.d, -.3, 1.1) * .09
    }
    if (this.cards.length) { const dead = this.cards.filter((c) => !c.want && c.k <= 0); if (dead.length) { dead.forEach((c) => this.#drop(c.o)); this.cards = this.cards.filter((c) => !dead.includes(c)) } }
    for (const p of [this.panel, ...(this.gone || [])]) if (p) { p.k = clamp(p.k + (p.want ? dt / .5 : -dt / .22), 0, 1); const s = p.want ? 1 + 2.2 * (p.k - 1) ** 3 + 1.2 * (p.k - 1) ** 2 : smooth(p.k); p.o.scale.setScalar(Math.max(.001, s * this.board)); this.#face(p.o, dt, .85) }
    if (this.gone?.length) { this.gone.filter((p) => p.k <= 0).forEach((p) => this.#drop(p.o)); this.gone = this.gone.filter((p) => p.k > 0) }
    for (const h of this.hot) { if (h.follow) { h.box.position.copy(h.follow()); h.box.position.y += h.up } if (h.cap) { const k = h.cap; k.hov += ((this.hovId === h.id ? .3 : 0) - k.hov) * Math.min(1, dt * 12); k.v += (k.hov - k.k) * 330 * dt - k.v * 21 * dt; k.k = clamp(k.k + k.v * dt, -.3, 1.2); k.cap.position.y = -k.k * .13 } }
    this.cones.forEach((c, i) => c.scale.setScalar(1 + beat * (i ? .1 : .08)))
    // confetti
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0
    for (const b of this.bits) { b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt); b.r += b.s * dt; b.life -= dt; if (b.p.y < -.46) { b.p.y = -.46; b.v.y *= -.45; b.v.x *= .7; b.v.z *= .7; b.s *= .6 } q.setFromEuler(new THREE.Euler(b.r, b.r * .7, 0)); this.bitMesh.setMatrixAt(n++, mx.compose(b.p, q, V(1, 1, 1).multiplyScalar(clamp(b.life * 3, 0, 1)))) }
    this.bits = this.bits.filter((b) => b.life > 0); this.bitMesh.count = n; this.bitMesh.visible = n > 0; if (n) this.bitMesh.instanceMatrix.needsUpdate = true
    this.buddy?.update(dt, eye)
  }
  #face(o, dt, part) { const w = Math.atan2(this.eye.x - o.position.x, this.eye.z - o.position.z) * part, up = -Math.atan2(this.eye.y - o.position.y, Math.hypot(this.eye.x - o.position.x, this.eye.z - o.position.z)) * .7; o.rotation.order = 'YXZ'; const f = o.faced ? 1 - Math.exp(-6 * dt) : 1; o.faced = 1; let d = w - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * f; o.rotation.x += (clamp(up, -.9, .5) - o.rotation.x) * f }
  #drop(o) { this.root.remove(o); this.hot = this.hot.filter((h) => { let p = h.box; while (p && p !== o) p = p.parent; return !p }); o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); if (m.material !== getBase()) { m.material.map?.dispose(); m.material.dispose() } } }) }
}
function cover(x, im, l, t, w, h, fy = .5) { const s = Math.max(w / im.width, h / im.height); x.drawImage(im, l + (w - im.width * s) / 2, t + (h - im.height * s) * fy, im.width * s, im.height * s) }
function paper(x) { x.clearRect(0, 0, 1720, 1460); x.fillStyle = WHITE; rr(x, 0, 0, 1720, 1460, 76); x.fill() }
function noShade(o) { o.traverse((m) => { m.castShadow = false }) }
