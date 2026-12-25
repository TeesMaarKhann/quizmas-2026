'use strict';
const $ = (s) => document.querySelector(s);
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let helperSel = null, lastFlow = 0, lastFlowKey = '', lastHtml = '', ws, S = null, prev = null, off = 0, offRtt = Infinity, hostTab = 'game',  startMode = null, pairSel = { teams: [], pairs: [] };
let me = null; try { me = JSON.parse(localStorage.getItem('q26') || 'null'); } catch {}
const saveMe = () => localStorage.setItem('q26', JSON.stringify(me));
const logout = () => { localStorage.removeItem('q26'); me = null; S = null; try { ws.onclose = null; ws.close(); } catch {} render(); };
const send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const name = (id) => { const p = S.players.find((p) => p.id === id); return p ? p.gameName : '?'; };
const now = () => Date.now() + off;
const slug = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '');
const qsz = (t) => { const n = String(t || '').length; return n > 420 ? 'font-size:clamp(1rem,1.7vw,1.45rem)' : n > 260 ? 'font-size:clamp(1.15rem,2vw,1.8rem)' : n > 140 ? 'font-size:clamp(1.4rem,2.6vw,2.3rem)' : ''; };
const dino = (t) => { const [n, ...rest] = String(t).split('\n'); return `<span class="dino">${esc(n)}</span>${esc(rest.join('\n'))}`; };
const photo = (n, cls = '') => `<div class="ph ${cls}"><img src="img/${slug(n)}.jpg" alt="" onerror="this.remove()"><span style="position:absolute"></span>${esc(String(n)[0] || '?')}</div>`;

const avatar = (p, cls = '') => `<span class="av ${cls}"><span>${esc(String(p.gameName || '?')[0].toUpperCase())}</span>${p.photo ? `<img src="${p.photo}" alt="">` : ''}</span>`;

// a finalist's face: their own player photo, or their initial when there is none
const playerFace = (id) => { const p = S.players.find((x) => x.id === id); return p && p.photo ? `<div class="ph"><img src="${p.photo}" alt=""></div>` : `<div class="ph">${esc(String((p && p.gameName) || '?')[0].toUpperCase())}</div>`; };

/* ---------- connection ---------- */
function connect() {
  if (!me) return;
  try { ws && (ws.onclose = null, ws.close()); } catch {}
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { send({ t: 'hello', ...me }); offRtt = Infinity; syncClock(); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.build) { if (!window.__build) window.__build = m.build; else if (window.__build !== m.build) return location.reload(); } // new version deployed: pick it up automatically
    if (m.t === 'pong') { const t1 = Date.now(), rtt = t1 - m.c; if (rtt < offRtt) { offRtt = rtt; off = m.s - (m.c + rtt / 2); } }
    else if (m.t === 'state') { if (m.bank) bankCache = m.bank; else if (m.role === 'host') m.bank = bankCache; if (m.preload) preloadCelebs(m.preload); prev = S; S = m; if (offRtt === Infinity) off = m.now - Date.now(); onState(); queueRender(); }
    else if (m.t === 'joined') { me.pid = m.pid; saveMe(); }
    else if (m.t === 'badpin') { alert('Wrong PIN'); logout(); }
    else if (m.t === 'nojoin') { logout(); }
    else if (m.t === 'gone') { startMode = 'player'; logout(); } // kicked or wiped: back to the join form
    else if (m.t === 'needgame') { logout(); alert('New here? Enter a game name too.'); }
  };
  ws.onclose = () => setTimeout(connect, 1500);
}

// Clock sync: ping the server a few times and keep the offset from the lowest-latency round trip.
function syncClock() { for (let i = 0; i < 6; i++) setTimeout(() => send({ t: 'ping', c: Date.now() }), i * 250); }
setInterval(() => { if (ws && ws.readyState === 1) { offRtt = Math.min(offRtt * 1.5 + 5, 1e9); syncClock(); } }, 20000);

/* ---------- sound + confetti (subtle) ---------- */
let AC; const ac = () => (AC = AC || new (window.AudioContext || window.webkitAudioContext)());
function tone(f, d = .25, type = 'sine', vol = .15, at = 0) {
  try { const c = ac(); if (c.state !== 'running') c.resume(); const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.connect(g); g.connect(c.destination);
    const t = c.currentTime + at; const v = Math.min(vol * 3.5, 1); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.start(t); o.stop(t + d); } catch {}
}
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const buzzSound = (id) => { const f = 880 + (hash(id) % 6) * 60; tone(f, .9, 'sine', .2); tone(f * 2.4, .6, 'sine', .1); tone(f * 3.9, .35, 'sine', .06); }; // bell ring, a slightly different pitch per player
const plusSound = () => { tone(784, .18, 'triangle', .18); tone(1175, .3, 'triangle', .16, .09); };
const minusSound = () => { tone(330, .18, 'sawtooth', .12); tone(196, .35, 'sawtooth', .12, .1); };
const answerSound = () => { tone(660, .12, 'triangle', .18); tone(880, .2, 'triangle', .16, .08); };
// Browsers keep sound off until the page is tapped once (and again after an auto-reload), so unlock on any tap and show a hint until then.
let unlocked = false;
// one second of real silence: looping a zero-length clip keeps a processor core busy
const silence = () => { const n = 8000, u = new Uint8Array(44 + n).fill(128, 44), v = new DataView(u.buffer);
  const text = (at, t) => [...t].forEach((c, i) => (u[at + i] = c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, n, true); v.setUint32(28, n, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); text(36, 'data'); v.setUint32(40, n, true);
  return URL.createObjectURL(new Blob([u], { type: 'audio/wav' })); };
const unlock = () => { try {
  const c = ac(); if (c.state !== 'running') c.resume();
  if (!unlocked) { unlocked = true; // play a short confirmation ding, and keep a silent media element going so iPhones/iPads ignore the mute switch
    tone(880, .25, 'triangle', .2); tone(1320, .35, 'triangle', .2, .12);
    const a = new Audio(silence()); a.loop = true; a.play().catch(() => {});
  }
} catch {} };
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
const hint = document.createElement('div'); hint.id = 'soundhint'; hint.textContent = '🔊 Tap anywhere to turn sound on'; hint.style.cssText = 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);background:var(--gold);color:#3a2808;padding:.5em 1.2em;border-radius:999px;font-weight:800;z-index:30;display:none;box-shadow:0 6px 20px #000a';
document.body.appendChild(hint);
setInterval(() => { hint.style.display = (me && S && (!AC || AC.state !== 'running')) ? 'block' : 'none'; }, 500);
const jingle = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, 'triangle', .1, i * .1));
const sad = () => [392, 330, 262].forEach((f, i) => tone(f, .3, 'sine', .1, i * .14));
const cv = $('#confetti'); const cx = cv.getContext('2d'); let parts = [];
function confetti(n = 50) {
  cv.width = innerWidth; cv.height = innerHeight; cv.style.display = 'block';
  const cols = ['#e0b25a', '#b33a35', '#f2c9a0', '#2e6b55', '#fff'];
  for (let i = 0; i < n; i++) parts.push({ x: Math.random() * cv.width, y: -10, vx: (Math.random() - .5) * 2, vy: 1 + Math.random() * 2.5, r: 3 + Math.random() * 4, c: cols[i % 5], a: 1 });
  if (parts.length === n) requestAnimationFrame(stepConf);
}
function stepConf() {
  cx.clearRect(0, 0, cv.width, cv.height);
  parts.forEach((p) => { p.x += p.vx; p.y += p.vy; p.a -= .004; cx.globalAlpha = Math.max(p.a, 0); cx.fillStyle = p.c; cx.fillRect(p.x, p.y, p.r, p.r * 1.6); });
  parts = parts.filter((p) => p.a > 0 && p.y < cv.height);
  if (parts.length) requestAnimationFrame(stepConf); else { cx.clearRect(0, 0, cv.width, cv.height); cv.style.display = 'none'; }
}
const preloaded = new Map();
function preloadPhotos() { // keep every player photo decoded in memory so the leaderboard never waits for one
  for (const p of S.players) if (p.photo && !preloaded.has(p.photo)) { const im = new Image(); im.decoding = 'async'; im.src = p.photo; preloaded.set(p.photo, im); }
}
function onState() {
  if (S && (S.role === 'presenter' || S.role === 'player')) preloadPhotos();
  if (!prev) return;
  const role = S.role;
  // score + / − sounds play on the presenter (laptop) only; buzzer and answer sounds play on each player's own phone
  if (role === 'presenter') { const pm = Object.fromEntries(prev.players.map((p) => [p.id, p.score]));
    const ds = S.players.filter((p) => p.id in pm).map((p) => p.score - pm[p.id]).filter((d) => d);
    if (ds.some((d) => d > 0)) plusSound(); else if (ds.length) minusSound(); }
  if ((role === 'presenter' || role === 'player') && S.revealed && !prev.revealed) {
    const l = S.last || {};
    if (role === 'player') { const mine = S.pid; if (l.correct && l.correct.includes(mine)) { jingle(); } else if (l.wrong && l.wrong.includes(mine)) sad(); }
    else { jingle(); confetti(45); }
  }
  if (role === 'presenter' && S.last && S.last.ok && !(prev.last && prev.last.ok && prev.last.who === S.last.who && prev.q && S.q && prev.q.c === S.q.c && prev.q.i === S.q.i)) { jingle(); confetti(60); }
  if (role === 'presenter' && S.last && S.last.winner && S.last.winner !== (prev.last && prev.last.winner)) { jingle(); confetti(60); }
  if (role === 'presenter' && S.r5 && S.r5.show && !(prev.r5 && prev.r5.show && prev.r5.show.i === S.r5.show.i && prev.r5.show.a === S.r5.show.a)) { if (S.r5.show.a) { const { total, rows } = S.r5.show; setTimeout(() => { if (total > 0) { jingle(); confetti(70); } else if (total < 0) sad(); }, rows.length * 1100 + 400); } else { jingle(); confetti(30); } }
  if ((role === 'presenter' || role === 'player') && S.winner && S.winner !== prev.winner) { jingle(); confetti(150); if (role === 'player' && S.winner === S.pid && navigator.vibrate) navigator.vibrate([80, 60, 80]); }
  if (role === 'presenter' && S.r5grid && !prev.r5grid) { jingle(); confetti(80); }
}

