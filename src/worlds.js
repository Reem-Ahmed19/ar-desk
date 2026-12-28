// One little world per CD. Each comes out of the hole in the table on its own lift.
//   maze   UX: the logo runs the way to the project you pick
//   city   UI: the buildings are screens
//   wheel  CODING: a Ferris wheel of browser windows, half of it is under your table
//   stamp  BRANDING: a big logo stamp and real products
// Every world: { g, title, tip, enter(), leave(), update(dt, t, eye) }
import * as THREE from 'three'
import { PINK, INK, WHITE, SIDE, DARK, FONT, V, at, clamp, rand, pick, Shape, solid, canvas, tex, label, rr, cover, plate, noShade, backOut, sfx, note } from './kit.js'
import { MARK } from './buddy.js'
import { floor } from './stage.js'

const HOT = '#ff5f73'
const project = (D, p) => () => { sfx.key(12, .8); D.project(p) }
// a picture that fills itself in when it has loaded, and can change to the next one
function screenTex(D, w, h, bg = DARK) {
  const [c, x] = canvas(w, h), t = tex(c); x.fillStyle = bg; x.fillRect(0, 0, w, h)
  t.show = (url, fy) => D.pic(url).then((im) => { if (!im) return; cover(x, im, 0, 0, w, h, fy); t.needsUpdate = true }); return t
}
const toEye = (o, eye, dt, k = 6) => { const w = Math.atan2(eye.x - o.position.x, eye.z - o.position.z), d = w - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-k * dt)) }

