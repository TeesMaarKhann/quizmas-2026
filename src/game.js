import Q from './questions.js';

export const PIN = '7747';
export const ROUNDS = ['Lobby', 'Griddle', 'Dino-mite or Dino-might-not', 'Foot Fetish', 'Guestimates', 'Blind Date', 'Girls do it so do Boys', 'Finale'];

export const fresh = () => ({
  round: 0,
  players: {},
  teams: [],          // round 1 teams [[pid,pid],..] (public)
  pairs: [],          // round 5 secret pairs
  picks: {},          // pid -> preferred partner pid
  locked: false,
  elimWrong: true,    // round 3: wrong answer eliminates
  timer: { running: false, endsAt: 0, remaining: 180000 },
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
  r5rev: {},          // pair index -> { p: partners revealed, a: answers revealed }
  guideOpen: false,   // host opened the Newlywed Guide: also shown as a pop-up on the presenter screen
  guideSeq: 0,
  helpersOn: false,   // Finale: the helper twist is only live once the host opens the Newlywed Guide note for the Finale
  helpers: {},        // Finale: finalist pid -> helper pid (a player who is out), shown as a smaller face under the finalist
  asked: {},          // rounds 2-5: which questions have been revealed (the host's question list fades them)
  winner: null,       // Finale: the winner the host picked (the presenter then shows only them)
  intro: false,       // true = the round's intro and rules are on screen
  r5cur: null,        // pair index currently on the presenter screen
  matches: [],
  finalists: [],
  fin: {},            // pid -> {ms, endsAt|null}
  seq: 0,
});

const clamp = (n) => Math.max(0, n);
const pts = (s, pid, d) => { if (s.players[pid]) s.players[pid].score += d; };

export class Game {
  constructor(state) { this.s = state || fresh(); this.undo = []; this.photos = new Set(); this.build = 0; } // photos: names of the player photos that exist in public/img, so screens only ask for photos that are really there

