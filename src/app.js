// AR edition of Reem's portfolio: the desk from the VR room, on your real table.
//   Quest 3S and Android phones : real AR (WebXR), the desk stays on the table while you walk around it
//   iPhone                      : the camera with the desk in front of you (Safari has no WebXR)
//   everything else             : a 3D view on the screen, and a QR code to open it on a phone
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import './styles.css'
import { PORTFOLIO, VR, LINKS, DB, KEY, SIZE, shared } from './config.js'
import { SET, settings, lines } from './settings.js'
import { Desk } from './desk.js'
import { INK, WHITE, FONT, V, clamp, canvas, label, rr, audio, sfx, music } from './kit.js'

const $ = (s) => document.querySelector(s)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const db = (q) => fetch(DB + q, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json() })
async function load() {
  const [all, projects, profile] = await Promise.all([db('categories?select=*&order=sort.asc'), db('projects?select=*&order=sort.asc'), db('profile?select=*&id=eq.1')].map((p) => p.catch(() => [])))
  for (const p of projects) { p.cover_url = shared(p.cover_url); p.gallery = (p.gallery || []).map(shared) }
  if (profile[0]) profile[0].portrait_url = shared(profile[0].portrait_url)
  const cats = all.filter((c) => SET.worlds[c.slug]?.show !== false), links = { ...LINKS }; for (const s of profile[0]?.socials || []) for (const k of ['behance', 'linkedin']) if (s.label?.toLowerCase().includes(k) && /^https:/.test(s.url)) links[k] = s.url
  for (const a of document.querySelectorAll('#links a')) a.href = links[a.dataset.to]
  return { cats, projects, links, profile: profile[0] || { name: 'Reem Ahmed', role: 'UI/UX Designer', bio: '', availability: '', socials: [] } }
}

// ── stage ────────────────────────────────────────────────
const gl = new THREE.WebGLRenderer({ canvas: $('#stage'), alpha: true, antialias: true })
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap
gl.toneMapping = THREE.NoToneMapping; gl.xr.enabled = true; gl.xr.setReferenceSpaceType('local')
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .02, 30), ray = new THREE.Raycaster(), clock = new THREE.Timer()
const spot = new THREE.Group(); scene.add(spot) // the place on the table
const orbit = new OrbitControls(cam, $('#ui')); Object.assign(orbit, { enabled: false, enableDamping: true, enablePan: false, minPolarAngle: .35, maxPolarAngle: 1.5 })
const A = window.__ar = { mode: 'gate', placing: false, size: SIZE.start, yaw: 0, yawTo: 0, drop: 0, desk: null, session: null, spot, cam, gl }
let desk = null

function resize() {
  if (gl.xr.isPresenting) return
  const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); cam.aspect = w / h
  if (A.mode === 'gate') { const wide = w > 900; cam.setViewOffset(w, h, wide ? -w * .23 : 0, wide ? 0 : h * .27, w, h) } else cam.clearViewOffset()
  if (A.mode === 'cam') cam.fov = w < h ? 60 : 42; else cam.fov = 34
  cam.updateProjectionMatrix(); if (A.mode === 'gate' || A.mode === 'screen') frameDesk()
}
function frameDesk() {
  const wide = innerWidth > 900, half = A.mode === 'gate' ? (wide ? .62 : .37) : wide ? .42 : .37, tan = Math.tan(cam.fov * Math.PI / 360), d = Math.max(half / (tan * cam.aspect), (A.mode === 'gate' ? .46 : .37) / tan)
  const dir = V(0, .5, 1).normalize(); orbit.target.set(0, A.mode === 'gate' ? .04 : .02, 0); cam.position.copy(orbit.target).addScaledVector(dir, d); cam.lookAt(orbit.target); orbit.minDistance = d * .3; orbit.maxDistance = d * 1.7
}
addEventListener('resize', resize)
const setSize = (s) => { A.size = clamp(s, SIZE.min, SIZE.max); desk.setScale(A.size); desk.root.position.set(0, .3 * A.size, 0) }
const hint = (t) => { const e = $('#hint'); if (t) e.textContent = t; e.classList.toggle('on', !!t) }

