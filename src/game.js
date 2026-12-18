import Q from './questions.js';

export const PIN = '7747';
export const ROUNDS = ['Lobby', 'Slumdog Millionaire', 'True or False', 'Who is Taller?', 'Guesstimates', 'Bollywood Pairs', 'Play Round', 'Finale'];

export const RULES = [
  '',
  ['Pick a tile and the question appears. Hit your buzzer first to answer!', 'Right answer: your team wins the tile value (10–50).', 'Wrong answer: the next buzzer gets a go.'],
  ['A statement appears. Is it TRUE or FALSE?', 'Lock in your answer before the timer runs out.', 'Correct = 10 points.'],
  ['Two faces. Who is taller?', 'Correct = 10 points.', 'Get it wrong and you are out for this round only. You are back in for the next one!'],
  ['Guess the number. Closest guess wins the question!', 'Submit your best guess before the timer ends.'],
  ['Guess the film from its cast.', 'Your secret partner answers too. Both right: +10. Both wrong: −10.', 'Partners are revealed at the end!'],
  ['Eyes up! Head, Shoulders, Knees & Toes.', 'Follow the host. Last ones standing go to the finale.'],
  ['The finale! Finalists battle it out on the big screen.'],
];

export const fresh = () => ({
  round: 0,
  intro: false,       // show the round intro screen until the host starts
  players: {},
  teams: [],          // round 1 teams [[pid,pid],..] (public)
  pairs: [],          // round 5 secret pairs
  picks: {},          // pid -> preferred partner pid
  locked: false,
  elimWrong: true,    // round 3: wrong answer eliminates
  penalty: false,     // round 1: wrong answer costs points
  timer: { running: false, endsAt: 0, remaining: 30000 },
  q: null,            // round 1 tile {c,i}
  qi: -1,             // question index for rounds 2-5
  used: {},
  buzz: [],
  answers: {},        // pid -> value for current question
  r5: {},             // qi -> {pid: optIndex}
  open: false,
  revealed: false,
  last: null,         // result of last reveal
  r5grid: null,
  matches: [],
  finalists: [],
  fin: {},            // pid -> {ms, endsAt|null}
  seq: 0,
});

const clamp = (n) => Math.max(0, n);
const pts = (s, pid, d) => { if (s.players[pid]) s.players[pid].score += d; };

export class Game {
  constructor(state) { this.s = state || fresh(); this.undo = []; }

  // ---------- helpers ----------
  snapshot() { this.undo.push(JSON.stringify(this.s)); if (this.undo.length > 40) this.undo.shift(); }
  teamOf(pid) { const t = this.s.teams.find((t) => t.includes(pid)); return t || [pid]; }
  questionList(round) { return { 2: Q.tf, 3: Q.taller, 4: Q.guess, 5: Q.film }[round] || []; }
  secs(round) { return (Q.seconds[round] || 20) * 1000; }

  startTimer(now) { const t = this.s.timer; if (t.running) return; t.running = true; t.endsAt = now + t.remaining; }
  pauseTimer(now) { const t = this.s.timer; if (!t.running) return; t.remaining = clamp(t.endsAt - now); t.running = false; }
  resetTimer(ms) { this.s.timer = { running: false, endsAt: 0, remaining: ms }; }
  addTime(ms, now) { const t = this.s.timer; if (t.running) t.endsAt += ms; else t.remaining = clamp(t.remaining + ms); }

  newQuestion(now) {
    const s = this.s;
    s.buzz = []; s.answers = {}; s.open = true; s.revealed = false; s.last = null;
    this.resetTimer(this.secs(s.round));
    this.startTimer(now);
  }

  canAnswer(now) {
    const s = this.s;
    return s.open && !s.locked && !(s.timer.running && now >= s.timer.endsAt);
  }

  // ---------- connection / players ----------
  hello(meta, m) {
    const s = this.s;
    if (m.role === 'host' || m.role === 'presenter') {
      if (m.pin !== PIN) return { err: 'badpin' };
      meta.role = m.role; return {};
    }
    if (m.role === 'player') {
      let p = m.pid && s.players[m.pid];
      if (!p) {
        const realName = String(m.realName || '').trim().slice(0, 40);
        const gameName = String(m.gameName || '').trim().slice(0, 20);
        if (!realName || !gameName) return { err: 'nojoin' };
        const pid = 'p' + Math.random().toString(36).slice(2, 8);
        p = { id: pid, realName, gameName, score: 0, elim: false };
        s.players[pid] = p;
      }
      meta.role = 'player'; meta.pid = p.id;
      return { joined: p.id };
    }
    return { err: 'badrole' };
  }

