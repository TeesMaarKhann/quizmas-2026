'use strict';
const $ = (s) => document.querySelector(s);
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let ws, S = null, prev = null, off = 0, hostTab = 'game', startMode = null, pairSel = { teams: ['', '', ''], pairs: ['', ''] };
let me = null; try { me = JSON.parse(localStorage.getItem('q26') || 'null'); } catch {}
const saveMe = () => localStorage.setItem('q26', JSON.stringify(me));
const logout = () => { localStorage.removeItem('q26'); me = null; S = null; try { ws.onclose = null; ws.close(); } catch {} render(); };
const send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const name = (id) => { const p = S.players.find((p) => p.id === id); return p ? p.gameName : '?'; };
const now = () => Date.now() + off;
const slug = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '');
const photo = (n, cls = '') => `<div class="ph ${cls}"><img src="img/${slug(n)}.jpg" alt="" onerror="this.remove()"><span style="position:absolute"></span>${esc(String(n)[0] || '?')}</div>`;

const avatar = (p, cls = '') => {
  const src = p.photo || p.pic;
  return `<div class="av ${cls}">${esc(String(p.gameName || '?')[0].toUpperCase())}${src ? `<img src="${src}" alt="" onerror="this.remove()">` : ''}</div>`;
};
function resizePhoto(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const N = 160, c = document.createElement('canvas'); c.width = c.height = N;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, N, N);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = rej; img.src = url;
  });
}
let pendingPhoto = null, qDismissed = null;

/* ---------- connection ---------- */
function connect() {
  if (!me) return;
  try { ws && (ws.onclose = null, ws.close()); } catch {}
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => send({ t: 'hello', ...me });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') { prev = S; S = m; off = m.now - Date.now(); onState(); render(); }
    else if (m.t === 'joined') { me.pid = m.pid; saveMe(); if (pendingPhoto) { send({ t: 'photo', d: pendingPhoto }); pendingPhoto = null; } }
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
const buzzSound = (id) => { const f = 330 + (hash(id) % 8) * 55; tone(f, .35, 'square', .12); tone(f * 1.5, .25, 'square', .08, .08); };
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
  app.innerHTML = html;
  if (keep.guess !== undefined && $('#guess')) $('#guess').value = keep.guess;
  document.querySelectorAll('[data-sel]').forEach((el) => { const [k, i] = el.dataset.sel.split('.'); el.value = pairSel[k][i] || ''; });
}