// ── UX: find the way ─────────────────────────────────────
export function maze(D, id, list) {
  const g = new THREE.Group(), N = 7, C = 1.18, Y = -2.1, H = .74, half = (N - 1) / 2
  const xy = (i) => [(i % N - half) * C, (Math.floor(i / N) - half) * C], inside = (i) => Math.hypot(...xy(i)) < 4.75, cells = [...Array(N * N).keys()].filter(inside), next = (i) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { const x = i % N + a, y = Math.floor(i / N) + b, j = y * N + x; return x >= 0 && x < N && y >= 0 && y < N && inside(j) ? j : -1 }).filter((j) => j >= 0)
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, open = new Set(), key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`), seen = new Set([24]), stack = [24]
  while (stack.length) { const i = stack[stack.length - 1], free = next(i).filter((j) => !seen.has(j)); if (!free.length) { stack.pop(); continue } const j = free[Math.floor(rnd() * free.length)]; open.add(key(i, j)); seen.add(j); stack.push(j) }
  for (const i of cells) for (const j of next(i)) if (rnd() < .07) open.add(key(i, j))
  const walls = new Shape(), done = new Set(), wall = (x, z, turn) => walls.box(turn ? .17 : C + .17, H, turn ? C + .17 : .17, .035, WHITE, at(x, Y + H / 2, z), .08)
  for (const i of cells) { const [x, z] = xy(i); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const cx = i % N + a, cy = Math.floor(i / N) + b, j = cx >= 0 && cx < N && cy >= 0 && cy < N && inside(cy * N + cx) ? cy * N + cx : -1, k = j < 0 ? `${i}:${a}${b}` : key(i, j); if (done.has(k) || (j >= 0 && open.has(k))) continue; done.add(k); wall(x + a * C / 2, z + b * C / 2, a !== 0) } }
  g.add(floor('#ff8b97', Y), solid(walls, .024))
  const path = (from, to) => { const prev = new Map([[from, -1]]), q = [from]; while (q.length) { const i = q.shift(); if (i === to) break; for (const j of next(i)) if (open.has(key(i, j)) && !prev.has(j)) { prev.set(j, i); q.push(j) } } const out = []; for (let i = to; i !== -1 && i !== undefined; i = prev.get(i)) out.unshift(i); return out }
  const point = (i) => V(xy(i)[0], Y, xy(i)[1])
  // pins stand as far from each other as the maze allows
  const spots = []; const wish = [[-2.9, -2.4], [2.9, -2.6], [.4, 2.9], [-3.4, 1.6], [3.5, 1.2], [0, -3.6]]; for (const [a, b] of wish.slice(0, list.length)) spots.push(cells.filter((i) => !spots.includes(i) && i !== 24).sort((i, j) => Math.hypot(xy(i)[0] - a, xy(i)[1] - b) - Math.hypot(xy(j)[0] - a, xy(j)[1] - b))[0])
  const pins = list.slice(0, 6).map((p, n) => {
    const o = new THREE.Group(), head = new THREE.Group(), [x, z] = xy(spots[n]), y = [2.1, 2.5, 1.35, 1.7, 1.6, 3][n] - Y, tone = n % 2 ? WHITE : PINK
    o.position.set(x, Y, z); head.position.y = y; o.add(solid(new Shape().round([[.075, 0], [.075, y - 1.25]], INK, null, 4), 0)); o.add(head)
    head.add(solid(new Shape().round([[1.28, -.2], [1.28, .2]], tone, at(0, 0, 0, Math.PI / 2), 14).round([[.06, -1.95], [.78, -.98]], tone, null, 9), .045))
    const t = screenTex(D, 512, 512); t.show(p.cover_url); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.08, 48), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), r = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.12, 48), new THREE.MeshBasicMaterial({ color: INK })); m.position.z = s * .206; r.position.z = s * .21; if (s < 0) m.rotation.y = r.rotation.y = Math.PI; head.add(m, r) }
    const pl = plate(p.title, 3.1, .56); pl.position.set(0, -1.42, .84); head.add(pl); noShade(o)
    const P = { p, o, head, y, k: 0, v: 0, cell: spots[n], pl }; P.hot = D.hotBox('pin-' + p.slug, 2.8, 3.1, .9, V(0, -.35, 0), () => run(P), { zone: id, parent: head }); g.add(o); return P
  })
  // footprints
  const TN = 90, trail = new THREE.InstancedMesh(new THREE.CircleGeometry(.085, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: WHITE }), TN), zero = new THREE.Matrix4().makeScale(0, 0, 0), steps = []; for (let i = 0; i < TN; i++) trail.setMatrixAt(i, zero); trail.frustumCulled = false; g.add(trail)
  let cell = 24, wait = 1, busy = false
  const step = (p) => { const l = steps[steps.length - 1]; if (!l || l.p.distanceToSquared(p) > .1) { steps.push({ p: p.clone(), t: 0 }); if (steps.length > TN) steps.shift() } }
  const walkTo = (to, speed, then) => { const l = path(cell, to), pts = l.map(point); let i = 0; D.buddy.onStep = step; D.buddy.walk(pts, speed, () => { cell = to; then?.() }); return l.length }
  function run(P) {
    if (busy) return; busy = true; P.v += 7; sfx.tone(note(9), .2, .07); D.buddy.say(D.words.run); const from = nearest(D.buddy.pos); cell = from; const n = path(cell, P.cell).length
    walkTo(P.cell, clamp(n * C / 1.5, 4, 13), () => { D.buddy.happy = 1.5; P.v += 12; sfx.win(); setTimeout(() => { busy = false; D.on === id && D.project(P.p) }, 380) })
  }
  const nearest = (p) => cells.slice().sort((a, b) => point(a).distanceToSquared(p) - point(b).distanceToSquared(p))[0]
  return {
    g, title: 'Find the way', tip: 'Tap a pin. My logo knows the way there.',
    enter() { busy = false; steps.length = 0; const b = D.buddy; b.sizeTo = .72; b.calm = true; cell = 24; b.hop(point(24), { h: 3, d: .8, flip: 1 }); wait = 2.2 },
    leave() { D.buddy.onStep = null }, 
    update(dt, t, eye) {
      for (const P of pins) { P.v += -P.k * 160 * dt - P.v * 9 * dt; P.k += P.v * dt; const hov = D.hovId === P.hot.id ? 1 : 0; P.hv = (P.hv || 0) + (hov - (P.hv || 0)) * Math.min(1, dt * 10); P.head.position.y = P.y + Math.sin(t * 1.6 + P.cell) * .07 + P.k * .25 + P.hv * .2; P.head.scale.setScalar(1 + P.hv * .1); toEye(P.o, eye, dt) }
      if (D.on === id && !busy && !D.buddy.path && !D.buddy.jump && !D.buddy.queue.length && (wait -= dt) < 0) { wait = rand(1.2, 2.8); walkTo(pick(pins.length ? pins.map((P) => P.cell).concat(cells) : cells), 2.1) }
      const m = new THREE.Matrix4(); steps.forEach((s) => { s.t += dt }); while (steps.length && steps[0].t > 7) steps.shift(); for (let i = 0; i < TN; i++) { const s = steps[i]; s ? trail.setMatrixAt(i, m.makeScale(1, 1, 1).multiplyScalar(clamp((7 - s.t) * .6, 0, 1)).setPosition(s.p.x, Y + .03, s.p.z)) : trail.setMatrixAt(i, zero) } trail.instanceMatrix.needsUpdate = true
    },
  }
}

// ── UI: a city of screens ────────────────────────────────
export function city(D, id, list) {
  const g = new THREE.Group(); g.add(floor('#ffb3ba'))
  const [c, x] = canvas(1024, 1024); x.strokeStyle = WHITE; x.lineWidth = 46; x.lineCap = 'round'; x.beginPath(); x.moveTo(60, 560); x.lineTo(964, 560); x.moveTo(512, 560); x.lineTo(512, 1000); x.moveTo(330, 40); x.lineTo(330, 560); x.stroke(); x.strokeStyle = PINK; x.lineWidth = 6; x.setLineDash([26, 26]); x.stroke(); x.setLineDash([]); x.fillStyle = 'rgba(255,255,255,.55)'; for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) if ((a + b) % 2 === 0) x.fillRect(20 + a * 40, 20 + b * 40, 4, 4)
  const road = new THREE.Mesh(new THREE.CircleGeometry(5.7, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); road.position.y = .012; g.add(road)
  const kinds = [{ n: 'tv', w: 5.7, h: 3.5, x: 0, z: -2.7, up: .9, ry: 0 }, { n: 'phone', w: 2.15, h: 4.3, x: -3.5, z: 1.15, up: .1, ry: .34 }, { n: 'tablet', w: 3, h: 3.9, x: 3.15, z: .95, up: .1, ry: -.34 }, { n: 'phone', w: 1.6, h: 3.1, x: -1.2, z: 2.9, up: .1, ry: .1 }, { n: 'phone', w: 1.6, h: 3.1, x: 1.6, z: 3.2, up: .1, ry: -.1 }, { n: 'tablet', w: 2, h: 2.6, x: -4.7, z: -1.3, up: .1, ry: .5 }]
  const towers = list.slice(0, 6).map((p, i) => {
    const k = kinds[i], o = new THREE.Group(), s = new Shape(), y = k.up + k.h / 2, T = .52, tone = k.n === 'tv' ? DARK : i % 2 ? WHITE : PINK
    s.box(k.w, T, k.h, .1, tone, at(0, y, 0, Math.PI / 2), k.n === 'phone' ? .42 : .3); if (k.n === 'tv') for (const q of [-1, 1]) s.box(.3, 1.2, .3, .08, PINK, at(q * 1.7, .5, 0, 0, 0, q * -.22), .1)
    const body = solid(s, .05); o.add(body); const m = k.n === 'phone' ? .16 : .2, sw = k.w - m * 2, sh = k.h - m * 2 - .5, t = screenTex(D, 640, Math.round(640 * sh / sw)), pics = [p.cover_url, ...(p.gallery || [])].slice(0, 4)
    t.show(pics[0], 0); const scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), line = new THREE.Mesh(new THREE.PlaneGeometry(sw + .1, sh + .1), new THREE.MeshBasicMaterial({ color: INK })); scr.position.set(0, y + .25, T / 2 + .012); line.position.set(0, y + .25, T / 2 + .006); o.add(line, scr)
    const pl = plate(p.title, sw, .44, tone === DARK ? PINK : tone === WHITE ? PINK : WHITE); pl.position.set(0, y - k.h / 2 + .37, T / 2 + .02); o.add(pl); o.position.set(k.x, 0, k.z); o.rotation.y = k.ry; g.add(o); for (const q of [line, scr, pl]) q.castShadow = false
    const P = { o, t, pics, n: 0, at: 3 + i, k: 0, v: 0, d: 0 }; P.hot = D.hotBox('screen-' + p.slug, k.w, k.h, .8, V(0, y, 0), () => { P.v += 5; project(D, p)() }, { zone: id, parent: o }); return P
  })
  // the big switch is the light switch of your room
  const sw = new THREE.Group(); sw.position.set(0, .02, 4.35); sw.add(solid(new Shape().box(2, .3, 1.02, .08, WHITE, at(0, .15, 0), .5), .04)); const knob = solid(new Shape().round([[.4, 0], [.4, .22], [.34, .28]], HOT, null, 9), .035); knob.position.y = .3; sw.add(knob); if (list.length < 4) { g.add(sw); D.hotBox('switch', 2.1, .8, 1.2, V(0, .3, 0), () => { sfx.key(3, .9); D.light(D.mood === 'night' ? 'warm' : 'night') }, { zone: id, parent: sw }) }
  // trees made of interface parts
  const bits = new Shape(); for (const [a, b, h, q] of [[-1.7, -.3, .9, PINK], [1.45, -.15, .7, WHITE], [4.9, -1.6, 1, PINK], [-4.6, -1.2, 1.1, WHITE], [4.4, 2.9, .75, WHITE], [-2.1, 3.9, .8, HOT]]) if (list.length < 4 || Math.abs(a) > 4.3) bits.round([[.07, 0], [.07, h]], INK, at(a, 0, b), 4).round([[.42, h], [.42, h + .3], [.36, h + .36]], q, at(a, 0, b), 9); g.add(solid(bits, .03))
  // cursors fly around like birds
  const sh = new THREE.Shape([[0, 0], [0, -1], [.25, -.78], [.42, -1.14], [.58, -1.06], [.42, -.72], [.72, -.72]].map(([a, b]) => new THREE.Vector2(a - .3, b + .5))), bg = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: false }).translate(0, 0, -.05), big = new THREE.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: true, bevelThickness: .03, bevelSize: .07, bevelSegments: 1 }).translate(0, 0, -.12)
  const birds = [0, 1, 2].map((i) => { const o = new THREE.Group(), q = new THREE.Group(); q.add(new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: i === 1 ? HOT : '#fff', toneMapped: false })), new THREE.Mesh(big, new THREE.MeshBasicMaterial({ color: INK }))); o.add(q); g.add(o); return { o, q, a: i * 2.1, s: .5 + i * .13, y: 5 + i * .55, r: 3.6 + i * .7 } })
  return {
    g, title: 'Screen city', tip: 'Tap a building. The switch turns off your room.',
    enter() { towers.forEach((P, i) => { P.k = 0; P.wait = .25 + i * .14 }); D.buddy.sizeTo = .9; D.buddy.calm = false; D.buddy.hop(V(0, 0, 1.6), { h: 2.6, d: .75, flip: 1 }) }, leave() {},
    update(dt, t, eye) {
      for (const P of towers) {
        P.wait = (P.wait || 0) - dt; if (P.wait < 0) { const was = P.k; P.k = Math.min(1, P.k + dt / .6); if (!was && P.k) sfx.tone(note(7 + towers.indexOf(P) * 2), .25, .05) } const hov = D.hovId === P.hot.id ? 1 : 0; P.v += (hov * .05 - P.d) * 220 * dt - P.v * 12 * dt; P.d += P.v * dt
        const k = Math.max(.001, backOut(P.k)); P.o.scale.set(k * (1 - P.d * .3), k * (1 + P.d), k); if (P.pics.length > 1 && (P.at -= dt) < 0) { P.at = 4.2; P.n = (P.n + 1) % P.pics.length; P.t.show(P.pics[P.n], 0) }
      }
      knob.position.x += ((D.mood === 'night' ? .48 : -.48) - knob.position.x) * Math.min(1, dt * 12)
      for (const b of birds) { b.a += dt * b.s; b.o.position.set(Math.cos(b.a) * b.r, b.y + Math.sin(t * 1.7 + b.a) * .3, Math.sin(b.a) * b.r); toEye(b.o, eye, 1, 9); b.q.rotation.z = Math.sin(b.a * 2) * .35 - .2; b.q.scale.setScalar(.85 + Math.max(0, Math.sin(t * 5 + b.r)) * .06) }
    },
  }
}

// ── CODING: the wheel under the table ────────────────────
export function wheel(D, id, list) {
  const g = new THREE.Group(), RAD = 4.45, Y = 1.35, spin = new THREE.Group(); spin.position.y = Y; g.add(spin)
  const s = new Shape(), n = Math.max(6, Math.min(8, list.length * 2)); for (const z of [-.95, .95]) for (let i = 0; i < n; i++) s.box(RAD * 2, .12, .1, .03, i % 2 ? WHITE : PINK, at(0, 0, z, 0, 0, i / n * Math.PI), .04); spin.add(solid(s, .035))
  for (const z of [-.95, .95]) for (const [r, tb, col, side] of [[RAD, .12, PINK, 0], [RAD, .165, INK, 1], [RAD * .62, .08, WHITE, 0], [RAD * .62, .12, INK, 1]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tb, 10, 80), side ? new THREE.MeshBasicMaterial({ color: col, side: 1 }) : new THREE.MeshStandardMaterial({ color: col, roughness: .45 })); m.position.z = z; m.castShadow = !side; spin.add(m) }
  const hub = solid(new Shape().round([[1.15, -1.25], [1.15, 1.2], [1.05, 1.3]], DARK, at(0, 0, 0, Math.PI / 2), 12), .05); hub.position.y = Y; g.add(hub); const [hc, hx] = canvas(256, 256); hx.fillStyle = PINK; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.font = `700 92px ${FONT.body}`; hx.fillText('</>', 128, 134); for (const q of [1, -1]) { const l = label(hc, 1.7, 1.7); l.position.set(0, Y, q * 1.32); if (q < 0) l.rotation.y = Math.PI; g.add(l) }
  const legs = new Shape(); for (const z of [-1.5, 1.5]) for (const q of [-1, 1]) legs.box(.26, 5.4, .22, .06, WHITE, at(q * 1.55, Y - 2.5, z, 0, 0, q * .56), .08); g.add(solid(legs, .04))
  const cabins = [...Array(list.length ? n : 0).keys()].map((i) => {
    const p = list[i % list.length], turn = Math.floor(i / list.length), pics = [p.cover_url, ...(p.gallery || [])], o = new THREE.Group(), q = new THREE.Group(), w = 2.75, h = 2.05, tone = i % 2 ? WHITE : PINK; o.add(q); q.position.y = -.95
    q.add(solid(new Shape().box(w, .34, h, .08, tone, at(0, 0, 0, Math.PI / 2), .2), .045)); q.add(solid(new Shape().box(.12, .5, .5, .03, INK, at(0, 1.05, 0), .04), 0))
    const [c, x] = canvas(700, 522), t = tex(c), draw = (im) => { x.fillStyle = tone; x.fillRect(0, 0, 700, 522); x.fillStyle = INK; for (let d = 0; d < 3; d++) { x.beginPath(); x.arc(44 + d * 40, 42, 12, 0, 7); x.fill() } x.textAlign = 'left'; x.textBaseline = 'middle'; fit7(x, p.title); x.save(); rr(x, 20, 80, 660, 422, 24); x.clip(); x.fillStyle = DARK; x.fillRect(0, 0, 700, 522); im && cover(x, im, 20, 80, 660, 422, 0); x.restore(); x.lineWidth = 8; x.strokeStyle = INK; rr(x, 20, 80, 660, 422, 24); x.stroke(); t.needsUpdate = true }
    const fit7 = (x, s) => { let f = 38; do x.font = `${f}px ${FONT.display}`; while (x.measureText(s.toUpperCase()).width > 510 && --f > 14); x.fillText(s.toUpperCase(), 166, 45) }
    draw(); D.pic(pics[Math.min(turn, pics.length - 1)]).then((im) => im && draw(im)); for (const z of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, h - .1), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); f.position.z = z * .176; if (z < 0) f.rotation.y = Math.PI; q.add(f) }
    g.add(o); const P = { p, o, q, a: i / n * Math.PI * 2, sw: 0, sv: 0, wp: V() }; P.hot = D.hotBox('window-' + p.slug + i, w, h, 1.2, V(), project(D, p), { zone: id, parent: q, also: () => o.position.y > 1.2 }); return P
  })
  // code floats up out of the hole
  const signs = ['{ }', '< >', ';', '( )', '/>', '#'].map((w) => { const [c, x] = canvas(160, 160); x.fillStyle = PINK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 84px ${FONT.body}`; x.fillText(w, 80, 84); return tex(c) }), dust = [...Array(14).keys()].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: signs[i % 6], transparent: true, depthWrite: false, toneMapped: false })); g.add(m); return { m, a: rand(0, 6.3), r: rand(3.2, 5.2), y: rand(-9, 5), s: rand(.6, 1.3) } })
  let speed = 0
  return {
    g, title: 'Code goes round', tip: 'Tap a window before it dives under your table.',
    enter() { speed = 1.6; const b = D.buddy; b.sizeTo = .8; b.calm = true; b.queue.length = 0; const top = cabins[0]; if (top) { b.hop(V(0, Y + RAD + 1, 0), { h: 3, d: .8, flip: 1, then: () => { if (D.on !== id) return; const c = cabins.slice().sort((a, b) => b.o.position.y - a.o.position.y)[0]; b.ride = (p) => { p.copy(c.o.position); p.y += .16 } } }) } }, leave() { D.buddy.ride = null },
    update(dt, t, eye) {
      const hov = cabins.some((P) => P.hot.id === D.hovId); speed += ((hov ? .05 : .26) - speed) * Math.min(1, dt * 2.5); spin.rotation.z -= speed * dt
      for (const P of cabins) { const a = P.a + spin.rotation.z; P.o.position.set(Math.cos(a) * RAD, Y + Math.sin(a) * RAD, 0); P.sv += (-P.sw * 14 + Math.cos(a) * speed * .8) * dt - P.sv * 1.6 * dt; P.sw += P.sv * dt; P.o.rotation.z = P.sw; const k = P.hot.id === D.hovId ? 1.1 : 1; P.q.scale.setScalar(P.q.scale.x + (k - P.q.scale.x) * Math.min(1, dt * 10)) }
      for (const d of dust) { d.y += dt * d.s; if (d.y > 6.5) d.y = -9; d.a += dt * .15; d.m.position.set(Math.cos(d.a) * d.r, d.y, Math.sin(d.a) * d.r); d.m.material.opacity = clamp((6.5 - d.y) * .4, 0, .95); d.m.rotation.y = Math.atan2(eye.x - d.m.position.x, eye.z - d.m.position.z) }
    },
  }
}