// ── pressing things ──────────────────────────────────────
const live = () => desk.hot.filter((h) => h.on())
const p1 = V(), p2 = V(), p3 = V(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4()
function aim(o, d, help = 0) { // what does this ray point at?
  if (!desk || A.placing) return null
  ray.set(o, d); ray.near = 0; ray.far = 20
  const list = live(), hit = ray.intersectObjects(list.map((h) => h.box), false)[0]
  if (hit) return { h: list.find((h) => h.box === hit.object), at: hit.point, local: desk.home.worldToLocal(p3.copy(hit.point)).clone() }
  let best = null, a = help
  if (help) for (const h of list) { if (h.keyboard || h.id === 'board') continue; h.box.getWorldPosition(p1); const g = p2.subVectors(p1, o).angleTo(d); if (g < a) { a = g; best = { h, at: p1.clone(), local: V() } } }
  return best
}
function press(hit) { if (!hit) return false; audio(); hit.h.press(hit.local); return true }

function tool(id) {
  if (id === 'small' || id === 'big') return A.sizeTo = clamp((A.sizeTo || A.size) * (id === 'big' ? 1.2 : 1 / 1.2), SIZE.min, SIZE.max)
  if (id === 'move') { if (A.mode === 'xr') setTimeout(startPlacing, 180); else if (A.mode === 'cam') { faceDesk(); hint('Here you go. Drag the CD to spin it.'); setTimeout(hint, 3500) } else { A.yawTo = 0; A.sizeTo = SIZE.start; frameDesk() } }
}
function go(kind, x) {
  const url = { vr: VR, home: PORTFOLIO, project: `${PORTFOLIO}/work/${x?.slug}`, link: x }[kind]
  if (!/^(https?:|\/)/.test(url || '')) return
  if (A.session) { const s = A.session; s.addEventListener('end', () => { location.href = url }); s.end().catch(() => { location.href = url }) }
  else if (kind === 'vr' || !window.open(url, '_blank', 'noopener')) { if (kind === 'vr') location.href = url }
}

// ── AR in the headset and on Android ─────────────────────
let ref = null, sources = new Map(), viewerHits = null, anchor = null, anchorOff = null, lastHit = null, noHit = 0, phone = false, quiet = 0
const rays = [0, 1].map(() => {
  const g = new THREE.Group(), line = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0022, 1, 8).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: '#fff6f3', transparent: true, opacity: .9 }))
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.006, 14, 10), new THREE.MeshBasicMaterial({ color: '#ff5f73' })); g.add(line); g.visible = dot.visible = false; scene.add(g, dot); return { g, line, dot, in: null }
})
const sign = (() => { // the words you see in the headset while you choose a place
  const [c, x] = canvas(1100, 300), m = label(c, .44, .12, { depthTest: false }); m.renderOrder = 950; m.visible = false; scene.add(m)
  m.say = (a, b) => { if (m.txt === a) return; m.txt = a; x.clearRect(0, 0, 1100, 300); x.fillStyle = INK; rr(x, 0, 0, 1100, 300, 80); x.fill(); x.fillStyle = WHITE; rr(x, 12, 12, 1076, 262, 70); x.fill(); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `76px ${FONT.display}`; x.fillText(a, 550, 104); x.font = `500 46px ${FONT.body}`; x.fillText(b, 550, 200); m.tex.needsUpdate = true }
  return m
})()

