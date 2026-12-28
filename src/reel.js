// One project: its pictures stand in a ring over the open hole. Spin them with your finger.
import * as THREE from 'three'
import { PINK, INK, WHITE, DARK, V, clamp, canvas, tex, rr, backOut, sfx, note } from './kit.js'

export class Reel {
  constructor(D) {
    this.D = D; this.g = new THREE.Group(); this.items = []; this.a = 0; this.v = 0; this.big = 1
    // light that comes up out of the table
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uT; varying vec2 v; void main(){ float s = .5 + .5 * sin(v.x * 50.26 + uT * .8) * sin(v.x * 31.4 - uT * .5); float k = pow(1. - v.y, 2.2) * (.1 + .22 * s); gl_FragColor = vec4(vec3(1., .6, .64) * k, k * .5); }' })
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 5.7, 7, 64, 1, true).translate(0, 3.3, 0), m); this.g.add(this.beam)
  }
  open(p) {
    this.clear(); const D = this.D, pics = [...new Set([p.cover_url, ...(p.gallery || [])].filter(Boolean))].slice(0, 12), n = pics.length; this.p = p; this.a = 0; this.v = 0; this.n = n
    pics.forEach((url, i) => {
      const o = new THREE.Group(), [c, x] = canvas(1024, 700), t = tex(c), W = 7.6, H = W * 700 / 1024, face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, toneMapped: false })), back = new THREE.Mesh(face.geometry, new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, color: PINK, side: 1, toneMapped: false }))
      const draw = (im) => { // the frame takes the shape of the picture
        x.clearRect(0, 0, 1024, 700); let w = 976, h = 652; if (im) { const s = Math.min(w / im.width, h / im.height); w = im.width * s; h = im.height * s } const l = (1024 - w) / 2, u = 700 - 24 - h; x.fillStyle = INK; rr(x, l - 22, u - 22, w + 44, h + 44, 40); x.fill(); x.fillStyle = i % 2 ? WHITE : PINK; rr(x, l - 13, u - 13, w + 26, h + 26, 32); x.fill(); x.save(); rr(x, l, u, w, h, 22); x.clip(); x.fillStyle = DARK; x.fillRect(l, u, w, h); im && x.drawImage(im, l, u, w, h); x.restore(); t.needsUpdate = true
      }
      draw(); D.pic(url).then((im) => im && draw(im)); o.add(face, back); this.g.add(o)
      const it = { o, i, th: i / n * Math.PI * 2, k: 0, wait: .15 + Math.min(i, n - i) * .07, t }; it.hot = D.hotBox('pic-' + i, W, H, .5, V(), () => this.tap(it), { zone: 'reel', parent: o }); this.items.push(it)
    })
  }
  tap(it) { sfx.key(8, .6); let d = -(it.th + this.a); d = Math.atan2(Math.sin(d), Math.cos(d)); this.turn(Math.abs(d) < .05 ? -1 : Math.round(d / this.gap())) }
  gap() { return Math.PI * 2 / Math.max(1, this.n) }
  turn(steps) { if (this.n < 2) return; this.to = Math.round((this.to ?? this.a) / this.gap() + steps) * this.gap(); sfx.scratch(3) }
  drag(d) { this.to = null; this.a += d; this.held = .12; this.v = d * 40; sfx.scratch(d * 30) }
  now() { return this.n ? ((Math.round(-this.a / this.gap()) % this.n) + this.n) % this.n : 0 }
  clear() { for (const i of this.items) { this.g.remove(i.o); this.D.hot = this.D.hot.filter((h) => h !== i.hot); i.t.dispose(); i.o.traverse((m) => { m.geometry?.dispose(); m.material?.dispose() }) } this.items = [] }
  update(dt, t) {
    this.beam.material.uniforms.uT.value = t; this.held = Math.max(0, (this.held || 0) - dt)
    if (this.to != null) this.a += (this.to - this.a) * (1 - Math.exp(-8 * dt)); else if (!this.held) { this.a += this.v * dt; this.v *= Math.exp(-4 * dt); if (Math.abs(this.v) < .6) this.to = Math.round(this.a / this.gap()) * this.gap() }
    const w = this.now(); if (w !== this.was) { this.was = w; sfx.tone(note(5 + w % 6), .16, .035); this.onTurn?.(w, this.n) }
    for (const it of this.items) {
      const a0 = it.th + this.a, f = Math.pow(clamp(Math.cos(a0), 0, 1), 12), a = a0 + Math.sin(a0) * .55, c = Math.cos(a); it.wait -= dt; if (it.wait < 0) it.k = Math.min(1, it.k + dt / .8); const k = backOut(it.k), s = (.42 + .58 * f) * (this.D.hovId === it.hot.id && f < .9 ? 1.08 : 1) * (1 + (this.big - 1) * f)
      it.o.position.set(Math.sin(a) * 6.6, 3.2 + (1 - c) * 1.9 + (this.big - 1) * 2.3 * f + Math.sin(t * 1.2 + it.i) * .06 - (1 - k) * 12, c * 3.2 + .6 + f * 1.6); it.o.rotation.set(-.16 * f, Math.sin(a) * .5, (1 - k) * 1.5); it.o.scale.setScalar(Math.max(.001, s))
    }
  }
}
