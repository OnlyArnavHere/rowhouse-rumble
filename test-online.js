// node test-online.js : starts the server and plays whole games over the network.
const { spawn } = require('child_process'), assert = require('assert'), E = require('./engine.js');
const PORT = 3977, URL0 = `http://localhost:${PORT}`;
const post = async (p, b) => { const r = await fetch(`${URL0}/api/${p}`, { method: 'POST', body: JSON.stringify(b) }); return { status: r.status, ...await r.json() }; };
async function listen(me, on) {
  const ctl = new AbortController(), r = await fetch(`${URL0}/api/events?room=${me.room}&token=${me.token}`, { signal: ctl.signal });
  assert.equal(r.status, 200);
  (async () => { let buf = ''; const dec = new TextDecoder(); try { for await (const c of r.body) { buf += dec.decode(c, { stream: true }); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); if (l.startsWith('data: ')) on(JSON.parse(l.slice(6))); } } } catch {} })();
  return () => ctl.abort();
}
async function game(n, cheat, drop) {
  const seats = [await post('create', { name: '<b>Ann' })]; let cheats = 0, dropped = false, finish;
  for (let i = 1; i < n; i++) seats.push(await post('join', { room: seats[0].room.toLowerCase(), name: 'Pal' }));
  const over = new Promise(r => finish = r), wins = [];
  const handler = (me, i) => async m => {
    if (m.view) { // nobody else's cards may ever arrive
      m.view.players.slice(1).forEach(p => p.hand.forEach(c => assert.deepEqual(c, { id: -1 })));
      if (m.t === 'draw' && m.d.p) m.d.cards.forEach(c => assert.deepEqual(c, { id: -1 }));
      assert(!JSON.stringify(m.view.players.map(p => p.name)).includes('<'));
    }
    if (m.k === 'ev' && m.t === 'win') { wins.push((m.d.p + i) % n); if (wins.length === n) finish(); }
    if (m.k !== 'ask') return;
    if (cheat && cheats < 5 && m.t === 'turn') { cheats++; const r = await post('answer', { ...me, id: m.id, value: { t: 'play', id: 9999, as: 'bank' } }); assert.equal(r.status, 400); return; } // server asks again
    if (drop && !dropped && i === 1 && m.t === 'turn') { dropped = true; stops[1](); stops[1] = await listen(me, handler(me, i)); return; } // reconnect gets the question again
    const r = await post('answer', { ...me, id: m.id, value: E.bot(m.view, 0, m.t, m.d) }); assert.equal(r.status, 200);
  };
  const stops = []; for (const [i, s] of seats.entries()) stops.push(await listen(s, handler(s, i)));
  if (n > 1) assert.equal((await post('start', seats[1])).status, 403);
  assert.equal((await post('answer', { room: seats[0].room, token: 'nope' })).status, 404);
  assert.equal((await post('start', seats[0])).status, 200);
  assert.equal((await post('join', { room: seats[0].room, name: 'Late' })).status, 409);
  await over; assert.equal(new Set(wins).size, 1); if (cheat) assert.equal(cheats, 5); if (drop) assert(dropped);
  stops.forEach(s => s());
}
(async () => {
  const srv = spawn(process.execPath, [__dirname + '/server.js'], { env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] });
  const guard = setTimeout(() => { console.error('timed out'); srv.kill(); process.exit(1); }, 55000);
  process.on('exit', () => srv.kill()); process.on('unhandledRejection', e => { console.error(e); process.exit(1); });
  await new Promise(r => srv.stdout.once('data', r));
  assert.equal((await fetch(URL0 + '/server.js')).status, 404); assert.equal((await fetch(URL0 + '/%2e%2e/etc/passwd')).status, 404);
  const jobs = []; for (let i = 0; i < 30; i++) jobs.push(game(2 + i % 3, i % 5 === 0, i % 4 === 0));
  await Promise.all(jobs); clearTimeout(guard);
  console.log('30 online games finished: hands stayed hidden, bad moves refused, reconnects worked'); process.exit(0);
})();