async function startXR() {
  audio()
  const s = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local'], optionalFeatures: ['hit-test', 'anchors', 'hand-tracking', 'dom-overlay'], domOverlay: { root: $('#ui') } })
  A.session = s; phone = s.domOverlayState?.type === 'screen' || (!!s.domOverlayState && s.domOverlayState.type !== 'head-locked') || (matchMedia('(pointer:coarse)').matches && !/OculusBrowser|Quest/i.test(navigator.userAgent)); A.phone = phone
  setMode('xr'); await gl.xr.setSession(s); ref = gl.xr.getReferenceSpace(); try { gl.xr.setFoveation(.3) } catch { /* not there on phones */ }
  sources.clear(); viewerHits = anchor = lastHit = null
  if (s.enabledFeatures ? s.enabledFeatures.includes('hit-test') : s.requestHitTestSource) {
    if (phone) s.requestReferenceSpace('viewer').then((space) => s.requestHitTestSource({ space })).then((h) => { viewerHits = h }).catch(() => {})
    else { const add = () => { for (const i of s.inputSources) if (i.targetRayMode === 'tracked-pointer' && !sources.has(i)) { sources.set(i, null); s.requestHitTestSource({ space: i.targetRaySpace }).then((h) => sources.set(i, h)).catch(() => {}) } }; add(); s.addEventListener('inputsourceschange', add) }
  }
  s.addEventListener('select', onSelect); s.addEventListener('selectstart', onGrab); s.addEventListener('selectend', (e) => { const r = rays.find((r) => r.in === e.inputSource); if (r) { if (r.hold?.far > .06) quiet = performance.now() + 60; r.hold = null } })
  s.addEventListener('end', () => { A.session = null; anchor = null; music.toggle(false); rays.forEach((r) => { r.g.visible = r.dot.visible = false }); sign.visible = false; setMode('gate') })
  const real = (phone ? SIZE.phone : SIZE.start) * clamp(SET.cd.size / 68, .5, 3); A.sizeTo = real; setSize(real)
  if (phone) { desk.board = desk.dock.big = 1.3; desk.reel.big = 1.2 }
  startPlacing()
}
function startPlacing() { A.placing = true; anchor = null; noHit = 0; A.ready = false; desk.reset(); desk.show('lid', true); if (phone) hint('Point your phone at a table and move it slowly.') }
// the CD lands, then it opens and the desk comes up out of the table
function openTable() { setTimeout(() => { if (!A.placing && desk.on === 'lid') { desk.show('home'); desk.boom(0, .4, 0, 40, 1.1); if (SET.cd.light !== 'warm') setTimeout(() => !A.placing && A.mode !== 'gate' && desk.light(SET.cd.light), 1700); if (SET.cd.music && !music.on) music.toggle(true) } }, 620); setTimeout(() => !A.placing && A.mode !== 'gate' && desk.buddy?.say(desk.words.hello), 3300) }
function onSelect(e) {
  if (performance.now() < quiet) return
  if (A.placing) { if (A.ready) place(); return }
  const pose = e.frame.getPose(e.inputSource.targetRaySpace, ref); if (!pose) return
  const r = rays.find((r) => r.in === e.inputSource); if (r?.close) return // the finger is already touching the desk
  m1.fromArray(pose.transform.matrix); const o = V().setFromMatrixPosition(m1), d = V(0, 0, -1).transformDirection(m1)
  if (press(aim(o, d, phone ? .02 : .06))) e.inputSource.gamepad?.hapticActuators?.[0]?.pulse?.(.7, 40)
}
function onGrab(e) { // hold the trigger on the CD and turn it
  if (phone || A.placing) return; const r = rays.find((r) => r.in === e.inputSource), p = r && !r.close && e.frame.getPose(e.inputSource.targetRaySpace, ref); if (!p) return
  m1.fromArray(p.transform.matrix); const g = grab(V().setFromMatrixPosition(m1), V(0, 0, -1).transformDirection(m1)); if (g?.on) r.hold = { a: g.a, far: 0 }
}
function place() {
  A.placing = false; A.drop = 1; A.dropV = 0; sign.visible = false; hint(phone ? 'Tap a small CD. Drag to spin.' : ''); setTimeout(() => !A.placing && hint(''), 7000)
  sfx.thud(); openTable()
  if (lastHit?.createAnchor) lastHit.createAnchor().then((a) => { if (A.placing) return; anchor = a; anchorOff = null }).catch(() => {})
}
function xrFrame(f, dt) {
  const head = gl.xr.getCamera(); head.getWorldPosition(p1)
  if (A.placing) {
    let found = null
    const read = (src) => { for (const h of f.getHitTestResults(src)) { const p = h.getPose(ref); if (!p) continue; m1.fromArray(p.transform.matrix); if (m1.elements[5] > .8) return { h, at: V().setFromMatrixPosition(m1) } } return null }
    if (viewerHits) found = read(viewerHits)
    for (const [i, src] of sources) if (src && (!found || i.handedness === 'right')) try { found = read(src) || found } catch { /* the controller went to sleep */ }
    if (found) { noHit = 0; lastHit = found.h } else if (!phone && (noHit += dt) > 1.2) { // no table found: hold it in front of the controller
      const src = [...A.session.inputSources].find((i) => i.targetRayMode === 'tracked-pointer' && i.handedness !== 'left') || [...A.session.inputSources].find((i) => i.targetRayMode === 'tracked-pointer'), p = src && f.getPose(src.targetRaySpace, ref)
      if (p) { m1.fromArray(p.transform.matrix); lastHit = null; found = { at: V().setFromMatrixPosition(m1).addScaledVector(V(0, 0, -1).transformDirection(m1), .7) } }
    }
    if (found) {
      const first = !A.ready; A.ready = true; spot.position.lerp(found.at, first ? 1 : 1 - Math.exp(-14 * dt)); const y = Math.atan2(p1.x - spot.position.x, p1.z - spot.position.z); if (first) A.yaw = y; A.yawTo = A.yaw + Math.atan2(Math.sin(y - A.yaw), Math.cos(y - A.yaw))
      if (first && phone) hint('Tap to put it down.')
    }
    if (!phone) {
      sign.visible = true; A.ready ? sign.say('PUT IT HERE?', 'Pull the trigger, or pinch.') : sign.say('POINT AT A TABLE', 'A CD will land there.')
      if (A.ready) sign.position.copy(spot.position).add(p2.set(0, .34, 0)); else sign.position.copy(p1).add(V(0, -.08, -1).applyQuaternion(head.getWorldQuaternion(q1)))
      sign.quaternion.copy(head.getWorldQuaternion(q1))
    }
  } else if (anchor && f.trackedAnchors?.has(anchor)) {
    const p = f.getPose(anchor.anchorSpace, ref)
    if (p) { m1.fromArray(p.transform.matrix); const at = V().setFromMatrixPosition(m1); if (!anchorOff) anchorOff = spot.position.clone().sub(at); else spot.position.copy(at).add(anchorOff) }
  }
  // rays and fingers
  let hov = null; const list = [...A.session.inputSources].filter((i) => i.targetRayMode === 'tracked-pointer')
  rays.forEach((r, n) => {
    const i = r.in = list[n]; r.g.visible = r.dot.visible = false; r.close = false; if (!i) return
    const tip = i.hand && f.getJointPose?.(i.hand.get('index-finger-tip'), ref)
    if (tip && !A.placing) touch(r, p2.copy(tip.transform.position)); else r.touching = null
    const p = f.getPose(i.targetRaySpace, ref); if (!p || r.close) return
    m1.fromArray(p.transform.matrix).decompose(r.g.position, r.g.quaternion, p3); r.g.visible = true
    const d = V(0, 0, -1).applyQuaternion(r.g.quaternion); if (r.hold) { const g = grab(r.g.position.clone(), d); if (g) { const k = turnBy(r.hold.a, g.a); r.hold.a = g.a; r.hold.far += Math.abs(k); if (r.hold.far > .04) desk.drag(k) } }
    const hit = r.hold?.far > .06 ? null : aim(r.g.position, d, .06), len = A.placing && A.ready ? r.g.position.distanceTo(spot.position) : hit ? hit.at.distanceTo(r.g.position) : .5
    r.line.scale.z = clamp(len, .05, 3); r.line.material.color.set(hit ? '#ff5f73' : '#fff6f3'); if (hit) { r.dot.visible = true; r.dot.position.copy(hit.at); if (!hov || i.handedness === 'right') hov = hit; if (r.last !== hit.h.id) i.gamepad?.hapticActuators?.[0]?.pulse?.(.25, 15) } r.last = hit?.h.id
  })
  if (!phone) desk.hover(hov?.h.id, hov?.local)
}
function touch(r, tip) { // real fingers on the tiny keys
  let inside = null; const s = A.size
  for (const h of live()) {
    h.box.worldToLocal(p3.copy(tip)); const pad = .05 / 1, x = Math.abs(p3.x) - h.size.x / 2, y = p3.y - h.size.y / 2, yb = -p3.y - h.size.y / 2, z = Math.abs(p3.z) - h.size.z / 2
    if (Math.max(x, y, yb, z) * s < .07) r.close = true
    if (x < pad && z < pad && y < pad && yb < pad) { inside = h; break }
  }
  const local = desk.home.worldToLocal(p3.copy(tip)).clone(), id = inside && (inside.keyboard ? 'k' + desk.keyAt(local.x, local.z)?.i : inside.id)
  if (id && !r.touching && performance.now() - (r.t || 0) > 160) { r.t = performance.now(); audio(); inside.press(local) }
  r.touching = id || null
}

