// Rowhouse Rumble online server. Run: node server.js   (no packages to install)
// Holds the real game for each room. Browsers only get what their player may see.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const E = require('./engine.js');
const PORT = +process.env.PORT || 3000;
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/engine.js': 'engine.js', '/art.js': 'art.js', '/ui.js': 'ui.js' };
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ', FACES = ['Juniper', 'Barnaby', 'Olive', 'Pickle'];
const MAX_ROOMS = 500, OFFLINE = 20e3, IDLE = 120e3, AWAY = 4e3, CATCH = 9e3;
const rooms = new Map(), sleep = ms => new Promise(r => setTimeout(r, ms));

const clean = s => String(s ?? '').replace(/[<>&"'`\p{C}]/gu, '').trim().slice(0, 12) || 'Player';
function lan() {
  for (const list of Object.values(os.networkInterfaces())) for (const a of list) if (a.family === 'IPv4' && !a.internal) return `http://${a.address}:${PORT}`;
  return `http://localhost:${PORT}`;
}
function seatFor(room, name, bot) {
  const base = clean(name); let n = base, i = 2;
  while (room.seats.some(s => s.name === n)) n = `${base.slice(0, 10)} ${i++}`;
  const seat = { name: n, bot, token: bot ? null : crypto.randomUUID(), es: null, seen: Date.now(), away: false, face: FACES.find(f => !room.seats.some(s => s.face === f)) };
  room.seats.push(seat);
  return seat;
}
const send = (seat, m) => seat.es?.write(`data: ${JSON.stringify(m)}\n\n`);
const lobby = (room, seat) => ({ k: 'lobby', code: room.code, you: room.seats.indexOf(seat), host: hostOf(room) === seat, share: lan(), seats: room.seats.map(s => ({ name: s.name, bot: s.bot, face: s.face, on: s.bot || !!s.es })) });
const hostOf = room => room.seats.find(s => !s.bot);
const tellLobby = room => room.seats.forEach(s => send(s, lobby(room, s)));

async function startGame(room) {
  const seats = room.seats, n = seats.length;
  const G = room.game = E.create({ names: seats.map(s => s.name), first: crypto.randomInt(n) });
  G.players.forEach((pl, i) => { pl.face = seats[i].face; });
  room.asks = new Map();
  seats.forEach((s, i) => { s.away = false; send(s, { k: 'start', view: E.view(G, i) }); });
  try {
    await E.run(G, {
      emit: (t, d) => seats.forEach((s, i) => { if (s.es) send(s, { k: 'ev', t, d: E.tell(t, d, i, n), view: E.view(G, i) }); }),
      ask: async (p, t, d) => {
        if (room.dead) return new Promise(() => {});
        if (!seats[p].bot) return askPerson(room, p, t, d);
        await sleep(t === 'catch' ? 3500 : 300);
        return E.bot(G, p, t, d);
      },
    });
  } catch (e) { console.error('game stopped', room.code, e); }
  room.game = null; room.asks = new Map();
  tellLobby(room);
}
// Wait for a person. If they have gone, a computer player fills in for them.
function askPerson(room, p, t, d) {
  const seat = room.seats[p], G = room.game, id = ++room.nextAsk, began = Date.now();
  return new Promise(res => {
    const a = { id, p, t, d, msg: { k: 'ask', id, t, d: E.toSeat(d, p, room.seats.length), view: E.view(G, p) } };
    a.finish = v => { clearInterval(a.timer); room.asks.delete(id); res(v); };
    a.timer = setInterval(() => {
      const now = Date.now(), waited = now - began;
      const over = t === 'catch' ? waited > CATCH || !seat.es : seat.es ? waited > (seat.away ? AWAY : IDLE) : now - seat.seen > OFFLINE;
      if (!over && !room.dead) return;
      if (room.dead) return clearInterval(a.timer);
      if (seat.es && t !== 'catch') seat.away = true;
      send(seat, { k: 'cancel', id });
      a.finish(t === 'catch' ? false : E.bot(G, p, t, d));
    }, 500);
    room.asks.set(id, a);
    send(seat, a.msg);
  });
}

function sweep() {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (!room.game) {
      const n = room.seats.length;
      room.seats = room.seats.filter(s => s.bot || s.es || now - s.seen < 30e3);
      if (room.seats.length !== n) tellLobby(room);
    }
    const people = room.seats.filter(s => !s.bot);
    if (!people.length || people.every(s => !s.es && now - s.seen > 600e3)) { room.dead = true; rooms.delete(room.code); }
  }
}
setInterval(sweep, 5000).unref();
setInterval(() => rooms.forEach(r => r.seats.forEach(s => s.es?.write(': hi\n\n'))), 15000).unref();

const fail = (code, msg) => Object.assign(Error(msg), { code });
const api = {
  create({ name }) {
    if (rooms.size >= MAX_ROOMS) throw fail(503, 'The server is full. Try again in a few minutes.');
    let code; do code = Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join(''); while (rooms.has(code));
    const room = { code, seats: [], game: null, asks: new Map(), nextAsk: 0 };
    rooms.set(code, room);
    return { room: code, token: seatFor(room, name, false).token };
  },
  join({ room: code, name }) {
    const room = rooms.get(String(code).toUpperCase());
    if (!room) throw fail(404, 'No room has that code. Check it with your friend.');
    if (room.game) throw fail(409, 'That game has already started. Join when it ends.');
    if (room.seats.length > 3) throw fail(409, 'That room is full.');
    const seat = seatFor(room, name, false); tellLobby(room);
    return { room: room.code, token: seat.token };
  },
};
const inRoom = {
  bot(room, seat, { add }) {
    if (seat !== hostOf(room) || room.game) throw fail(403, 'Only the host can do that before the game.');
    if (add && room.seats.length < 4) seatFor(room, ['Juniper', 'Barnaby', 'Olive', 'Pickle'].find(n => !room.seats.some(s => s.name === n)) || 'Robot', true);
    if (!add) { const i = room.seats.findLastIndex(s => s.bot); if (i >= 0) room.seats.splice(i, 1); }
    tellLobby(room);
  },
  start(room, seat) {
    if (seat !== hostOf(room) || room.game) throw fail(403, 'Only the host can start the game.');
    if (room.seats.length < 2) throw fail(409, 'You need at least 2 players.');
    startGame(room);
  },
  leave(room, seat) {
    if (room.game) return; // a computer player covers for you, and you can come back
    room.seats.splice(room.seats.indexOf(seat), 1); seat.es?.end(); tellLobby(room);
    if (!hostOf(room)) { room.dead = true; rooms.delete(room.code); }
  },
  answer(room, seat, { id, value }) {
    const a = room.asks.get(id);
    if (!a || room.seats[a.p] !== seat) return { late: true };
    const v = a.t === 'turn' && value && typeof value === 'object' ? E.fromSeat(value, a.p, room.seats.length) : value;
    const ok = E.legal(room.game, a.p, a.t, a.d, v);
    if (ok === undefined) { send(seat, a.msg); throw fail(400, 'That move is not allowed.'); }
    seat.away = false; a.finish(ok);
  },
};
function find(code, token) {
  const room = rooms.get(String(code)), seat = room?.seats.find(s => s.token && s.token === token);
  if (!seat) throw fail(404, 'That room has closed.');
  return [room, seat];
}
function events(req, res, q) {
  const [room, seat] = find(q.get('room'), q.get('token'));
  seat.es?.end();
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
  seat.es = res; seat.seen = Date.now();
  if (room.game) {
    const p = room.seats.indexOf(seat);
    send(seat, { k: 'start', view: E.view(room.game, p) });
    for (const a of room.asks.values()) if (a.p === p) send(seat, a.msg);
  } else tellLobby(room);
  res.on('close', () => { if (seat.es !== res) return; seat.es = null; seat.seen = Date.now(); if (!room.game) tellLobby(room); });
}
async function body(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 5000) throw fail(413, 'Too much data.'); }
  try { const o = JSON.parse(s || '{}'); if (o && typeof o === 'object') return o; } catch {}
  throw fail(400, 'Bad request.');
}
const server = http.createServer(async (req, res) => {
  const json = (code, o) => { if (!res.headersSent) { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); } };
  try {
    const u = new URL(req.url, 'http://x'), name = u.pathname.slice(5);
    if (req.method === 'GET' && Object.hasOwn(FILES, u.pathname)) {
      const f = FILES[u.pathname];
      res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
      return fs.createReadStream(path.join(__dirname, f)).pipe(res);
    }
    if (u.pathname === '/api/ping') return json(200, { game: 'rowhouse-rumble' });
    if (u.pathname === '/api/events' && req.method === 'GET') return events(req, res, u.searchParams);
    if (req.method === 'POST' && u.pathname.startsWith('/api/')) {
      const b = await body(req);
      if (Object.hasOwn(api, name)) return json(200, api[name](b));
      if (Object.hasOwn(inRoom, name)) return json(200, inRoom[name](...find(b.room, b.token), b) || { ok: true });
    }
    json(404, { error: 'Not found.' });
  } catch (e) { if (!e.code || typeof e.code !== 'number') console.error(e); json(typeof e.code === 'number' ? e.code : 500, { error: typeof e.code === 'number' ? e.message : 'Something went wrong on the server.' }); }
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Try: PORT=3001 node server.js` : e); process.exit(1); });
server.listen(PORT, () => console.log(`Rowhouse Rumble is running.\n  On this computer:   http://localhost:${PORT}\n  Friends on your Wi-Fi: ${lan()}\nPress Ctrl+C to stop.`));