// ── BRANDING: the stamp ──────────────────────────────────
let markShape = null
const markPath = () => (markShape ||= new Path2D(MARK))
export function stamp(D, id, list) {
  const g = new THREE.Group(), paper = new THREE.Group(); g.add(paper); paper.add(floor(WHITE)); const [c, x] = canvas(1400, 1400), pt = tex(c), sheet = new THREE.Mesh(new THREE.CircleGeometry(5.72, 80).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pt, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); sheet.position.y = .014; paper.add(sheet)
  const shade = new THREE.Mesh(new THREE.CircleGeometry(5.72, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#1a0509', opacity: .26, polygonOffset: true, polygonOffsetFactor: -4 })); shade.position.y = .02; shade.receiveShadow = true; g.add(shade)
  const tones = [PINK, INK, HOT, SIDE, '#ffb36b'], DIST = 2.55; let tone = 0, hits = 0
  const print = () => { // on the paper, where the stamp is right now
    const u = 700 / 5.72, a = paper.rotation.y, lx = DIST * Math.sin(a), lz = -DIST * Math.cos(a), k = 3.1 * u / 140
    x.globalAlpha = .13; x.fillStyle = WHITE; x.beginPath(); x.arc(700, 700, 700, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = tones[tone]
    x.save(); x.translate(700 + lx * u, 700 + lz * u); x.rotate(a + rand(-.16, .16)); x.scale(k, k); x.translate(-113.5, -115); x.fill(markPath()); x.restore()
    for (let i = 0; i < 9; i++) { const q = rand(0, 6.3), r = rand(1.75, 2.5); x.beginPath(); x.arc(700 + (lx + Math.cos(q) * r) * u, 700 + (lz + Math.sin(q) * r) * u, rand(3, 13), 0, 7); x.fill() }
    pt.needsUpdate = true
  }
  const press = new THREE.Group(); press.position.set(0, 4, -DIST); g.add(press)
  press.add(solid(new Shape().box(3.9, .42, 3.9, .1, '#4a363d', at(0, .22, 0), .5).box(3.4, .7, 3.4, .16, PINK, at(0, .75, 0), .5).round([[.95, 1.05], [.52, 1.5], [.45, 2.1], [.62, 2.5], [.95, 2.85], [1, 3.25], [.7, 3.65], [.2, 3.8]], DARK, null, 12), .055))
  const [mc, mx] = canvas(256, 256); mx.scale(1.2, 1.2); mx.translate(-7, -9); mx.fillStyle = INK; mx.fill(markPath()); for (const [y, z, ry] of [[.75, 1.712, 0], [.75, -1.712, Math.PI]]) { const l = label(mc, .6, .6); l.position.set(0, y, z); l.rotation.y = ry; press.add(l) }
  let clock = 1.4, v = 0, down = false, turnTo = 0
  const hit = () => { hits++; tone = hits % tones.length; print(); sfx.thud(); for (const P of goods) P.v += 2.6; D.boom(0, .2, -DIST, 9, .6); if (D.buddy && D.on === id && !D.buddy.jump) { D.buddy.sqv += 9 } }
  D.hotBox('press', 3.9, 4, 3.9, V(0, 1.9, 0), () => { clock = Math.min(clock, 0) }, { zone: id, parent: press })
  const places = [[-3.35, 1.35], [0, 3.55], [3.35, 1.35], [-4.55, -1.3], [4.55, -1.3], [2, 4.2]]
  const goods = list.slice(0, 6).map((p, i) => {
    const o = new THREE.Group(), q = new THREE.Group(), [a, b] = places[i], t = screenTex(D, 700, 700, PINK), kind = i % 3; o.add(q); t.show(p.cover_url, .4); const pic = (geo) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), w = pic
    if (kind === 0) { q.add(solid(new Shape().round([[.74, 0], [1.02, 2.15], [1.1, 2.15], [1.1, 2.4], [.98, 2.42], [.94, 2.62], [.3, 2.64]], WHITE, null, 14), .045)); const cg = new THREE.CylinderGeometry(.99, .835, 1.3, 48, 1, true, -1.15, 2.3); const m = w(cg); m.position.y = 1.18; m.scale.set(1.012, 1, 1.012); q.add(m) }
    else if (kind === 1) { q.add(solid(new Shape().box(2.5, 1.95, 1.5, .06, WHITE, at(0, .98, 0), .08), .045)); const m = w(new THREE.PlaneGeometry(2.34, 1.79)); m.position.set(0, .98, .762); const m2 = m.clone(); m2.position.z = -.762; m2.rotation.y = Math.PI; q.add(m, m2); q.add(solid(new Shape().box(.5, .1, 1.54, .02, HOT, at(0, 1.96, 0), .04), .03)) }
    else { q.add(solid(new Shape().box(2.05, 2.35, 1, .05, PINK, at(0, 1.18, 0), .08), .045)); const m = w(new THREE.PlaneGeometry(1.8, 1.8)); m.position.set(0, 1.12, .512); const m2 = m.clone(); m2.position.z = -.512; m2.rotation.y = Math.PI; q.add(m, m2); for (const z of [-.3, .3]) for (const [tb, col, side] of [[.05, WHITE, 0], [.085, INK, 1]]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.42, tb, 8, 24, Math.PI), new THREE.MeshBasicMaterial({ color: col, side })); h.position.set(0, 2.35, z); q.add(h) } }
    const pl = plate(p.title, 2.7, .5, i % 2 ? PINK : WHITE); pl.rotation.x = -.62; pl.position.set(0, .3, 1.42); o.add(pl); o.position.set(a, .03, b); g.add(o)
    const P = { o, q, y: 0, v: 0 }; P.hot = D.hotBox('good-' + p.slug, 2.6, 2.7, 2, V(0, 1.3, .1), () => { P.v += 5; project(D, p)() }, { zone: id, parent: o }); return P
  })
  return {
    g, title: 'Stamp it', tip: 'Tap a product. Hit the stamp.',
    enter() { clock = 1.2; D.buddy.sizeTo = .85; D.buddy.calm = true; D.buddy.hop(V(-2.1, 0, 3.7), { h: 2.8, d: .8, flip: 1 }) }, leave() {},
    update(dt, t, eye) {
      clock -= dt; if (clock < 0 && !down) { v -= 95 * dt; press.position.y += v * dt; if (press.position.y <= .02) { press.position.y = .02; down = true; v = 0; clock = .32; hit() } } else if (down && clock < 0) { down = false; clock = 2.6; turnTo -= Math.PI * 2 / 5; v = 0 } else if (!down) { const y = 3.4 + Math.sin(t * 2) * .12 + (clock < .28 ? .6 : 0); press.position.y += (y - press.position.y) * Math.min(1, dt * 4.5) }
      paper.rotation.y += (turnTo - paper.rotation.y) * Math.min(1, dt * 4)
      for (const P of goods) { P.v -= 24 * dt; P.y += P.v * dt; if (P.y < 0) { P.y = 0; P.v = P.v < -1.2 ? -P.v * .3 : 0 } const hov = D.hovId === P.hot.id ? 1 : 0; P.hv = (P.hv || 0) + (hov - (P.hv || 0)) * Math.min(1, dt * 10); P.q.position.y = P.y; P.q.scale.setScalar(1 + P.hv * .1); toEye(P.o, eye, dt, 4) }
    },
  }
}

export const WORLDS = { 'ux-research': maze, 'ui-design': city, coding: wheel, branding: stamp }
export const makeWorld = (D, cat, i) => (WORLDS[cat.slug] || [maze, city, wheel, stamp][i % 4])(D, 'w:' + cat.slug, D.data.projects.filter((p) => p.category_slug === cat.slug))