function startView() {
  if (me && !S) return `<div class="start center"><h2>Connecting…</h2></div>`;
  const form = startMode === 'player' ? `
    <div class="form">
      <input id="rn" placeholder="Your real name" autocomplete="off">
      <input id="gn" placeholder="Game name (shown everywhere)" maxlength="20" autocomplete="off">
      <label class="pick-photo"><div class="av big" id="pvw">📷</div><span>Add your photo (optional)</span><input id="pf" type="file" accept="image/*" capture="user" hidden></label>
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
      <button class="buzzer ${S.open && !S.locked && !mineIn && !my.elim ? '' : 'off'}" data-do="buzz">${mineIn ? (first === my.id ? 'YOU’RE UP!' : 'BUZZED') : 'BUZZ'}</button>
      ${first ? `<div class="serif" style="font-size:1.6rem">${esc(name(first))} buzzed first</div>` : ''}</div>`;
  } else if (r === 2) {
    const dis = !S.open || S.locked;
    body = !cq ? wait() : `<div class="card center"><div class="timer" data-timer></div><h2 class="serif" style="font-size:1.8rem;color:var(--ink)">${esc(cq.text)}</h2></div>
      <div class="row"><button class="big pine grow ${S.myAnswer === true ? 'sel' : ''}" ${dis ? 'disabled' : ''} data-do="ans" data-v="true">TRUE</button><button class="big grow" ${dis ? 'disabled' : ''} data-do="ans" data-v="false">FALSE</button></div>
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
  const rank = [...S.players].sort((x, y) => y.score - x.score).findIndex((p) => p.id === my.id) + 1;
  return `<div class="player" style="padding-bottom:120px"><div class="pbar"><div class="serif" style="font-size:1.1rem;color:var(--peach)">${esc(S.rounds[r])}</div></div>${body}
  <button class="ghost sm" data-do="logout" style="margin-top:auto;align-self:center">Leave</button></div>
  <div class="mebar"><div class="me"><label class="avl" title="Change photo">${avatar(my, 'md')}<input id="pf2" type="file" accept="image/*" capture="user" hidden></label><div><b style="font-size:1.15rem">${esc(my.gameName)}</b><div class="muted" style="font-size:.8rem">Rank ${rank} of ${S.players.length}</div></div><div class="score">${my.score}</div></div></div>
  ${my.elim && r !== 0 ? '<div class="out"><div><h1>Eliminated 🎄</h1><p>Sit tight — the host can bring you back.</p></div></div>' : ''}`;
}
const wait = () => '<div class="card center"><h3>Waiting for the next question…</h3></div>';

/* ---------- presenter ---------- */
function leaderboard() {
  const ps = [...S.players].sort((a, b) => b.score - a.score);
  return `<div class="card lb"><h3>Leaderboard</h3>${ps.map((p, i) => `<div class="p ${p.elim ? 'elim' : ''}"><span class="rank">${i + 1}</span>${avatar(p, i < 4 ? 'lg' + (i === 0 ? ' first' : '') : '')}<span class="dot ${p.online ? 'on' : ''}"></span><span class="nm">${esc(p.gameName)}</span><span class="sc">${p.score}</span></div>`).join('') || '<p class="muted">Waiting for players…</p>'}</div>`;
}
function resultChips(ids, cls) { return (ids || []).map((id) => `<span class="chip ${cls}">${esc(name(id))}</span>`).join(''); }
function presenterView() {
  const r = S.round, cq = S.cq, l = S.last || {};
  let m = '';
  if (r === 0) {
    m = `<div class="center card" style="padding:3rem"><h1 style="font-size:3.5rem">Quizmas 2026</h1><p class="serif" style="font-size:1.8rem">${S.players.length} player${S.players.length === 1 ? '' : 's'} in the lobby</p>
    ${S.teams.length ? `<div class="chips">${S.teams.map((t) => `<span class="chip">${t.map(name).join(' + ')}</span>`).join('')}</div>` : ''}</div>`;
  } else if (r === 1) {
    m = `<div class="tiles">${S.grid.map((c) => `<div class="cat">${esc(c.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map((i) => S.grid.map((c, ci) => `<div class="tile ${S.used[ci + '-' + i] ? 'used' : ''} ${S.q && S.q.c === ci && S.q.i === i ? 'active' : ''}">${(i + 1) * 10}</div>`).join('')).join('')}</div>`;
    const qkey = S.q ? S.q.c + '-' + S.q.i : null;
    if (cq && qkey !== qDismissed) {
      const who = (id) => { const p = S.players.find((x) => x.id === id); return p ? `<span class="b">${avatar(p, 'sm')}${esc(p.gameName)}</span>` : ''; };
      m += `<div class="qpop"><div class="qcard center"><div class="muted">${esc(cq.cat)} · ${cq.val} pts</div><div class="qtext">${esc(cq.text)}</div><div class="timer" data-timer></div>
        ${cq.a ? `<div class="ans" style="font-size:1.8rem">${esc(cq.a)}</div>` : ''}
        <div class="buzzlist">${S.buzz.map((id, i) => `<div class="brow ${i === 0 ? 'first' : ''}"><span class="bn">${i + 1}</span>${who(id)}</div>`).join('')}</div>
        <button class="peach" data-do="qclose">Back to grid</button></div></div>`;
    } else if (cq) {
      m = `<div class="row" style="justify-content:center"><button class="ghost" data-do="qopen">Show question${S.buzz.length ? ' · ' + esc(name(S.buzz[0])) + ' buzzed' : ''}</button></div>` + m;
    }
  } else if (r === 2) {
    m = cq ? `<div class="card center"><div class="timer" data-timer></div><div class="qtext">${esc(cq.text)}</div>
      ${S.revealed ? `<h2 style="font-size:3rem">${cq.a ? 'TRUE' : 'FALSE'}</h2><h3>Got it</h3><div class="chips">${resultChips(l.correct, 'ok')}</div><h3>Missed</h3><div class="chips">${resultChips(l.wrong, 'bad')}${resultChips(l.none, 'none')}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">True or False?</div>';
  } else if (r === 3) {
    m = cq ? `<div class="card center"><div class="timer" data-timer></div><div class="faces">${['a', 'b'].map((k) => `<div class="face ${S.revealed && cq.ans === k ? 'win' : ''}">${photo(cq[k])}<div class="nm">${esc(cq[k])}</div></div>`).join('')}</div>
      ${S.revealed ? `<h3>Eliminated</h3><div class="chips">${resultChips(l.out, 'bad') || '<span class="muted">Nobody!</span>'}</div><h3>Correct</h3><div class="chips">${resultChips(l.correct, 'ok')}</div>` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">Who is taller?</div>';
  } else if (r === 4) {
    const rows = S.revealed && l.answers ? Object.entries(l.answers).map(([id, v]) => ({ id, v, d: Math.abs(v - cq.ans) })).sort((a, b) => a.d - b.d) : [];
    m = cq ? `<div class="card center"><div class="timer" data-timer></div><div class="qtext">${esc(cq.text)}</div>
      ${S.revealed ? `<h2 style="font-size:3rem">${esc(cq.ans)}</h2><div class="chips">${rows.map((x, i) => `<span class="chip ${i === 0 ? 'ok' : ''}">${esc(name(x.id))}: ${esc(x.v)}</span>`).join('')}</div>${l.winner ? `<h2>🏆 ${esc(name(l.winner))}</h2>` : ''}` : `<p class="muted">${S.answeredCount} answered</p>`}</div>` : '<div class="card center qtext">Guesstimates</div>';
  } else if (r === 5) {
    if (S.r5grid) m = pairGrid();
    else m = cq ? `<div class="card center"><div class="timer" data-timer></div><h3>Guess the film from the cast</h3><div class="qtext">${esc(cq.cast)}</div>
      <div class="chips">${cq.opts.map((o, i) => `<span class="chip ${S.revealed && cq.ans === i ? 'ok' : ''}" style="font-size:1.4rem">${esc(o)}</span>`).join('')}</div><p class="muted">${S.answeredCount} answered</p></div>` : '<div class="card center qtext">Bollywood Pairs</div>';
  } else if (r === 6) {
    m = `<div class="card center"><h1>Head · Shoulders · Knees · Toes</h1>${S.matches.length ? S.matches.map((mt) => `<div class="qtext">${esc(name(mt[0]))} <span style="color:var(--gold)">vs</span> ${esc(name(mt[1]))}</div>`).join('') : '<p class="serif" style="font-size:1.6rem">Top 4 face off — matches coming up…</p>'}</div>`;
  } else {
    const fs = S.finalists.length ? S.finalists : [];
    m = `<div class="card center"><h1>The Finale</h1><div class="faces">${fs.map((id) => `<div class="face">${photo(name(id))}<div class="nm">${esc(name(id))}</div><div class="clock" data-fin="${id}">1:00</div></div>`).join('') || '<p>Finalists being decided…</p>'}</div></div>`;
  }
  return `<div class="pres"><div class="main"><div class="phead"><h1>Quizmas 2026</h1><div class="serif" style="font-size:1.6rem;color:var(--peach)">${esc(S.rounds[r])}</div></div>${m}</div>${leaderboard()}</div>`;
}
function pairGrid() {
  const g = S.r5grid, qn = g[0] ? g[0].per.length : 0;
  return `<div class="card"><h2 class="center">Pairs revealed!</h2><table class="grid5"><tr><th>Pair</th>${Array.from({ length: qn }, (_, i) => `<th>Q${i + 1}</th>`).join('')}<th>Pts</th></tr>
  ${g.map((x) => `<tr><td>${x.pair.map(name).map(esc).join(' + ')}</td>${x.per.map((c) => `<td class="${c}">${c}</td>`).join('')}<td><b>${x.delta > 0 ? '+' : ''}${x.delta}</b></td></tr>`).join('')}</table></div>`;
}

/* ---------- host ---------- */
const D = (a, o = {}) => `data-do="${a}" ${Object.entries(o).map(([k, v]) => `data-${k}='${esc(typeof v === 'string' ? v : JSON.stringify(v))}'`).join(' ')}`;
function hostView() {
  const tabs = ['game', 'players', 'extras'];
  return `<div class="host"><div class="tabs">${tabs.map((t) => `<button class="${hostTab === t ? 'on' : ''}" ${D('tab', { t })}>${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
  ${hostTab === 'game' ? hostGame() : hostTab === 'players' ? hostPlayers() : hostExtras()}</div>`;
}
function timerBar() {
  return `<div class="card row"><div class="timer" data-timer></div>
   <button class="sm pine" ${D('tm', { op: 'start' })}>Start</button><button class="sm" ${D('tm', { op: 'pause' })}>Pause</button>
   <button class="sm ghost" ${D('tm', { op: 'add', ms: -10000 })}>−10s</button><button class="sm ghost" ${D('tm', { op: 'add', ms: 10000 })}>+10s</button><button class="sm ghost" ${D('tm', { op: 'reset' })}>Reset</button></div>`;
}
function hostGame() {
  const r = S.round, cq = S.cq, l = S.last || {};
  let b = '';
  const roundBtns = `<div class="rounds">${S.rounds.map((n, i) => `<button class="${r === i ? 'on' : ''}" ${D('round', { n: i })}>${i}. ${n}</button>`).join('')}</div>`;
  const qlist = (key, label) => { const n = S.cfg.total[r]; return `<div class="row">${Array.from({ length: n }, (_, i) => `<button class="sm ${S.qi === i ? 'peach' : 'ghost'}" ${D('openQ', { qi: i })}>${label} ${i + 1}</button>`).join('')}</div>`; };
  const ansList = () => Object.entries(S.answers || {}).map(([id, v]) => `<span class="chip">${esc(name(id))}: ${esc(r === 3 && cq ? cq[v] : v)}</span>`).join('');
  if (r === 0) b = `<div class="card"><p>Lobby open. ${S.players.length} player(s) joined. Assign teams in the <b>Players</b> tab, then pick a round above.</p></div>`;
  else if (r === 1) {
    b = `<div class="hgrid">${S.bank.grid.map((c) => `<div class="cat">${esc(c.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map((i) => S.bank.grid.map((c, ci) => `<button class="t sm ${S.used[ci + '-' + i] ? 'used ghost' : ''} ${S.q && S.q.c === ci && S.q.i === i ? 'peach' : ''}" ${D('tile', { c: ci, i })}>${(i + 1) * 10}</button>`).join('')).join('')}</div>`;
    if (cq) b = `<div class="card"><div class="muted">${esc(cq.cat)} · ${cq.val}</div><h3 class="serif" style="font-size:1.6rem;color:var(--ink)">${esc(cq.text)}</h3><div class="ans">Answer: ${esc(cq.a)}</div>
      <p>Buzz order: ${S.buzz.map((id, i) => `<span class="chip ${i === 0 ? 'ok' : ''}">${i + 1}. ${esc(name(id))}</span>`).join('') || '<span class="muted">nobody yet</span>'}</p>
      <div class="row"><button class="pine" ${S.buzz.length ? '' : 'disabled'} ${D('judge', { ok: true })}>✔ Correct (+${cq.val} to team)</button><button ${D('judge', { ok: false })}>✘ Wrong / next buzzer</button><button class="ghost" ${D('clearBuzz')}>Clear buzzes</button><button class="ghost" ${D('reveal')}>Skip &amp; close</button></div></div>` + b;
    b = timerBar() + b;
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
      if (r === 4 && S.revealed && S.last && S.last.answers) {
        const rows = Object.entries(S.last.answers).map(([id, v]) => ({ id, v, d: Math.abs(v - cq.ans) })).sort((a, b) => a.d - b.d);
        b += `<div class="card"><h3>Award +10</h3>${rows.map((x) => `<div class="hp"><span class="n">${esc(name(x.id))}: <b>${esc(x.v)}</b> (off by ${x.d})</span><button class="sm pine" ${D('award', { pid: x.id })}>🏆 +10</button></div>`).join('')}</div>`;
      }
    }
    if (r === 5) b += `<div class="card"><h3>Pairs (secret)</h3><p>${S.pairs.map((p) => p.map(name).join(' + ')).join(' · ') || '<span class="muted">None set — assign in Players tab</span>'}</p>
      <button class="peach" ${S.r5grid ? 'disabled' : ''} ${D('finalize5')}>Finish round &amp; reveal pairs grid</button></div>`;
    if (r === 3) b += `<div class="card row"><label><input type="checkbox" ${S.elimWrong ? 'checked' : ''} ${D('cfgc', { k: 'elimWrong' })} style="width:auto"> Wrong answer eliminates</label></div>`;
  } else if (r === 6) {
    b = `<div class="card"><p>Top 4 right now: ${[...S.players].filter((p) => !p.elim).sort((a, b) => b.score - a.score).slice(0, 4).map((p) => esc(p.gameName) + ' (' + p.score + ')').join(', ')}</p>
      <div class="row"><button ${D('draw6')}>🎲 Draw matches</button></div>
      ${S.matches.map((mt) => `<p class="serif" style="font-size:1.5rem">${esc(name(mt[0]))} vs ${esc(name(mt[1]))}</p>`).join('')}
      <p class="muted">Add the +30 / −30 in the Players tab.</p>
      <button class="peach" ${D('finalize6')}>Lock top 4 → Finale (eliminates the rest)</button></div>`;
  } else {
    b = `<div class="card"><h3>Finalist clocks</h3>${S.finalists.map((id) => `<div class="hp"><span class="n">${esc(name(id))}</span><span class="timer" data-fin="${id}">1:00</span>
      <button class="sm pine" ${D('fin', { pid: id, op: 'start' })}>Start</button><button class="sm" ${D('fin', { pid: id, op: 'pause' })}>Pause</button><button class="sm ghost" ${D('fin', { pid: id, op: 'add', ms: -10000 })}>−10s</button><button class="sm ghost" ${D('fin', { pid: id, op: 'add', ms: 10000 })}>+10s</button><button class="sm ghost" ${D('fin', { pid: id, op: 'reset' })}>Reset</button></div>`).join('') || '<p class="muted">Finish Round 6 first.</p>'}</div>`;
  }
  return roundBtns + b;
}
function hostPlayers() {
  const opts = (sel) => `<option value="">—</option>` + S.players.map((p) => `<option value="${p.id}">${esc(p.gameName)}</option>`).join('');
  const mk = (kind, n, title, list) => `<div class="card"><h3>${title}</h3>${list.map((t, i) => `<div class="row"><span class="chip">${t.map(name).map(esc).join(' + ')}</span><button class="sm ghost" ${D('unteam', { kind, i })}>✕</button></div>`).join('') || '<p class="muted">none</p>'}
    <div class="row" style="margin-top:.6rem">${Array.from({ length: n }, (_, i) => `<select data-sel="${kind}.${i}" style="width:auto;flex:1" data-do="sel" data-kind="${kind}" data-i="${i}">${opts()}</select>`).join('')}<button class="sm peach" ${D('mkteam', { kind })}>Add</button></div></div>`;
  return `<div class="card"><h3>Players (${S.players.length})</h3>${S.players.map((p) => `<div class="hp ${p.elim ? 'elim' : ''}"><span class="dot ${p.online ? 'on' : ''}"></span><span class="n"><b>${esc(p.gameName)}</b> <span class="muted">${esc(p.realName)}${S.picks[p.id] ? ' · wants ' + esc(name(S.picks[p.id])) : ''}</span></span>
    <b style="min-width:3ch;text-align:right">${p.score}</b>
    <button class="sm ghost" ${D('sc', { pid: p.id, d: -10 })}>−10</button><button class="sm pine" ${D('sc', { pid: p.id, d: 10 })}>+10</button><button class="sm ghost" ${D('scp', { pid: p.id })}>±…</button>
    <button class="sm ${p.elim ? 'pine' : ''}" ${D('el', { pid: p.id, v: !p.elim })}>${p.elim ? 'Revive' : 'Eliminate'}</button></div>`).join('') || '<p class="muted">Nobody yet</p>'}</div>`
    + mk('teams', 3, 'Round 1 teams (public)', S.teams) + mk('pairs', 2, 'Round 5 pairs (secret until reveal)', S.pairs);
}
function hostExtras() {
  return `<div class="card"><h3>Controls</h3><div class="row">
    <button class="${S.locked ? 'pine' : ''}" ${D('lock', { v: !S.locked })}>${S.locked ? '🔓 Unlock buzzers/answers' : '🔒 Lock buzzers/answers'}</button>
    <button class="ghost" ${D('openq', { v: !S.open })}>${S.open ? 'Close question' : 'Reopen question'}</button>
    <button class="ghost" ${D('undo')}>↶ Undo last action</button></div>
    <div class="row" style="margin-top:.8rem"><label><input type="checkbox" ${S.penalty ? 'checked' : ''} ${D('cfgc', { k: 'penalty' })} style="width:auto"> Round 1: wrong answer costs half the tile value</label></div></div>
  <div class="card"><h3>Kick a player</h3>${S.players.map((p) => `<button class="sm ghost" ${D('kick', { pid: p.id })}>${esc(p.gameName)} ✕</button>`).join(' ') || '<span class="muted">none</span>'}</div>
  <div class="card"><h3>Danger zone</h3><div class="row"><button class="ghost" ${D('reset')}>Reset scores &amp; round (keep players)</button><button ${D('wipe')}>Wipe everything</button><button class="ghost" ${D('logout')}>Leave host</button></div></div>`;
}

/* ---------- events ---------- */
document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.id === 'pf' || el.id === 'pf2') {
    const f = el.files && el.files[0]; if (!f) return;
    try {
      const d = await resizePhoto(f);
      if (el.id === 'pf') { pendingPhoto = d; const v = $('#pvw'); v.textContent = ''; v.style.backgroundImage = `url(${d})`; }
      else send({ t: 'photo', d });
    } catch { alert('Could not read that photo'); }
    return;
  }
  if (el.dataset && el.dataset.do === 'pick') send({ t: 'pick', pid: el.value || null });
  else if (el.dataset && el.dataset.do === 'sel') pairSel[el.dataset.kind][el.dataset.i] = el.value;
  else if (el.dataset && el.dataset.do === 'cfgc') send({ t: 'cfg', k: el.dataset.k, v: el.checked });
});
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]'); if (!el || el.tagName === 'SELECT' || el.type === 'checkbox') return;
  const a = el.dataset.do; const P = (k) => { try { return JSON.parse(el.dataset[k]); } catch { return el.dataset[k]; } };
  const dbg = el.dataset;
  switch (a) {
    case 'qclose': qDismissed = S.q ? S.q.c + '-' + S.q.i : null; render(); break;
    case 'qopen': qDismissed = null; render(); break;
    case 'mode': startMode = el.dataset.mode; render(); break;
    case 'back': startMode = null; render(); break;
    case 'join': { const rn = $('#rn').value.trim(), gn = $('#gn').value.trim(); if (!rn || !gn) return alert('Enter both names'); ac(); me = { role: 'player', realName: rn, gameName: gn, pid: null }; saveMe(); render(); connect(); break; }
    case 'enter': { const pin = $('#pin').value.trim(); if (!pin) return; ac(); me = { role: el.dataset.role, pin }; saveMe(); render(); connect(); break; }
    case 'logout': logout(); break;
    case 'buzz': buzzSound(S.pid); if (navigator.vibrate) navigator.vibrate(60); send({ t: 'buzz' }); break;
    case 'ans': send({ t: 'answer', v: el.dataset.v === 'true' ? true : el.dataset.v === 'false' ? false : isNaN(el.dataset.v) ? el.dataset.v : Number(el.dataset.v) }); break;
    case 'guess': { const v = $('#guess').value; if (v !== '') send({ t: 'answer', v: Number(v) }); break; }
    case 'tab': hostTab = el.dataset.t; render(); break;
    case 'round': send({ t: 'round', n: P('n') }); break;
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
    case 'lock': send({ t: 'lock', v: el.dataset.v === 'true' }); break;
    case 'openq': send({ t: 'open', v: el.dataset.v === 'true' }); break;
    case 'undo': send({ t: 'undo' }); break;
    case 'reset': if (confirm('Reset all scores and the round?')) send({ t: 'reset' }); break;
    case 'wipe': if (confirm('Remove ALL players and state?')) send({ t: 'wipe' }); break;
    default: if (['clearBuzz', 'finalize5', 'finalize6', 'draw6'].includes(a)) send({ t: a });
  }
});

connect();
render();