  // ---------- messages ----------
  handle(meta, m, now) {
    const s = this.s;
    if (meta.role === 'player') return this.playerAct(meta.pid, m, now);
    if (meta.role === 'host') return this.hostAct(m, now);
    return false;
  }

  playerAct(pid, m, now) {
    const s = this.s; const p = s.players[pid];
    if (!p) return false;
    if (m.t === 'pick') { s.picks[pid] = m.pid && s.players[m.pid] && m.pid !== pid ? m.pid : null; return true; }
    if (p.elim && s.round !== 0) return false;
    if (m.t === 'buzz') {
      if (s.round !== 1 || !this.canAnswer(now) || s.buzz.includes(pid) || p.elim) return false;
      s.buzz.push(pid); return true;
    }
    if (m.t === 'answer') {
      if (![2, 3, 4, 5].includes(s.round) || !this.canAnswer(now)) return false;
      if (s.round === 5 ? s.revealed : false) return false;
      let v = m.v;
      if (s.round === 2) v = v === true; else if (s.round === 3) v = v === 'a' ? 'a' : 'b';
      else if (s.round === 4) { v = Number(v); if (!isFinite(v)) return false; }
      else if (s.round === 5) { v = Number(v); }
      s.answers[pid] = v;
      if (s.round === 5) { (s.r5[s.qi] = s.r5[s.qi] || {})[pid] = v; }
      return true;
    }
    return false;
  }