// ── iPhone: camera behind, desk in front ─────────────────
const turnQ = new THREE.Quaternion(), HALF = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), Z = V(0, 0, 1); let gyro = false, stream = null
function onTurn(e) {
  if (e.alpha == null && e.beta == null) return
  const r = Math.PI / 180, so = (screen.orientation?.angle ?? window.orientation ?? 0) * r
  turnQ.setFromEuler(new THREE.Euler((e.beta || 0) * r, (e.alpha || 0) * r, -(e.gamma || 0) * r, 'YXZ')).multiply(HALF).multiply(q1.setFromAxisAngle(Z, -so))
  if (!gyro) { gyro = true; cam.quaternion.copy(turnQ); faceDesk() }
}
function faceDesk() { const d = V(0, 0, -1).applyQuaternion(gyro ? turnQ : cam.quaternion), y = Math.atan2(-d.x, -d.z), far = clamp(.37 / (Math.tan(cam.fov * Math.PI / 360) * innerWidth / innerHeight), .85, 1.45); spot.position.set(-Math.sin(y) * far, -.5 * far, -Math.cos(y) * far); A.yaw = A.yawTo = y }
async function startCam() {
  audio(); gyro = false
  const ask = window.DeviceOrientationEvent?.requestPermission?.().catch(() => 'no')
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false }) } catch { note('The camera is off for this page. Allow it in your browser settings, or look at the desk in 3D.'); return }
  await ask; const v = $('#video'); v.srcObject = stream; v.play().catch(() => {})
  setMode('cam'); if (innerWidth < innerHeight) (desk.board = 1.4, desk.reel.big = 1.25); cam.position.set(0, 0, 0); cam.rotation.set(-.42, 0, 0); faceDesk(); addEventListener('deviceorientation', onTurn); A.drop = 1; A.dropV = 0
  hint('Tap a small CD. Drag to spin.'); setTimeout(() => hint(''), 7000); desk.show('lid', true); openTable()
}
const note = (t) => { $('#note').textContent = t }

