# Quizmas 2026 🎄

A live quiz game with one URL and three roles:

- **Join as Player** (phones): real name + game name. Saved in the browser, so refreshing doesn't log you out.
- **Presenter** (laptop on the big screen): subtle link top-right, PIN `7747`.
- **Host / TeesMaarKhann** (iPad): subtle link top-right, PIN `7747`.

## Rounds
Each round opens on an **Intro** slide (intro + rules, from `src/questions.js`); the host's **Intro** button brings it back.
1. Griddle (5x5 grid buzzer, 10-50 pts, teams of two, host judges, no timer)
2. Dino-mite or Dino-might-not (Dino-Might / Dino-Might-Not, +10)
3. Foot Fetish (who is taller; wrong **or no answer** = eliminated)
4. Guess-mates (host awards +10 to the closest)
5. Bollywood Couples (secret pairs: TT +10, TF 0, FF -10 each; grid reveal)
6. Girls do it, so do Boys / Vyayam (host adds +30/-30 manually, then locks top 4; no timer)
7. Finale (solve the puzzle on screen, first to solve wins; no timer)

Rounds 2-5 run a 2-minute timer (shown top-right on the presenter screen and on the host screen); rounds 1, 6, 7 have none.

Host tabs: **Game** (round, questions, timer incl. +/-10s), **Players** (score +/-, eliminate/revive, teams & pairs),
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
