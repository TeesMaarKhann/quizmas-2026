import assets from './assets.gen.js';
export { Room } from './room.js';

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const bodies = new Map(); // decode each file once, not on every request
const body = (path, a) => { let b = bodies.get(path); if (!b) { b = b64(a.b64); bodies.set(path, b); } return b; };

export default {
  fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected websocket', { status: 426 });
      return env.ROOM.get(env.ROOM.idFromName('main')).fetch(req);
    }
    const path = u.pathname === '/' ? '/index.html' : u.pathname;
    const a = assets[path];
    if (!a) return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=60' } });
    // photos and sounds can be cached by the browser (screens redraw often); the page, script and styles always revalidate so a deploy shows up straight away
    const cache = u.searchParams.has('v') ? 'public, max-age=31536000, immutable' : path.startsWith('/img/') || path.endsWith('.mp3') ? 'public, max-age=600' : 'no-cache'; // photo URLs carry the build number, so they can be kept for good
    return new Response(body(path, a), { headers: { 'content-type': a.type, 'cache-control': cache } });
  },
};
