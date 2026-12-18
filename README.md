# Quizmas 2026 🎄

A live quiz game with one URL and three roles:

- **Join as Player** (phones): real name + game name. Saved in the browser, so refreshing doesn't log you out.
- **Presenter** (laptop on the big screen): subtle link top-right, PIN `7747`.
- **Host / TeesMaarKhann** (iPad): subtle link top-right, PIN `7747`.

## Rounds
1. Grid buzzer (5x5, 10-50 pts, teams of two, timer, host judges) 2. True/False 3. Who is taller (wrong = eliminated)
4. Guesstimates (host awards +10) 5. Bollywood pairs (secret pairs: TT +10, TF 0, FF -10 each; grid reveal)
6. Play round (host adds +30/-30 manually, then locks top 4) 7. Finale (per-finalist timers)

Host screen: one focus screen (no tabs). Players, teams & pairs open as a slide-over sheet; round switcher and extras live in the header.
**Extras** (lock buzzers, close question, undo, kick, reset).

## How it works
GitHub Pages cannot connect devices to each other, so a tiny Cloudflare Worker + Durable Object holds the live game
state and pushes it over WebSockets to every device. The page and the Worker deploy together; state survives refreshes.

## Deploy (free Cloudflare account)
```bash
npm install
npx wrangler login
npm run deploy      # (bundles public/ into the Worker, then) prints your https://quizmas-2026.<you>.workers.dev link
```
Run locally: `npm run dev` then open http://localhost:8787 . Tests: `npm test`.

## Content
- Questions, answers, timers and points: `src/questions.js` (sample content, replace it).
- Round 3 photos: `public/img/<lowercase-name>.jpg` (e.g. `vedant.jpg`); initials show until added.
- PIN: `PIN` in `src/game.js`. It is not secret from anyone who reads the code; fine for a party.
