# Quizmas 2026

## Host Screen Setting (saved design for the host iPad UI)
The host screen is ONE focus screen, not tabs. Keep to this unless the user changes it.
- **Device:** iPad landscape (about 1180x820). Big touch targets (46px+), flat calm dark-green look, no snow/boxes on the host screen.
- **Header:** round name (tap = round switcher dropdown, shows `The Lobby` for round 0) + short subtitle; right side: timer pill (time, play/pause, -10, +10; only while a question is live), `Players N` pill, `...` menu.
- **Between questions (R1):** only the tile board, big tiles, plus a one-line result of the last answer.
- **Live question:** question, host-only Answer pill, who buzzed first (+ "then ..."), and two huge thumb-zone buttons pinned to the bottom: Correct (+value) / Wrong, with a small Skip.
- **Rounds 2-5:** Q1..Qn switcher, question, answer, answered progress, one primary button (Reveal, then Next question, then Next round). R4 shows inline "+10" award rows after reveal. R5 ends with "Finish round & reveal pairs grid".
- **Players are a slide-over sheet, not a tab:** tap a name to expand -30/-10/+10/+30/+-/Eliminate/Kick. "Teams & pairs" is a second view inside the same sheet.
- **`...` menu:** lock buzzers, undo, close/reopen question, clear buzzes, R1 penalty, R3 wrong-eliminates, reset, wipe, leave. Reset/wipe use a confirm dialog.
- **Naming:** round 0 is called `The Lobby` (src/game.js `ROUNDS`).
- Code: `hostView()` and helpers in `public/app.js`; styles in the `host` section of `public/style.css` (`.hs`, `.h-*` classes).
- Deploy only when the user asks: `npm run deploy` (needs `CLOUDFLARE_API_TOKEN`; in Claude cloud sessions a dummy value works because the proxy injects the real one).