  hostAct(m, now) {
    const s = this.s;
    const mutating = !['undo', 'tick'].includes(m.t);
    if (mutating) this.snapshot();
    if (['tile', 'openQ', 'startRound', 'finalize6', 'draw'].includes(m.t)) s.intro = false;
    switch (m.t) {
      case 'startRound': return true;
      case 'undo': { const j = this.undo.pop(); if (j) { this.s = JSON.parse(j); } return true; }
      case 'round': s.round = m.n; s.intro = m.n >= 1; if (m.n !== 7) for (const p of Object.values(s.players)) p.elim = false; s.q = null; s.qi = -1; s.open = false; s.revealed = false; s.buzz = []; s.answers = {}; s.last = null; this.resetTimer(this.secs(m.n)); return true;
      case 'tile': {
        if (s.round !== 1) return false;
        const key = m.c + '-' + m.i;
        if (s.used[key]) { // already played: show it closed, read-only
          if (s.q && s.q.c === m.c && s.q.i === m.i) return false;
          s.q = { c: m.c, i: m.i, done: true }; s.open = false; s.revealed = true; s.buzz = []; s.answers = {}; s.last = null; this.resetTimer(0); return true;
        }
        s.q = { c: m.c, i: m.i }; s.used[key] = true; this.newQuestion(now); return true;
      }
      case 'openQ': s.qi = m.qi; this.newQuestion(now); return true;
      case 'judge': { // round 1
        if (s.round !== 1 || !s.q || s.q.done) return false;
        const who = s.buzz[0]; const val = (s.q.i + 1) * 10;
        if (m.ok) { if (who) for (const x of this.teamOf(who)) pts(s, x, val); s.open = false; s.revealed = true; this.pauseTimer(now); s.last = { who, ok: true, val }; }
        else { if (who) { if (s.penalty) for (const x of this.teamOf(who)) pts(s, x, -val / 2); s.buzz.shift(); s.last = { who, ok: false }; } }
        return true;
      }
      case 'closeQ': { if (s.round !== 1) return false; s.q = null; s.open = false; s.revealed = false; s.buzz = []; s.last = null; this.resetTimer(this.secs(1)); return true; }
      case 'resetQ': { if (s.round !== 1) return false; s.used = {}; s.q = null; s.open = false; s.revealed = false; s.buzz = []; s.last = null; this.resetTimer(this.secs(1)); return true; }
      case 'reveal': return this.reveal(now);
      case 'award': { // round 4 winner
        pts(s, m.pid, m.d ?? Q.points.guess); s.last = { winner: m.pid }; return true;
      }
      case 'finalize5': return this.finalize5();
      case 'finalize6': {
        const top = Object.values(s.players).filter((p) => !p.elim).sort((a, b) => b.score - a.score).slice(0, 4).map((p) => p.id);
        s.finalists = top; for (const p of Object.values(s.players)) p.elim = !top.includes(p.id);
        s.fin = Object.fromEntries(top.map((id) => [id, { ms: 60000, endsAt: null }]));
        return true;
      }
      case 'draw': {
        const top = (s.finalists.length ? s.finalists : Object.values(s.players).sort((a, b) => b.score - a.score).slice(0, 4).map((p) => p.id)).slice();
        const live = top.length ? top : [];
        for (let i = live.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [live[i], live[j]] = [live[j], live[i]]; }
        s.matches = [];
        for (let i = 0; i + 1 < live.length; i += 2) s.matches.push([live[i], live[i + 1]]);
        return true;
      }
      case 'draw6': { // top 4 by score for round 6 (before finalize)
        const top = Object.values(s.players).filter((p) => !p.elim).sort((a, b) => b.score - a.score).slice(0, 4).map((p) => p.id);
        for (let i = top.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [top[i], top[j]] = [top[j], top[i]]; }
        s.matches = []; for (let i = 0; i + 1 < top.length; i += 2) s.matches.push([top[i], top[i + 1]]);
        return true;
      }
      case 'score': pts(s, m.pid, Number(m.d) || 0); return true;
      case 'elim': if (s.players[m.pid]) s.players[m.pid].elim = !!m.v; return true;
      case 'kick': delete s.players[m.pid]; s.teams = s.teams.map((t) => t.filter((x) => x !== m.pid)).filter((t) => t.length); s.pairs = s.pairs.map((t) => t.filter((x) => x !== m.pid)).filter((t) => t.length); return true;
      case 'team': { const g = (m.kind === 'pairs' ? s.pairs : s.teams); const ids = [...new Set((m.ids || []).filter((x) => s.players[x]))];
        if (ids.length < 1 || ids.length > 2) return false;
        if (ids.some((x) => g.some((t) => t.includes(x)))) return false; // already on a team: unteam first
        g.push(ids); return true; }
      case 'unteam': { const g = (m.kind === 'pairs' ? s.pairs : s.teams); g.splice(m.i, 1); return true; }
      case 'timer': {
        if (m.op === 'start') this.startTimer(now); else if (m.op === 'pause') this.pauseTimer(now);
        else if (m.op === 'add') this.addTime(m.ms, now); else if (m.op === 'reset') this.resetTimer(m.ms ?? this.secs(s.round));
        return true;
      }
      case 'fin': { const f = s.fin[m.pid]; if (!f) return false;
        if (m.op === 'start' && !f.endsAt) f.endsAt = now + f.ms;
        else if (m.op === 'pause' && f.endsAt) { f.ms = clamp(f.endsAt - now); f.endsAt = null; }
        else if (m.op === 'add') { if (f.endsAt) f.endsAt += m.ms; else f.ms = clamp(f.ms + m.ms); }
        else if (m.op === 'reset') { f.ms = m.ms ?? 60000; f.endsAt = null; }
        return true; }
      case 'lock': s.locked = !!m.v; return true;
      case 'open': s.open = !!m.v; return true;
      case 'cfg': if (m.k === 'elimWrong' || m.k === 'penalty') s[m.k] = !!m.v; return true;
      case 'clearBuzz': s.buzz = []; return true;
      case 'reset': { const keep = Object.values(s.players).map((p) => ({ ...p, score: 0, elim: false })); this.s = fresh(); for (const p of keep) this.s.players[p.id] = p; return true; }
      case 'wipe': this.s = fresh(); return true;
    }
    return false;
  }

  reveal(now) {
    const s = this.s; const r = s.round;
    if (s.revealed) return false;
    s.open = false; s.revealed = true; this.pauseTimer(now);
    const live = Object.values(s.players).filter((p) => !p.elim);
    if (r === 2) {
      const q = Q.tf[s.qi]; if (!q) return false;
      const correct = [], wrong = [], none = [];
      for (const p of live) { if (!(p.id in s.answers)) none.push(p.id); else if (s.answers[p.id] === q.a) { correct.push(p.id); pts(s, p.id, Q.points.tf); } else wrong.push(p.id); }
      s.last = { correct, wrong, none };
    } else if (r === 3) {
      const q = Q.taller[s.qi]; if (!q) return false;
      const correct = [], wrong = [], none = [], out = [];
      for (const p of live) {
        if (!(p.id in s.answers)) { none.push(p.id); continue; }
        if (s.answers[p.id] === q.ans) { correct.push(p.id); pts(s, p.id, Q.points.taller); }
        else { wrong.push(p.id); if (s.elimWrong) { p.elim = true; out.push(p.id); } }
      }
      s.last = { correct, wrong, none, out };
    } else if (r === 4) { s.last = { answers: { ...s.answers } }; }
    else if (r === 5) { s.last = { shown: true }; }
    return true;
  }