// ── modes ────────────────────────────────────────────────
function setMode(m) {
  if (A.mode === 'cam' && m !== 'cam') { removeEventListener('deviceorientation', onTurn); stream?.getTracks().forEach((t) => t.stop()); $('#video').srcObject = null }
  A.mode = m; document.documentElement.dataset.mode = m; orbit.enabled = m === 'screen'; A.placing = false; hint('')
  if (m === 'gate' || m === 'screen') { spot.position.set(0, 0, 0); A.yaw = A.yawTo = 0; A.sizeTo = SIZE.start; setSize(SIZE.start); cam.quaternion.identity() }
  if (desk) { desk.board = desk.reel.big = 1; desk.dock.big = m !== 'xr' && innerWidth < innerHeight ? 1.4 : 1; desk.gate = m === 'gate'; if (m === 'gate') { music.toggle(false); desk.reset(); desk.show('home', true); A.show = 0; A.showAt = 5 } }
  desk && (desk.under.visible = m !== 'gate'); resize(); setTimeout(resize, 60)
}
function startScreen() { audio(); setMode('screen'); hint(matchMedia('(pointer:coarse)').matches ? 'Tap a small CD. Drag the big one.' : 'Click a small CD. Drag the big one to spin it.'); setTimeout(() => hint(''), 7000); desk.reset(); desk.show('lid', true); openTable() }

// ── spinning the CD (and the pictures) ───────────────────
const plane = new THREE.Plane(V(0, 1, 0)), n1 = V()
function grab(o, d) { // where on the CD does this ray point? null when it is somewhere else
  if (!desk || A.placing || desk.panel) return null
  desk.root.getWorldPosition(n1); plane.constant = -n1.y; ray.set(o, d); const hit = ray.ray.intersectPlane(plane, V()); if (!hit) return null
  desk.root.worldToLocal(hit); const r = Math.hypot(hit.x, hit.z); return { r, a: Math.atan2(hit.x, hit.z), on: desk.on === 'reel' ? r < 14 : r > 5.8 && r < 9.3 }
}
const turnBy = (from, to) => { const d = to - from; return Math.atan2(Math.sin(d), Math.cos(d)) }

