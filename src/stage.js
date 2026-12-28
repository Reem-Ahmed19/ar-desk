// The stage: a giant CD that lies on the real table and opens a hole in it.
// Everything on the desk comes out of that hole on a lift. Also here: the lamp's effect on the real room.
import * as THREE from 'three'
import { PINK, INK, WHITE, SIDE, FONT, V, at, clamp, Shape, solid, canvas, tex, rr, fit, wrap } from './kit.js'

export const R = { hole: 6, cd: 8.9, table: -.3, deep: 14 } // sizes in desk units

const polar = (r0, r1, a0 = 0, a = Math.PI * 2, seg = 128) => { // a flat ring whose picture runs around it
  const g = new THREE.RingGeometry(r0, r1, seg, 1, a0, a), p = g.attributes.position, uv = g.attributes.uv, n = seg + 1
  for (let i = 0; i < p.count; i++) uv.setXY(i, (i % n) / seg, i < n ? 1 : 0)
  return g.rotateX(-Math.PI / 2)
}

export class Stage {
  constructor(root, turn) {
    this.root = root; this.turn = turn
    // the real table hides whatever is below it, except through the hole
    const hide = new THREE.Mesh(new THREE.RingGeometry(R.hole - .02, 90, 96, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false })); hide.position.y = R.table; hide.renderOrder = -40; root.add(hide)
    this.under = new THREE.Mesh(new THREE.RingGeometry(R.cd - .1, 18, 72, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#1a0509', opacity: .36 })); this.under.position.y = R.table + .015; this.under.receiveShadow = true; root.add(this.under)
    this.#cd(); this.#well(); this.#room(); this.#sticker()
  }

  #cd() {
    const cd = this.cd = new THREE.Group(); this.turn.add(cd)
    this.foil = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uD: { value: 1 } },
      vertexShader: 'varying vec3 p, e; void main(){ p = position; vec4 w = modelMatrix * vec4(position, 1.); e = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, uD; varying vec3 p, e; void main(){ float r = length(p.xz), a = atan(p.z, p.x), va = atan(e.z, e.x); vec3 E = normalize(e); float k = abs(cos(a - va)), k2 = abs(cos((a - va) * 1.5 + .8));
        float h = r * .34 + E.y * 1.5 + k * 1.3; vec3 rain = .55 + .45 * cos(6.283 * (h + vec3(0., .33, .62))); vec3 c = mix(vec3(.86, .5, .58), rain, .42 + .55 * pow(k, 2.)); c += .42 * pow(k, 40.) + .25 * pow(k2, 60.); c *= .965 + .035 * sin(r * 70.);
        float w = fwidth(r) * 1.2; vec3 ink = vec3(.012, .006, .008); c = mix(c, ink, smoothstep(${(R.cd - .13).toFixed(2)} - w, ${(R.cd - .13).toFixed(2)} + w, r)); gl_FragColor = vec4(c * uD, 1.);\n#include <colorspace_fragment>\n }`,
    })
    cd.add(new THREE.Mesh(new THREE.RingGeometry(R.hole + .62, R.cd, 128, 1).rotateX(-Math.PI / 2), this.foil))
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(R.cd, R.cd, -R.table, 128, 1, true), new THREE.MeshBasicMaterial({ color: INK })); edge.position.y = R.table / 2; edge.castShadow = true; cd.add(edge)
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(R.hole, R.hole, -R.table, 128, 1, true), new THREE.MeshBasicMaterial({ color: SIDE, side: 1 })); lip.position.y = R.table / 2; cd.add(lip)
    const [c, x] = canvas(4096, 96); this.bandTex = tex(c); this.bandTex.wrapS = THREE.RepeatWrapping
    this.band = () => { x.fillStyle = PINK; x.fillRect(0, 0, 4096, 96); x.fillStyle = INK; x.fillRect(0, 0, 4096, 10); x.fillRect(0, 86, 4096, 10); x.font = `54px ${FONT.display}`; x.textBaseline = 'middle'; const t = 'REEM AHMED      UI/UX DESIGNER      SPIN ME      ', w = x.measureText(t).width, n = Math.max(1, Math.round(4096 / w)); for (let i = 0; i < n; i++) { x.save(); x.translate(i * 4096 / n, 0); x.scale(4096 / n / w, 1); x.fillText(t, 10, 51); x.restore() } this.bandTex.needsUpdate = true }
    this.band(); cd.add(new THREE.Mesh(polar(R.hole, R.hole + .64), new THREE.MeshBasicMaterial({ map: this.bandTex, toneMapped: false })))
  }

  #well() { // the inside of your table
    this.wellU = { uT: { value: 0 }, uL: { value: 0 }, uC: { value: new THREE.Color(PINK) } }
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R.hole, R.hole, R.deep, 96, 1, true), new THREE.ShaderMaterial({
      side: 1, uniforms: this.wellU, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT, uL; uniform vec3 uC; varying vec3 p; float h2(vec2 v){ return fract(sin(dot(v, vec2(12.9, 78.2))) * 43758.5); }
        void main(){ float d = ${(R.deep / 2).toFixed(1)} - p.y, a = atan(p.z, p.x) / 6.2832 * 40.; vec2 g = vec2(a, d * 1.1); float row = floor(g.y); g.x += mod(row, 2.) * .5; vec2 c = floor(g), f = fract(g) - .5; vec2 q = abs(f) - vec2(.36, .34); float s = length(max(q, 0.)) - .08; float w = fwidth(d) * 1.6; float key = 1. - smoothstep(-w, w, s);
        float lit = step(.86, h2(c + floor(uT * .7 + h2(c) * 9.))); float wave = exp(-pow((d - uL) * .75, 2.)); vec3 deep = vec3(.012, .005, .008); vec3 cap = mix(vec3(.085, .045, .055), uC * .62, max(lit * .8, wave)); vec3 col = mix(deep, cap, key); col *= exp(-d * .2) * 1.25; col += uC * .32 * exp(-d * 2.6); gl_FragColor = vec4(col, 1.);\n#include <colorspace_fragment>\n }`,
    })); m.position.y = -R.deep / 2; this.turn.add(m)
    const b = new THREE.Mesh(new THREE.CircleGeometry(R.hole, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b0507' })); b.position.y = -R.deep + .02; this.turn.add(b)
  }

  #room() { // night and party change the real room, not only the desk
    this.roomU = { uN: { value: 0 }, uP: { value: 0 }, uT: { value: 0 }, uE: { value: V() }, uB: { value: 0 } }
    const m = this.dome = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.ShaderMaterial({
      side: 1, depthWrite: false, depthTest: false, blending: THREE.NoBlending, uniforms: this.roomU, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uN, uP, uT, uB; uniform vec3 uE; varying vec3 p; float h2(vec2 v){ return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){ vec3 d = normalize(p - uE); float t = d.y < -.001 ? (${R.table} - uE.y) / d.y : 1e4; vec2 hit = uE.xz + d.xz * t; float far = d.y < -.001 ? length(hit) : 1e3;
        float pool = 1. - smoothstep(8., 26., far); float an = atan(d.x, d.z), el = asin(clamp(d.y, -1., 1.));
        vec3 c = vec3(.02, .008, .02); float a = uN * mix(.74, .2, pool); c = mix(c, vec3(.32, .13, .08), pool * .6);
        vec2 g = vec2((an / 6.28318 + .5) * 82., el * 13.); vec2 id = floor(g), f = fract(g) - .5; float r = h2(id); vec2 o = (vec2(h2(id + 3.), h2(id + 7.)) - .5) * .6; float tw = .55 + .45 * sin(uT * (1. + r * 3.) + r * 40.); float l = length((f - o) * vec2(cos(el), 1.)); float star = step(.72, r) * (1. - smoothstep(.02, .05 + .05 * h2(id + 9.), l)) * tw * smoothstep(.02, .2, el) * uN;
        vec3 md = normalize(vec3(-.55, .62, -.75)); float m1 = 1. - smoothstep(.115, .12, distance(d, md)), m2 = 1. - smoothstep(.115, .12, distance(d, normalize(md + vec3(.075, .04, 0.)))); float moon = clamp(m1 - m2, 0., 1.) * uN; float halo = exp(-distance(d, md) * 5.) * .35 * uN;
        c = mix(c, vec3(1., .72, .74), halo); a = max(a, halo * .6); c = mix(c, vec3(1., .93, .9), max(star, moon)); a = max(a, max(star, moon));
        vec2 q = vec2((an / 6.28318 + .5) * 44. + uT * .5, el * 7. + sin(uT * .3) * .6); float rw = floor(q.y); q.x += mod(rw, 2.) * .5 + rw * uT * .12; vec2 qi = floor(q); qi.x = mod(qi.x, 44.); float dot1 = 1. - smoothstep(.15, .23, length((fract(q) - .5) * vec2(cos(el), 1.))); vec3 hue = .55 + .45 * cos(6.283 * (h2(qi) + uT * .08 + vec3(0., .33, .67)));
        float pa = uP * (dot1 * (.5 + .4 * uB) + .4 * (1. - dot1)); c = mix(c, mix(vec3(.05, .0, .06), hue, dot1), uP); a = mix(a, pa, uP); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`,
    })); m.renderOrder = -60; m.frustumCulled = false; m.visible = false; this.root.add(m)
  }

  #sticker() { // the words on the CD, always on your side of the table
    const [c, x] = canvas(2048, 470); this.sg = x; this.stickTex = tex(c); const a = 1.36
    this.stick = new THREE.Mesh(polar(R.hole + .78, R.cd - .28, -Math.PI / 2 - a / 2, a, 48), new THREE.MeshBasicMaterial({ map: this.stickTex, transparent: true, toneMapped: false })); this.stick.position.y = .03; this.stick.renderOrder = 2
    this.front = new THREE.Group(); this.front.add(this.stick); this.root.add(this.front)
  }
  write(title, line = '') {
    this.words = [title, line]; const x = this.sg; x.clearRect(0, 0, 2048, 470); x.fillStyle = INK; rr(x, 6, 6, 2036, 458, 90); x.fill(); x.fillStyle = WHITE; rr(x, 22, 22, 2004, 426, 76); x.fill()
    x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const long = line.length > 62; fit(x, title.toUpperCase(), long ? 150 : 210, FONT.display, 1860); x.fillText(title.toUpperCase(), 1024, long ? 182 : 235)
    x.fillStyle = SIDE; x.font = `600 ${long ? 62 : 80}px ${FONT.body}`; long ? wrap(x, line, 1024, 278, 1820, 82, 2) : (fit(x, line, 80, FONT.body, 1860, '600'), x.fillText(line, 1024, 365)); this.stickTex.needsUpdate = true; this.pop = 1
  }
  repaint() { this.band(); this.words && this.write(...this.words) }

  update(dt, t, eye, { mood, beat, lift, music }) {
    const e = 1 - Math.exp(-2.6 * dt), U = this.roomU; U.uN.value += ((mood === 'night' ? 1 : 0) - U.uN.value) * e; U.uP.value += ((mood === 'party' ? 1 : 0) - U.uP.value) * e; U.uT.value = t; U.uE.value.copy(eye); U.uB.value = beat; this.dome.visible = U.uN.value + U.uP.value > .01
    this.wellU.uT.value = t; this.wellU.uL.value = lift; this.foil.uniforms.uD.value += ((mood === 'night' ? .62 : 1) - this.foil.uniforms.uD.value) * e; this.under.material.opacity = .36 * (1 - U.uN.value * .5)
    if (music) this.cd.rotation.y -= dt * 1.1
    const w = Math.atan2(eye.x, eye.z), d = Math.atan2(Math.sin(w - this.front.rotation.y), Math.cos(w - this.front.rotation.y)); this.front.rotation.y += d * (this.placed ? 1 - Math.exp(-5 * dt) : 1); this.placed = true
    this.pop = (this.pop || 0) * Math.exp(-7 * dt); this.stick.position.y = .03 + this.pop * .35
  }
}

// a round floor that fills the hole
export function floor(color, y = 0, r = R.hole - .1, h = .36) { return solid(new Shape().round([[r, -h], [r, -.07], [r - .07, 0]], color, at(0, y, 0), 22), .05) }
