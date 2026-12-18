'use strict';
const $ = (s) => document.querySelector(s);
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let ws, S = null, prev = null, off = 0, startMode = null, pairSel = { teams: ['', '', ''], pairs: ['', ''] };
let me = null; try { me = JSON.parse(localStorage.getItem('q26') || 'null'); } catch {}
const saveMe = () => localStorage.setItem('q26', JSON.stringify(me));
const logout = () => { localStorage.removeItem('q26'); me = null; S = null; try { ws.onclose = null; ws.close(); } catch {} render(); };
const send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const name = (id) => { const p = S.players.find((p) => p.id === id); return p ? p.gameName : '?'; };
const now = () => Date.now() + off;
const slug = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '');
const photo = (n, cls = '') => `<div class="ph ${cls}"><img src="img/${slug(n)}.jpg" alt="" onerror="this.remove()"><span style="position:absolute"></span>${esc(String(n)[0] || '?')}</div>`;

/* ---------- connection ---------- */
function connect() {
  if (!me) return;
  try { ws && (ws.onclose = null, ws.close()); } catch {}
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => send({ t: 'hello', ...me });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') { prev = S; S = m; off = m.now - Date.now(); onState(); render(); }
    else if (m.t === 'joined') { me.pid = m.pid; saveMe(); }
    else if (m.t === 'badpin') { alert('Wrong PIN'); logout(); }
    else if (m.t === 'nojoin') { logout(); }
  };
  ws.onclose = () => setTimeout(connect, 1500);
}

/* ---------- sound + confetti (subtle) ---------- */
let AC; const ac = () => (AC = AC || new (window.AudioContext || window.webkitAudioContext)());
function tone(f, d = .25, type = 'sine', vol = .15, at = 0) {
  try { const c = ac(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.connect(g); g.connect(c.destination);
    const t = c.currentTime + at; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.start(t); o.stop(t + d); } catch {}
}
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const buzzSound = (id) => { const f = 520 + (hash(id) % 6) * 40; tone(f, 1.3, 'sine', .14); tone(f * 2.76, .8, 'sine', .06); tone(f * 5.4, .4, 'sine', .03); };
const jingle = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, 'triangle', .1, i * .1));
const sad = () => [392, 330, 262].forEach((f, i) => tone(f, .3, 'sine', .1, i * .14));
const cv = $('#confetti'); const cx = cv.getContext('2d'); let parts = [];
function confetti(n = 50) {
  cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#e0b25a', '#b33a35', '#f2c9a0', '#2e6b55', '#fff'];
  for (let i = 0; i < n; i++) parts.push({ x: Math.random() * cv.width, y: -10, vx: (Math.random() - .5) * 2, vy: 1 + Math.random() * 2.5, r: 3 + Math.random() * 4, c: cols[i % 5], a: 1 });
  if (parts.length === n) requestAnimationFrame(stepConf);
}
function stepConf() {
  cx.clearRect(0, 0, cv.width, cv.height);
  parts.forEach((p) => { p.x += p.vx; p.y += p.vy; p.a -= .004; cx.globalAlpha = Math.max(p.a, 0); cx.fillStyle = p.c; cx.fillRect(p.x, p.y, p.r, p.r * 1.6); });
  parts = parts.filter((p) => p.a > 0 && p.y < cv.height);
  if (parts.length) requestAnimationFrame(stepConf); else cx.clearRect(0, 0, cv.width, cv.height);
}
function onState() {
  if (!prev) return;
  const role = S.role;
  if (role === 'presenter' && S.buzz.length > prev.buzz.length) buzzSound(S.buzz[S.buzz.length - 1]);
  if ((role === 'presenter' || role === 'player') && S.revealed && !prev.revealed) {
    const l = S.last || {};
    if (role === 'player') { const mine = S.pid; if (l.correct && l.correct.includes(mine)) { jingle(); } else if (l.wrong && l.wrong.includes(mine)) sad(); }
    else { jingle(); confetti(45); }
  }
  if (role === 'presenter' && S.last && S.last.ok && !(prev.last && prev.last.ok && prev.last.who === S.last.who && prev.q && S.q && prev.q.c === S.q.c && prev.q.i === S.q.i)) { jingle(); confetti(60); }
  if (role === 'presenter' && S.last && S.last.winner && S.last.winner !== (prev.last && prev.last.winner)) { jingle(); confetti(60); }
  if (role === 'presenter' && S.r5grid && !prev.r5grid) { jingle(); confetti(80); }
}

