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

## Presenter Screen Setting (saved design for the big screen)
- **Look = same calm flat look as the host:** flat dark green, no snow overlay, Nunito 800 for headings/timer/scores, Cormorant Garamond only for the big question text and the hero title, soft translucent surfaces, no gold-bordered boxes, no glowing/saturated blocks (True/False are two soft cards; the correct one gets a gentle green tint + tick, the other fades).
- **Layout:** fits the viewport with no scrolling (tested 1920x1080). Header = small `QUIZMAS 2026` left, round name right. Leaderboard is a right rail (rank medals for top 3, gold scores). One idea per screen: huge question + huge timer, buzz order with first buzzer boxed, answered dots, clear reveals.
- **Christmas 3D village (real 3D, three.js):** source `scripts/village.src.js`, built with `npm run build:village` into `public/village.js` (minified, committed; loaded only on the presenter). A claymation-style scene along the bottom, full width: snow-capped houses with glowing windows, a tower, snowy pines with baubles, floating baubles, candy canes, gifts, reindeer, on a thick snow shelf with soft shadows; camera drifts very slowly. Elements modelled on the user's reference images. One persistent canvas is re-attached into `.pz-scene` on every render. It must never sit over text; keep it muted.
- **Declutter rules:** reduced type scale, compact leaderboard (top-right, auto height), reveal screens show who got it right and only a count of misses.
- Player screen uses a Christmas bell buzzer (SVG in `public/app.js`, `BELL`), with "Quizmas 2026" + round name header.
