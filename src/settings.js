// What can be changed from the dashboard (AR desk page). Saved in Supabase storage: media/settings/ar-desk.json.
// Anything left empty there falls back to the words below.
import { FILES } from './config.js'

export const SET = {
  start: { eyebrow: 'Portfolio 2026, AR edition', line1: "There's a", line2: 'hole in', line3: 'your table', intro: 'Put a giant CD on your real table and it opens a hole in it. My desk comes out, then a maze, a city, a Ferris wheel and a stamp, all full of my projects.' },
  cd: { name: 'REEM 47', title: 'Pick a CD', tip: 'Every CD opens another world in your table.', light: 'warm', size: 68, music: false },
  buttons: { portfolio: true, behance: true, linkedin: true, vr: true },
  buddy: { show: true },
  worlds: {}, // by folder: { 'ux-research': { show, title, tip } }
}
const DASHBOARD = /^https:\/\/admin\.reemahmed47\.com$|^http:\/\/localhost(:\d+)?$/

// inside the dashboard's preview the unsaved settings come from the dashboard itself
const draft = () => new Promise((ok) => {
  if (!new URLSearchParams(location.search).has('preview') || parent === window) return ok(null)
  addEventListener('message', (e) => { if (DASHBOARD.test(e.origin) && e.source === parent && e.data?.arSettings) ok(e.data.arSettings) })
  parent.postMessage({ arPreview: 'desk' }, '*'); setTimeout(() => ok(null), 2500)
})
const saved = () => fetch(`${FILES}settings/ar-desk.json?t=${Date.now()}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)

export async function settings() {
  const d = (await draft()) || (await saved()) || {}
  for (const k in SET) for (const [n, v] of Object.entries(d[k] || {})) if (v !== '' && v != null && (k === 'worlds' || k === 'buddy' || typeof v === typeof SET[k][n])) SET[k][n] = v
  const s = SET.start, put = (q, t) => { const e = document.querySelector(q); if (e) e.textContent = t }
  put('.eyebrow', s.eyebrow); put('.lede', s.intro); [s.line1, s.line2, s.line3].forEach((t, i) => put(`h1 span:nth-child(${i + 1})`, t))
  for (const a of document.querySelectorAll('#links a')) a.hidden = !SET.buttons[a.dataset.to]
  const vr = document.querySelector('#out'); if (vr) vr.hidden = !SET.buttons.vr
  return SET
}

// what the character says: one line of the text box is one sentence
export function lines(words) {
  const out = { ...words }
  for (const [k, v] of Object.entries(SET.buddy)) if (typeof v === 'string') { const l = v.split('\n').map((t) => t.trim()).filter(Boolean); if (l.length) out[k] = l }
  return SET.buddy.show ? out : Object.fromEntries(Object.keys(out).map((k) => [k, []]))
}