// touch and mouse
const fingers = new Map(); let moved = 0, pinch = null
const ui = $('#ui'), onKey = (e) => e.target.closest('button,a')
ui.addEventListener('beforexrselect', (e) => { if (onKey(e)) e.preventDefault() })
ui.addEventListener('pointerdown', (e) => { if (onKey(e) || A.mode === 'gate') return; if (!fingers.size) moved = 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { pinch = null; A.spin = null } else if (A.mode === 'screen') { const g = rayGrab(e); if (g?.on) { A.spin = { x: e.clientX }; orbit.enabled = false } } }, true)
const rayGrab = (e) => { cam.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); return grab(ray.ray.origin.clone(), ray.ray.direction.clone()) }
ui.addEventListener('pointermove', (e) => {
  const f = fingers.get(e.pointerId)
  if (!f) { if (A.mode === 'screen' && e.pointerType === 'mouse') { const h = pointAt(e); desk.hover(h?.h.id, h?.local); ui.style.cursor = h && h.h.id !== 'board' ? 'pointer' : rayGrab(e)?.on ? 'ew-resize' : 'grab' } return }
  const dx = e.clientX - f[0], dy = e.clientY - f[1]; moved += Math.hypot(dx, dy); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (A.spin && moved > 6) return desk.drag(dx * .007)
  if (A.mode !== 'cam' && A.mode !== 'xr') return
  if (fingers.size === 2) {
    const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]); quiet = performance.now() + 400
    if (pinch && !A.placing) { A.sizeTo = clamp((A.sizeTo || A.size) * d / pinch.d, SIZE.min, SIZE.max); setSize(A.sizeTo); let t = r - pinch.r; t = Math.atan2(Math.sin(t), Math.cos(t)); A.yaw -= t; A.yawTo = A.yaw } pinch = { d, r }
  } else if (moved > 10 && !A.placing) { desk.drag(dx * .008); if (A.mode === 'xr') quiet = performance.now() + 250 }
})
const lift = (e) => { fingers.delete(e.pointerId); pinch = null; A.spin = null; if (A.mode === 'screen') orbit.enabled = true }
ui.addEventListener('pointerup', lift); ui.addEventListener('pointercancel', lift)
const pointAt = (e) => { cam.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); return aim(ray.ray.origin.clone(), ray.ray.direction.clone(), matchMedia('(pointer:coarse)').matches ? .02 : 0) }
ui.addEventListener('click', (e) => { if (onKey(e) || (A.mode !== 'screen' && A.mode !== 'cam') || moved > 10) return; press(pointAt(e)) })
addEventListener('keydown', (e) => { if (A.mode !== 'screen' || e.metaKey || e.ctrlKey || e.altKey || document.activeElement?.closest?.('button,a')) return; if (e.key === 'Escape' && desk.on !== 'home') return desk.back(); if (desk.on === 'reel' && /^Arrow(Left|Right)$/.test(e.key)) return desk.reel.turn(e.key === 'ArrowLeft' ? 1 : -1); if (desk.on !== 'home') return; const a = { Escape: 'esc', Backspace: 'del', Enter: 'enter' }[e.key] || e.key.toUpperCase(), k = desk.keys.find((k) => k.act === a); if (k) { audio(); desk.press(k); e.preventDefault() } })
document.addEventListener('visibilitychange', () => { if (document.hidden) music.toggle(false) })

