// node test.js : plays thousands of games and checks the table never breaks.
const E = require('./engine.js'), assert = require('assert');
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const total = E.buildDeck().length;
const check = G => {
  const ids = [...G.deck, ...G.discard, ...G.players.flatMap(p => [...p.hand, ...p.bank, ...Object.values(p.st).flat(), ...Object.values(p.attic)])].map(c => c.id);
  assert.equal(ids.length, total); assert.equal(new Set(ids).size, total);
  for (const p of G.players) for (const s in p.st) for (const c of p.st[s]) assert(c.kind === 'house' ? c.s === s : c.opts.includes(s));
};
async function game(seed, n, brains) {
  const rnd = seeded(seed), G = E.create({ names: Array(n).fill('x'), rnd, first: seed % n }), seen = {};
  await E.run(G, { rnd, maxTurns: 600,
    emit: (t) => { seen[t] = (seen[t] || 0) + 1; },
    ask: (p, type, d) => {
      if (type === 'turn') check(G);
      if (brains[p] === 'random' && type === 'turn') { const o = [...E.options(G, p), { t: 'end' }]; const m = E.moves(G, p); if (m.length && rnd() < .1) return m[0]; return o[Math.floor(rnd() * o.length)]; }
      return E.bot(G, p, type, d, { rnd, sharp: brains[p] !== 'easy' });
    } });
  check(G); return { G, seen };
}
(async () => {
  const tally = {}, ev = {};
  for (const [label, brains] of Object.entries({ 'sharp x4': Array(4).fill('sharp'), 'sharp x2': Array(2).fill('sharp'), 'sharp v easy': ['sharp', 'easy'], 'easy v random': ['easy', 'random'], 'random x4': Array(4).fill('random') })) {
    const wins = Array(brains.length).fill(0); let turns = 0, un = 0;
    for (let i = 0; i < 1000; i++) { const { G, seen } = await game(i, brains.length, brains); if (G.winner === null) un++; else { wins[G.winner]++; assert(E.done(G.players[G.winner]) >= 3); } turns += G.turns; for (const k in seen) ev[k] = (ev[k] || 0) + seen[k]; }
    tally[label] = { wins: wins.join('/'), avgTurns: turns / 1000, unfinished: un };
  }
  console.table(tally); console.log(ev, 'deck', total);
  // Attic adds to a finished street only, and falls back to the bank when the street breaks.
  const pl = { st: { teapot: [{}, {}] }, attic: { teapot: {} } }; assert.equal(E.rentOf(pl, 'teapot'), 7); pl.st.teapot.pop(); assert.equal(E.rentOf(pl, 'teapot'), 2);
  console.log('all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
