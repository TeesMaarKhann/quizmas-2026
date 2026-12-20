import { Game } from './game.js';
import { BUILD } from './assets.gen.js';

// One Durable Object holds the whole game. Every device (phones, presenter laptop, host iPad)
// connects to it over a WebSocket; the state is persisted so a crash/refresh loses nothing.
export class Room {
  constructor(state) {
    this.ctx = state;
    this.socks = new Map();
    this.game = null;
  }

  async load() {
    if (!this.game) this.game = new Game(await this.ctx.storage.get('s'));
  }

  async fetch() {
    await this.load();
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    server.accept();
    const meta = { role: null, pid: null };
    this.socks.set(server, meta);
    server.addEventListener('message', (e) => this.onMessage(server, meta, e.data));
    const drop = () => { this.socks.delete(server); this.broadcast(); };
    server.addEventListener('close', drop);
    server.addEventListener('error', drop);
    return new Response(null, { status: 101, webSocket: client });
  }

  async onMessage(ws, meta, raw) {
    await this.load();
    let m; try { m = JSON.parse(raw); } catch { return; }
    const now = Date.now();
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
    if (this.game.handle(meta, m, now)) { await this.persist(); this.broadcast(); }
  }

  async persist() { await this.ctx.storage.put('s', this.game.s); }

  broadcast() {
    const now = Date.now();
    this.game.onlineIds = [...this.socks.values()].map((x) => x.pid).filter(Boolean);
    for (const [ws, meta] of this.socks) {
      if (!meta.role) continue;
      try { ws.send(JSON.stringify({ ...this.game.view(meta, now), build: BUILD })); } catch {}
    }
  }
}