  finalize5() {
    const s = this.s; const grid = [];
    const solos = Object.keys(s.players).filter((id) => !s.pairs.some((t) => t.includes(id))).map((id) => [id]);
    for (const pair of [...s.pairs, ...solos]) {
      let delta = 0; const per = [];
      Q.film.forEach((q, qi) => {
        const ok = pair.map((id) => (s.r5[qi] || {})[id] === q.ans);
        const good = ok.filter(Boolean).length;
        const code = good === pair.length ? 'TT' : good === 0 ? 'FF' : 'TF';
        per.push(code);
        if (code === 'TT') delta += Q.points.pairBoth; else if (code === 'FF') delta += Q.points.pairNone;
      });
      for (const id of pair) pts(s, id, delta);
      grid.push({ pair, per, delta });
    }
    s.r5grid = grid; return true;
  }

  // ---------- per-role view ----------
  view(meta, now) {
    const s = this.s; const role = meta.role; const host = role === 'host';
    const online = new Set(this.onlineIds || []);
    const players = Object.values(s.players).map((p) => ({
      id: p.id, gameName: p.gameName, realName: host ? p.realName : undefined, score: p.score, elim: p.elim, online: online.has(p.id),
    }));
    const v = {
      t: 'state', now, role, pid: meta.pid || null, rounds: ROUNDS, rules: RULES[s.round] || [], intro: !!s.intro, round: s.round, players, teams: s.teams,
      locked: s.locked, open: s.open, revealed: s.revealed, timer: s.timer, buzz: s.buzz, qi: s.qi, q: s.q, used: s.used,
      finalists: s.finalists, matches: s.matches, fin: s.fin, last: s.last, r5grid: s.r5grid,
      answeredCount: Object.keys(s.answers).length,
    };
    if (host) { Object.assign(v, { pairs: s.pairs, picks: s.picks, elimWrong: s.elimWrong, penalty: s.penalty, cfg: { total: { 2: Q.tf.length, 3: Q.taller.length, 4: Q.guess.length, 5: Q.film.length } } }); }
    if (role === 'player') { v.myAnswer = s.answers[meta.pid]; v.myPick = s.picks[meta.pid] ?? null; }
    // grid content: public structure, hide answers
    v.grid = Q.grid.cats.map((c, ci) => ({ name: c.name, n: c.qs.length }));
    // current question projection
    let cq = null; const r = s.round;
    if (r === 1 && s.q) { const e = Q.grid.cats[s.q.c].qs[s.q.i]; cq = { text: e.q, cat: Q.grid.cats[s.q.c].name, val: (s.q.i + 1) * 10 }; if (host || s.revealed) cq.a = e.a; }
    else if (r === 2 && s.qi >= 0) { const e = Q.tf[s.qi]; cq = { text: e.q }; if (host || s.revealed) cq.a = e.a; }
    else if (r === 3 && s.qi >= 0) { const e = Q.taller[s.qi]; cq = { a: e.a, b: e.b }; if (host || s.revealed) cq.ans = e.ans; }
    else if (r === 4 && s.qi >= 0) { const e = Q.guess[s.qi]; cq = { text: e.q }; if (host || s.revealed) cq.ans = e.ans; }
    else if (r === 5 && s.qi >= 0) { const e = Q.film[s.qi]; cq = { cast: e.cast, opts: e.opts }; if (host || s.revealed) cq.ans = e.ans; }
    v.cq = cq;
    // answers visibility
    if (host || (s.revealed && role === 'presenter')) v.answers = s.answers;
    if (host) {
      v.bank = { grid: Q.grid.cats.map((c) => ({ name: c.name, qs: c.qs })), tf: Q.tf, taller: Q.taller, guess: Q.guess, film: Q.film };
      v.r5answered = Object.fromEntries(Object.entries(s.r5).map(([k, o]) => [k, Object.keys(o).length]));
    }
    return v;
  }
}
