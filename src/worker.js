import assets from './assets.gen.js';
export { Room } from './room.js';

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export default {
  fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected websocket', { status: 426 });
      return env.ROOM.get(env.ROOM.idFromName('main')).fetch(req);
    }
    const a = assets[u.pathname === '/' ? '/index.html' : u.pathname];
    if (!a) return new Response('Not found', { status: 404 });
    return new Response(b64(a.b64), { headers: { 'content-type': a.type, 'cache-control': 'no-cache' } });
  },
};
