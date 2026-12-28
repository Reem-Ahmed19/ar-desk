# Reem Ahmed: AR desk

A giant CD lies down on your real table and opens a hole in it. My desk comes up out of the hole. Every small CD on the desk brings up another little world:

- **UX:** a maze sunk into the table. My logo runs the way to the project you pick.
- **UI:** a city where the buildings are screens. The big switch turns off the real room.
- **Coding:** a Ferris wheel of browser windows. Half of it is under the table.
- **Branding:** a logo stamp, and products with my projects on them.

Drag the giant CD to spin everything. The lamp has a night (look up) and a party.

**Live:** https://desk.reemahmed47.com

It is the little sister of the [portfolio](https://portfolio.reemahmed47.com) and the [VR room](https://vr.reemahmed47.com): same shapes, colours, character and database.

Three keys in front of the CD open my portfolio, Behance and LinkedIn. The same three links are on the start screen.

## On each device

| Device | What happens |
|---|---|
| Quest 3S | AR in the Quest browser. Point at a table, pull the trigger or pinch. |
| Android phone | AR in Chrome. Move the phone over a table, tap to put the CD down. |
| iPhone | The camera with the desk in front of you (Safari has no WebXR). |
| Laptop | A 3D view, and a QR code to open it on a phone. |

## Run it

You need Node.js 20.19 or newer.

```bash
npm install
cp .env.example .env   # fill in the Supabase address and the public (anon) key
npm run dev            # http://localhost:5173
npm run build          # production build in dist/
```

AR needs https, so test AR itself on the live site.

## What is where

| File | What it does |
|---|---|
| `index.html` | The start screen |
| `public/words.js` | Everything the logo character says. Change any words here. |
| `src/config.js` | Links, desk size, where the shared files live |
| `src/settings.js` | What you change on the dashboard page **AR desk**: texts, light, size, buttons, worlds, character |
| `src/app.js` | Headset, Android, iPhone and screen modes; placing, tapping, resizing |
| `src/stage.js` | The giant CD, the hole, and the lamp's effect on the real room |
| `src/desk.js` | The desk: computer, keyboard, CDs, lamp, speaker, and the lift that swaps the worlds |
| `src/worlds.js` | The four worlds: maze, city, wheel, stamp |
| `src/reel.js` | One project: its pictures in a ring you can spin |
| `src/buddy.js` | The logo character |
| `src/kit.js` | Cartoon shapes with ink outlines, key caps, sounds, music |
| `src/styles.css` | The page around the desk |

## Content

Categories, projects and the profile come from Supabase, so everything edited in the dashboard shows here too. The dashboard page **AR desk** changes the texts, the light, the size, the buttons and what the character says; it is saved in Supabase storage as `media/settings/ar-desk.json`.

The Milany font, the project pictures and the character's body are loaded from the portfolio, so there is only one copy of each. The portfolio's `.htaccess` allows that.

## Put a new version online

Run `npm run build` and upload everything inside `dist/` to the `desk` folder on Hostinger. `words.js` can be changed there directly.