/* ---------- timer ticking ---------- */
const left = (t) => t.running ? Math.max(0, t.endsAt - now()) : t.remaining;
const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function tickTimers() {
  if (!S) return;
  document.querySelectorAll('[data-timer]').forEach((el) => { const ms = left(S.timer); el.textContent = fmt(ms); el.classList.toggle('low', S.timer.running && ms < 6000); });
  document.querySelectorAll('[data-fin]').forEach((el) => { const f = S.fin[el.dataset.fin]; if (f) el.textContent = fmt(f.endsAt ? Math.max(0, f.endsAt - now()) : f.ms); });
}
const timeUp = () => !!S && S.timer.running && left(S.timer) <= 0; // the server refuses answers from here on
let wasUp = false;
setInterval(() => { tickTimers(); if (timeUp() !== wasUp) { wasUp = !wasUp; if (S && S.role === 'player') render(); } }, 200);

/* ---------- render ---------- */
let bankCache = null, lastRender = 0, renderTimer = null, lbSig = '';
function queueRender() { // many updates in a burst (13 answers or buzzes) redraw at most every 60ms; the last one always wins
  const wait = 60 - (performance.now() - lastRender);
  if (wait <= 0) return render();
  if (!renderTimer) renderTimer = setTimeout(() => { renderTimer = null; render(); }, wait);
}
function preloadCelebs(names) { names.forEach((n, i) => setTimeout(() => { const im = new Image(); im.decoding = 'async'; im.src = 'img/' + slug(n) + '.jpg'; }, 400 + i * 250)); }
function render() {
  lastRender = performance.now(); if (renderTimer) { clearTimeout(renderTimer); renderTimer = null; }
  const keep = { guess: ($('#guess') || {}).value };
  const app = $('#app');
  let html;
  if (!me || !S) html = startView();
  else if (S.role === 'presenter') html = presenterView();
  else if (S.role === 'host') html = hostView();
  else html = playerView();
  // avoid clobbering typing: skip re-render of start form while typing
  if (!me && app.querySelector('input:focus')) return;
  if (html === lastHtml) return; // nothing visible changed: don't rebuild the page (that caused flicker)
  lastHtml = html;
  const sy = window.scrollY;
  const old = {}, sig = S ? S.players.map((p) => p.id + ':' + p.score).join() : '', flip = sig !== lbSig; lbSig = sig; // only measure the leaderboard when a score changed
  if (flip) app.querySelectorAll('.lb .p[data-pid]').forEach((el) => { old[el.dataset.pid] = { y: el.getBoundingClientRect().top, sc: el.dataset.sc }; });
  app.innerHTML = html;
  tickTimers(); window.scrollTo(0, sy);
  fitPuzzle(); fitQuestion(); fitResults();
  // animate leaderboard rows sliding to their new rank (FLIP)
  if (flip) app.querySelectorAll('.lb .p[data-pid]').forEach((el) => {
    const o = old[el.dataset.pid]; if (!o) return;
    const dy = o.y - el.getBoundingClientRect().top;
    if (dy) { el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; el.style.zIndex = 2; el.getBoundingClientRect(); el.style.transition = 'transform .9s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; }
    if (o.sc !== el.dataset.sc) el.classList.add(Number(el.dataset.sc) > Number(o.sc) ? 'up' : 'down');
  });
  if (keep.guess !== undefined && $('#guess')) $('#guess').value = keep.guess;
}

function startView() {
  if (me && !S) return `<div class="start center"><h2>Connecting…</h2></div>`;
  const form = startMode === 'player' ? `
    <div class="form">
      <input id="rn" placeholder="Your real name" autocomplete="off">
      <input id="gn" placeholder="Game name (new players only)" maxlength="20" autocomplete="off">
      <button class="peach big" data-do="join">Join the game</button>
      <button class="ghost sm" data-do="back">Back</button>
    </div>` : startMode ? `
    <div class="form">
      <input id="pin" type="password" inputmode="numeric" placeholder="PIN" autocomplete="off">
      <button class="peach big" data-do="enter" data-role="${startMode}">Enter ${startMode}</button>
      <button class="ghost sm" data-do="back">Back</button>
    </div>` : `
    <div class="form"><button class="big" data-do="mode" data-mode="player">Join as Player</button></div>`;
  return `<div class="corner"><button class="ghost sm" data-do="mode" data-mode="presenter">Presenter</button><button class="ghost sm" data-do="mode" data-mode="host">Host</button></div>
  <div class="start center"><div class="sub">The great</div><h1>Quizmas<br>2026</h1><div class="houses">🎄🏠🎁</div>${form}</div>`;
}

const lobbyWords = () => `<div class="lobbywords serif"><p>This game will test you physically, mentally, and also your connections.</p><p>The real quiz is if we don’t fight with anyone.</p><p class="lw-guide">💍 Don’t forget to open the Newlywed Guide</p><p class="lw-ps">PS: All final decisions will be mine.</p></div>`;

/* ---------- player ---------- */
function teamCard(my) {
  const t = S.teams.find((t) => t.includes(my.id)); if (!t) return '';
  const mates = t.filter((id) => id !== my.id).map((id) => S.players.find((p) => p.id === id)).filter(Boolean);
  if (!mates.length) return '<div class="card center team"><b>You are playing solo</b><div class="muted">Every point you win is yours 💪</div></div>';
  return `<div class="card center team"><div class="tag">Your team</div><div class="teamrow">${avatar(my, 'tm')}<span class="plus">+</span>${mates.map((m) => `<div class="mate">${avatar(m, 'tm big')}<b>${esc(m.gameName)}</b></div>`).join('')}</div></div>`;
}
function teamPop(my) { // pops up on the phone when you are put in a team, until you tap "Got it"
  const t = S.teams.find((t) => t.includes(my.id)); if (!t || S.round !== 1) return '';
  const mates = t.filter((id) => id !== my.id).map((id) => S.players.find((p) => p.id === id)).filter(Boolean); if (!mates.length) return '';
  const key = [...t].sort().join('+'); let seen = ''; try { seen = sessionStorage.getItem('q26team') || ''; } catch {}
  if (seen === key) return '';
  return `<div class="tpop-wrap"><div class="tpop"><div class="tag">You are teamed up with</div><div class="tpop-faces">${mates.map((m) => `<div class="mate">${avatar(m, 'tm huge')}<b>${esc(m.gameName)}</b></div>`).join('')}</div><button class="pine big" data-do="teamok" data-k="${esc(key)}">Got it</button></div></div>`;
}
function playerView() {
  const my = S.players.find((p) => p.id === S.pid);
  if (!my) return `<div class="start center"><h2>Reconnecting…</h2></div>`;
  const r = S.round, cq = S.cq;
  let body = '';
  if (S.intro && r === 7 && S.puzzleIntro) body = `<div class="card pzphone"><div class="tag">The Finale</div><h2>${esc(S.puzzleIntro.title)}</h2>${pzStory(S.puzzleIntro)}</div>`;
  else if (S.intro && S.introText) body = (r === 1 ? teamCard(my) : '') + introCard(false);
  else if (r === 0 || r === 1) {
    const first = S.buzz[0], mineIn = S.buzz.includes(my.id);
    const team = S.teams.find((t) => t.includes(my.id));
    const live = r === 1 && S.q;
    body = (r === 1 ? teamCard(my) : '') + `<div class="card center">${live ? `<div class="muted">${esc(cq ? cq.cat : '')} · ${cq ? cq.val : ''}</div>` : `<h3>${r === 0 ? 'Waiting for the host…' : 'Get ready'}</h3>${r === 0 ? lobbyWords() : ''}`}
      <button class="buzzer ${live && S.open && !S.locked && !mineIn && !my.elim && !S.myWrong ? '' : 'off'}" data-do="buzz"><svg class="bell" viewBox="0 0 200 220" aria-hidden="true"><defs><linearGradient id="bg" x1="0" x2="1"><stop offset="0" stop-color="#8a5a12"/><stop offset=".25" stop-color="#f6d77a"/><stop offset=".5" stop-color="#ffefb0"/><stop offset=".75" stop-color="#d9a73a"/><stop offset="1" stop-color="#7a4d0e"/></linearGradient><radialGradient id="cl" cx=".35" cy=".3"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#9b6a17"/></radialGradient><radialGradient id="rb" cx=".4" cy=".3"><stop offset="0" stop-color="#ff6b5e"/><stop offset="1" stop-color="#9c1f1f"/></radialGradient></defs><ellipse cx="100" cy="208" rx="62" ry="8" fill="#0007"/><g class="swing"><path d="M100 28c-14 0-22 10-22 24 0 8-2 14-6 28-6 22-22 40-34 56-4 5-2 12 5 12h114c7 0 9-7 5-12-12-16-28-34-34-56-4-14-6-20-6-28 0-14-8-24-22-24z" fill="url(#bg)" stroke="#6b4309" stroke-width="2"/><path d="M60 150c26 8 54 8 80 0" fill="none" stroke="#8a5a12" stroke-width="3" opacity=".6"/><path d="M84 60c-4 20-10 44-26 76" fill="none" stroke="#fff8d6" stroke-width="5" stroke-linecap="round" opacity=".65"/><ellipse cx="100" cy="172" rx="58" ry="9" fill="#8a5a12"/><ellipse cx="100" cy="169" rx="56" ry="7" fill="#e8bb55"/><circle cx="100" cy="184" r="14" fill="url(#cl)" stroke="#6b4309" stroke-width="1.5"/><path d="M100 36c-16-22-44-18-40 0 4 14 30 10 40 0zM100 36c16-22 44-18 40 0-4 14-30 10-40 0z" fill="url(#rb)" stroke="#6e1313" stroke-width="2"/><path d="M100 38l-14 30M100 38l14 30" stroke="#b72b2b" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="38" r="9" fill="url(#rb)" stroke="#6e1313" stroke-width="2"/><g transform="translate(70 70)"><path d="M0 8C6-6 22-4 20 8 12 14 4 14 0 8z" fill="#2f8a52" stroke="#1d5a35" stroke-width="1.5"/></g><g transform="translate(110 70) scale(-1 1)"><path d="M0 8C6-6 22-4 20 8 12 14 4 14 0 8z" fill="#2f8a52" stroke="#1d5a35" stroke-width="1.5"/></g><circle cx="97" cy="76" r="5" fill="#d33"/><circle cx="106" cy="78" r="5" fill="#d33"/></g></svg><span class="bl">${mineIn ? (first === my.id ? 'YOU’RE UP!' : 'BUZZED') : 'RING!'}</span></button>
      ${first ? `<div class="serif" style="font-size:1.6rem">${esc(name(first))} buzzed first</div>` : ''}</div>`;
  } else if (r === 2) {
    const dis = !S.open || S.locked || timeUp() || S.myAnswer !== undefined;
    body = !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h2 class="serif" style="font-size:1.8rem;color:var(--ink)">${dino(cq.text)}</h2></div>
      <div class="row"><button class="big pine grow ${S.myAnswer === true ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="true">TRUE</button><button class="big grow ${S.myAnswer === false ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="false">FALSE</button></div>
      <p class="center muted" style="visibility:${S.myAnswer !== undefined || timeUp() ? 'visible' : 'hidden'}">${S.myAnswer !== undefined ? 'Answer locked in ✔ (final)' : 'Time’s up ⏰'}</p>`;
  } else if (r === 3) {
    const dis = !S.open || S.locked || timeUp() || S.myAnswer !== undefined;
    body = !cq ? wait() : `<div class="card center"><h3>Who is taller?</h3><div class="timer" data-timer></div></div>
      ${['a', 'b'].map((k) => `<button class="opt ${S.myAnswer === k ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="${k}">${esc(cq[k])}</button>`).join('')}
      <p class="center muted" style="visibility:${S.myAnswer !== undefined || timeUp() ? 'visible' : 'hidden'}">${S.myAnswer !== undefined ? 'Answer locked in ✔ (final)' : 'Time’s up ⏰'}</p>`;
  } else if (r === 4) {
    const dis = !S.open || S.locked || timeUp();
    body = !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h2 class="serif" style="font-size:1.7rem;color:var(--ink)">${esc(cq.text)}</h2></div>
      <input id="guess" type="text" maxlength="60" autocomplete="off" placeholder="Type your answer (words or numbers)" ${dis ? 'disabled' : ''}>
      <button class="peach big" ${dis ? 'disabled' : ''} data-do="guess">Submit answer</button>
      ${S.myAnswer !== undefined ? `<p class="center muted">You answered ${esc(S.myAnswer)}</p>` : timeUp() ? '<p class="center muted">Time’s up ⏰</p>' : ''}`;
  } else if (r === 5) {
    const dis = !S.open || S.locked || timeUp();
    body = S.r5me && S.r5me.a ? r5Phone(S.r5me) : S.r5me ? (S.r5me.solo ? `<div class="card center"><div class="tag">This round</div><div class="reveal" style="font-size:2.2rem">You played solo 🎯</div><p class="muted">Answers coming up…</p></div>` : `<div class="card center"><div class="tag">Your partner is</div><div class="reveal" style="font-size:2.4rem">${esc(S.r5me.partner)} 💞</div><p class="muted">Answers coming up…</p></div>`) : !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h3>Pick the right answer</h3><p class="serif" style="font-size:1.5rem">${esc(cq.q)}</p></div>
      ${cq.opts.map((o, i) => `<button class="opt ${S.myAnswer === i ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="${i}">${esc(o)}</button>`).join('')}${timeUp() && S.myAnswer === undefined ? '<p class="center muted">Time’s up ⏰</p>' : ''}`;
  } else if (r === 6) {
    body = `<div class="card center"><div class="reveal" style="font-size:3rem">Vyayam</div></div>`;
  } else if (S.winner) {
    const w = S.players.find((p) => p.id === S.winner);
    body = `<div class="card center"><div class="wcrown" style="font-size:3rem">👑</div>${w ? avatar(w, 'tm huge') : ''}<h2>${S.winner === my.id ? 'You won! 🎉' : `${esc(w ? w.gameName : '?')} won!`}</h2></div>`;
  } else {
    const hp = S.helpers || {}, helps = Object.keys(hp).find((k) => hp[k] === my.id);
    body = `<div class="card center">${S.puzzle ? '' : '<h2>Finale</h2>'}${hp[my.id] ? `<p>Your helper: <b>${esc(name(hp[my.id]))}</b> 🤝</p>` : ''}${helps ? `<p>You are helping <b>${esc(name(helps))}</b> 🤝</p>` : ''}<p>${S.finalists.includes(my.id) ? (S.puzzle ? 'You are in the Finale. Solve it!' : 'You made it! Watch the big screen.') : 'Thanks for playing! Cheer loud.'}</p></div>${S.puzzle ? phonePuzzle() : ''}`;
  }
  const rank = [...S.players].sort((x, y) => y.score - x.score).findIndex((p) => p.id === my.id) + 1;
  return `<div class="player" style="padding-bottom:120px"><div class="pbar"><div class="serif" style="font-size:1.1rem;color:var(--peach)">${esc(S.rounds[r])}</div></div>${body}
  <button class="ghost sm" data-do="logout" style="margin-top:auto;align-self:center">Leave</button></div>
  <div class="mebar"><div class="me">${avatar(my, 'md')}<div><b style="font-size:1.15rem">${esc(my.gameName)}</b><div class="muted" style="font-size:.8rem">Rank ${rank} of ${S.players.length}</div></div><div class="score">${my.score}</div></div></div>
  ${teamPop(my)}${phonePop()}${my.elim && r !== 0 && r !== 7 ? '<div class="out"><div><h1>Eliminated 🎄</h1><p>Sit tight — the host can bring you back.</p></div></div>' : ''}`;
}
const wait = () => '<div class="card center"><h3>Waiting for the next question…</h3></div>';

/* ---------- presenter ---------- */
function leaderboard() {
  const ps = [...S.players].sort((a, b) => b.score - a.score);
  return `<div class="card lb"><h3>Leaderboard</h3><div class="lbl">${ps.map((p, i) => `<div class="p ${p.elim ? 'elim' : ''} ${p.online ? '' : 'off'}" data-pid="${p.id}" data-sc="${p.score}"><span class="rank">${i + 1}</span><span class="av"><span>${esc(String(p.gameName)[0] || '?')}</span>${p.photo ? `<img src="${p.photo}" alt="" decoding="async">` : ''}</span><span class="nm">${esc(p.gameName)}</span>${p.online ? '' : '<span class="offtag">offline</span>'}<span class="sc">${p.score}</span></div>`).join('') || '<p class="muted">Waiting for players…</p>'}</div></div>`;
}
function resultChips(ids, cls) { return (ids || []).map((id) => `<span class="chip ${cls}">${esc(name(id))}</span>`).join(''); }
function introCard(big) {
  const t = S.introText; if (!t) return '';
  return `<div class="card center intro" ${big ? '' : 'style="padding:1rem"'}><div class="tag">Intro &amp; rules</div><h1>${esc(t.title)}</h1><p class="lead">${esc(t.intro)}</p>${t.rules.length ? `<h3>Rules</h3><ul>${t.rules.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
}
function finalistFaces() {
  const hp = S.helpers || {};
  return `<div class="faces finalfaces">${S.finalists.map((id) => `<div class="face">${playerFace(id)}<div class="nm">${esc(name(id))}</div>${hp[id] ? `<div class="helper"><div class="hl">Helper</div>${playerFace(hp[id])}<div class="hn">${esc(name(hp[id]))}</div></div>` : ''}</div>`).join('') || '<p>Finalists being decided…</p>'}</div>`;
}
function finaleIntro() { // first slide of the Finale: title and the finalists' photos
  const z = S.puzzleIntro;
  return `<div class="puzzle finintro"><header><div class="tag">Round 7 · The Finale</div><h1>${esc(z.title)}</h1></header>${pzStory(z)}${finalistFaces()}</div>`;
}
const suspectFace = (x) => `<div class="pzph"><span>${esc(x.name[0])}</span><img src="img/${x.photo}.jpg" alt="" onerror="this.remove()"></div>`;
const queueTable = (t) => `<table><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${t.rows.map((row) => `<tr>${row.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<td><b>${esc(c)}</b></td>`)).join('')}</tr>`).join('')}</table>`;
const pzStory = (z) => `<p class="pzstory">${esc(z.story)}</p><div class="pzrule"><p><b>The golden rule:</b> ${esc(z.rule)}</p><p><b>Your mission:</b> ${esc(z.mission)}</p></div>`;
const pzFacts = (z) => `<h3>Verified party facts <span>(all true)</span></h3><ol>${z.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ol>`;
const suspectCard = (x) => `<div class="pzcard">${suspectFace(x)}<h4>${esc(x.name)}</h4><p class="pzmeta">${esc(x.drink)} · ${esc(x.entry)}</p><p class="pzact">${esc(x.activity)}</p><p class="pzq">“${esc(x.quote)}”</p></div>`;
function puzzleScreen() { // the whole puzzle beside the leaderboard: one card per suspect, then facts and queue
  const z = S.puzzle;
  return `<div class="puzzle"><header><div class="tag">The Finale · first to solve it wins</div><h1>${esc(z.title)}</h1></header><div class="pzrule"><p><b>The golden rule:</b> ${esc(z.rule)}</p></div>
    <h3>The suspects and what they say</h3><div class="pzsus">${z.suspects.map(suspectCard).join('')}</div>
    <div class="pzcols"><section>${pzFacts(z)}</section><section><h3>The Spotify Jam queue <span>(unmatched)</span></h3>${queueTable(z.queue)}</section></div></div>`;
}
let pzPop = null; // phones: which pop-up of the puzzle is open ('suspects' or 'queue')
function phonePuzzle() {
  const z = S.puzzle;
  return `<div class="card pzphone"><div class="tag">The Finale</div><h2>${esc(z.title)}</h2>
    <div class="row"><button class="pine big grow" data-do="pzopen" data-k="suspects">🕵️ Suspects</button><button class="peach big grow" data-do="pzopen" data-k="queue">🎵 Spotify queue</button></div>
    ${pzStory(z)}${pzFacts(z)}</div>`;
}
function phonePop() {
  if (!pzPop || S.round !== 7 || !S.puzzle || S.winner) return '';
  const z = S.puzzle;
  return `<div class="pzpop-wrap"><div class="pzpop"><div class="pzpop-head"><b>${pzPop === 'suspects' ? 'The suspects' : 'Spotify Jam queue (unmatched)'}</b><button class="ghost sm" data-do="pzclose">Close ✕</button></div><div class="pzpop-body">${pzPop === 'suspects'
    ? z.suspects.map(suspectCard).join('')
    : z.queue.rows.map(([t, a, g]) => `<div class="pzcard pztrack"><b>${esc(t)}</b><p>${esc(a)}</p><p class="pzmeta">${esc(g)}</p></div>`).join('')}</div></div></div>`;
}
function fitPuzzle() { // shrink the text until the whole puzzle is on screen, whatever the screen or font
  const el = $('.puzzle'); if (!el) return;
  el.style.fontSize = '';
  for (let px = parseFloat(getComputedStyle(el).fontSize); el.scrollHeight > el.clientHeight && px > 8; px -= 0.5) el.style.fontSize = px - 0.5 + 'px';
}
function fitResults() { // Blind Date team results: shrink the whole card until the last question and the total are on screen
  const el = $('.r5ans'); if (!el) return;
  el.style.zoom = '';
  const room = () => innerHeight - 16; let z = 1;
  while (el.getBoundingClientRect().bottom + window.scrollY > room() && z > 0.5) el.style.zoom = (z -= 0.02);
}
function fitQuestion() { // Round 1 pop-up: one text size for every question; shrink it only if the box would pass 80% of the screen
  const box = $('.qpop'); if (!box) return;
  const text = box.querySelector('.qtext'); text.style.fontSize = '';
  for (let px = parseFloat(getComputedStyle(text).fontSize); box.scrollHeight > box.clientHeight && px > 14;) text.style.fontSize = (px -= 1) + 'px';
}
const fitAll = () => { fitPuzzle(); fitQuestion(); fitResults(); };
addEventListener('resize', fitAll);
if (document.fonts) document.fonts.addEventListener('loadingdone', fitAll);
function lobbyScreen() {
  const n = S.players.length;
  // two rows that differ by one: the even-sized row on top, the odd-sized one below (13 players: 6 and 7)
  let top = Math.floor(n / 2); if (n % 2 && top % 2) top += 1;
  const face = (p) => `<div class="lobbyp ${p.online ? '' : 'off'}">${avatar(p)}<b>${esc(p.gameName)}</b></div>`;
  return `<div class="lobby"><div class="lobbyhead"><p class="serif lobbyto">Welcome to</p><h1>Quizmas 2026</h1><p class="serif lobbyline">One day I will write for Splitsvilla</p>${lobbyWords()}</div>
    <div class="lobbyfaces">${[S.players.slice(0, top), S.players.slice(top)].filter((row) => row.length).map((row) => `<div class="lobbyrow">${row.map(face).join('')}</div>`).join('')}</div>
    <p class="serif lobbycount">${n ? `${n} player${n === 1 ? '' : 's'} in the lobby` : 'Waiting for players…'}</p></div>`;
}
function presenterView() {
  const r = S.round, cq = S.cq, l = S.last || {};
  let m = '';
  const wp = r === 7 && S.winner && S.players.find((p) => p.id === S.winner);
  if (wp) return `<div class="winner-screen"><div class="wcrown">👑</div><div class="wface">${playerFace(wp.id)}</div><h1>${esc(wp.gameName)}</h1><p class="serif">is the Quizmas 2026 winner!</p></div>${guidePopup()}`; // the winner and nobody else
  const pz = r === 7 && !!S.puzzleIntro; // both Finale slides take the place of the page heading, the leaderboard stays
  if (r === 0) return lobbyScreen() + guidePopup();
  if (S.intro && S.introText) m = r === 7 ? finaleIntro() : introCard(true);
  else if (r === 1) {
    m = `<div class="tiles">${S.grid.map((c) => `<div class="cat">${esc(c.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map((i) => S.grid.map((c, ci) => `<div class="tile ${S.used[ci + '-' + i] ? 'used' : ''} ${S.q && S.q.c === ci && S.q.i === i ? 'active' : ''}">${(i + 1) * 10}</div>`).join('')).join('')}</div>`;
    if (cq) m += `<div class="qpop-wrap"><div class="card center qpop"><div class="muted">${esc(cq.cat)} · ${cq.val} pts</div><div class="qtext">${esc(cq.text)}</div>
      ${S.revealed && cq.a ? `<div class="tag">Answer</div><div class="reveal">${esc(cq.a)}</div>${l.ok && l.who ? `<div class="chips">${resultChips([l.who], 'ok')}</div>` : ''}` : ''}
      <div class="buzzlist chips">${S.buzz.map((id, i) => `<span class="b">${i + 1}. ${esc(name(id))}</span>`).join('')}</div></div></div>`;
  } else if (r === 2) {
    m = cq ? `<div class="card center"><div class="qtext" style="${qsz(cq.text)}">${dino(cq.text)}</div>
      ${S.revealed ? `<div class="tag">Answer</div><div class="reveal">${cq.a ? 'TRUE' : 'FALSE'}</div><h3>Got it</h3><div class="chips">${resultChips(l.correct, 'ok')}</div><h3>Missed</h3><div class="chips">${resultChips(l.wrong, 'bad')}${resultChips(l.none, 'none')}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">True or False?</div>';
  } else if (r === 3) {
    m = cq ? `<div class="card center"><div class="faces vs">${['a', 'b'].map((k) => `<div class="face ${S.revealed && cq.ans === k ? 'win' : ''}">${photo(cq[k], 'full')}<div class="nm">${esc(cq[k])}</div></div>`).join('')}</div>
      ${S.revealed ? `<h3>Eliminated</h3><div class="chips">${resultChips(l.out, 'bad') || '<span class="muted">Nobody!</span>'}</div><h3>Correct</h3><div class="chips">${resultChips(l.correct, 'ok')}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">Who is taller?</div>';
  } else if (r === 4) {
    const rows = S.revealed && l.answers ? Object.entries(l.answers).map(([id, v]) => ({ id, v })) : []; // vibe round: every answer shown as typed, no ranking
    m = cq ? `<div class="card center"><div class="qtext">${esc(cq.text)}</div>
      ${S.revealed ? `${cq.ans !== undefined ? `<div class="tag">Real answer</div><div class="reveal">${esc(cq.ans)}</div>` : ''}<div class="chips">${rows.map((x) => `<span class="chip" style="font-size:1.6rem;padding:.4em 1em">${esc(name(x.id))}: <b>${esc(x.v)}</b></span>`).join('')}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">Guesstimates</div>';
  } else if (r === 5) {
    if (S.r5 && S.r5.show) m = r5Screen(S.r5);
    else if (S.r5grid) m = pairGrid();
    else m = cq ? `<div class="card center"><h3>Pick the right answer</h3><div class="qtext">${esc(cq.q)}</div>
      <div class="chips">${cq.opts.map((o, i) => `<span class="chip ${S.revealed && cq.ans === i ? 'ok' : ''}" style="font-size:1.4rem">${esc(o)}</span>`).join('')}</div>${S.revealed ? `<div class="tag">Answer</div><div class="reveal">${esc(cq.opts[cq.ans])}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">Blind Date</div>';
  } else if (r === 6) {
    m = `<div class="center" style="min-height:60vh;gap:.4rem"><div class="reveal" style="font-size:clamp(3rem,9vw,7rem)">Vyayam</div>${S.finalists.length ? `<div class="faces finalfaces" style="margin-top:1rem">${S.finalists.map((id) => `<div class="face">${playerFace(id)}<div class="nm">${esc(name(id))}</div></div>`).join('')}</div>` : ''}</div>`;
  } else {
    m = S.puzzle ? puzzleScreen() : `<div class="card center"><h1>The Finale</h1>${finalistFaces()}</div>`;
  }
  return `<div class="pres ${pz ? 'pzpres' : ''}"><div class="main">${pz ? '' : `<div class="phead"><h1>Quizmas 2026</h1><div class="serif" style="font-size:1.6rem;color:var(--peach)">${r === 6 ? '' : esc(S.rounds[r])}</div></div>`}${m}</div><div class="side">${r >= 2 && r <= 5 && !S.intro ? '<div class="card center timerbox"><div class="timer" data-timer></div></div>' : ''}${leaderboard()}</div></div>${guidePopup()}`;
}
function r5Phone(me) {
  const sg = (x) => (x > 0 ? '+' + x : String(x));
  return `<div class="card center"><div class="tag">${me.solo ? 'Playing solo' : 'Your team'}</div><div class="reveal" style="font-size:1.4rem">${me.solo ? 'You' : 'You + ' + esc(me.partner)}</div></div>
    ${me.rows.map((x, k) => `<div class="card r5row" style="animation-delay:${k * .9}s"><div class="muted" style="font-size:.85rem">${esc(x.q)}</div>
      <div>You: <b class="${x.mineOk ? 'TT' : 'FF'}">${esc(x.mine === null ? '—' : x.mine)} ${x.mineOk ? '✔' : '✘'}</b></div>
      ${me.solo ? '' : `<div>${esc(me.partner)}: <b class="${x.theirsOk ? 'TT' : 'FF'}">${esc(x.theirs === null ? '—' : x.theirs)} ${x.theirsOk ? '✔' : '✘'}</b></div>`}
      <div class="muted">Answer: ${esc(x.correct)}</div><div class="${x.pt > 0 ? 'TT' : x.pt < 0 ? 'FF' : 'TF'}" style="text-align:right;font-size:1.3rem"><b>${sg(x.pt)}</b></div></div>`).join('')}
    <div class="card center r5tot" style="animation-delay:${me.rows.length * .9 + .3}s"><div class="tag">${me.solo ? 'Your total' : 'Team total (each)'}</div><div class="reveal" style="font-size:3rem">${sg(me.total)}</div></div>`;
}
function r5Screen(r5) {
  const sh = r5.show, strip = `<div class="row" style="justify-content:center;margin-top:1.2rem">${r5.teams.map((t) => `<span class="chip ${t.i === sh.i ? 'ok' : ''}" style="${t.a || t.i === sh.i ? '' : 'opacity:.5'}">${t.names ? t.names.map(esc).join(' + ') : '??? + ???'}${t.a ? ' ✓' : ''}</span>`).join('')}</div>`;
  if (!sh.a) return `<div class="card center r5pop"><div class="tag">Blind Date · Team ${sh.i + 1} of ${r5.teams.length}</div><div class="faces" style="margin:1.2rem 0;align-items:center">${sh.names.map((n, k) => `<div class="face" style="width:min(26vw,300px)"><div class="ph">${esc(n[0] || '?')}</div><div class="nm">${esc(n)}</div></div>${k === 0 && sh.names.length > 1 ? '<div style="font-size:3rem">💞</div>' : ''}`).join('')}</div><h2>${sh.names.length > 1 ? 'are partners!' : 'plays solo!'}</h2>${strip}</div>`;
  const sg = (x) => (x > 0 ? '+' + x : String(x));
  return `<div class="card r5ans"><div class="phead"><h2 style="margin:0">${sh.names.map(esc).join(' + ')}</h2><div class="muted">Blind Date</div></div>
    <table class="grid5 r5t"><tr><th style="text-align:left">Question</th>${sh.names.map((n) => `<th>${esc(n)}</th>`).join('')}<th>Answer</th><th>Pts</th></tr>
    ${sh.rows.map((x, k) => `<tr style="animation-delay:${k * 1.1}s"><td style="text-align:left" class="serif"><b>${esc(x.q)}</b></td>${sh.names.map((_, n) => `<td class="${x.ok[n] ? 'TT' : 'FF'}"><b>${esc(x.ans[n] === null ? '—' : x.ans[n])} ${x.ok[n] ? '✔' : '✘'}</b></td>`).join('')}<td>${esc(x.correct)}</td><td class="${x.pt > 0 ? 'TT' : x.pt < 0 ? 'FF' : 'TF'}"><b>${sg(x.pt)}</b></td></tr>`).join('')}</table>
    <div class="center r5tot" style="animation-delay:${sh.rows.length * 1.1 + .3}s"><div class="tag">${sh.names.length > 1 ? 'Team total (each)' : 'Total'}</div><div class="reveal" style="font-size:4rem">${sg(sh.total)}</div></div>${strip}</div>`;
}
function pairGrid() {
  const g = S.r5grid, qn = g[0] ? g[0].per.length : 0;
  return `<div class="card"><h2 class="center">Pairs revealed!</h2><table class="grid5"><tr><th>Pair</th>${Array.from({ length: qn }, (_, i) => `<th>Q${i + 1}</th>`).join('')}<th>Pts</th></tr>
  ${g.map((x) => `<tr><td>${x.pair.map(name).map(esc).join(' + ')}</td>${x.per.map((c) => `<td class="${c}">${c}</td>`).join('')}<td><b>${x.delta > 0 ? '+' : ''}${x.delta}</b></td></tr>`).join('')}</table></div>`;
}

/* ---------- host ---------- */
const D = (a, o = {}) => `data-do="${a}" ${Object.entries(o).map(([k, v]) => `data-${k}='${esc(typeof v === 'string' ? v : JSON.stringify(v))}'`).join(' ')}`;
const guideParas = (t) => (t ? t.split(/\n\n/).map((x) => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('') : '<p class="muted">No guide added for this round.</p>');
function guideCard() {
  const r = S.round; if (r < 1) return '';
  const notes = S.notes || [];
  const body = notes.length ? notes.map((t, i) => { const open = S.guideOpen && S.guideIdx === i;
    return `<div class="gnote"><div class="grow">${notes.length > 1 ? `<div class="gtag">Note ${i + 1} of ${notes.length}</div>` : ''}${guideParas(t)}</div><button class="sm ${open ? 'peach' : 'ghost'}" ${D('guidetoggle', { i, v: !open })}>${open ? 'Close on screen' : 'Show on screen'}</button></div>`; }).join('') : guideParas('');
  return `<div class="card guide"><h3>💍 Newlywed Guide</h3>${body}</div>`;
}
let guideClosedSeq = -1;
function guidePopup() {
  if (!S.guideOpen || S.guideSeq === guideClosedSeq || S.round < 1) return '';
  const nn = S.guideN > 1 ? ` · Note ${S.guideIdx + 1} of ${S.guideN}` : '';
  return `<div class="gpop-wrap"><div class="gpop"><div class="gpop-head"><span>Newlywed Guide · ${esc(S.rounds[S.round])}${nn}</span><button class="ghost sm" data-do="guideclose">Close</button></div><div class="gpop-body">${guideParas(S.guide)}</div></div></div>`;
}
function hostView() {
  const tabs = ['game', 'players', 'extras'];
  return `<div class="host"><div class="tabs">${tabs.map((t) => `<button class="${hostTab === t ? 'on' : ''}" ${D('tab', { t })}>${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
  ${hostTab === 'game' ? `<div class="hcols"><div class="hmain">${hostGame()}${guideCard()}</div>${hostScores()}</div>` : hostTab === 'players' ? hostPlayers() : hostExtras()}</div>`;
}
function hostScores() {
  const ps = [...S.players].sort((a, b) => b.score - a.score);
  return `<div class="card hscores"><div class="bar"><h3 style="margin:0">Scores</h3><span class="muted">${S.round === 1 ? 'partner gets the same' : 'tap +10 / −10'}</span></div>${ps.map((p, i) => `<div class="pp ${p.elim ? 'elim' : ''}"><span class="rk">${i + 1}</span><span class="n"><b>${esc(p.gameName)}</b>${p.online ? '' : ' <span class="offtag">offline</span>'}<small>${esc(p.realName)}</small></span><span class="pts">${p.score}</span>
    <button class="pm ghost" ${D('sc', { pid: p.id, d: -10 })}>−10</button><button class="pm pine" ${D('sc', { pid: p.id, d: 10 })}>+10</button><button class="sm ghost" ${D('scp', { pid: p.id })}>±…</button></div>`).join('') || '<p class="muted">Nobody yet</p>'}
    <div class="row" style="margin-top:.7rem"><button class="sm ghost" ${D('undo')}>↶ Undo last</button><button class="sm ghost" ${D('tab', { t: 'players' })}>Manage players &amp; teams ›</button></div></div>`;
}
function timerBar() {
  return `<div class="card row"><div class="timer" data-timer></div>
   <button class="sm pine" ${D('tm', { op: 'start' })}>Start</button><button class="sm" ${D('tm', { op: 'pause' })}>Pause</button>
   <button class="sm ghost" ${D('tm', { op: 'add', ms: -10000 })}>−10s</button><button class="sm ghost" ${D('tm', { op: 'add', ms: 10000 })}>+10s</button><button class="sm ghost" ${D('tm', { op: 'reset' })}>Reset</button></div>`;
}
/* ---------- host game flow (rounds 0-7): one big "next step" button, everything else tucked away ---------- */
const flowBtn = (label, attrs, cls = 'pine') => `<button class="flow ${cls}" ${attrs}>${label}</button>`;
const stepper = (labels, i) => `<div class="stepper">${labels.map((l, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}">${k < i ? '✓ ' : ''}${esc(l)}</span>`).join('')}</div>`;
const undoRow = () => `<div class="row" style="margin-top:.7rem;justify-content:flex-end"><button class="sm ghost" ${D('undo')}>↶ Undo last tap</button></div>`;
const teamNames = (id) => (S.teams.find((t) => t.includes(id)) || [id]).map((x) => esc(name(x))).join(' + ');
let moreOpen = false, teamsOpen = false;
function teamBoard(kind) { // one board for Round 1 teams and Round 5 secret pairs: tap two players to pair them, tap one to let them play solo
  const list = kind === 'pairs' ? S.pairs : S.teams, secret = kind === 'pairs';
  if (secret && S.pairsLocked) return `<div class="card tboard"><h3>Secret pairs · locked</h3><p class="muted" style="margin-top:0">An answer has been revealed, so the pairs can no longer be changed.</p>${list.map((t, i) => `<div class="trow"><span class="tnum">${i + 1}</span><b>${t.map((id) => esc(name(id))).join(' + ')}</b>${t.length < 2 ? '<span class="muted">plays solo</span>' : ''}</div>`).join('')}</div>`;
  const sel = (pairSel[kind] = pairSel[kind].filter((id) => S.players.some((p) => p.id === id)));
  const inT = new Set(list.flat()), free = S.players.filter((p) => !inT.has(p.id));
  const pb = (id) => `<button class="pbtn ${sel.includes(id) ? 'peach' : 'ghost'}" ${D('pickp', { kind, pid: id })}>${sel.includes(id) ? '✓ ' : ''}${esc(name(id))}</button>`;
  const rows = list.map((t, i) => `<div class="trow"><span class="tnum">${i + 1}</span>${t.map(pb).join('<span class="tplus">+</span>')}${t.length < 2 ? '<span class="muted">plays solo</span>' : ''}<button class="sm ghost" ${D('unteam', { kind, i })}>✕ Split</button></div>`).join('');
  const soloN = list.filter((t) => t.length < 2).length;
  return `<div class="card tboard"><h3>${secret ? 'Secret pairs · only you can see these' : 'Teams'}</h3>
    <p class="muted" style="margin-top:0">${list.length ? `${list.filter((t) => t.length > 1).length} team${list.filter((t) => t.length > 1).length === 1 ? '' : 's'}${soloN ? ` + ${soloN} playing solo` : ''} · ${free.length} waiting` : `${S.players.length} players, none placed yet`}. Tap two players to team them up. Tap one player to make them play solo.</p>
    ${rows}
    ${free.length ? `<div class="waiting"><div class="gtag">${secret ? 'Not placed yet (they will play solo if left)' : 'Not in a team yet (they play solo if left)'}</div><div class="row">${free.map((p) => pb(p.id)).join('')}</div></div>` : ''}
    <div class="row" style="margin-top:.7rem">${sel.length === 1 ? `<button class="pine" ${D('solo', { kind, pid: sel[0] })}>👤 ${esc(name(sel[0]))} plays solo</button>` : ''}
    ${!list.length ? `<button class="pine" ${D('autopair', { kind, all: true })}>🎲 Pair everyone randomly</button>` : free.length ? `<button class="pine" ${D('autopair', { kind })}>🎲 Pair the waiting players</button>` : ''}
    ${list.length ? `<button class="ghost" ${D('autopair', { kind, all: true, sure: 'Shuffle all teams again?' })}>🔀 Shuffle everyone</button><button class="ghost" ${D('clearteams', { kind, sure: 'Clear all teams?' })}>Clear all</button>` : ''}</div>
    ${S.players.length % 2 ? '<p class="muted" style="margin-bottom:0">Odd number of players: the last one plays solo and still scores.</p>' : ''}</div>`;
}
const teamSetup = teamBoard;
function helperBoard() { // Finale: pair each finalist with a player who is out; tap a finalist, then tap their helper
  if (!S.helpersOn) return `<div class="card"><h3>Helpers</h3><p class="muted" style="margin-top:0">The helper twist starts when you show the Finale note in the Newlywed Guide below. Until then, nobody gets a helper.</p><button class="ghost" ${D('helperson', { v: true })}>Turn on helpers</button></div>`;
  const fin = S.finalists; if (!fin.length) return '<div class="card"><h3>Helpers</h3><p class="muted" style="margin:0">Pick the finalists in Round 6 first, then pair their helpers here.</p></div>';
  if (helperSel && !fin.includes(helperSel)) helperSel = null;
  const used = new Set(Object.values(S.helpers || {})), pool = S.players.filter((p) => !fin.includes(p.id) && !used.has(p.id));
  return `<div class="card tboard"><h3>Pair a helper with each finalist</h3><p class="muted" style="margin-top:0">Tap a finalist, then tap the player who helps them. Helpers show as small faces under the finalist on the big screen.</p>
    ${fin.map((f) => { const h = (S.helpers || {})[f]; return `<div class="trow"><button class="pbtn ${helperSel === f ? 'peach' : 'ghost'}" ${D('hfin', { pid: f })}>${helperSel === f ? '✓ ' : ''}${esc(name(f))}</button><span class="tplus">helped by</span>${h ? `<span class="chip ok" style="font-size:1.05rem">${esc(name(h))}</span><button class="sm ghost" ${D('hrm', { pid: f })}>✕</button>` : '<span class="muted">nobody yet</span>'}</div>`; }).join('')}
    ${pool.length ? `<div class="waiting"><div class="gtag">Players who are out${helperSel ? ` · tap one to help ${esc(name(helperSel))}` : ''}</div><div class="row">${pool.map((p) => `<button class="pbtn ghost" ${D('hhelp', { pid: p.id })}>${esc(p.gameName)}</button>`).join('')}</div></div>` : ''}
    <div class="row" style="margin-top:.7rem"><button class="pine" ${D('autohelpers', {})}>🎲 Pair helpers randomly</button><button class="ghost" ${D('helperson', { v: false })}>Turn helpers off</button>${Object.keys(S.helpers || {}).length ? `<button class="ghost" ${D('clearhelpers', { sure: 'Clear all helpers?' })}>Clear all</button>` : ''}</div></div>`;
}
function teamsBox(kind) { // the team board stays one tap away during Rounds 1 and 5, not only at the start
  const list = kind === 'pairs' ? S.pairs : S.teams;
  const solo = list.filter((t) => t.length < 2).length, tm = list.length - solo, waiting = S.players.length - list.flat().length;
  return `<details id="teamsbox" class="more" ${teamsOpen ? 'open' : ''}><summary>👥 ${kind === 'pairs' ? 'Pairs' : 'Teams'} · ${tm} team${tm === 1 ? '' : 's'}${solo ? ` + ${solo} solo` : ''}${waiting ? ` · ${waiting} waiting` : ''}</summary><div class="morebody">${teamBoard(kind)}</div></details>`;
}
function hostGame() {
  const r = S.round, cq = S.cq, l = S.last || {}, total = (S.cfg.total || {})[r] || 0;
  const nxt = r < S.rounds.length - 1 ? r + 1 : null, liveN = S.players.filter((p) => !p.elim).length;
  const nextBtn = (prefix, cls = 'pine', ask = false) => nxt === null ? '' : flowBtn(`${prefix} ${nxt} · ${esc(S.rounds[nxt])} ▶`, D('round', { n: nxt, from: r, sure: ask ? 'Finish this round and move on?' : '' }), cls);
  const introOn = S.intro && !!S.introText;
  let steps = null, st = 0, title = '', sub = '', primary = '', body = '', pop = '';
  const ansList = () => Object.entries(S.answers || {}).map(([id, v]) => `<span class="chip">${esc(name(id))}: ${esc(r === 3 && cq ? cq[v] : v)}</span>`).join('');
  const qPanel = () => {
    const h = r === 2 ? `<h3 class="serif" style="font-size:1.6rem;color:var(--ink)">${dino(cq.text)}</h3><div class="ans">Answer: ${cq.a ? 'TRUE' : 'FALSE'}</div>`
      : r === 3 ? `<h3>${esc(cq.a)} vs ${esc(cq.b)}</h3><div class="ans">Taller: ${esc(cq[cq.ans])}</div>`
      : r === 4 ? `<h3 class="serif" style="font-size:1.6rem;color:var(--ink)">${esc(cq.text)}</h3><div class="ans">Answer: ${esc(cq.ans)}</div>`
      : `<h3 class="serif" style="font-size:1.4rem;color:var(--ink)">${esc(cq.q)}</h3><div class="ans">Answer: ${esc(cq.opts[cq.ans])}</div>`;
    const review = r === 4 && !S.revealed ? `<div class="row" style="margin-top:.7rem"><button class="pine" ${D('reveal', { sure: S.timer.running && left(S.timer) > 0 && S.answeredCount < liveN ? `Only ${S.answeredCount} of ${liveN} have answered and the timer is still running. Review anyway?` : '' })}>🔍 Review the guesses</button></div>` : '';
    return `<div class="card">${h}<div class="chips" style="margin-top:.6rem">${ansList()}</div>${review}</div>`;
  };
  if (r === 0) {
    title = 'Lobby'; sub = `${S.players.length} player${S.players.length === 1 ? '' : 's'} joined. Start when everyone is in.`; primary = nextBtn('▶ Start Round');
  } else if (introOn && r >= 1) {
    steps = r > 5 ? null : r === 1 ? ['Teams & rules', 'Pick a tile', 'Question', 'Back to grid'] : r === 5 ? ['Pairs & rules', 'Questions', 'Reveal teams', 'Done'] : r === 4 ? ['Rules', 'Ask', 'Reveal', 'Pick winner'] : ['Rules', 'Ask', 'Reveal', 'Next'];
    title = `Round ${r} · ${S.rounds[r]}`; sub = 'The intro and rules are on the big screen. Start when everyone has read them.';
    primary = flowBtn('▶ Start round', D('intro', { v: false })); body = r === 1 ? teamSetup('teams') : r === 5 ? teamSetup('pairs') : r === 7 ? helperBoard() : '';
    if (r === 7) sub = 'The title and finalists are on the big screen. Start to show the puzzle.';
  } else if (r === 1) {
    const usedN = Object.keys(S.used).length; steps = ['Teams & rules', 'Pick a tile', 'Question', 'Back to grid'];
    st = 1; title = 'Pick a tile'; sub = `${usedN} of 25 tiles played`; primary = usedN ? nextBtn('Finish Griddle →', 'ghost', true) : '';
    const unteamed = S.players.filter((p) => !S.teams.flat().includes(p.id)).length;
    body = `<div class="hgrid">${S.bank.grid.map((c) => `<div class="cat">${esc(c.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map((i) => S.bank.grid.map((c, ci) => `<button class="t sm ${S.used[ci + '-' + i] ? 'used ghost' : ''} ${S.q && S.q.c === ci && S.q.i === i ? 'peach' : ''}" ${D('tile', { c: ci, i })}>${(i + 1) * 10}</button>`).join('')).join('')}</div>`;
    if (cq) {
      st = S.revealed ? 3 : 2; const who = S.buzz[0];
      const state = S.revealed ? (l.ok && l.who ? `<div class="verdict ok">✔ ${teamNames(l.who)} +${l.val} each</div>` : '<div class="verdict">Answer shown on the big screen</div>')
        : who ? `<div class="verdict now">🔔 ${esc(name(who))} is answering</div>` : '<div class="verdict">Waiting for a buzz…</div>';
      const btns = S.revealed ? flowBtn('▦ Back to grid', D('closeQ'))
        : who ? `<div class="row2">${flowBtn(`✔ Correct · +${cq.val} each`, D('judge', { ok: true }))}${flowBtn('✘ Wrong · next buzzer', D('judge', { ok: false }), 'danger')}</div>`
        : flowBtn('Nobody knows · show answer', D('reveal'), 'ghost');
      pop = `<div class="hpop-wrap"><div class="hpop"><div class="muted">${esc(cq.cat)} · ${cq.val}</div><h3 class="serif" style="font-size:1.6rem;color:var(--ink)">${esc(cq.text)}</h3><div class="ans">Answer: ${esc(cq.a)}</div>${state}
        <div class="buzzers"><div class="muted" style="font-size:.78rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em">Buzzed (${S.buzz.length}) · in order</div>${S.buzz.map((id, i) => `<span class="chip ${i === 0 && !S.revealed ? 'ok' : ''}">${i + 1}. ${esc(name(id))}</span>`).join(' ') || '<span class="muted">nobody yet</span>'}</div>${btns}${undoRow()}</div></div>`;
    }
  } else if (r >= 2 && r <= 5) {
    const last = S.qi === total - 1, t5 = (r === 5 && S.r5 && S.r5.teams) || [];
    steps = r === 5 ? ['Pairs & rules', 'Questions', 'Reveal teams', 'Done'] : r === 4 ? ['Rules', 'Ask', 'Review guesses', 'Pick winner'] : ['Rules', 'Ask', 'Reveal', 'Next'];
    const unpaired = r === 5 ? S.players.filter((p) => !S.pairs.flat().includes(p.id)).length : 0;
    if (S.qi < 0) {
      st = 1; title = 'Ready for question 1'; sub = unpaired ? '' : `${total} questions in this round`; primary = flowBtn(`▶ Ask question 1 of ${total}`, D('openQ', { qi: 0, from: -1 })); body = unpaired ? teamSetup('pairs') : '';
    } else if (!S.revealed) {
      const a = S.answeredCount; st = 1; title = `Question ${S.qi + 1} of ${total}`; sub = `${a} of ${liveN} answered`;
      const warn = S.timer.running && left(S.timer) > 0 && a < liveN ? `Only ${a} of ${liveN} have answered and the timer is still running. Reveal anyway?` : '';
      primary = flowBtn(r === 4 ? '🔍 Review the guesses' : 'Reveal answer', D('reveal', { sure: warn })); body = timerBar() + qPanel();
    } else if (r === 4) {
      st = 3; title = `Question ${S.qi + 1} of ${total}`; sub = l.winner ? '' : 'Who was closest? Tap the winner.';
      const g = Object.entries(l.answers || {});
      body = qPanel() + (l.winner ? `<div class="verdict ok">🏆 ${esc(name(l.winner))} +10</div>` : `<div class="card"><div class="row">${g.map(([id, v]) => `<button class="pick" ${D('award', { pid: id, sure: `Give ${name(id)} 10 points?` })}>${esc(name(id))}<small>${esc(v)}</small></button>`).join('') || '<span class="muted">Nobody answered</span>'}</div></div>`);
      const sure = l.winner ? '' : 'No winner picked yet. Go on anyway?';
      primary = last ? nextBtn('Finish →', l.winner ? 'pine' : 'ghost', !l.winner) : flowBtn(`Next question ▶ ${S.qi + 2} of ${total}`, D('openQ', { qi: S.qi + 1, from: S.qi, sure }), l.winner ? 'pine' : 'ghost');
    } else if (r === 5 && last) {
      const pend = t5.find((t) => t.p && !t.a), fresh = t5.find((t) => !t.p); st = 2; title = 'Reveal the teams'; sub = `${t5.filter((t) => t.a).length} of ${t5.length} teams revealed`;
      primary = pend ? flowBtn(`Show answers & score · ${pend.names.map(esc).join(' + ')} 🥁`, D('r5a', { i: pend.i }), 'peach')
        : fresh ? flowBtn(`Reveal partners · team ${t5.indexOf(fresh) + 1} of ${t5.length} ✨`, D('r5p', { i: fresh.i })) : (st = 3, nextBtn('Finish →'));
      body = `<div class="card">${t5.map((t) => `<div class="hp"><span class="n"><b>${t.names.map(esc).join(' + ')}</b></span><span class="muted">${t.a ? `✓ done · ${t.total > 0 ? '+' : ''}${t.total} each` : t.p ? 'partners shown' : 'secret'}</span></div>`).join('') || '<p class="muted">No pairs were set.</p>'}</div>`;
    } else {
      st = 3; title = `Question ${S.qi + 1} of ${total}`;
      sub = (r === 2 || r === 3) ? `✔ ${(l.correct || []).length} right · ✘ ${(l.wrong || []).length + (l.none || []).length} missed${r === 3 ? ` · ${(l.out || []).length} out` : ''}` : '';
      body = qPanel();
      primary = last ? nextBtn('Finish →') : flowBtn(`Next question ▶ ${S.qi + 2} of ${total}`, D('openQ', { qi: S.qi + 1, from: S.qi }));
    }
  } else if (r === 6) {
    title = 'Round 6 · Vyayam'; sub = `${S.finalists.length} finalist${S.finalists.length === 1 ? '' : 's'} picked. Add them below, then move on.`; primary = nextBtn('Go to', 'pine', !S.finalists.length);
    body = `<div class="card"><h3>Pick the finalists</h3>${S.players.map((p) => { const on = S.finalists.includes(p.id); return `<div class="hp"><span class="n"><b>${esc(p.gameName)}</b> <span class="muted">${p.score} pts</span></span><button class="sm ${on ? 'pine' : 'ghost'}" ${D('fnl', { pid: p.id, v: !on })}>${on ? '✓ In the Finale' : '+ Add to Finale'}</button></div>`; }).join('') || '<p class="muted">Nobody yet</p>'}</div>`;
  } else {
    const cand = S.finalists.length ? S.finalists : S.players.map((p) => p.id);
    title = 'The Finale'; sub = S.winner ? `${esc(name(S.winner))} is on the big screen as the winner.` : 'When the puzzle is solved, pick the winner. The big screen then shows only them.';
    body = (S.puzzle ? `<div class="card"><h3>${esc(S.puzzle.title)}</h3><div class="ans">Answer: ${esc(S.puzzle.answer)}</div></div>` : '') + (S.winner ? '' : helperBoard()) + (S.winner ? `<div class="verdict ok">👑 Winner: ${esc(name(S.winner))}</div><div class="row"><button class="ghost" ${D('winner', { pid: null, sure: 'Take the winner off the big screen?' })}>Change winner</button></div>`
      : `<div class="card"><h3>Select the winner</h3><div class="row">${cand.map((id) => `<button class="pick" ${D('winner', { pid: id, sure: `Crown ${name(id)} the winner?` })}>👑 ${esc(name(id))}</button>`).join('')}</div></div>`);
  }
  const head = `<div class="card flowcard">${steps ? stepper(steps, st) : ''}<h2 class="ft">${title}</h2>${sub ? `<p class="fs">${sub}</p>` : ''}${primary ? `<div class="fp">${primary}</div>` : ''}${pop ? '' : undoRow()}</div>`;
  const more = `<details id="more" class="more" ${moreOpen ? 'open' : ''}><summary>More controls</summary><div class="morebody">
    <h3>Jump to a round</h3><div class="rounds">${S.rounds.map((n, i) => `<button class="${r === i ? 'on' : ''}" ${D('round', { n: i, from: r, sure: `Jump to ${n}? The current question will close.` })}>${i}. ${esc(n)}</button>`).join('')}</div>
    ${r >= 2 && r <= 5 ? `<h3>Jump to a question</h3><div class="row">${Array.from({ length: total }, (_, i) => `<button class="sm ${S.qi === i ? 'peach' : 'ghost'} ${S.qi !== i && (S.asked || []).includes(i) ? 'done' : ''}" ${D('openQ', { qi: i, sure: `Jump to question ${i + 1}?` })}>${i + 1}</button>`).join('')}</div>${timerBar()}` : ''}
    <h3>Other</h3><div class="row">${r >= 1 ? `<button class="sm ghost" ${D('intro', { v: !S.intro })}>📜 ${S.intro ? 'Hide' : 'Show'} intro &amp; rules</button>` : ''}
    ${r >= 2 && r <= 5 && S.qi >= 0 && !S.revealed ? `<button class="sm ghost" ${D('reveal', { sure: 'Reveal now?' })}>Reveal now</button>` : ''}
    ${r === 1 ? `<button class="sm ghost" ${D('clearBuzz', { sure: 'Clear all buzzes for this question?' })}>Clear buzzes</button>` : ''}</div>
    ${r === 3 ? `<div class="row" style="margin-top:.6rem"><label><input type="checkbox" ${S.elimWrong ? 'checked' : ''} ${D('cfgc', { k: 'elimWrong' })} style="width:auto"> Wrong answer eliminates</label></div>` : ''}
    ${r === 5 ? `<h3>Reveal a team by hand</h3>${((S.r5 && S.r5.teams) || []).map((t) => `<div class="hp"><span class="n"><b>${t.names.map(esc).join(' + ')}</b></span><button class="sm ${t.p ? 'ghost' : 'pine'}" ${D('r5p', { i: t.i })}>${t.p ? '✓ Partners' : 'Reveal partners'}</button><button class="sm ${t.a ? 'ghost' : 'peach'}" ${t.p ? '' : 'disabled'} ${D('r5a', { i: t.i })}>${t.a ? '✓ Answers' : 'Show answers'}</button></div>`).join('') || '<p class="muted">No pairs yet.</p>'}${S.r5 && S.r5.cur !== null && S.r5.cur !== undefined ? `<div class="row" style="margin-top:.5rem"><button class="ghost sm" ${D('r5b')}>▶ Back to the questions</button></div>` : ''}` : ''}
  </div></details>`;
  const roundBar = `<div class="rbar"><div class="rounds">${S.rounds.map((n, i) => `<button class="${r === i ? 'on' : ''}" ${r === i ? 'disabled' : ''} ${D('round', { n: i, from: r, sure: `Go to Round ${i} · ${n}? The current question will close.` })}>${i === 0 ? 'Lobby' : i}</button>`).join('')}</div></div>`;
  return roundBar + head + body + pop + (!introOn && (r === 1 || r === 5) ? teamsBox(r === 5 ? 'pairs' : 'teams') : '') + more;
}
function hostPlayers() {
  return `<div class="card"><h3>Players (${S.players.length})</h3>${S.players.map((p) => `<div class="hp ${p.elim ? 'elim' : ''}"><span class="dot ${p.online ? 'on' : ''}"></span><span class="n"><b>${esc(p.gameName)}</b> <span class="muted">${esc(p.realName)}</span></span>
    <b style="min-width:3ch;text-align:right">${p.score}</b>
    <button class="sm ${p.elim ? 'pine' : 'danger'}" ${D('el', { pid: p.id, v: !p.elim })}>${p.elim ? 'Revive' : 'Eliminate'}</button></div>`).join('') || '<p class="muted">Nobody yet</p>'}</div>`
    + teamBoard('teams') + teamBoard('pairs');
}
function hostExtras() {
  return `<div class="card"><h3>Controls</h3><div class="row">
    <button class="${S.locked ? 'pine' : ''}" ${D('lock', { v: !S.locked })}>${S.locked ? '🔓 Unlock buzzers/answers' : '🔒 Lock buzzers/answers'}</button>
    <button class="ghost" ${D('openq', { v: !S.open })}>${S.open ? 'Close question' : 'Reopen question'}</button>
    <button class="ghost" ${D('undo')}>↶ Undo last action</button></div></div>
  <div class="card"><h3>Kick a player</h3>${S.players.map((p) => `<button class="sm ghost" ${D('kick', { pid: p.id })}>${esc(p.gameName)} ✕</button>`).join(' ') || '<span class="muted">none</span>'}</div>
  <div class="card"><h3>Danger zone</h3><div class="row"><button class="ghost" ${D('reset')}>Reset scores &amp; round (keep players)</button><button class="danger" ${D('wipe')}>Wipe everything</button><button class="ghost" ${D('logout')}>Leave host</button></div></div>`;
}

/* ---------- events ---------- */
document.addEventListener('toggle', (e) => { const id = e.target && e.target.id; if (id === 'more') moreOpen = e.target.open; else if (id === 'teamsbox') teamsOpen = e.target.open; }, true);
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.do === 'pick') send({ t: 'pick', pid: el.value || null });
  else if (el.dataset && el.dataset.do === 'cfgc') send({ t: 'cfg', k: el.dataset.k, v: el.checked });
});
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-do=buzz]'); if (!el || !S || S.role !== 'player' || el.classList.contains('off')) return;
  const ct = now(); // stamp the tap itself, not when the message reaches the server
  buzzSound(S.pid); if (navigator.vibrate) navigator.vibrate(60); send({ t: 'buzz', ct });
  el.classList.add('rung');
});
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]'); if (!el || el.tagName === 'SELECT' || el.type === 'checkbox') return;
  const a = el.dataset.do; const P = (k) => { try { return JSON.parse(el.dataset[k]); } catch { return el.dataset[k]; } };
  if (el.classList.contains('flow')) { const t = Date.now(), k = el.outerHTML; if (k === lastFlowKey && t - lastFlow < 800) return; lastFlow = t; lastFlowKey = k; } // a double-tap on a big button counts once
  if (el.dataset.sure && !confirm(el.dataset.sure)) return;
  switch (a) {
    case 'mode': startMode = el.dataset.mode; render(); break;
    case 'back': startMode = null; render(); break;
    case 'join': { const rn = $('#rn').value.trim(), gn = $('#gn').value.trim(); if (!rn) return alert('Enter your real name'); ac(); me = { role: 'player', realName: rn, gameName: gn, pid: null }; saveMe(); render(); connect(); break; }
    case 'enter': { const pin = $('#pin').value.trim(); if (!pin) return; ac(); me = { role: el.dataset.role, pin }; saveMe(); render(); connect(); break; }
    case 'logout': logout(); break;
    case 'buzz': break; // handled on pointerdown for speed
    case 'ans': answerSound(); send({ t: 'answer', v: el.dataset.v === 'true' ? true : el.dataset.v === 'false' ? false : isNaN(el.dataset.v) ? el.dataset.v : Number(el.dataset.v) }); break;
    case 'guess': { const v = $('#guess').value; if (v.trim() !== '') answerSound(), send({ t: 'answer', v: v.trim() }); break; }
    case 'tab': hostTab = el.dataset.t; render(); break;
    case 'round': send({ t: 'round', n: P('n'), from: P('from') }); break;
    case 'tile': send({ t: 'tile', c: P('c'), i: P('i') }); break;
    case 'openQ': send({ t: 'openQ', qi: P('qi'), from: P('from') }); break;
    case 'judge': send({ t: 'judge', ok: P('ok') }); break;
    case 'reveal': send({ t: 'reveal' }); break;
    case 'award': send({ t: 'award', pid: el.dataset.pid }); break;
    case 'tm': send({ t: 'timer', op: el.dataset.op, ms: el.dataset.ms ? Number(el.dataset.ms) : undefined }); break;
    case 'guidetoggle': send({ t: 'guide', v: P('v') ? P('i') : false }); break;
    case 'winner': send({ t: 'winner', pid: P('pid') }); break;
    case 'pzopen': pzPop = el.dataset.k; render(); break;
    case 'pzclose': pzPop = null; render(); break;
    case 'teamok': try { sessionStorage.setItem('q26team', el.dataset.k); } catch {} render(); break;
    case 'guideclose': guideClosedSeq = S.guideSeq; render(); break;
    case 'intro': send({ t: 'intro', v: el.dataset.v === 'true' }); break;
    case 'r5p': send({ t: 'r5partners', i: Number(el.dataset.i) }); break;
    case 'r5a': send({ t: 'r5answers', i: Number(el.dataset.i) }); break;
    case 'r5b': send({ t: 'r5back' }); break;
    case 'fnl': send({ t: 'finalist', pid: el.dataset.pid, v: el.dataset.v === 'true' }); break;
    case 'fin': send({ t: 'fin', pid: el.dataset.pid, op: el.dataset.op, ms: el.dataset.ms ? Number(el.dataset.ms) : undefined }); break;
    case 'sc': send({ t: 'score', pid: el.dataset.pid, d: Number(el.dataset.d) }); break;
    case 'scp': { const d = Number(prompt('Points to add (negative to subtract):', '10')); if (d) send({ t: 'score', pid: el.dataset.pid, d }); break; }
    case 'el': send({ t: 'elim', pid: el.dataset.pid, v: el.dataset.v === 'true' }); break;
    case 'kick': if (confirm('Kick this player?')) send({ t: 'kick', pid: el.dataset.pid }); break;
    case 'pickp': { const k = el.dataset.kind, id = el.dataset.pid, a = pairSel[k];
      if (a.includes(id)) pairSel[k] = a.filter((x) => x !== id); else a.push(id);
      if (pairSel[k].length === 2) { send({ t: 'team', kind: k, ids: pairSel[k] }); pairSel[k] = []; }
      render(); break; }
    case 'autopair': send({ t: 'autopair', kind: el.dataset.kind, all: P('all') === true }); pairSel[el.dataset.kind] = []; break;
    case 'hfin': helperSel = helperSel === el.dataset.pid ? null : el.dataset.pid; render(); break;
    case 'hhelp': if (helperSel) { send({ t: 'helper', fid: helperSel, hid: el.dataset.pid }); helperSel = null; } else alert('Tap a finalist first'); break;
    case 'hrm': send({ t: 'helper', fid: el.dataset.pid, hid: null }); break;
    case 'helperson': send({ t: 'helperson', v: P('v') }); break;
    case 'autohelpers': send({ t: 'autohelpers' }); break;
    case 'clearhelpers': send({ t: 'clearhelpers' }); break;
    case 'solo': send({ t: 'solo', kind: el.dataset.kind, pid: el.dataset.pid }); pairSel[el.dataset.kind] = []; break;
    case 'clearteams': send({ t: 'clearteams', kind: el.dataset.kind }); pairSel[el.dataset.kind] = []; break;
    case 'unteam': send({ t: 'unteam', kind: el.dataset.kind, i: Number(el.dataset.i) }); break;
    case 'lock': send({ t: 'lock', v: el.dataset.v === 'true' }); break;
    case 'openq': send({ t: 'open', v: el.dataset.v === 'true' }); break;
    case 'undo': send({ t: 'undo' }); break;
    case 'reset': if (confirm('Reset all scores and the round?')) send({ t: 'reset' }); break;
    case 'wipe': if (confirm('Remove ALL players and state?')) send({ t: 'wipe' }); break;
    default: if (['clearBuzz', 'closeQ', 'finalize5', 'finalize6', 'draw6'].includes(a)) send({ t: a });
  }
});

connect();
render();
