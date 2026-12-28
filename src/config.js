// Addresses and settings in one place.
export const PORTFOLIO = 'https://portfolio.reemahmed47.com'
export const VR = 'https://vr.reemahmed47.com/'

// The three link buttons. Behance and LinkedIn come from the profile in the dashboard; these are used only if it can't be reached.
export const LINKS = { portfolio: PORTFOLIO + '/', behance: 'https://www.behance.net/reemahmedsalman48', linkedin: 'https://www.linkedin.com/in/reemahmed48' }

// Supabase: the same database as the portfolio (.env, see .env.example)
export const DB = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/`
export const FILES = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/media/` // your uploads, and the settings from the dashboard
export const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

// How big it is. 0.038 = the CD is about 68 cm wide.
export const SIZE = { start: .038, phone: .031, min: .015, max: .12 }

// Pictures and the character's body live on the portfolio, so there is only one copy of them.
export const shared = (url) => (url?.startsWith('/') ? `${PORTFOLIO}${url}?desk` : url)