  // ---------- helpers ----------
  photoFor(p) {
    const f = String(p.realName || '').trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const k of [f, String(p.gameName || '').toLowerCase().replace(/[^a-z0-9]/g, '')]) if (k && this.photos.has(k)) return 'img/' + k + '.jpg?v=' + this.build;
    return undefined;
  }
  snapshot() { this.undo.push(JSON.stringify(this.s)); if (this.undo.length > 40) this.undo.shift(); }
  teamOf(pid) { const t = this.s.teams.find((t) => t.includes(pid)); return t || [pid]; }
  questionList(round) { return { 2: Q.tf, 3: Q.taller, 4: Q.guess, 5: Q.film }[round] || []; }
  secs(round) { return (Q.seconds[round] || 0) * 1000; } // 0 = this round has no timer

  startTimer(now) { const t = this.s.timer; if (t.running) return; t.running = true; t.endsAt = now + t.remaining; }
  pauseTimer(now) { const t = this.s.timer; if (!t.running) return; t.remaining = clamp(t.endsAt - now); t.running = false; }
  resetTimer(ms) { this.s.timer = { running: false, endsAt: 0, remaining: ms }; }
  addTime(ms, now) { const t = this.s.timer; if (t.running) t.endsAt = Math.max(t.endsAt, now) + ms; else t.remaining = clamp(t.remaining + ms); }

  // Round 5: anyone without a partner plays as a pair of one, so nobody is left out
  ensureR5Solo() { const s = this.s; const used = new Set(s.pairs.flat()); for (const id of Object.keys(s.players)) if (!used.has(id)) s.pairs.push([id]); }

  // Blind Date pairs are fixed once any of its answers has been revealed: changing them afterwards could score a player twice
  pairsLocked() { const s = this.s; return !!(s.asked?.[5]?.length || Object.keys(s.r5rev || {}).length); }

  newQuestion(now) {
    const s = this.s;
    s.buzz = []; s.wrongBy = []; s.answers = {}; s.open = true; s.revealed = false; s.last = null;
    this.resetTimer(this.secs(s.round));
    if (this.secs(s.round) > 0) this.startTimer(now);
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
      const norm = (x) => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
      // Same real name = same person: bring back their existing profile (score, partner, game name) instead of making a new one.
      if (!p && norm(m.realName)) p = Object.values(s.players).find((x) => norm(x.realName) === norm(m.realName));
      if (!p) {
        const realName = String(m.realName || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        const gameName = String(m.gameName || '').trim().slice(0, 20);
        if (!realName) return { err: 'nojoin' };
        if (!gameName) return { err: 'needgame' };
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
      // The phone stamps the tap with its server-synced clock (ct); the server trusts it only
      // within 1.5s of arrival, then orders buzzes by that stamp (accurate to a few ms, not by network lag).
      const stamp = typeof m.ct === 'number' && m.ct <= now && m.ct >= now - 1500 ? m.ct : now;
      if (s.round !== 1 || !this.canAnswer(stamp) || s.buzz.includes(pid) || (s.wrongBy || []).includes(pid) || p.elim) return false; // already answered wrong on this question: no second go
      s.buzzT = s.buzzT || {}; s.buzzT[pid] = stamp;
      const at = s.buzz.findIndex((x) => (s.buzzT[x] ?? 0) > stamp);
      if (at < 0) s.buzz.push(pid); else s.buzz.splice(at, 0, pid);
      return true;
    }
    if (m.t === 'answer') {
      if (![2, 3, 4, 5].includes(s.round) || !this.canAnswer(now)) return false;
      if (s.round === 5 ? s.revealed : false) return false;
      if (s.round === 5 && !s.pairs.flat().includes(pid)) s.pairs.push([pid]); // a late joiner still plays, on their own
      if ((s.round === 2 || s.round === 3) && pid in s.answers) return false; // first answer is final in rounds 2 and 3
      let v = m.v;
      if (s.round === 2) v = v === true; else if (s.round === 3) v = v === 'a' ? 'a' : 'b';
      else if (s.round === 4) { v = String(v ?? '').trim().slice(0, 60); if (!v) return false; } // vibe round: any text
      else if (s.round === 5) { v = Number(v); }
      s.answers[pid] = v;
      if (s.round === 5) { (s.r5[s.qi] = s.r5[s.qi] || {})[pid] = v; }
      return true;
    }
    return false;
  }

  // A host action only enters the undo history when it actually changed something, so Undo never "does nothing" after a stray double-tap.
  hostAct(m, now) {
    const mutating = !['undo', 'tick', 'guide'].includes(m.t);
    const before = mutating ? JSON.stringify(this.s) : null;
    const ok = this.hostRun(m, now);
    if (ok && before) { this.undo.push(before); if (this.undo.length > 40) this.undo.shift(); }
    return ok;
  }

  notesFor(r) { return [].concat((Q.guides || {})[r] || []).filter(Boolean); }

  hostRun(m, now) {
    const s = this.s;
    if (m.kind === 'pairs' && ['team', 'unteam', 'autopair', 'solo', 'clearteams'].includes(m.t) && this.pairsLocked()) return false;
    switch (m.t) {
      case 'undo': {
        const j = this.undo.pop(); if (!j) return true;
        const joined = Object.values(s.players); this.s = JSON.parse(j);
        // anyone who joined after that tap stays in (unless the restored game already has them under the same real name)
        const names = new Set(Object.values(this.s.players).map((p) => p.realName.toLowerCase()));
        for (const p of joined) if (!this.s.players[p.id] && !names.has(p.realName.toLowerCase())) this.s.players[p.id] = p;
        return true;
      }
      case 'round': // elimination in round 3 only lasts for round 3: everyone is back from round 4 on
        if (m.from !== undefined && m.from !== s.round) return false; // a double-tap on "Next round" must not skip a round
        if (!(m.n >= 0 && m.n < ROUNDS.length)) return false;
        if (s.round === 3 && m.n !== 3) for (const p of Object.values(s.players)) if (p.elimR3) { p.elim = false; delete p.elimR3; }
        s.guideOpen = false; s.helpersOn = false; s.winner = null; s.round = m.n; s.r5cur = null; s.intro = m.n >= 1; s.q = null; s.qi = -1; s.open = false; s.revealed = false; s.buzz = []; s.answers = {}; s.last = null; this.resetTimer(this.secs(m.n)); return true;
      case 'guide': { // Newlywed Guide pop-up on the presenter screen: m.v = the note number to show (0, 1, ...), or false to close
        const n = this.notesFor(s.round).length; const i = m.v === true ? 0 : Number.isInteger(m.v) ? m.v : -1;
        const open = i >= 0 && i < n ? i : false;
        if (open !== false && s.guideOpen !== open) s.guideSeq = (s.guideSeq || 0) + 1;
        s.guideOpen = open; if (open !== false && s.round === 7) s.helpersOn = true; return true;
      }
      case 'helperson': s.helpersOn = !!m.v; return true;
      case 'intro': s.intro = !!m.v; return true; // host shows / hides the intro and rules
      case 'tile': {
        if (s.round !== 1 || s.q) return false; // finish the open question first
        s.intro = false; s.q = { c: m.c, i: m.i }; s.used[m.c + '-' + m.i] = true; this.newQuestion(now); return true;
      }
      case 'finalist': { // host hand-picks who plays the Finale
        if (!s.players[m.pid]) return false;
        s.finalists = s.finalists.filter((x) => x !== m.pid); if (m.v) s.finalists.push(m.pid); return true;
      }
      case 'closeQ': // round 1: put the question away and show the grid again
        if (s.round !== 1) return false;
        this.pauseTimer(now); s.q = null; s.open = false; s.revealed = false; s.buzz = []; s.wrongBy = []; s.last = null; return true;
      case 'openQ':
        if (m.from !== undefined && m.from !== s.qi) return false; // a double-tap on "Next question" must not skip one
        if (!(m.qi >= 0 && m.qi < this.questionList(s.round).length)) return false;
        s.intro = false; s.qi = m.qi; if (s.round === 5) this.ensureR5Solo(); this.newQuestion(now); return true;
      case 'judge': { // round 1
        if (s.round !== 1 || !s.q || !s.open) return false; // one verdict per question: a double-tap cannot score twice
        const who = s.buzz[0]; const val = (s.q.i + 1) * 10;
        if (m.ok) { if (who) for (const x of this.teamOf(who)) pts(s, x, val); s.open = false; s.revealed = true; this.pauseTimer(now); s.last = { who, ok: true, val }; }
        else { if (who) { s.buzz.shift(); (s.wrongBy = s.wrongBy || []).push(who); s.last = { who, ok: false }; } }
        return true;
      }
      case 'reveal': return this.reveal(now);
      case 'award': { // round 4 winner: one winner per question
        if (s.round !== 4 || !s.revealed || !s.players[m.pid] || (s.last && s.last.winner)) return false;
        pts(s, m.pid, m.d ?? Q.points.guess); s.last = { winner: m.pid }; return true;
      }
      case 'finalize5': return this.finalize5();
      case 'r5partners': { // reveal who a team's partners are
        const i = Number(m.i); if (!s.pairs[i]) return false;
        s.r5rev = s.r5rev || {}; s.r5rev[i] = { ...(s.r5rev[i] || {}), p: true }; s.r5cur = i; return true;
      }
      case 'r5answers': { // reveal a team's answers and add their score (once)
        const i = Number(m.i); if (!s.pairs[i]) return false;
        s.r5rev = s.r5rev || {}; const rv = s.r5rev[i] = { ...(s.r5rev[i] || {}), p: true };
        if (!rv.a) { rv.a = true; for (const id of s.pairs[i]) pts(s, id, this.r5team(i).total); }
        s.r5cur = i; return true;
      }
      case 'r5back': s.r5cur = null; return true;
      case 'finalize6': {
        const top = Object.values(s.players).filter((p) => !p.elim).sort((a, b) => b.score - a.score).slice(0, 4).map((p) => p.id);
        s.finalists = top; for (const p of Object.values(s.players)) p.elim = !top.includes(p.id);
        s.fin = Object.fromEntries(top.map((id) => [id, { ms: 180000, endsAt: null }]));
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
      case 'score': { // round 1: the player's partner gets the same points
        const d = Number(m.d) || 0;
        for (const x of (s.round === 1 ? this.teamOf(m.pid) : [m.pid])) pts(s, x, d);
        return true;
      }
      case 'elim': if (s.players[m.pid]) s.players[m.pid].elim = !!m.v; return true;
      case 'kick': delete s.players[m.pid]; if (s.helpers) { delete s.helpers[m.pid]; for (const k of Object.keys(s.helpers)) if (s.helpers[k] === m.pid) delete s.helpers[k]; } s.teams = s.teams.map((t) => t.filter((x) => x !== m.pid)).filter((t) => t.length); s.pairs = s.pairs.map((t) => t.filter((x) => x !== m.pid)).filter((t) => t.length); return true;
      case 'team': { const g = (m.kind === 'pairs' ? s.pairs : s.teams); const ids = [...new Set(m.ids || [])].filter((x) => s.players[x]); if (ids.length !== 2) return false; // partners are always exactly two, never repeated
        for (const arr of [g]) for (let i = arr.length - 1; i >= 0; i--) { arr[i] = arr[i].filter((x) => !ids.includes(x)); if (!arr[i].length) arr.splice(i, 1); }
        g.push(ids); return true; }
      case 'autopair': { // pair players in one go; with an odd number the last player plays on their own (a team of one)
        const g = m.kind === 'pairs' ? s.pairs : s.teams;
        if (m.all) { g.length = 0; if (m.kind === 'pairs') { s.r5rev = {}; s.r5cur = null; } }
        
        const used = new Set(g.flat()); const ids = Object.keys(s.players).filter((id) => !used.has(id));
        for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
        for (let i = 0; i + 1 < ids.length; i += 2) g.push([ids[i], ids[i + 1]]);
        if (ids.length % 2) g.push([ids[ids.length - 1]]);
        return true;
      }
      case 'solo': { // a player plays on their own (a team of one)
        if (!s.players[m.pid]) return false; const g = m.kind === 'pairs' ? s.pairs : s.teams;
        for (let i = g.length - 1; i >= 0; i--) { g[i] = g[i].filter((x) => x !== m.pid); if (!g[i].length) g.splice(i, 1); }
        g.push([m.pid]); return true;
      }
      case 'clearteams': { if (m.kind === 'pairs') { s.pairs.length = 0; s.r5rev = {}; s.r5cur = null; } else s.teams.length = 0; return true; }
      case 'helper': { // Finale: give a finalist a helper (or remove it with hid null); a helper only helps one finalist
        const hp = s.helpers = s.helpers || {};
        if (!s.players[m.fid] || m.fid === m.hid) return false;
        if (m.hid === null || m.hid === undefined) { delete hp[m.fid]; return true; }
        if (!s.players[m.hid]) return false;
        for (const k of Object.keys(hp)) if (hp[k] === m.hid) delete hp[k];
        hp[m.fid] = m.hid; return true;
      }
      case 'autohelpers': { // fill the finalists who have no helper yet with random players who are not finalists
        const hp = s.helpers = s.helpers || {}; if (m.all) for (const k of Object.keys(hp)) delete hp[k];
        const fin = s.finalists.filter((x) => s.players[x]); const used = new Set(Object.values(hp));
        const pool = Object.keys(s.players).filter((x) => !fin.includes(x) && !used.has(x));
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        for (const f of fin) if (!hp[f] && pool.length) hp[f] = pool.pop();
        return true;
      }
      case 'clearhelpers': s.helpers = {}; return true;
      case 'winner': { // Finale: pick (or clear) the winner
        if (m.pid === null || m.pid === undefined) { s.winner = null; return true; }
        if (!s.players[m.pid]) return false; s.winner = m.pid; return true;
      }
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
        else if (m.op === 'reset') { f.ms = m.ms ?? 180000; f.endsAt = null; }
        return true; }
      case 'lock': s.locked = !!m.v; return true;
      case 'open': s.open = !!m.v; return true;
      case 'cfg': if (m.k === 'elimWrong') s[m.k] = !!m.v; return true;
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
    if (r >= 2 && r <= 5 && s.qi >= 0) { const a = ((s.asked = s.asked || {})[r] = s.asked[r] || []); if (!a.includes(s.qi)) a.push(s.qi); }
    const live = Object.values(s.players).filter((p) => !p.elim);
    if (r === 1) { s.last = s.last || { shown: true }; }
    else if (r === 2) {
      const q = Q.tf[s.qi]; if (!q) return false;
      const correct = [], wrong = [], none = [];
      for (const p of live) { if (!(p.id in s.answers)) none.push(p.id); else if (s.answers[p.id] === q.a) { correct.push(p.id); pts(s, p.id, Q.points.tf); } else wrong.push(p.id); }
      s.last = { correct, wrong, none };
    } else if (r === 3) {
      const q = Q.taller[s.qi]; if (!q) return false;
      const correct = [], wrong = [], none = [], out = [];
      for (const p of live) {
        if (!(p.id in s.answers)) { none.push(p.id); if (s.elimWrong) { p.elim = true; p.elimR3 = true; out.push(p.id); } continue; } // no answer in time = eliminated too
        if (s.answers[p.id] === q.ans) { correct.push(p.id); pts(s, p.id, Q.points.taller); }
        else { wrong.push(p.id); if (s.elimWrong) { p.elim = true; p.elimR3 = true; out.push(p.id); } }
      }
      s.last = { correct, wrong, none, out };
    } else if (r === 4) { s.last = { answers: { ...s.answers } }; }
    else if (r === 5) { s.last = { shown: true }; }
    return true;
  }

  // Round 5 results for one pair: each question's two answers, a code (TT / TF / FF) and the pair's points.
  r5team(i) {
    const s = this.s; const pair = s.pairs[i] || []; let total = 0;
    const rows = Q.film.map((q, qi) => {
      const ans = pair.map((id) => (s.r5[qi] || {})[id]);
      const ok = ans.map((a) => a === q.ans); const good = ok.filter(Boolean).length;
      const code = good === pair.length ? 'TT' : good === 0 ? 'FF' : 'TF';
      const pt = code === 'TT' ? Q.points.pairBoth : code === 'FF' && pair.length > 1 ? Q.points.pairNone : 0; total += pt; // a player on their own never loses points
      return { q: q.q, correct: q.opts[q.ans], ans: ans.map((a) => (a === undefined ? null : q.opts[a])), ok, pt };
    });
    return { rows, total };
  }

  finalize5() {
    const s = this.s; const grid = [];
    for (const pair of s.pairs) {
      let delta = 0; const per = [];
      Q.film.forEach((q, qi) => {
        const ok = pair.map((id) => (s.r5[qi] || {})[id] === q.ans);
        const good = ok.filter(Boolean).length;
        const code = good === pair.length ? 'TT' : good === 0 ? 'FF' : 'TF';
        per.push(code);
        if (code === 'TT') delta += Q.points.pairBoth; else if (code === 'FF' && pair.length > 1) delta += Q.points.pairNone;
      });
      for (const id of pair) pts(s, id, delta);
      grid.push({ pair, per, delta });
    }
    s.r5grid = grid; return true;
  }

  // ---------- per-role view ----------
  view(meta, now) {
    const s = this.s; const role = meta.role; const host = role === 'host';
    if (role === 'player' && !s.players[meta.pid]) return { t: 'gone' }; // kicked or wiped
    const online = new Set(this.onlineIds || []);
    const mates = role === 'player' ? new Set(this.teamOf(meta.pid)) : new Set(); // a player also gets their teammate's photo
    const wn = s.round === 7 ? s.winner : null;
    const players = Object.values(s.players).map((p) => ({
      id: p.id, gameName: p.gameName, realName: host ? p.realName : undefined, photo: (role === 'presenter' || p.id === meta.pid || mates.has(p.id) || p.id === wn) ? this.photoFor(p) : undefined, score: p.score, elim: p.elim, online: online.has(p.id),
    }));
    const v = {
      t: 'state', now, role, pid: meta.pid || null, rounds: ROUNDS, round: s.round, players, teams: s.teams,
      locked: s.locked, open: s.open, revealed: s.revealed, timer: s.timer, buzz: s.buzz, qi: s.qi, q: s.q, used: s.used,
      winner: wn, helpersOn: s.round === 7 && !!s.helpersOn, helpers: s.round === 7 && s.helpersOn ? (s.helpers || {}) : {}, finalists: s.finalists, matches: s.matches, fin: s.fin, last: s.last, r5grid: s.r5grid,
      answeredCount: Object.keys(s.answers).length,
    };
    if (host) { Object.assign(v, { pairsLocked: this.pairsLocked(), pairs: s.pairs, picks: s.picks, elimWrong: s.elimWrong, cfg: { total: { 2: Q.tf.length, 3: Q.taller.length, 4: Q.guess.length, 5: Q.film.length } } }); }
    if (role === 'player') { v.myWrong = (s.wrongBy || []).includes(meta.pid); v.myAnswer = s.answers[meta.pid]; v.myPick = s.picks[meta.pid] ?? null; }
    // grid content: public structure, hide answers
    v.grid = Q.grid.cats.map((c, ci) => ({ name: c.name, n: c.qs.length }));
    // current question projection
    let cq = null; const r = s.round;
    if (r === 1 && s.q) { const e = Q.grid.cats[s.q.c].qs[s.q.i]; cq = { text: e.q, cat: Q.grid.cats[s.q.c].name, val: (s.q.i + 1) * 10 }; if (host || s.revealed) cq.a = e.a; }
    else if (r === 2 && s.qi >= 0) { const e = Q.tf[s.qi]; cq = { text: e.q }; if (host || s.revealed) cq.a = e.a; }
    else if (r === 3 && s.qi >= 0) { const e = Q.taller[s.qi]; cq = { a: e.a, b: e.b }; if (host || s.revealed) cq.ans = e.ans; }
    else if (r === 4 && s.qi >= 0) { const e = Q.guess[s.qi]; cq = { text: e.q }; if (host || s.revealed) cq.ans = e.ans; }
    else if (r === 5 && s.qi >= 0) { const e = Q.film[s.qi]; cq = { q: e.q, opts: e.opts }; if (host || s.revealed) cq.ans = e.ans; }
    if (s.intro && Q.intros && Q.intros[r]) v.introText = Q.intros[r];
    v.intro = !!s.intro;
    // Newlywed Guide: always sent to the host; sent to the presenter only while the host has it open
    const notes = this.notesFor(r); const gi = s.guideOpen === true ? 0 : Number.isInteger(s.guideOpen) ? s.guideOpen : -1;
    const gopen = gi >= 0 && gi < notes.length;
    v.guideOpen = gopen; v.guideSeq = s.guideSeq || 0; v.guideIdx = gopen ? gi : -1;
    if (host) { v.notes = notes; v.guide = notes.join('\n\n'); }
    else if (role === 'presenter' && gopen) { v.guide = notes[gi]; v.guideN = notes.length; }
    v.cq = cq;
    // Finale puzzle: on the big screen and phones once the host starts the round; only the host gets the answer
    if (r === 7) { const { title, story, rule, mission } = Q.puzzle; v.puzzleIntro = { title, story, rule, mission }; }
    if (r === 7 && (host || !s.intro)) { const { answer, ...open } = Q.puzzle; v.puzzle = host ? { ...open, answer } : open; }
    // answers visibility
    if (host || (s.revealed && role === 'presenter')) v.answers = s.answers;
    if (host) {
      if (!meta.bankSent) { meta.bankSent = true; v.bank = { grid: Q.grid.cats.map((c) => ({ name: c.name, qs: c.qs })), tf: Q.tf, taller: Q.taller, guess: Q.guess, film: Q.film }; } // the question bank is large: send it once per host connection, the page keeps it
      v.asked = (s.asked || {})[s.round] || [];
      v.r5answered = Object.fromEntries(Object.entries(s.r5).map(([k, o]) => [k, Object.keys(o).length]));
    }
    if (role === 'presenter' && s.round === 3 && !meta.preSent) { meta.preSent = true; v.preload = [...new Set(Q.taller.flatMap((e) => [e.a, e.b]))]; } // lets the big screen fetch the Round 3 photos before they are needed
    // Round 5 team-by-team reveal (pairs stay secret until the host reveals them)
    if (s.round === 5 && s.pairs.length) {
      const rev = s.r5rev || {}; const nm = (id) => (s.players[id] ? s.players[id].gameName : '?');
      if (host || role === 'presenter') {
        v.r5 = { cur: s.r5cur, teams: s.pairs.map((pr, i) => { const r = rev[i] || {}; return { i, p: !!r.p, a: !!r.a, names: host || r.p ? pr.map(nm) : null, total: r.a ? this.r5team(i).total : null }; }) };
        const c = s.r5cur;
        if (c !== null && c !== undefined && s.pairs[c] && (rev[c] || {}).p) { v.r5.show = { i: c, names: s.pairs[c].map(nm), a: !!(rev[c] || {}).a }; if (v.r5.show.a) Object.assign(v.r5.show, this.r5team(c)); }
      } else if (role === 'player') {
        const i = s.pairs.findIndex((pr) => pr.includes(meta.pid)); const r = rev[i] || {};
        if (i >= 0 && r.p) { const pr = s.pairs[i]; const me = pr.indexOf(meta.pid);
          const solo = pr.length < 2; v.r5me = { partner: solo ? null : nm(pr[1 - me]), solo, a: !!r.a }; if (r.a) { const t = this.r5team(i); v.r5me.total = t.total; v.r5me.rows = t.rows.map((x) => ({ q: x.q, correct: x.correct, mine: x.ans[me], theirs: solo ? null : x.ans[1 - me], mineOk: x.ok[me], theirsOk: solo ? null : x.ok[1 - me], pt: x.pt })); } }
      }
    }
    return v;
  }
}
