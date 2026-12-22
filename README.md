# Quizmas 2026 🎄

A live quiz game with one URL and three roles:

- **Join as Player** (phones): real name + game name. Saved in the browser, so refreshing doesn't log you out.
- **Presenter** (laptop on the big screen): subtle link top-right, PIN `7747`.
- **Host / TeesMaarKhann** (iPad): subtle link top-right, PIN `7747`.

## Rounds
1. Griddle (5x5 grid buzzer, 10-50 pts, partners, no timer) 2. Dino-mite or Dino-might-not (true/false, 2 min) 3. Foot Fetish (who is taller, 2 min; wrong or no answer = out for the round)
4. Guestimates (free-text, host awards points, 2 min) 5. Bollywood Couples (secret pairs, team-by-team reveal, 2 min) 6. Girls do it so do Boys / Vyayam (no timer; host picks the finalists) 7. Finale (no timer)

Host tabs: **Game** (round, questions, timer incl. +/-10s), **Players** (score +/-, eliminate/revive, teams & pairs),
**Extras** (lock buzzers, close question, undo, kick, reset).

## How it works
GitHub Pages cannot connect devices to each other, so a tiny Cloudflare Worker + Durable Object holds the live game
state and pushes it over WebSockets to every device. The page and the Worker deploy together; state survives refreshes.

## Deploy

Cloudflare is connected to this repo: merging into `main` deploys the game automatically (Cloudflare runs `npx wrangler deploy`, which bundles `public/` first). Player photos live in `public/img/<firstname>.jpg` and are matched to the first name a player types as their real name. To roll back, use Deployments in the Cloudflare dashboard.

### Manual deploy (free Cloudflare account)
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
