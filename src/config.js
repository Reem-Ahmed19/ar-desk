// Addresses and settings in one place.
export const PORTFOLIO = 'https://portfolio.reemahmed47.com'
export const VR = 'https://vr.reemahmed47.com/'

// Supabase: the same database as the portfolio (.env, see .env.example)
export const DB = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/`
export const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

// How big the desk is. 0.045 = about 60 cm wide.
export const SIZE = { start: .045, phone: .036, min: .02, max: .13 }

// Pictures and the character's body live on the portfolio, so there is only one copy of them.
export const shared = (url) => (url?.startsWith('/') ? `${PORTFOLIO}${url}?desk` : url)
