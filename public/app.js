'use strict';
const $ = (s) => document.querySelector(s);
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let lastHtml = '', ws, S = null, prev = null, off = 0, offRtt = Infinity, hostTab = 'game',  startMode = null, pairSel = { teams: [], pairs: [] };
let me = null; try { me = JSON.parse(localStorage.getItem('q26') || 'null'); } catch {}
const saveMe = () => localStorage.setItem('q26', JSON.stringify(me));
const logout = () => { localStorage.removeItem('q26'); me = null; S = null; try { ws.onclose = null; ws.close(); } catch {} render(); };
const send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const name = (id) => { const p = S.players.find((p) => p.id === id); return p ? p.gameName : '?'; };
const now = () => Date.now() + off;
const slug = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '');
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
    else if (m.t === 'state') { prev = S; S = m; if (offRtt === Infinity) off = m.now - Date.now(); onState(); render(); }
    else if (m.t === 'joined') { me.pid = m.pid; saveMe(); }
    else if (m.t === 'badpin') { alert('Wrong PIN'); logout(); }
    else if (m.t === 'nojoin') { logout(); }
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
const unlock = () => { try {
  const c = ac(); if (c.state !== 'running') c.resume();
  if (!unlocked) { unlocked = true; // play a short confirmation ding, and keep a silent media element going so iPhones/iPads ignore the mute switch
    tone(880, .25, 'triangle', .2); tone(1320, .35, 'triangle', .2, .12);
    const a = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA='); a.loop = true; a.play().catch(() => {});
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
  if (role === 'presenter' && S.r5 && S.r5.show && !(prev.r5 && prev.r5.show && prev.r5.show.i === S.r5.show.i && prev.r5.show.a === S.r5.show.a)) { if (S.r5.show.a) { setTimeout(() => { if (S.r5.show.total > 0) { jingle(); confetti(70); } else if (S.r5.show.total < 0) sad(); }, S.r5.show.rows.length * 1100 + 400); } else { jingle(); confetti(30); } }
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
setInterval(tickTimers, 200);

/* ---------- render ---------- */
function render() {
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
  const old = {};
  app.querySelectorAll('.lb .p[data-pid]').forEach((el) => { old[el.dataset.pid] = { y: el.getBoundingClientRect().top, sc: el.dataset.sc }; });
  app.innerHTML = html;
  tickTimers(); window.scrollTo(0, sy);
  // animate leaderboard rows sliding to their new rank (FLIP)
  app.querySelectorAll('.lb .p[data-pid]').forEach((el) => {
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

/* ---------- player ---------- */
function playerView() {
  const my = S.players.find((p) => p.id === S.pid);
  if (!my) return `<div class="start center"><h2>Reconnecting…</h2></div>`;
  const r = S.round, cq = S.cq;
  let body = '';
  if (S.intro && S.introText) body = introCard(false);
  else if (r === 0 || r === 1) {
    const first = S.buzz[0], mineIn = S.buzz.includes(my.id);
    const team = S.teams.find((t) => t.includes(my.id));
    const live = r === 1 && S.q;
    body = `<div class="card center">${live ? `<div class="muted">${esc(cq ? cq.cat : '')} · ${cq ? cq.val : ''}</div>` : `<h3>${r === 0 ? 'Waiting for the host…' : 'Get ready'}</h3>`}
      ${team ? `<p>Your partner: <b>${team.filter((id) => id !== my.id).map(name).map(esc).join(' + ')}</b></p>` : ''}
      <button class="buzzer ${live && S.open && !S.locked && !mineIn && !my.elim ? '' : 'off'}" data-do="buzz"><svg class="bell" viewBox="0 0 200 220" aria-hidden="true"><defs><linearGradient id="bg" x1="0" x2="1"><stop offset="0" stop-color="#8a5a12"/><stop offset=".25" stop-color="#f6d77a"/><stop offset=".5" stop-color="#ffefb0"/><stop offset=".75" stop-color="#d9a73a"/><stop offset="1" stop-color="#7a4d0e"/></linearGradient><radialGradient id="cl" cx=".35" cy=".3"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#9b6a17"/></radialGradient><radialGradient id="rb" cx=".4" cy=".3"><stop offset="0" stop-color="#ff6b5e"/><stop offset="1" stop-color="#9c1f1f"/></radialGradient></defs><ellipse cx="100" cy="208" rx="62" ry="8" fill="#0007"/><g class="swing"><path d="M100 28c-14 0-22 10-22 24 0 8-2 14-6 28-6 22-22 40-34 56-4 5-2 12 5 12h114c7 0 9-7 5-12-12-16-28-34-34-56-4-14-6-20-6-28 0-14-8-24-22-24z" fill="url(#bg)" stroke="#6b4309" stroke-width="2"/><path d="M60 150c26 8 54 8 80 0" fill="none" stroke="#8a5a12" stroke-width="3" opacity=".6"/><path d="M84 60c-4 20-10 44-26 76" fill="none" stroke="#fff8d6" stroke-width="5" stroke-linecap="round" opacity=".65"/><ellipse cx="100" cy="172" rx="58" ry="9" fill="#8a5a12"/><ellipse cx="100" cy="169" rx="56" ry="7" fill="#e8bb55"/><circle cx="100" cy="184" r="14" fill="url(#cl)" stroke="#6b4309" stroke-width="1.5"/><path d="M100 36c-16-22-44-18-40 0 4 14 30 10 40 0zM100 36c16-22 44-18 40 0-4 14-30 10-40 0z" fill="url(#rb)" stroke="#6e1313" stroke-width="2"/><path d="M100 38l-14 30M100 38l14 30" stroke="#b72b2b" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="38" r="9" fill="url(#rb)" stroke="#6e1313" stroke-width="2"/><g transform="translate(70 70)"><path d="M0 8C6-6 22-4 20 8 12 14 4 14 0 8z" fill="#2f8a52" stroke="#1d5a35" stroke-width="1.5"/></g><g transform="translate(110 70) scale(-1 1)"><path d="M0 8C6-6 22-4 20 8 12 14 4 14 0 8z" fill="#2f8a52" stroke="#1d5a35" stroke-width="1.5"/></g><circle cx="97" cy="76" r="5" fill="#d33"/><circle cx="106" cy="78" r="5" fill="#d33"/></g></svg><span class="bl">${mineIn ? (first === my.id ? 'YOU’RE UP!' : 'BUZZED') : 'RING!'}</span></button>
      ${first ? `<div class="serif" style="font-size:1.6rem">${esc(name(first))} buzzed first</div>` : ''}</div>`;
  } else if (r === 2) {
    const dis = !S.open || S.locked || S.myAnswer !== undefined;
    body = !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h2 class="serif" style="font-size:1.8rem;color:var(--ink)">${esc(cq.text)}</h2></div>
      <div class="row"><button class="big pine grow ${S.myAnswer === true ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="true">TRUE</button><button class="big grow ${S.myAnswer === false ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="false">FALSE</button></div>
      <p class="center muted" style="visibility:${S.myAnswer !== undefined ? 'visible' : 'hidden'}">Answer locked in ✔ (final)</p>`;
  } else if (r === 3) {
    const dis = !S.open || S.locked || S.myAnswer !== undefined;
    body = !cq ? wait() : `<div class="card center"><h3>Who is taller?</h3><div class="timer" data-timer></div></div>
      ${['a', 'b'].map((k) => `<button class="opt ${S.myAnswer === k ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="${k}">${esc(cq[k])}</button>`).join('')}
      <p class="center muted" style="visibility:${S.myAnswer !== undefined ? 'visible' : 'hidden'}">Answer locked in ✔ (final)</p>`;
  } else if (r === 4) {
    const dis = !S.open || S.locked;
    body = !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h2 class="serif" style="font-size:1.7rem;color:var(--ink)">${esc(cq.text)}</h2></div>
      <input id="guess" type="text" maxlength="60" autocomplete="off" placeholder="Type your answer (words or numbers)" ${dis ? 'disabled' : ''}>
      <button class="peach big" ${dis ? 'disabled' : ''} data-do="guess">Submit answer</button>
      ${S.myAnswer !== undefined ? `<p class="center muted">You answered ${esc(S.myAnswer)}</p>` : ''}`;
  } else if (r === 5) {
    const dis = !S.open || S.locked;
    body = S.r5me && S.r5me.a ? r5Phone(S.r5me) : S.r5me ? `<div class="card center"><div class="tag">Your partner is</div><div class="reveal" style="font-size:2.4rem">${esc(S.r5me.partner)} 💞</div><p class="muted">Answers coming up…</p></div>` : !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h3>Guess the film</h3><p class="serif" style="font-size:1.5rem">${esc(cq.cast)}</p></div>
      ${cq.opts.map((o, i) => `<button class="opt ${S.myAnswer === i ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="${i}">${esc(o)}</button>`).join('')}`;
  } else if (r === 6) {
    body = `<div class="card center"><div class="reveal" style="font-size:3rem">Vyayam</div></div>`;
  } else {
    body = `<div class="card center"><h2>Finale</h2><p>${S.finalists.includes(my.id) ? 'You made it! Watch the big screen.' : 'Thanks for playing! Cheer loud.'}</p></div>`;
  }
  const rank = [...S.players].sort((x, y) => y.score - x.score).findIndex((p) => p.id === my.id) + 1;
  return `<div class="player" style="padding-bottom:120px"><div class="pbar"><div class="serif" style="font-size:1.1rem;color:var(--peach)">${esc(S.rounds[r])}</div></div>${body}
  <button class="ghost sm" data-do="logout" style="margin-top:auto;align-self:center">Leave</button></div>
  <div class="mebar"><div class="me">${avatar(my, 'md')}<div><b style="font-size:1.15rem">${esc(my.gameName)}</b><div class="muted" style="font-size:.8rem">Rank ${rank} of ${S.players.length}</div></div><div class="score">${my.score}</div></div></div>
  ${my.elim && r !== 0 ? '<div class="out"><div><h1>Eliminated 🎄</h1><p>Sit tight — the host can bring you back.</p></div></div>' : ''}`;
}
const wait = () => '<div class="card center"><h3>Waiting for the next question…</h3></div>';

/* ---------- presenter ---------- */
function leaderboard() {
  const ps = [...S.players].sort((a, b) => b.score - a.score);
  return `<div class="card lb"><h3>Leaderboard</h3><div class="lbl">${ps.map((p, i) => `<div class="p ${p.elim ? 'elim' : ''}" data-pid="${p.id}" data-sc="${p.score}"><span class="rank">${i + 1}</span><span class="av"><span>${esc(String(p.gameName)[0] || '?')}</span>${p.photo ? `<img src="${p.photo}" alt="">` : ''}</span><span class="nm">${esc(p.gameName)}</span><span class="sc">${p.score}</span></div>`).join('') || '<p class="muted">Waiting for players…</p>'}</div></div>`;
}
function resultChips(ids, cls) { return (ids || []).map((id) => `<span class="chip ${cls}">${esc(name(id))}</span>`).join(''); }
function introCard(big) {
  const t = S.introText; if (!t) return '';
  return `<div class="card center intro" ${big ? '' : 'style="padding:1rem"'}><div class="tag">Intro &amp; rules</div><h1>${esc(t.title)}</h1><p class="lead">${esc(t.intro)}</p>${t.rules.length ? `<h3>Rules</h3><ul>${t.rules.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
}
function presenterView() {
  const r = S.round, cq = S.cq, l = S.last || {};
  let m = '';
  if (S.intro && S.introText) m = introCard(true);
  else if (r === 0) {
    m = `<div class="center card" style="padding:3rem"><p class="serif" style="font-size:2rem;letter-spacing:.3em;text-transform:uppercase;color:var(--peach);margin:0">Welcome to</p><h1 style="font-size:clamp(3rem,7vw,5.5rem);margin:.1em 0">Quizmas 2026</h1><p class="serif" style="font-size:2rem;font-style:italic;margin:.2em 0 1rem">One day I will write for Splitsvilla</p><p class="serif" style="font-size:1.8rem">${S.players.length} player${S.players.length === 1 ? '' : 's'} in the lobby</p>
    ${S.teams.length ? `<div class="chips">${S.teams.map((t) => `<span class="chip">${t.map(name).join(' + ')}</span>`).join('')}</div>` : ''}</div>`;
  } else if (r === 1) {
    m = `<div class="tiles">${S.grid.map((c) => `<div class="cat">${esc(c.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map((i) => S.grid.map((c, ci) => `<div class="tile ${S.used[ci + '-' + i] ? 'used' : ''} ${S.q && S.q.c === ci && S.q.i === i ? 'active' : ''}">${(i + 1) * 10}</div>`).join('')).join('')}</div>`;
    if (cq) m += `<div class="qpop-wrap"><div class="card center qpop"><div class="muted">${esc(cq.cat)} · ${cq.val} pts</div><div class="qtext">${esc(cq.text)}</div>
      ${S.revealed && cq.a ? `<div class="tag">Answer</div><div class="reveal">${esc(cq.a)}</div>${l.ok && l.who ? `<div class="chips">${resultChips([l.who], 'ok')}</div>` : ''}` : ''}
      <div class="buzzlist chips">${S.buzz.map((id, i) => `<span class="b">${i + 1}. ${esc(name(id))}</span>`).join('')}</div></div></div>`;
  } else if (r === 2) {
    m = cq ? `<div class="card center"><div class="qtext">${esc(cq.text)}</div>
      ${S.revealed ? `<div class="tag">Answer</div><div class="reveal">${cq.a ? 'TRUE' : 'FALSE'}</div><h3>Got it</h3><div class="chips">${resultChips(l.correct, 'ok')}</div><h3>Missed</h3><div class="chips">${resultChips(l.wrong, 'bad')}${resultChips(l.none, 'none')}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">True or False?</div>';
  } else if (r === 3) {
    m = cq ? `<div class="card center"><div class="faces">${['a', 'b'].map((k) => `<div class="face ${S.revealed && cq.ans === k ? 'win' : ''}">${photo(cq[k])}<div class="nm">${esc(cq[k])}</div></div>`).join('')}</div>
      ${S.revealed ? `<h3>Eliminated</h3><div class="chips">${resultChips(l.out, 'bad') || '<span class="muted">Nobody!</span>'}</div><h3>Correct</h3><div class="chips">${resultChips(l.correct, 'ok')}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">Who is taller?</div>';
  } else if (r === 4) {
    const rows = S.revealed && l.answers ? Object.entries(l.answers).map(([id, v]) => ({ id, v })) : []; // vibe round: every answer shown as typed, no ranking
    m = cq ? `<div class="card center"><div class="qtext">${esc(cq.text)}</div>
      ${S.revealed ? `<div class="chips">${rows.map((x) => `<span class="chip" style="font-size:1.6rem;padding:.4em 1em">${esc(name(x.id))}: <b>${esc(x.v)}</b></span>`).join('')}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">Guesstimates</div>';
  } else if (r === 5) {
    if (S.r5 && S.r5.show) m = r5Screen(S.r5);
    else if (S.r5grid) m = pairGrid();
    else m = cq ? `<div class="card center"><h3>Guess the film from the cast</h3><div class="qtext">${esc(cq.cast)}</div>
      <div class="chips">${cq.opts.map((o, i) => `<span class="chip ${S.revealed && cq.ans === i ? 'ok' : ''}" style="font-size:1.4rem">${esc(o)}</span>`).join('')}</div>${S.revealed ? `<div class="tag">Answer</div><div class="reveal">${esc(cq.opts[cq.ans])}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">Bollywood Pairs</div>';
  } else if (r === 6) {
    m = `<div class="center" style="min-height:60vh;gap:.4rem"><div class="reveal" style="font-size:clamp(3rem,9vw,7rem)">Vyayam</div>${S.finalists.length ? `<div class="faces finalfaces" style="margin-top:1rem">${S.finalists.map((id) => `<div class="face">${playerFace(id)}<div class="nm">${esc(name(id))}</div></div>`).join('')}</div>` : ''}</div>`;
  } else {
    const fs = S.finalists.length ? S.finalists : [];
    m = `<div class="card center"><h1>The Finale</h1><div class="faces finalfaces">${fs.map((id) => `<div class="face">${playerFace(id)}<div class="nm">${esc(name(id))}</div></div>`).join('') || '<p>Finalists being decided…</p>'}</div></div>`;
  }
  return `<div class="pres"><div class="main"><div class="phead"><h1>Quizmas 2026</h1><div class="serif" style="font-size:1.6rem;color:var(--peach)">${r === 6 ? '' : esc(S.rounds[r])}</div></div>${m}</div><div class="side">${r >= 2 && r <= 5 && !S.intro ? '<div class="card center timerbox"><div class="timer" data-timer></div></div>' : ''}${leaderboard()}</div></div>${guidePopup()}`;
}
function r5Phone(me) {
  const sg = (x) => (x > 0 ? '+' + x : String(x));
  return `<div class="card center"><div class="tag">Your team</div><div class="reveal" style="font-size:1.4rem">You + ${esc(me.partner)}</div></div>
    ${me.rows.map((x, k) => `<div class="card r5row" style="animation-delay:${k * .9}s"><div class="muted" style="font-size:.85rem">${esc(x.cast)}</div>
      <div>You: <b class="${x.mineOk ? 'TT' : 'FF'}">${esc(x.mine === null ? '—' : x.mine)} ${x.mineOk ? '✔' : '✘'}</b></div>
      <div>${esc(me.partner)}: <b class="${x.theirsOk ? 'TT' : 'FF'}">${esc(x.theirs === null ? '—' : x.theirs)} ${x.theirsOk ? '✔' : '✘'}</b></div>
      <div class="muted">Answer: ${esc(x.correct)}</div><div class="${x.pt > 0 ? 'TT' : x.pt < 0 ? 'FF' : 'TF'}" style="text-align:right;font-size:1.3rem"><b>${sg(x.pt)}</b></div></div>`).join('')}
    <div class="card center r5tot" style="animation-delay:${me.rows.length * .9 + .3}s"><div class="tag">Team total (each)</div><div class="reveal" style="font-size:3rem">${sg(me.total)}</div></div>`;
}
function r5Screen(r5) {
  const sh = r5.show, strip = `<div class="row" style="justify-content:center;margin-top:1.2rem">${r5.teams.map((t) => `<span class="chip ${t.i === sh.i ? 'ok' : ''}" style="${t.a || t.i === sh.i ? '' : 'opacity:.5'}">${t.names ? t.names.map(esc).join(' + ') : '??? + ???'}${t.a ? ' ✓' : ''}</span>`).join('')}</div>`;
  if (!sh.a) return `<div class="card center r5pop"><div class="tag">Bollywood Pairs · Team ${sh.i + 1} of ${r5.teams.length}</div><div class="faces" style="margin:1.2rem 0;align-items:center">${sh.names.map((n, k) => `<div class="face" style="width:min(26vw,300px)"><div class="ph">${esc(n[0] || '?')}</div><div class="nm">${esc(n)}</div></div>${k === 0 ? '<div style="font-size:3rem">💞</div>' : ''}`).join('')}</div><h2>are partners!</h2>${strip}</div>`;
  const sg = (x) => (x > 0 ? '+' + x : String(x));
  return `<div class="card r5ans"><div class="phead"><h2 style="margin:0">${sh.names.map(esc).join(' + ')}</h2><div class="muted">Bollywood Pairs</div></div>
    <table class="grid5 r5t"><tr><th style="text-align:left">Question</th><th>${esc(sh.names[0])}</th><th>${esc(sh.names[1])}</th><th>Answer</th><th>Pts</th></tr>
    ${sh.rows.map((x, k) => `<tr style="animation-delay:${k * 1.1}s"><td style="text-align:left" class="serif"><b>${esc(x.cast)}</b></td>${[0, 1].map((n) => `<td class="${x.ok[n] ? 'TT' : 'FF'}"><b>${esc(x.ans[n] === null ? '—' : x.ans[n])} ${x.ok[n] ? '✔' : '✘'}</b></td>`).join('')}<td>${esc(x.correct)}</td><td class="${x.pt > 0 ? 'TT' : x.pt < 0 ? 'FF' : 'TF'}"><b>${sg(x.pt)}</b></td></tr>`).join('')}</table>
    <div class="center r5tot" style="animation-delay:${sh.rows.length * 1.1 + .3}s"><div class="tag">Team total (each)</div><div class="reveal" style="font-size:4rem">${sg(sh.total)}</div></div>${strip}</div>`;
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
  const open = !!S.guideOpen;
  return `<div class="card guide"><div class="row" style="justify-content:space-between"><h3 style="margin:0">💍 Newlywed Guide</h3><button class="sm ${open ? 'peach' : 'ghost'}" ${D('guidetoggle')}>${open ? 'Close on screen' : 'Show on screen'}</button></div>${guideParas(S.guide)}</div>`;
}
let guideClosedSeq = -1;
function guidePopup() {
  if (!S.guideOpen || S.guideSeq === guideClosedSeq || S.round < 1) return '';
  return `<div class="gpop-wrap"><div class="gpop"><div class="gpop-head"><span>Newlywed Guide · ${esc(S.rounds[S.round])}</span><button class="ghost sm" data-do="guideclose">Close</button></div><div class="gpop-body">${guideParas(S.guide)}</div></div></div>`;
}
function hostView() {
  const tabs = ['game', 'players', 'extras'];
  return `<div class="host"><div class="tabs">${tabs.map((t) => `<button class="${hostTab === t ? 'on' : ''}" ${D('tab', { t })}>${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
  ${hostTab === 'game' ? `<div class="hcols"><div class="hmain">${hostGame()}${guideCard()}</div>${hostScores()}</div>` : hostTab === 'players' ? hostPlayers() : hostExtras()}</div>`;
}
function hostScores() {
  const ps = [...S.players].sort((a, b) => b.score - a.score);
  return `<div class="card hscores"><div class="bar"><h3 style="margin:0">Scores</h3><span class="muted">${S.round === 1 ? 'partner gets the same' : 'tap +10 / −10'}</span></div>${ps.map((p, i) => `<div class="pp ${p.elim ? 'elim' : ''}"><span class="rk">${i + 1}</span><span class="n"><b>${esc(p.gameName)}</b><small>${esc(p.realName)}</small></span><span class="pts">${p.score}</span>
    <button class="pm ghost" ${D('sc', { pid: p.id, d: -10 })}>−10</button><button class="pm pine" ${D('sc', { pid: p.id, d: 10 })}>+10</button><button class="sm ghost" ${D('scp', { pid: p.id })}>±…</button></div>`).join('') || '<p class="muted">Nobody yet</p>'}
    <div class="row" style="margin-top:.7rem"><button class="sm ghost" ${D('undo')}>↶ Undo last</button><button class="sm ghost" ${D('tab', { t: 'players' })}>Manage players &amp; teams ›</button></div></div>`;
}
function timerBar() {
  return `<div class="card row"><div class="timer" data-timer></div>
   <button class="sm pine" ${D('tm', { op: 'start' })}>Start</button><button class="sm" ${D('tm', { op: 'pause' })}>Pause</button>
   <button class="sm ghost" ${D('tm', { op: 'add', ms: -10000 })}>−10s</button><button class="sm ghost" ${D('tm', { op: 'add', ms: 10000 })}>+10s</button><button class="sm ghost" ${D('tm', { op: 'reset' })}>Reset</button></div>`;
}
function hostGame() {
  const r = S.round, cq = S.cq, l = S.last || {};
  let b = '';
  const introBar = r >= 1 ? (S.intro ? `<div class="card row" style="border-color:var(--gold)"><span class="grow">📜 <b>Intro &amp; rules are on screen.</b> Start when everyone has read them.</span><button class="peach" ${D('intro', { v: false })}>▶ Start round</button></div>` : `<div class="row"><button class="sm ghost" ${D('intro', { v: true })}>📜 Show intro &amp; rules</button></div>`) : '';
  const roundBtns = `<div class="rounds">${S.rounds.map((n, i) => `<button class="${r === i ? 'on' : ''}" ${D('round', { n: i })}>${i}. ${n}</button>`).join('')}</div>`;
  const qlist = (key, label) => { const n = S.cfg.total[r]; return `<div class="row">${Array.from({ length: n }, (_, i) => `<button class="sm ${S.qi === i ? 'peach' : 'ghost'}" ${D('openQ', { qi: i })}>${label} ${i + 1}</button>`).join('')}</div>`; };
  const ansList = () => Object.entries(S.answers || {}).map(([id, v]) => `<span class="chip">${esc(name(id))}: ${esc(r === 3 && cq ? cq[v] : v)}</span>`).join('');
  if (r === 0) b = `<div class="card"><p>Lobby open. ${S.players.length} player(s) joined. Assign teams via <b>Manage players &amp; teams</b>, then pick a round above.</p></div>`;
  else if (r === 1) {
    b = `<div class="hgrid">${S.bank.grid.map((c) => `<div class="cat">${esc(c.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map((i) => S.bank.grid.map((c, ci) => `<button class="t sm ${S.used[ci + '-' + i] ? 'used ghost' : ''} ${S.q && S.q.c === ci && S.q.i === i ? 'peach' : ''}" ${D('tile', { c: ci, i })}>${(i + 1) * 10}</button>`).join('')).join('')}</div>`;
    if (cq) b += `<div class="hpop-wrap"><div class="hpop"><div class="muted">${esc(cq.cat)} · ${cq.val}</div><h3 class="serif" style="font-size:1.6rem;color:var(--ink)">${esc(cq.text)}</h3><div class="ans">Answer: ${esc(cq.a)}</div>
      <p>Buzz order: ${S.buzz.map((id, i) => `<span class="chip ${i === 0 ? 'ok' : ''}">${i + 1}. ${esc(name(id))}</span>`).join('') || '<span class="muted">nobody yet</span>'}</p>
      <div class="row"><button class="pine" ${S.buzz.length ? '' : 'disabled'} ${D('judge', { ok: true })}>✔ Correct</button><button class="danger" ${D('judge', { ok: false })}>✘ Wrong / next buzzer</button><button class="ghost" ${D('clearBuzz')}>Clear buzzes</button><button class="ghost" ${D('reveal')}>Reveal answer</button><button class="peach" ${D('closeQ')}>▦ Back to grid</button></div></div></div>`;
  } else if (r >= 2 && r <= 5) {
    const label = { 2: 'Q', 3: 'Q', 4: 'Q', 5: 'Q' }[r];
    b = timerBar() + `<div class="card">${qlist(r, label)}</div>`;
    if (cq) {
      const head = r === 2 ? `<h3 class="serif" style="font-size:1.6rem;color:var(--ink)">${esc(cq.text)}</h3><div class="ans">Answer: ${cq.a ? 'TRUE' : 'FALSE'}</div>`
        : r === 3 ? `<h3>${esc(cq.a)} vs ${esc(cq.b)}</h3><div class="ans">Taller: ${esc(cq[cq.ans])}</div>`
        : r === 4 ? `<h3 class="serif" style="font-size:1.6rem;color:var(--ink)">${esc(cq.text)}</h3><div class="ans">Answer: ${esc(cq.ans)}</div>`
        : `<h3 class="serif" style="font-size:1.4rem;color:var(--ink)">${esc(cq.cast)}</h3><div class="ans">Answer: ${esc(cq.opts[cq.ans])}</div>`;
      b += `<div class="card">${head}<p class="muted">${S.answeredCount} answered</p><div class="chips">${ansList()}</div>
        <div class="row" style="margin-top:.8rem"><button class="pine" ${S.revealed ? 'disabled' : ''} ${D('reveal')}>Reveal / Review</button>
        <button class="ghost" ${D('openQ', { qi: Math.min(S.qi + 1, S.cfg.total[r] - 1) })}>Next question ▶</button></div></div>`;
    }
    if (r === 5) {
      const t5 = (S.r5 && S.r5.teams) || [];
      b += `<div class="card"><h3>Reveal team by team</h3><p class="muted" style="margin-top:0">Step 1 shows who the partners are, step 2 shows their answers and adds their points (both right +10, one right 0, both wrong −10 per question).</p>
      ${t5.map((t) => `<div class="hp" style="${S.r5.cur === t.i ? 'background:#e0b25a14;border-radius:12px' : ''}"><span class="n"><b>${t.names.map(esc).join(' + ')}</b>${S.r5.cur === t.i ? ' <span class="muted">· on screen</span>' : ''}${t.a ? ` <span class="muted">· ${t.total > 0 ? '+' : ''}${t.total} each</span>` : ''}</span>
        <button class="sm ${t.p ? 'ghost' : 'pine'}" ${D('r5p', { i: t.i })}>${t.p ? '✓ Partners revealed' : '1 · Reveal partners ✨'}</button>
        <button class="sm ${t.a ? 'ghost' : 'peach'}" ${t.p ? '' : 'disabled'} ${D('r5a', { i: t.i })}>${t.a ? '✓ Answers revealed' : '2 · Reveal answers &amp; score 🥁'}</button></div>`).join('') || '<p class="muted">No pairs yet. Set them in Manage players &amp; teams.</p>'}
      ${S.r5 && S.r5.cur !== null && S.r5.cur !== undefined ? `<div class="row" style="margin-top:.7rem"><button class="ghost" ${D('r5b')}>▶ Back to the questions</button></div>` : ''}</div>`;
    }
    if (r === 3) b += `<div class="card row"><label><input type="checkbox" ${S.elimWrong ? 'checked' : ''} ${D('cfgc', { k: 'elimWrong' })} style="width:auto"> Wrong answer eliminates</label></div>`;
  } else if (r === 6) {
    b = `<div class="card"><h3>Pick the finalists</h3><p class="muted">Add players to the Finale by hand. Add points with the scores panel.</p>${S.players.map((p) => { const on = S.finalists.includes(p.id); return `<div class="hp"><span class="n"><b>${esc(p.gameName)}</b> <span class="muted">${p.score} pts</span></span><button class="sm ${on ? 'pine' : 'ghost'}" ${D('fnl', { pid: p.id, v: !on })}>${on ? '✓ In the Finale' : '+ Add to Finale'}</button></div>`; }).join('') || '<p class="muted">Nobody yet</p>'}</div>`;
  } else {
    b = `<div class="card"><h3>Finalists</h3><div class="chips">${S.finalists.map((id) => `<span class="chip">${esc(name(id))}</span>`).join('') || '<p class="muted">Pick finalists in the Play round first.</p>'}</div></div>`;
  }
  return roundBtns + introBar + (S.intro ? '' : b);
}
function hostPlayers() {
  // Tap-to-pair: tap two un-paired players and they become partners. Paired players leave the picker, so nobody can be picked twice.
  const mk = (kind, title, list, hint) => {
    const used = new Set(list.flat()), sel = pairSel[kind].filter((id) => !used.has(id) && S.players.some((p) => p.id === id));
    pairSel[kind] = sel;
    const free = S.players.filter((p) => !used.has(p.id));
    return `<div class="card"><h3>${title}</h3><p class="muted" style="margin-top:0">${hint}</p>
    ${list.map((t, i) => `<div class="row" style="margin-bottom:.4rem"><span class="chip ok" style="font-size:1.05rem">${t.map(name).map(esc).join(' &nbsp;+&nbsp; ')}</span><button class="sm ghost" ${D('unteam', { kind, i })}>✕ Split</button></div>`).join('') || '<p class="muted">No partners yet</p>'}
    <h3 style="font-size:1rem;margin-top:.8rem">Not paired yet (${free.length}) — tap two</h3>
    <div class="row">${free.map((p) => `<button class="${sel.includes(p.id) ? 'peach' : 'ghost'}" style="font-size:1.05rem;padding:.7em 1.1em" ${D('pickp', { kind, pid: p.id })}>${sel.includes(p.id) ? '✓ ' : ''}${esc(p.gameName)}</button>`).join('') || '<span class="muted">Everyone is paired 🎉</span>'}</div>
    ${free.length >= 2 ? `<div class="row" style="margin-top:.7rem"><button class="sm ghost" ${D('autopair', { kind })}>🎲 Pair the rest randomly</button></div>` : ''}</div>`;
  };
  return `<div class="card"><h3>Players (${S.players.length})</h3>${S.players.map((p) => `<div class="hp ${p.elim ? 'elim' : ''}"><span class="dot ${p.online ? 'on' : ''}"></span><span class="n"><b>${esc(p.gameName)}</b> <span class="muted">${esc(p.realName)}</span></span>
    <b style="min-width:3ch;text-align:right">${p.score}</b>
    <button class="sm ${p.elim ? 'pine' : 'danger'}" ${D('el', { pid: p.id, v: !p.elim })}>${p.elim ? 'Revive' : 'Eliminate'}</button></div>`).join('') || '<p class="muted">Nobody yet</p>'}</div>`
    + mk('teams', 'Partners (shown to players)', S.teams, 'Tap one player, then their partner. They pair up straight away.') + mk('pairs', 'Bollywood Pairs (secret until reveal)', S.pairs, 'Only for the Bollywood Pairs round. Same tap-two method.');
}
function hostExtras() {
  return `<div class="card"><h3>Controls</h3><div class="row">
    <button class="${S.locked ? 'pine' : ''}" ${D('lock', { v: !S.locked })}>${S.locked ? '🔓 Unlock buzzers/answers' : '🔒 Lock buzzers/answers'}</button>
    <button class="ghost" ${D('openq', { v: !S.open })}>${S.open ? 'Close question' : 'Reopen question'}</button>
    <button class="ghost" ${D('undo')}>↶ Undo last action</button></div>
    <div class="row" style="margin-top:.8rem"><label><input type="checkbox" ${S.penalty ? 'checked' : ''} ${D('cfgc', { k: 'penalty' })} style="width:auto"> Round 1: wrong answer costs half the tile value</label></div></div>
  <div class="card"><h3>Kick a player</h3>${S.players.map((p) => `<button class="sm ghost" ${D('kick', { pid: p.id })}>${esc(p.gameName)} ✕</button>`).join(' ') || '<span class="muted">none</span>'}</div>
  <div class="card"><h3>Danger zone</h3><div class="row"><button class="ghost" ${D('reset')}>Reset scores &amp; round (keep players)</button><button class="danger" ${D('wipe')}>Wipe everything</button><button class="ghost" ${D('logout')}>Leave host</button></div></div>`;
}

/* ---------- events ---------- */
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
  const dbg = el.dataset;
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
    case 'round': send({ t: 'round', n: P('n') }); break;
    case 'tile': send({ t: 'tile', c: P('c'), i: P('i') }); break;
    case 'openQ': send({ t: 'openQ', qi: P('qi') }); break;
    case 'judge': send({ t: 'judge', ok: P('ok') }); break;
    case 'reveal': send({ t: 'reveal' }); break;
    case 'award': send({ t: 'award', pid: el.dataset.pid }); break;
    case 'tm': send({ t: 'timer', op: el.dataset.op, ms: el.dataset.ms ? Number(el.dataset.ms) : undefined }); break;
    case 'guidetoggle': send({ t: 'guide', v: !S.guideOpen }); break;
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
    case 'autopair': { const k = el.dataset.kind, used = new Set((k === 'pairs' ? S.pairs : S.teams).flat()); const ids = S.players.map((p) => p.id).filter((id) => !used.has(id)).sort(() => Math.random() - .5);
      for (let n = 0; n + 1 < ids.length; n += 2) send({ t: 'team', kind: k, ids: [ids[n], ids[n + 1]] }); pairSel[k] = []; break; }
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