/* ---------- timer ticking ---------- */
const left = (t) => t.running ? Math.max(0, t.endsAt - now()) : t.remaining;
const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
setInterval(() => {
  if (!S) return;
  document.querySelectorAll('[data-timer]').forEach((el) => { const ms = left(S.timer); el.textContent = fmt(ms); el.classList.toggle('low', S.timer.running && ms < 6000); });
  document.querySelectorAll('[data-fin]').forEach((el) => { const f = S.fin[el.dataset.fin]; if (f) el.textContent = fmt(f.endsAt ? Math.max(0, f.endsAt - now()) : f.ms); });
}, 200);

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
  const sb = app.querySelector('.h-sbody'), sbTop = sb ? sb.scrollTop : 0;
  app.innerHTML = html;
  const nb = app.querySelector('.h-sbody'); if (nb) nb.scrollTop = sbTop;
  if (S && S.role === 'presenter') {
    if (window.VILLAGE) { const slot = app.querySelector('.pz-scene'); if (slot) slot.appendChild(window.VILLAGE.canvas); }
    else if (!window.villageLoading) { window.villageLoading = true; const sc = document.createElement('script'); sc.src = 'village.js'; sc.onload = () => render(); document.head.appendChild(sc); }
  }
  document.body.classList.toggle('hostmode', !!(me && S && S.role === 'host'));
  if (keep.guess !== undefined && $('#guess')) $('#guess').value = keep.guess;
  document.querySelectorAll('[data-sel]').forEach((el) => { const [k, i] = el.dataset.sel.split('.'); el.value = pairSel[k][i] || ''; });
}

function startView() {
  if (me && !S) return `<div class="start center"><h2>Connecting…</h2></div>`;
  const form = startMode === 'player' ? `
    <div class="form">
      <input id="rn" placeholder="Your real name" autocomplete="off">
      <input id="gn" placeholder="Game name (shown everywhere)" maxlength="20" autocomplete="off">
      <button class="peach big" data-do="join">Join the game</button>
      <button class="ghost sm" data-do="back">Back</button>
    </div>` : startMode ? `
    <div class="form">
      <input id="pin" type="password" inputmode="numeric" placeholder="PIN" autocomplete="off">
      <button class="peach big" data-do="enter" data-role="${startMode}">Enter ${startMode}</button>
      <button class="ghost sm" data-do="back">Back</button>
    </div>` : `
    <div class="form"><button class="big pine" data-do="mode" data-mode="player">Join as Player</button></div>`;
  return `<div class="corner"><button class="ghost sm" data-do="mode" data-mode="presenter">Presenter</button><button class="ghost sm" data-do="mode" data-mode="host">Host</button></div>
  <div class="start center"><div class="sub">The great</div><h1>Quizmas<br>2026</h1><div class="houses">🎄🏠🎁</div>${form}</div>`;
}

