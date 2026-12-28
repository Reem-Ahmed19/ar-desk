// The logo character. Same body, eyes and way of moving as in the VR room.
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { shared } from './config.js'
import { PINK, INK, WHITE, DARK, FONT, V, at, clamp, rand, pick, smooth, Shape, solid, ink, getBase, canvas, label, rr, sfx } from './kit.js'

export const MARK = 'M75.209 45.0423C69.4462 45.0825 63.3279 45.0938 57.2779 45.076C50.6228 45.0565 45.1854 50.416 45.1589 57.0711L45 96.9295L69.1577 96.8747C72.4692 96.8595 82.2972 96.1432 84.5215 98.25C85.6 99.2848 86.2165 100.71 86.2312 102.205C86.2692 105.299 81.5 110 76.5 113L67.4314 117.462C53.6986 124.22 45 138.195 45 153.5C45 153.5 45.0022 175.082 45 185.05H65.2485C68.1419 185.011 72.0754 185.003 75.4497 185.001C77.2551 185 78.9902 184.302 80.2934 183.053L90.153 173.601L112.979 150.727C114.82 148.881 121.423 141.974 123.027 140.856C123.987 140.18 125.163 139.884 126.329 140.024C127.485 140.172 128.52 140.812 129.171 141.779C130.72 144.036 130.202 155.452 130.201 158.836L130.236 185.06L136.71 185.033L182 185L181.907 168.983C181.902 163.873 182.244 157.143 180.942 152.359C179.744 148.083 177.444 144.196 174.277 141.086C167.549 134.367 159.628 133.357 150.588 133.638C147.471 133.735 140.29 134.303 137.939 132.314C133.628 128.668 139.768 123.913 142.368 121.317L162.117 101.618C173.092 90.6795 185.822 81.4517 180.879 63.6592C177.922 53.0167 168.047 45.4745 157.007 45.1415C146.934 44.994 136.817 45.114 126.734 45.0995L75.209 45.0423Z'

// the sculpted body from the VR room; if it can't load, the flat logo is pushed out into 3D
export async function body() {
  try {
    const e = (await fetch(shared('/models/reem.json')).then((r) => { if (!r.ok) throw 0; return r.json() })).mark
    const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer
    const q = new Int16Array(raw(e.p)), p = new Float32Array(q.length)
    for (let i = 0; i < p.length; i++) p[i] = q[i] / 2e4
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(e.i)), 1))
    g.computeVertexNormals(); g.setAttribute('sn', g.attributes.normal)
    return g
  } catch {
    const path = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${MARK}"/></svg>`).paths[0]
    let g = new THREE.ExtrudeGeometry(path.toShapes(), { depth: 16, bevelEnabled: true, bevelThickness: 11, bevelSize: 6, bevelOffset: -4, bevelSegments: 6, curveSegments: 14 })
    g.translate(-113.5, -185, -8).scale(1 / 140, -1 / 140, 1 / 140)
    g.deleteAttribute('uv'); g.deleteAttribute('normal')
    g = mergeVertices(g, 1e-4)
    const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]
    g.computeVertexNormals(); g.setAttribute('sn', g.attributes.normal)
    return g
  }
}

