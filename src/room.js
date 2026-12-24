import { Game } from './game.js';
import assets, { BUILD } from './assets.gen.js';

// Player photos that exist in public/img (names only): screens ask for a photo only if it is really there.
const PHOTOS = new Set(Object.keys(assets).filter((k) => /^\/img\/[a-z0-9]+\.jpg$/.test(k)).map((k) => k.slice(5, -4)));

// One Durable Object holds the whole game. Every device (phones, presenter laptop, host iPad)
// connects to it over a WebSocket; the state is persisted so a crash/refresh loses nothing.
const STALE_MS = 75000; // a device that has sent nothing for this long (phones ping every ~20s) counts as offline, even if its connection never closed cleanly

export class Room {
  constructor(state) {
    this.ctx = state;
    this.socks = new Map();
    this.game = null;
    this.sig = '';
    this.timer = null;
  }

  // Load once, even if many phones reconnect at the same moment (e.g. right after a deploy): a second load would throw away changes made in between.
  load() {
    this.loading = this.loading || (async () => { const g = new Game(await this.ctx.storage.get('s')); g.photos = PHOTOS; g.build = BUILD; this.game = g; })();
    return this.loading;
  }

  async fetch() {
    await this.load();
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    server.accept();
    const meta = { role: null, pid: null, seen: Date.now() };
    this.socks.set(server, meta);
    if (!this.timer) this.timer = setInterval(() => { if (this.game && this.socks.size && this.onlineIds().join() !== this.sig) this.broadcast(); }, 5000); // tell everyone when a phone goes quiet
    server.addEventListener('message', (e) => this.onMessage(server, meta, e.data));
    const drop = () => { if (this.socks.delete(server)) this.broadcast(); };
    server.addEventListener('close', drop);
    server.addEventListener('error', drop);
    return new Response(null, { status: 101, webSocket: client });
  }

  async onMessage(ws, meta, raw) {
    await this.load();
    let m; try { m = JSON.parse(raw); } catch { return; }
    const now = Date.now(); meta.seen = now;
    if (m.t === 'ping') { ws.send(JSON.stringify({ t: 'pong', c: m.c, s: now })); return; } // clock sync for the buzzer
    if (m.t === 'hello') {
      const r = this.game.hello(meta, m);
      if (r.err) { ws.send(JSON.stringify({ t: r.err })); return; }
      if (r.joined) ws.send(JSON.stringify({ t: 'joined', pid: r.joined }));
      await this.persist();
      this.broadcast();
      return;
    }
    if (!meta.role) return;
    let changed = false;
    try { changed = this.game.handle(meta, m, now); } catch (err) { console.error('handle failed', m && m.t, err); return; } // a bad message must never take the game down
    if (changed) { this.broadcast(); await this.persist(); } // players see the change first; saving to disk follows right after
  }

  async persist() { await this.ctx.storage.put('s', this.game.s, { allowUnconfirmed: true }); }

  onlineIds() { const t = Date.now(); return [...new Set([...this.socks.values()].filter((x) => x.pid && t - (x.seen || 0) < STALE_MS).map((x) => x.pid))].sort(); }

  broadcast() {
    const now = Date.now();
    this.game.onlineIds = this.onlineIds(); this.sig = this.game.onlineIds.join();
    for (const [ws, meta] of this.socks) {
      if (!meta.role) continue;
      try { ws.send(JSON.stringify({ ...this.game.view(meta, now), build: BUILD })); } catch {}
    }
  }
}