// ── every frame ──────────────────────────────────────────
const eye = V(), wq = new THREE.Quaternion(), still = matchMedia('(prefers-reduced-motion:reduce)').matches
function tick(ms, f) {
  clock.update(ms); const dt = Math.min(clock.getDelta(), .05) || .016; if (!desk) return
  if (A.mode === 'gate') A.yaw = A.yawTo = still ? -.35 : -.3 + Math.sin(ms / 4200) * .35
  if (A.mode === 'screen') { const y = desk.panel ? .22 : desk.on === 'reel' ? .065 : /^w:/.test(desk.on) ? 0 : -.01, up = (y * A.size / SIZE.start - orbit.target.y) * Math.min(1, dt * 4); orbit.target.y += up; cam.position.y += up; orbit.update() }
  if (A.mode === 'gate' && !still && (A.showAt -= dt) < 0) { A.showAt = 7.5; const c = desk.data.cats, n = A.show = (A.show + 1) % (c.length + 1); desk.show(n ? desk.world(c[n - 1]) : 'home') } // the start screen shows what is inside
  if (A.mode === 'cam' && gyro) cam.quaternion.slerp(turnQ, 1 - Math.exp(-18 * dt))
  if (f && A.session && ref) xrFrame(f, dt)
  if (A.sizeTo && Math.abs(A.sizeTo - A.size) > 1e-5) setSize(A.size + (A.sizeTo - A.size) * Math.min(1, dt * 10))
  A.yaw += (A.yawTo - A.yaw) * Math.min(1, dt * 9); spot.rotation.y = A.yaw
  if (A.placing) { desk.root.visible = A.ready; desk.root.position.y = .3 * A.size + .03 + Math.sin(ms / 320) * .006 } else { desk.root.visible = true; if (A.drop > 0 || Math.abs(A.dropV || 0) > .01) { A.dropV = (A.dropV || 0) - 14 * dt; A.drop += A.dropV * dt; if (A.drop < 0) { A.drop = 0; A.dropV = A.dropV < -.9 ? -A.dropV * .32 : 0 } } desk.root.position.y = .3 * A.size + Math.max(0, A.drop) * .08 }
  if (desk.move && desk.move.to !== 'home') hint('')
  spot.updateMatrixWorld(true)
  const c = gl.xr.isPresenting ? gl.xr.getCamera() : cam; c.getWorldPosition(eye); c.getWorldQuaternion(wq); desk.root.worldToLocal(eye); desk.update(dt, eye)
  if (desk.buddy) desk.buddy.bub.quaternion.copy(desk.turn.getWorldQuaternion(q1).invert().multiply(wq))
  if (A.mode === 'gate' && desk.buddy) desk.buddy.bub.visible = false
  if (gl.xr.isPresenting) { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = (A.frame = (A.frame || 0) + 1) % 3 === 0 } else gl.shadowMap.autoUpdate = true // shadows every third frame keep the headset smooth
  gl.render(scene, cam)
}

// ── start ────────────────────────────────────────────────
async function main() {
  document.documentElement.dataset.mode = 'gate'
  const go3d = $('#go3d'), goar = $('#goar'), words = import(/* @vite-ignore */ new URL('/words.js?' + Math.floor(Date.now() / 36e5), location.href).href).then((m) => m.WORDS).catch(() => ({}))
  const xr = await navigator.xr?.isSessionSupported?.('immersive-ar').catch(() => false), touchCam = matchMedia('(pointer:coarse)').matches && !!navigator.mediaDevices?.getUserMedia
  if (xr) { goar.hidden = false; goar.onclick = () => startXR().catch((e) => { console.warn(e); note('AR did not start. Allow it when the browser asks, then try again.') }); note('Clear some table, about 70 cm. The floor works too.') }
  else if (touchCam) { goar.hidden = false; goar.onclick = startCam; note('It asks for your camera. Nothing is recorded.') }
  else { document.documentElement.classList.add('far'); go3d.classList.add('pink') }
  go3d.onclick = startScreen; for (const b of document.querySelectorAll('header a, header button')) b.addEventListener('pointerdown', (e) => e.stopPropagation()) // or the drag control takes the press
  $('#exit').onclick = () => (A.session ? A.session.end() : setMode('gate'))
  const [data, w] = await Promise.all([settings().then(load), words, Promise.race([Promise.all([document.fonts.load('40px Milany', 'REEM'), ...[500, 600, 700].map((n) => document.fonts.load(`${n} 40px Poppins`, 'Reem'))]).catch(() => {}), wait(3000)])])
  desk = A.desk = new Desk(gl, data, lines(w), go); desk.onTool = tool; spot.add(desk.root); setSize(SIZE.start); await desk.wake()
  document.fonts.ready.then(() => desk.repaint()); setMode('gate'); gl.setAnimationLoop(tick)
  document.documentElement.classList.add('ready'); goar.disabled = go3d.disabled = false
}
main().catch((e) => { console.error(e); note('Something did not load. Refresh the page and try again.') })