export class Buddy {
  constructor(world, geo, words) {
    this.W = world; this.words = words; this.said = new Set()
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body)
    const u = this.u = { uP: { value: 0 }, uA: { value: 0 }, uS: { value: 1 }, uB: { value: new THREE.Vector2() } }
    const head = 'uniform float uP,uA,uS; uniform vec2 uB;'
    const move = `float lw = 1. - smoothstep(.04,.42,position.y), sd = smoothstep(.0,.12,position.x); float ph = uP + sd * 3.14159; transformed.y += lw * max(0., sin(ph)) * .17 * uA; transformed.x += lw * cos(ph) * .13 * uA;
      transformed.y *= uS; transformed.xz *= 1. / sqrt(uS); float yy = position.y * position.y; transformed.x += uB.x * yy; transformed.z += uB.y * yy;`
    const base = getBase()
    const mat = new THREE.MeshStandardMaterial({ color: PINK, roughness: .38, envMap: base.envMap, envMapIntensity: .6, emissive: PINK, emissiveIntensity: .16 })
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = head + '\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; ${move}`) }
    const skin = new THREE.Mesh(geo, mat), line = new THREE.Mesh(geo, ink(.026, `${head}@@${move}`, u))
    skin.castShadow = true; skin.frustumCulled = line.frustumCulled = false
    this.body.add(skin, line)
    const hit = new THREE.Raycaster(V(.03, .8, 5), V(0, 0, -1)).intersectObject(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: 2 })))[0]
    this.faceZ = hit ? hit.point.z : .13
    const black = new THREE.MeshStandardMaterial({ color: '#0b0708', roughness: .12, envMap: base.envMap, envMapIntensity: .9 }), white = new THREE.MeshBasicMaterial({ color: '#fff' })
    const ball = new THREE.SphereGeometry(1, 18, 14), arc = new THREE.TorusGeometry(.052, .0145, 8, 18, Math.PI)
    const add = (g, m, x, y, z, sx, sy, sz, to) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); to.add(o); return o }
    this.face = new THREE.Group(); this.body.add(this.face); this.eyes = []; this.joy = []
    for (const x of [-.125, .125]) {
      const e = new THREE.Group(); e.position.x = x
      add(ball, black, 0, 0, 0, .052, .082, .03, e); add(ball, white, .017, .032, .028, .017, .021, .01, e)
      this.face.add(e); this.eyes.push(e)
      const j = add(arc, black, x, -.03, .012, 1, 1, 1, this.face); j.visible = false; this.joy.push(j)
    }
    this.mouth = add(arc, black, 0, -.1, .012, .62, -.55, .7, this.face)
    this.phones = new THREE.Group()
    this.phones.add(new THREE.Mesh(new THREE.TorusGeometry(.44, .036, 10, 28, Math.PI), new THREE.MeshStandardMaterial({ color: WHITE, roughness: .4 })))
    this.phones.add(new THREE.Mesh(new THREE.TorusGeometry(.44, .056, 10, 28, Math.PI), new THREE.MeshBasicMaterial({ color: INK, side: 1 })))
    const cups = new Shape(); for (const s of [-1, 1]) cups.box(.16, .27, .27, .06, DARK, at(s * .45, 0, 0)); this.phones.add(solid(cups, .02))
    this.head = new THREE.Group(); this.head.add(this.phones); this.body.add(this.head)
    this.hat = solid(new Shape().round([[.2, 0], [.19, .02], [.02, .42]], WHITE).round([[.05, .4], [.075, .45], [.05, .5]], '#ff5f73').round([[.165, .09], [.118, .19]], '#ff5f73'), .018)
    this.hat.position.set(.06, .24, 0); this.hat.rotation.z = -.2; this.head.add(this.hat)
    const [c, x] = canvas(900, 420); this.bg = x
    this.bub = label(c, 1.5, .7, { depthTest: false, depthWrite: false }); this.bub.renderOrder = 900; this.bub.visible = false
    world.turn.add(this.root, this.bub)
    Object.assign(this, { pos: V(-2.5, 0, -.3), home: V(-2.5, 0, -.3), size: 1.08, sizeTo: 1.08, path: null, ride: null, onStep: null, yaw: 0, sq: 1, sqv: 0, wob: new THREE.Vector2(), wobv: new THREE.Vector2(), look: new THREE.Vector2(), blink: 2, happy: 0, queue: [], jump: null, spin: 0, bk: 0, bt: 0, next: 5, last: V(), t: 0 })
  }
  say(list) {
    if (!list?.length) return
    let line = list
    if (Array.isArray(list)) {
      let left = list.filter((l) => !this.said.has(l))
      if (!left.length) { list.forEach((l) => this.said.delete(l)); left = list }
      line = pick(left); this.said.add(line)
    }
    const c = this.bg, rows = ['']
    c.clearRect(0, 0, 900, 420); c.font = `600 54px ${FONT.body}`
    for (const w of line.split(' ')) { const r = rows[rows.length - 1], n = r ? r + ' ' + w : w; c.measureText(n).width > 720 && r ? rows.push(w) : rows[rows.length - 1] = n }
    rows.length = Math.min(rows.length, 4)
    const w = Math.max(...rows.map((r) => c.measureText(r).width)) + 90, h = rows.length * 68 + 58, x = 450 - w / 2, y = 372 - h
    const tail = (g) => { c.beginPath(); c.moveTo(420 - g, 366); c.lineTo(480 + g, 366); c.lineTo(450, 408 + g); c.closePath(); c.fill() }
    c.fillStyle = INK; rr(c, x - 9, y - 9, w + 18, h + 26, 52); c.fill(); tail(12)
    c.fillStyle = '#a8989a'; rr(c, x, y, w, h + 8, 44); c.fill()
    c.fillStyle = WHITE; rr(c, x, y, w, h, 44); c.fill(); tail(0)
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'
    rows.forEach((r, i) => c.fillText(r, 450, y + 63 + i * 68 + 3))
    this.bub.tex.needsUpdate = true; this.bt = 1.9 + line.split(' ').length * .34; this.bk = 0; sfx.talk(line.split(' ').length)
  }
  hop(to, o = {}) { this.queue.push({ to: to.clone(), h: .8, d: .55, flip: 0, ...o }) }
  poke() { this.sqv -= 3; this.happy = 1.8; sfx.boing(); this.queue.length < 2 && this.hop(this.pos, { h: 1.1, d: .6, flip: 1 }); this.say(this.words.tap) }
  walk(points, speed = 3, then) { this.queue.length = 0; this.jump = null; this.spin = 0; this.ride = null; this.path = { list: points.map((p) => p.clone()), speed, then } }
  stop() { this.path = this.ride = this.jump = null; this.queue.length = 0; this.spin = 0 }
  goHome() { if (this.pos.distanceTo(this.home) > .3) this.hop(this.home, { h: 1.2 }) }
  update(dt, cam) { // cam: where the visitor's eyes are, in desk units
    this.t += dt; const t = this.t, p = this.pos; this.last.copy(p)
    let step = 0, to = null
    if (this.ride) { this.ride(p) } else if (this.path) {
      const w = this.path, a = w.list[0], d = V().subVectors(a, p), l = d.length(), m = w.speed * dt; step = 1
      if (l <= m) { p.copy(a); w.list.shift(); if (!w.list.length) { this.path = null; w.then?.() } } else { p.addScaledVector(d, m / l); to = Math.atan2(d.x, d.z) }
      this.onStep?.(p)
    } else if (this.jump) {
      const j = this.jump; j.t += dt; const k = clamp(j.t / j.d, 0, 1)
      p.lerpVectors(j.from, j.to, k); p.y += 4 * j.h * k * (1 - k); this.spin = j.flip * Math.PI * 2 * smooth(k)
      if (k >= 1) { this.jump = null; this.spin = 0; this.sqv -= 9; sfx.noise(.05, 700, .1); j.then?.() }
    } else if (this.queue.length) {
      const j = this.queue.shift(); this.jump = { ...j, t: -.09, from: p.clone() }; this.sqv += 8; sfx.hop()
    } else if (!this.calm && (this.next -= dt) < 0) { this.next = rand(6, 12); if (Math.random() < .5) this.hop(p, { h: .35, d: .34 }) }
    const dx = cam.x - p.x, dz = cam.z - p.z, far = Math.hypot(dx, dz)
    const want = to ?? Math.atan2(dx, dz), turn = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw))
    this.yaw += turn * Math.min(1, dt * (step ? 12 : 2.6))
    this.u.uP.value += dt * 13; this.u.uA.value += (step * .9 - this.u.uA.value) * Math.min(1, dt * 12)
    this.sqv += (((this.jump && this.jump.t < 0 ? .7 : 1) - this.sq) * 260 - this.sqv * 14) * dt; this.sq = clamp(this.sq + this.sqv * dt, .6, 1.36)
    const vx = clamp((p.x - this.last.x) / dt, -6, 6), vz = clamp((p.z - this.last.z) / dt, -6, 6), cs = Math.cos(this.yaw), sn = Math.sin(this.yaw)
    this.wobv.x += (-(vx * cs - vz * sn) * 5 - this.wob.x * 120 - this.wobv.x * 7) * dt; this.wobv.y += (-(vx * sn + vz * cs) * 5 - this.wob.y * 120 - this.wobv.y * 7) * dt
    this.wob.addScaledVector(this.wobv, dt); this.wob.x = clamp(this.wob.x, -.4, .4); this.wob.y = clamp(this.wob.y, -.4, .4)
    const bend = this.wob.x + (this.W.musicOn ? Math.sin(t * 6) * .06 : 0), s = this.sq + Math.sin(t * 1.7) * .01, size = this.size += (this.sizeTo - this.size) * Math.min(1, dt * 6)
    this.u.uS.value = s; this.u.uB.value.set(bend, this.wob.y)
    this.root.position.copy(p); this.root.rotation.y = this.yaw; this.root.scale.setScalar(size)
    this.body.rotation.x = this.spin; this.body.position.set(0, this.spin ? .5 * (1 - Math.cos(this.spin)) : 0, this.spin ? -.5 * Math.sin(this.spin) : 0)
    this.happy = Math.max(0, this.happy - dt); this.blink -= dt; if (this.blink < 0) this.blink = rand(3, 7)
    const joy = this.happy > 0, up = Math.atan2(cam.y - p.y - .75, Math.max(.4, far))
    this.look.x += (clamp(turn * .05, -.05, .05) - this.look.x) * Math.min(1, dt * 6); this.look.y += (clamp(up * .05, -.03, .045) - this.look.y) * Math.min(1, dt * 6)
    this.face.position.set(.03 + bend * .64 + this.look.x, .8 * s + this.look.y, this.faceZ / Math.sqrt(s) - .012 + this.wob.y * .64)
    this.eyes.forEach((e) => { e.visible = !joy; e.scale.y += ((this.blink < .13 ? .1 : 1) - e.scale.y) * Math.min(1, dt * 26) }); this.joy.forEach((e) => { e.visible = joy })
    this.mouth.scale.y = this.bt > 0 && this.bk > .5 ? -(.5 + Math.abs(Math.sin(t * 13)) * .9) : joy ? -1.05 : -.55
    this.head.position.set(.02 + bend * .72, .79 * s, this.wob.y * .7); this.head.rotation.z = -bend * .9
    const show = (o, on) => { o.k = (o.k || 0) + ((on ? 1 : 0) - (o.k || 0)) * Math.min(1, dt * 9); o.visible = o.k > .02; o.scale.setScalar(Math.max(.001, o.k)) }
    show(this.phones, this.W.musicOn); show(this.hat, this.W.mood === 'party' && !this.W.musicOn)
    this.bt -= dt; this.bk += ((this.bt > 0 ? 1 : 0) - this.bk) * (1 - Math.exp(-13 * dt)); this.bub.visible = this.bk > .02
    if (this.bub.visible) {
      const k = clamp(far * .2, 1.7, 3) * this.bk
      this.bub.position.set(p.x, p.y + size * 1.05 + (this.hat.visible || this.phones.visible ? .3 : .06) + .35 * k, p.z + .3)
      this.bub.lookWorld = true; this.bub.scale.setScalar(k)
    }
  }
}