/* ---------- player ---------- */
const BELL = `<svg viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bg" x1="0" x2="1"><stop offset="0" stop-color="#b9822a"/><stop offset=".35" stop-color="#f6d98a"/><stop offset=".7" stop-color="#e0b25a"/><stop offset="1" stop-color="#9a6a1f"/></linearGradient><radialGradient id="cl" cx=".35" cy=".3"><stop offset="0" stop-color="#f6d98a"/><stop offset="1" stop-color="#9a6a1f"/></radialGradient></defs>
<path d="M100 38C72 38 64 68 62 98c-2 36-16 52-32 70h140c-16-18-30-34-32-70-2-30-10-60-38-60z" fill="url(#bg)"/>
<path d="M78 70c-6 14-8 30-9 44" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round" fill="none"/>
<rect x="24" y="164" width="152" height="16" rx="8" fill="#9a6a1f"/><rect x="24" y="164" width="152" height="6" rx="3" fill="#f6d98a" opacity=".5"/>
<circle cx="100" cy="196" r="15" fill="url(#cl)"/>
<circle cx="100" cy="36" r="9" fill="#9a6a1f"/>
<path d="M100 34C84 10 56 18 62 34c4 10 26 6 38 0zM100 34C116 10 144 18 138 34c-4 10-26 6-38 0z" fill="#b33a35"/><circle cx="100" cy="34" r="8" fill="#8e2a2a"/>
<path d="M92 40c-16 4-30 14-32 24 12 2 26-6 32-24zM108 40c16 4 30 14 32 24-12 2-26-6-32-24z" fill="#2e6b55"/>
<circle cx="94" cy="46" r="5" fill="#d9453f"/><circle cx="106" cy="46" r="5" fill="#d9453f"/><circle cx="100" cy="52" r="5" fill="#d9453f"/></svg>`;
function playerView() {
  const my = S.players.find((p) => p.id === S.pid);
  if (!my) return `<div class="start center"><h2>Reconnecting…</h2></div>`;
  const r = S.round, cq = S.cq;
  let body = '';
  if (r === 0 || r === 1 && !S.q) {
    const others = S.players.filter((p) => p.id !== my.id);
    const team = S.teams.find((t) => t.includes(my.id));
    body = `<div class="card center"><h3>${r === 0 ? 'Waiting for the host…' : 'Get ready'}</h3>
      ${team ? `<p>Your team: <b>${team.map(name).join(' + ')}</b></p>` : '<p class="muted">Pick who you want to team up with. The host makes the final call.</p>'}
      <select id="pick" data-do="pick"><option value="">— pick a partner —</option>${others.map((p) => `<option value="${p.id}" ${S.myPick === p.id ? 'selected' : ''}>${esc(p.gameName)}</option>`).join('')}</select></div>`;
  } else if (r === 1) {
    const first = S.buzz[0], mineIn = S.buzz.includes(my.id);
    body = `<div class="card center"><div class="muted">${esc(cq ? cq.cat : '')} · ${cq ? cq.val : ''}</div>
      <div class="timer" data-timer></div>
      <button class="bell ${S.open && !S.locked && !mineIn && !my.elim ? '' : 'off'} ${mineIn ? 'ring' : ''}" data-do="buzz" aria-label="Ring the bell">${BELL}<span class="lbl">${mineIn ? (first === my.id ? 'YOU’RE UP!' : 'RUNG') : 'RING!'}</span></button>
      ${first ? `<div class="serif" style="font-size:1.6rem">${esc(name(first))} buzzed first</div>` : ''}</div>`;
  } else if (r === 2) {
    const dis = !S.open || S.locked;
    body = !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h2 class="serif" style="font-size:1.8rem;color:var(--ink)">${esc(cq.text)}</h2></div>
      <div class="row"><button class="big pine grow ${S.myAnswer === true ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="true">TRUE</button><button class="big no grow" ${dis ? 'disabled' : ''} data-do="ans" data-v="false">FALSE</button></div>
      ${S.myAnswer !== undefined ? '<p class="center muted">Answer locked in ✔</p>' : ''}`;
  } else if (r === 3) {
    const dis = !S.open || S.locked;
    body = !cq ? wait() : `<div class="card center"><h3>Who is taller?</h3><div class="timer" data-timer></div></div>
      ${['a', 'b'].map((k) => `<button class="opt ${S.myAnswer === k ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="${k}">${esc(cq[k])}</button>`).join('')}`;
  } else if (r === 4) {
    const dis = !S.open || S.locked;
    body = !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h2 class="serif" style="font-size:1.7rem;color:var(--ink)">${esc(cq.text)}</h2></div>
      <input id="guess" type="number" inputmode="decimal" placeholder="Your best guess" ${dis ? 'disabled' : ''}>
      <button class="peach big" ${dis ? 'disabled' : ''} data-do="guess">Submit guess</button>
      ${S.myAnswer !== undefined ? `<p class="center muted">You answered ${esc(S.myAnswer)}</p>` : ''}`;
  } else if (r === 5) {
    const dis = !S.open || S.locked;
    body = !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h3>Guess the film</h3><p class="serif" style="font-size:1.5rem">${esc(cq.cast)}</p></div>
      ${cq.opts.map((o, i) => `<button class="opt ${S.myAnswer === i ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="${i}">${esc(o)}</button>`).join('')}`;
  } else if (r === 6) {
    body = `<div class="card center"><h2>Play round!</h2><p>Eyes up — Head, Shoulders, Knees &amp; Toes.</p></div>`;
  } else {
    body = `<div class="card center"><h2>Finale</h2><p>${S.finalists.includes(my.id) ? 'You made it! Watch the big screen.' : 'Thanks for playing! Cheer loud.'}</p></div>`;
  }
  return `<div class="player"><div class="phead2"><div class="ptitle">Quizmas 2026</div><div class="pround">${esc(S.rounds[r])}</div></div>
  <div class="pbar"><div><b>${esc(my.gameName)}</b><div class="muted" style="font-size:.8rem">${S.players.length} playing</div></div><div class="score">${my.score}</div></div>${body}
  <button class="ghost sm" data-do="logout" style="margin-top:auto;align-self:center">Leave</button></div>
  ${my.elim && r !== 0 ? '<div class="out"><div><h1>Eliminated 🎄</h1><p>Sit tight — the host can bring you back.</p></div></div>' : ''}`;
}
const wait = () => '<div class="card center"><h3>Waiting for the next question…</h3></div>';

/* ---------- presenter (big screen: one idea per screen, fits the viewport) ---------- */
function leaderboard() {
  const ps = [...S.players].sort((a, b) => b.score - a.score);
  const max = Math.max(1, ...ps.map((p) => p.score));
  return `<aside class="pz-lb"><h3>Leaderboard</h3><div class="pz-rows">${ps.map((p, i) => `<div class="pz-row ${p.elim ? 'elim' : ''} ${i === 0 && p.score > 0 ? 'lead' : ''}"><i class="bar" style="width:${Math.max(0, Math.round(p.score / max * 100))}%"></i><span class="rk">${i + 1}</span><span class="nm">${esc(p.gameName)}</span><span class="sc">${p.score}</span></div>`).join('') || '<p class="muted">Waiting for players…</p>'}</div></aside>`;
}
function resultChips(ids, cls) { return (ids || []).map((id) => `<span class="chip ${cls}">${esc(name(id))}</span>`).join(''); }
function presenterView() {
  const r = S.round, cq = S.cq, l = S.last || {};
  const live = S.players.filter((p) => !p.elim).length;
  const T = '<div class="pz-timer" data-timer></div>';
  const progress = () => `<div class="pz-dots">${Array.from({ length: live }, (_, i) => `<i class="${i < S.answeredCount ? 'on' : ''}"></i>`).join('')}</div><div class="pz-sub">${S.answeredCount} of ${live} answered</div>`;
  const results = () => `<div class="pz-res"><div><h4>Got it</h4><div class="chips">${resultChips(l.correct, 'ok') || '<span class="muted">nobody</span>'}</div></div></div><div class="pz-miss">${(l.wrong || []).length + (l.none || []).length} missed</div>`;
  let m = '';
  if (r === 0) {
    m = `<div class="pz-center"><div class="pz-hero">Quizmas<br>2026</div><div class="pz-sub">${S.players.length} player${S.players.length === 1 ? '' : 's'} in the lobby</div>
      <div class="pz-chips">${S.players.map((p) => `<span class="pz-chip">${esc(p.gameName)}</span>`).join('')}</div>
      ${S.teams.length ? `<h4 class="pz-h">Teams</h4><div class="pz-chips">${S.teams.map((t) => `<span class="pz-chip alt">${t.map(name).map(esc).join(' + ')}</span>`).join('')}</div>` : ''}</div>`;
  } else if (r === 1) {
    if (S.q && S.open && cq) {
      m = `<div class="pz-center"><div class="pz-pill">${esc(cq.cat)} · ${cq.val} pts</div>${T}<div class="pz-q">${esc(cq.text)}</div>
        ${S.buzz.length ? `<div class="pz-buzz">${S.buzz.map((id, i) => `<span class="${i === 0 ? 'first' : ''}">${i + 1}. ${esc(name(id))}</span>`).join('')}</div>` : '<div class="pz-sub pulse">Ring the bell!</div>'}</div>`;
    } else {
      const won = S.revealed && l.ok && cq ? `<div class="pz-banner">✔ ${esc(name(l.who))}${(S.teams.find((t) => t.includes(l.who)) || []).length > 1 ? '’s team' : ''} <b>+${l.val}</b><span>${esc(cq.a)}</span></div>` : '';
      m = `${won}<div class="pz-board">${S.grid.map((c) => `<div class="cat">${esc(c.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map((i) => S.grid.map((c, ci) => `<div class="tile ${S.used[ci + '-' + i] ? 'used' : ''}">${(i + 1) * 10}</div>`).join('')).join('')}</div>`;
    }
  } else if (r === 2) {
    const tf = (v, label) => `<div class="pz-tf ${S.revealed ? (cq.a === v ? 'win' : 'lose') : ''}"><span class="mk">${S.revealed && cq.a === v ? '✓' : ''}</span>${label}</div>`;
    m = !cq ? '<div class="pz-center"><div class="pz-hero sm">True<br>or False?</div></div>'
      : `<div class="pz-center">${S.revealed ? '' : T}<div class="pz-q">${esc(cq.text)}</div><div class="pz-tfrow">${tf(true, 'True')}${tf(false, 'False')}</div>${S.revealed ? results() : progress()}</div>`;
  } else if (r === 3) {
    m = !cq ? '<div class="pz-center"><div class="pz-hero sm">Who is<br>taller?</div></div>'
      : `<div class="pz-center">${T}<div class="pz-faces">${['a', 'b'].map((k) => `<div class="pz-face ${S.revealed ? (cq.ans === k ? 'win' : 'lose') : ''}">${photo(cq[k])}<div class="nm">${esc(cq[k])}</div></div>`).join('<div class="pz-vs">vs</div>')}</div>
      ${S.revealed ? `<div class="pz-res"><div><h4>Eliminated</h4><div class="chips">${resultChips(l.out, 'bad') || '<span class="muted">nobody!</span>'}</div></div></div><div class="pz-miss">${(l.correct || []).length} got it right</div>` : progress()}</div>`;
  } else if (r === 4) {
    const rows = S.revealed && l.answers ? Object.entries(l.answers).map(([id, v]) => ({ id, v, d: Math.abs(v - cq.ans) })).sort((a, b) => a.d - b.d) : [];
    m = !cq ? '<div class="pz-center"><div class="pz-hero sm">Guesstimates</div></div>'
      : `<div class="pz-center">${T}<div class="pz-q">${esc(cq.text)}</div>${S.revealed ? `<div class="pz-verdict t">${esc(cq.ans)}</div>
        <div class="pz-guesses">${rows.map((x, i) => `<span class="${i === 0 ? 'best' : ''}">${esc(name(x.id))} <b>${esc(x.v)}</b></span>`).join('')}</div>${l.winner ? `<div class="pz-banner">🏆 ${esc(name(l.winner))} <b>+10</b></div>` : ''}` : progress()}</div>`;
  } else if (r === 5) {
    if (S.r5grid) m = pairGrid();
    else m = !cq ? '<div class="pz-center"><div class="pz-hero sm">Bollywood<br>Pairs</div></div>'
      : `<div class="pz-center">${T}<div class="pz-sub">Guess the film from the cast</div><div class="pz-q">${esc(cq.cast)}</div>
        <div class="pz-opts">${cq.opts.map((o, i) => `<span class="${S.revealed ? (cq.ans === i ? 'win' : 'lose') : ''}">${esc(o)}</span>`).join('')}</div>${S.revealed ? '' : progress()}</div>`;
  } else if (r === 6) {
    m = `<div class="pz-center"><div class="pz-hero sm">Head · Shoulders<br>Knees · Toes</div>${S.matches.length ? S.matches.map((mt) => `<div class="pz-match">${esc(name(mt[0]))} <span>vs</span> ${esc(name(mt[1]))}</div>`).join('') : '<div class="pz-sub">Top 4 face off. Matches coming up…</div>'}</div>`;
  } else {
    m = `<div class="pz-center"><div class="pz-hero sm">The Finale</div><div class="pz-faces fin">${S.finalists.map((id) => `<div class="pz-face">${photo(name(id))}<div class="nm">${esc(name(id))}</div><div class="pz-clock" data-fin="${id}">1:00</div></div>`).join('') || '<div class="pz-sub">Finalists being decided…</div>'}</div></div>`;
  }
  return `<div class="pz"><header class="pz-head"><div class="pz-brand">Quizmas 2026</div><div class="pz-round">${esc(S.rounds[r])}</div></header><main class="pz-main">${m}</main><div class="pz-scene"></div>${leaderboard()}</div>`;
}
function pairGrid() {
  const g = S.r5grid, qn = g[0] ? g[0].per.length : 0;
  return `<div class="pz-center"><div class="pz-hero sm">Pairs revealed!</div><table class="grid5"><tr><th>Pair</th>${Array.from({ length: qn }, (_, i) => `<th>Q${i + 1}</th>`).join('')}<th>Pts</th></tr>
  ${g.map((x) => `<tr><td>${x.pair.map(name).map(esc).join(' + ')}</td>${x.per.map((c) => `<td class="${c}">${c}</td>`).join('')}<td><b>${x.delta > 0 ? '+' : ''}${x.delta}</b></td></tr>`).join('')}</table></div>`;
}

/* ---------- host ("Host Screen Setting": one focus screen, no tabs; see CLAUDE.md) ---------- */
const D = (a, o = {}) => `data-do="${a}" ${Object.entries(o).map(([k, v]) => `data-${k}='${esc(typeof v === 'string' ? v : JSON.stringify(v))}'`).join(' ')}`;
const hui = { menu: false, rounds: false, sheet: null, pid: null }; // sheet: null | 'players' | 'teams'
const liveCount = () => S.players.filter((p) => !p.elim).length;
function hostSub() {
  const r = S.round, cq = S.cq;
  if (r === 0) return `${S.players.length} joined`;
  if (r === 1) return S.q && S.open ? `${cq.cat} · ${cq.val}` : `${Object.keys(S.used).length} of 25 played`;
  if (r >= 2 && r <= 5) return cq ? `Question ${S.qi + 1} of ${S.cfg.total[r]}` : '';
  return '';
}
function hostTimerPill() {
  const r = S.round;
  if (!((r === 1 && S.q && S.open) || (r >= 2 && r <= 5 && S.cq))) return '';
  return `<div class="h-pill h-timer"><span class="timer" data-timer></span>
    <button class="h-mini ${S.timer.running ? '' : 'go'}" ${D('tm', { op: S.timer.running ? 'pause' : 'start' })}>${S.timer.running ? '⏸' : '▶'}</button>
    <button class="h-mini" ${D('tm', { op: 'add', ms: -10000 })}>−10</button><button class="h-mini" ${D('tm', { op: 'add', ms: 10000 })}>+10</button></div>`;
}
function hostHeader() {
  const sub = hostSub();
  const rounds = hui.rounds ? `<div class="h-menu h-rmenu">${S.rounds.map((n, i) => `<button class="${S.round === i ? 'on' : ''}" ${D('round', { n: i })}>${i} · ${esc(n)}<span>${i < S.round ? 'done' : ''}</span></button>`).join('')}</div>` : '';
  const menu = hui.menu ? `<div class="h-menu h-mmenu">
    <button ${D('lock', { v: !S.locked })}>${S.locked ? '🔓 Unlock buzzers &amp; answers' : '🔒 Lock buzzers &amp; answers'}</button>
    <button ${D('undo')}>↶ Undo last action</button>
    <button ${D('openq', { v: !S.open })}>${S.open ? 'Close question' : 'Reopen question'}</button>
    ${S.round === 1 ? `<button ${D('clearBuzz')}>Clear buzzes</button><button ${D('cfgc', { k: 'penalty' })}>Wrong answer costs half: <b>${S.penalty ? 'on' : 'off'}</b></button>` : ''}
    ${S.round === 3 ? `<button ${D('cfgc', { k: 'elimWrong' })}>Wrong answer eliminates: <b>${S.elimWrong ? 'on' : 'off'}</b></button>` : ''}
    <hr><button class="warn" ${D('reset')}>Reset scores &amp; round…</button><button class="warn" ${D('wipe')}>Wipe everything…</button><button ${D('logout')}>Leave host</button></div>` : '';
  return `<div class="h-top"><button class="h-round" ${D('hrounds')}>${esc(S.rounds[S.round])} <i>${hui.rounds ? '▴' : '▾'}</i></button>${sub ? `<span class="h-sub">· ${esc(sub)}</span>` : ''}<span class="grow"></span>
    ${hostTimerPill()}<button class="h-pill" ${D('hsheet', { v: 'players' })}>Players <b>${S.players.length}</b></button><button class="h-ic ${hui.menu ? 'on' : ''}" ${D('hmenu')}>⋯</button>${rounds}${menu}</div>`;
}
function hostView() {
  const r = S.round, cq = S.cq;
  const answer = () => r === 1 ? cq.a : r === 2 ? (cq.a ? 'TRUE' : 'FALSE') : r === 3 ? cq[cq.ans] : r === 4 ? cq.ans : cq.opts[cq.ans];
  const qSwitch = () => `<div class="h-seg">${Array.from({ length: S.cfg.total[r] }, (_, i) => `<button class="${S.qi === i ? 'on' : ''}" ${D('openQ', { qi: i })}>Q${i + 1}</button>`).join('')}</div>`;
  const next = (label, n) => `<button class="go" ${D('round', { n })}>${label}</button>`;
  let main = '', act = '';
  if (r === 0) {
    main = `<div class="h-center"><div class="h-big">${S.players.length}</div><div class="h-cap">player${S.players.length === 1 ? '' : 's'} in the lobby</div>
      <div class="h-chips">${S.players.map((p) => `<span class="h-chip"><span class="dot ${p.online ? 'on' : ''}"></span>${esc(p.gameName)}</span>`).join('') || '<span class="muted">Waiting for players to join…</span>'}</div>
      ${S.teams.length ? `<div class="h-cap" style="margin-top:1.6rem">Teams</div><div class="h-chips">${S.teams.map((t) => `<span class="h-chip">${t.map(name).map(esc).join(' + ')}</span>`).join('')}</div>` : ''}</div>`;
    act = `<button class="gh" ${D('hsheet', { v: 'teams' })}>Teams &amp; pairs</button>${next('Start Round 1 ▶', 1)}`;
  } else if (r === 1) {
    const tiles = `<div class="h-board">${S.bank.grid.map((c) => `<div class="h-cat">${esc(c.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map((i) => S.bank.grid.map((c, ci) => `<button class="h-tile ${S.used[ci + '-' + i] ? 'used' : ''}" ${D('tile', { c: ci, i })}>${(i + 1) * 10}</button>`).join('')).join('')}</div>`;
    if (S.q && S.open && cq) {
      const first = S.buzz[0], team = first && S.teams.find((t) => t.includes(first));
      main = `<div class="h-center"><div class="h-q">${esc(cq.text)}</div><div class="h-ans"><small>Answer</small>${esc(cq.a)}</div>
        ${first ? `<div class="h-who">Buzzed first<b>${esc(name(first))}</b>${team ? `<em>Team ${team.map(name).map(esc).join(' + ')}</em>` : ''}</div>${S.buzz.length > 1 ? `<div class="h-then">then ${S.buzz.slice(1).map(name).map(esc).join(', ')}</div>` : ''}`
        : '<div class="h-who">Waiting for a buzz…</div>'}</div>`;
      act = `<button class="gh" ${D('reveal')}>Skip</button><button class="go" ${S.buzz.length ? '' : 'disabled'} ${D('judge', { ok: true })}>✔ Correct · +${cq.val}</button><button class="no" ${S.buzz.length ? '' : 'disabled'} ${D('judge', { ok: false })}>✘ Wrong</button>`;
    } else {
      const l = S.last;
      main = `${l && l.ok ? `<div class="h-result">✔ ${esc(name(l.who))}${(S.teams.find((t) => t.includes(l.who)) || []).length > 1 ? '’s team' : ''} +${l.val}</div>` : ''}${tiles}`;
      if (Object.keys(S.used).length >= 25) act = next('All played · Next round ▶', 2);
    }
  } else if (r >= 2 && r <= 5) {
    if (!cq) {
      main = `<div class="h-center"><div class="h-cap">${esc(S.rounds[r])}</div><div class="h-big" style="font-size:3rem">${S.cfg.total[r]} questions</div></div>`;
      act = `<button class="go" ${D('openQ', { qi: 0 })}>Start question 1 ▶</button>`;
    } else {
      const lastQ = S.qi >= S.cfg.total[r] - 1, l = S.last || {};
      const title = r === 3 ? `${esc(cq.a)} <span class="h-vs">vs</span> ${esc(cq.b)}` : r === 5 ? esc(cq.cast) : esc(cq.text);
      const tot = liveCount(), pct = tot ? Math.min(100, Math.round(S.answeredCount / tot * 100)) : 0;
      let extra = '';
      if (S.revealed && r === 4 && l.answers) {
        const rows = Object.entries(l.answers).map(([id, v]) => ({ id, v, d: Math.abs(v - cq.ans) })).sort((a, b) => a.d - b.d);
        extra = `<div class="h-list">${rows.map((x, i) => `<div class="h-li"><span>${esc(name(x.id))}: <b>${esc(x.v)}</b> <em>off by ${x.d}</em></span><button class="${i === 0 ? 'go' : ''}" ${D('award', { pid: x.id })}>🏆 +10</button></div>`).join('')}</div>`;
      } else if (S.revealed && (r === 2 || r === 3)) {
        extra = `<div class="h-cap">Got it ${(l.correct || []).length} · Missed ${(l.wrong || []).length + (l.none || []).length}${l.out && l.out.length ? ' · Out: ' + l.out.map(name).map(esc).join(', ') : ''}</div>`;
      } else if (!S.revealed) {
        extra = `<div class="h-prog"><i style="width:${pct}%"></i></div><div class="h-cap">${S.answeredCount} of ${tot} answered</div>`;
      }
      main = `${qSwitch()}<div class="h-center"><div class="h-q ${r === 3 ? 'h-q2' : ''}">${title}</div><div class="h-ans"><small>Answer</small>${esc(answer())}</div>${extra}</div>`;
      if (r === 5 && S.r5grid) act = next('Pairs revealed · Next round ▶', 6);
      else if (!S.revealed) act = `<button class="go" ${D('reveal')}>Reveal</button>`;
      else if (!lastQ) act = `<button class="go" ${D('openQ', { qi: S.qi + 1 })}>Next question ▶</button>`;
      else if (r === 5) act = `<button class="go" ${D('finalize5')}>Finish round &amp; reveal pairs grid</button>`;
      else act = next(`Next round: ${esc(S.rounds[r + 1])} ▶`, r + 1);
    }
    if (r === 5 && !S.r5grid && !cq) main += `<div class="h-cap" style="text-align:center">Secret pairs: ${S.pairs.map((p) => p.map(name).map(esc).join(' + ')).join(' · ') || 'none set yet'}</div>`;
  } else if (r === 6) {
    const top = [...S.players].filter((p) => !p.elim).sort((a, b) => b.score - a.score).slice(0, 4);
    main = `<div class="h-center"><div class="h-cap">Top 4 right now</div><div class="h-chips">${top.map((p) => `<span class="h-chip">${esc(p.gameName)} <b>${p.score}</b></span>`).join('')}</div>
      ${S.matches.map((mt) => `<div class="h-match">${esc(name(mt[0]))} <span class="h-vs">vs</span> ${esc(name(mt[1]))}</div>`).join('')}
      <div class="h-cap" style="margin-top:1.4rem">Add the +30 / −30 in Players</div></div>`;
    act = `<button class="gh" ${D('draw6')}>🎲 Draw matches</button><button class="go" ${D('finalize6')}>Lock top 4 → Finale</button>`;
  } else {
    main = `<div class="h-list" style="margin-top:1rem">${S.finalists.map((id) => `<div class="h-li h-fin"><span class="n">${esc(name(id))}</span><span class="timer" data-fin="${id}">1:00</span>
      <button class="go" ${D('fin', { pid: id, op: 'start' })}>Start</button><button ${D('fin', { pid: id, op: 'pause' })}>Pause</button><button ${D('fin', { pid: id, op: 'add', ms: -10000 })}>−10</button><button ${D('fin', { pid: id, op: 'add', ms: 10000 })}>+10</button><button ${D('fin', { pid: id, op: 'reset' })}>↺</button></div>`).join('') || '<div class="h-center"><div class="h-cap">Finish Round 6 first</div></div>'}</div>`;
  }
  return `<div class="hs">${hostHeader()}<div class="h-main">${main}</div>${act ? `<div class="h-act">${act}</div>` : ''}${hostSheet()}${hui.menu || hui.rounds ? `<div class="h-scrim" ${D('hclose')}></div>` : ''}</div>`;
}
function hostSheet() {
  if (!hui.sheet) return '';
  let body;
  if (hui.sheet === 'players') {
    body = S.players.map((p) => {
      const pos = S.buzz.indexOf(p.id), team = S.teams.findIndex((t) => t.includes(p.id));
      const sub = [team >= 0 ? 'Team ' + String.fromCharCode(65 + team) : '', p.realName, S.picks[p.id] ? 'wants ' + name(S.picks[p.id]) : ''].filter(Boolean).map(esc).join(' · ');
      const open = hui.pid === p.id;
      return `<div class="h-prow ${p.elim ? 'x' : ''} ${open ? 'open' : ''}"><div class="h-phead" ${D('hpid', { pid: p.id })}><span class="dot ${p.online ? 'on' : ''}"></span><span class="n">${esc(p.gameName)}<small>${sub}</small></span>${S.round === 1 && pos >= 0 ? `<span class="h-pos">${pos + 1}</span>` : ''}<span class="s">${p.score}</span></div>
        ${open ? `<div class="h-pbtn">${[-30, -10, 10, 30].map((d) => `<button class="${d > 0 ? 'go' : ''}" ${D('sc', { pid: p.id, d })}>${d > 0 ? '+' : '−'}${Math.abs(d)}</button>`).join('')}<button ${D('scp', { pid: p.id })}>±</button>
        <button class="grow" ${D('el', { pid: p.id, v: !p.elim })}>${p.elim ? 'Revive' : 'Eliminate'}</button><button class="warn" ${D('kick', { pid: p.id })}>Kick</button></div>` : ''}</div>`;
    }).join('') || '<p class="muted">Nobody yet</p>';
    body += `<div class="h-sfoot"><button ${D('hsheet', { v: 'teams' })}>Teams &amp; pairs</button></div>`;
  } else {
    const opts = () => `<option value="">—</option>` + S.players.map((p) => `<option value="${p.id}">${esc(p.gameName)}</option>`).join('');
    const mk = (kind, n, title, list) => `<div class="h-tsec"><h3>${title}</h3>${list.map((t, i) => `<div class="h-trow"><span class="h-chip">${t.map(name).map(esc).join(' + ')}</span><button ${D('unteam', { kind, i })}>✕</button></div>`).join('') || '<p class="muted">none yet</p>'}
      <div class="h-trow">${Array.from({ length: n }, (_, i) => `<select data-sel="${kind}.${i}" data-do="sel" data-kind="${kind}" data-i="${i}">${opts()}</select>`).join('')}<button class="go" ${D('mkteam', { kind })}>Add</button></div></div>`;
    body = `<button class="h-back" ${D('hsheet', { v: 'players' })}>← Players</button>` + mk('teams', 3, 'Round 1 teams (public)', S.teams) + mk('pairs', 2, 'Round 5 pairs (secret until reveal)', S.pairs);
  }
  return `<div class="h-dim" ${D('hclose')}></div><div class="h-sheet"><h2>${hui.sheet === 'players' ? 'Players' : 'Teams &amp; pairs'}<button class="h-ic" ${D('hclose')}>✕</button></h2><div class="h-sbody">${body}</div></div>`;
}

/* ---------- events ---------- */
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.do === 'pick') send({ t: 'pick', pid: el.value || null });
  else if (el.dataset && el.dataset.do === 'sel') pairSel[el.dataset.kind][el.dataset.i] = el.value;
  else if (el.dataset && el.dataset.do === 'cfgc') send({ t: 'cfg', k: el.dataset.k, v: el.checked });
});
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]'); if (!el || el.tagName === 'SELECT' || el.type === 'checkbox') return;
  const a = el.dataset.do; const P = (k) => { try { return JSON.parse(el.dataset[k]); } catch { return el.dataset[k]; } };
  const dbg = el.dataset;
  switch (a) {
    case 'mode': startMode = el.dataset.mode; render(); break;
    case 'back': startMode = null; render(); break;
    case 'join': { const rn = $('#rn').value.trim(), gn = $('#gn').value.trim(); if (!rn || !gn) return alert('Enter both names'); ac(); me = { role: 'player', realName: rn, gameName: gn, pid: null }; saveMe(); render(); connect(); break; }
    case 'enter': { const pin = $('#pin').value.trim(); if (!pin) return; ac(); me = { role: el.dataset.role, pin }; saveMe(); render(); connect(); break; }
    case 'logout': hui.menu = false; logout(); break;
    case 'buzz': buzzSound(S.pid); if (navigator.vibrate) navigator.vibrate(60); send({ t: 'buzz' }); break;
    case 'ans': send({ t: 'answer', v: el.dataset.v === 'true' ? true : el.dataset.v === 'false' ? false : isNaN(el.dataset.v) ? el.dataset.v : Number(el.dataset.v) }); break;
    case 'guess': { const v = $('#guess').value; if (v !== '') send({ t: 'answer', v: Number(v) }); break; }
    case 'hmenu': hui.menu = !hui.menu; hui.rounds = false; render(); break;
    case 'hrounds': hui.rounds = !hui.rounds; hui.menu = false; render(); break;
    case 'hsheet': hui.sheet = P('v'); hui.menu = hui.rounds = false; render(); break;
    case 'hpid': hui.pid = hui.pid === el.dataset.pid ? null : el.dataset.pid; render(); break;
    case 'hclose': hui.menu = hui.rounds = false; hui.sheet = null; render(); break;
    case 'round': hui.rounds = false; send({ t: 'round', n: P('n') }); break;
    case 'tile': send({ t: 'tile', c: P('c'), i: P('i') }); break;
    case 'openQ': send({ t: 'openQ', qi: P('qi') }); break;
    case 'judge': send({ t: 'judge', ok: P('ok') }); break;
    case 'reveal': if (S.round === 1) send({ t: 'open', v: false }); else send({ t: 'reveal' }); break;
    case 'award': send({ t: 'award', pid: el.dataset.pid }); break;
    case 'tm': send({ t: 'timer', op: el.dataset.op, ms: el.dataset.ms ? Number(el.dataset.ms) : undefined }); break;
    case 'fin': send({ t: 'fin', pid: el.dataset.pid, op: el.dataset.op, ms: el.dataset.ms ? Number(el.dataset.ms) : undefined }); break;
    case 'sc': send({ t: 'score', pid: el.dataset.pid, d: Number(el.dataset.d) }); break;
    case 'scp': { const d = Number(prompt('Points to add (negative to subtract):', '10')); if (d) send({ t: 'score', pid: el.dataset.pid, d }); break; }
    case 'el': send({ t: 'elim', pid: el.dataset.pid, v: el.dataset.v === 'true' }); break;
    case 'kick': if (confirm('Kick this player?')) send({ t: 'kick', pid: el.dataset.pid }); break;
    case 'mkteam': { const ids = pairSel[el.dataset.kind].filter(Boolean); if (ids.length >= 2) { send({ t: 'team', kind: el.dataset.kind, ids }); pairSel[el.dataset.kind] = pairSel[el.dataset.kind].map(() => ''); } break; }
    case 'unteam': send({ t: 'unteam', kind: el.dataset.kind, i: Number(el.dataset.i) }); break;
    case 'lock': hui.menu = false; send({ t: 'lock', v: el.dataset.v === 'true' }); break;
    case 'openq': hui.menu = false; send({ t: 'open', v: el.dataset.v === 'true' }); break;
    case 'undo': hui.menu = false; send({ t: 'undo' }); break;
    case 'reset': hui.menu = false; if (confirm('Reset all scores and the round?')) send({ t: 'reset' }); break;
    case 'wipe': hui.menu = false; if (confirm('Remove ALL players and state?')) send({ t: 'wipe' }); break;
    case 'cfgc': send({ t: 'cfg', k: el.dataset.k, v: !(el.dataset.k === 'penalty' ? S.penalty : S.elimWrong) }); break;
    default: hui.menu = false; if (['clearBuzz', 'finalize5', 'finalize6', 'draw6'].includes(a)) send({ t: a });
  }
});

connect();
render();
