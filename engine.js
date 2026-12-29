// Rowhouse Rumble rules engine. No DOM in here, so test.js can run it in Node.
const Engine = (() => {
  const STREETS = {
    marigold: { name: 'Marigold Row', size: 3, rent: [1, 3, 5], v: 3, color: '#f5b921', dark: '#8a5a00' },
    teapot: { name: 'Teapot Lane', size: 2, rent: [2, 4], v: 2, color: '#27b3a2', dark: '#0b5a50' },
    cinder: { name: 'Cinder Alley', size: 3, rent: [2, 3, 6], v: 3, color: '#dd4033', dark: '#7c160e' },
    plum: { name: 'Plum Court', size: 3, rent: [1, 2, 4], v: 2, color: '#8d56c4', dark: '#472170' },
    lantern: { name: 'Lantern Quay', size: 4, rent: [1, 2, 4, 7], v: 2, color: '#3f7be0', dark: '#163c84' },
    moss: { name: 'Moss Hill', size: 3, rent: [2, 4, 7], v: 4, color: '#6aa335', dark: '#2f5310' },
    biscuit: { name: 'Biscuit Yard', size: 2, rent: [1, 2], v: 1, color: '#b98050', dark: '#5f3614' },
    flamingo: { name: 'Flamingo Parade', size: 3, rent: [1, 2, 5], v: 2, color: '#f27ca6', dark: '#8d2149' },
  };
  const KEYS = Object.keys(STREETS);
  const PAIRS = [['marigold', 'cinder'], ['teapot', 'flamingo'], ['plum', 'lantern'], ['moss', 'biscuit']];
  const ACTS = {
    errand: { name: 'Quick Errand', v: 1, n: 8, text: 'Draw 2 cards.' },
    party: { name: 'Street Party', v: 2, n: 3, text: 'Every rival chips in 2 coins.' },
    debt: { name: 'Old Favour', v: 3, n: 3, text: 'One rival pays you 5 coins.' },
    burglar: { name: 'Cat Burglar', v: 3, n: 4, text: 'Steal a house from an unfinished street.' },
    swap: { name: 'House Swap', v: 3, n: 3, text: 'Trade a loose house with a rival.' },
    van: { name: 'Moving Van', v: 5, n: 2, text: 'Take a whole finished street.' },
    goose: { name: 'Guard Goose', v: 4, n: 4, text: 'Hold it. Cancels a play against you.' },
    attic: { name: 'Attic Room', v: 3, n: 3, text: 'Finished street earns 3 more rent.' },
    rush: { name: 'Rush Hour', v: 1, n: 2, text: 'Your next rent this turn is doubled.' },
  };
  const ATTIC = 3, HAND = 7, PLAYS = 3, GOAL = 3, SLIP = 3;

  function buildDeck() {
    const d = [], add = c => d.push({ id: d.length, ...c });
    for (const s of KEYS) for (let i = 0; i < STREETS[s].size; i++) add({ kind: 'house', s, n: i, v: STREETS[s].v });
    [['marigold', 'plum'], ['teapot', 'cinder'], ['lantern', 'moss'], ['biscuit', 'flamingo'], ['marigold', 'lantern'], ['cinder', 'flamingo']]
      .forEach(opts => add({ kind: 'wild', opts, v: 2 }));
    for (let i = 0; i < 2; i++) add({ kind: 'wild', opts: KEYS, any: true, v: 0 });
    for (const [v, n] of [[1, 6], [2, 6], [3, 4], [5, 3]]) for (let i = 0; i < n; i++) add({ kind: 'coin', v });
    for (const opts of PAIRS) for (let i = 0; i < 2; i++) add({ kind: 'rent', opts, v: 1 });
    for (let i = 0; i < 3; i++) add({ kind: 'rent', opts: KEYS, any: true, v: 3 });
    for (const a in ACTS) for (let i = 0; i < ACTS[a].n; i++) add({ kind: 'act', a, v: ACTS[a].v });
    return d;
  }
  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ---- questions about the table ----
  const count = (pl, s) => (pl.st[s] || []).length;
  const doneOn = (pl, s) => Math.floor(count(pl, s) / STREETS[s].size);
  const done = pl => KEYS.reduce((t, s) => t + doneOn(pl, s), 0);
  const rentOf = (pl, s) => {
    const n = count(pl, s), S = STREETS[s];
    return n ? S.rent[Math.min(n, S.size) - 1] + (pl.attic[s] && n >= S.size ? ATTIC : 0) : 0;
  };
  // Loose houses: anything on a street that is not exactly finished.
  const loose = pl => KEYS.flatMap(s => count(pl, s) % STREETS[s].size ? pl.st[s].map(card => ({ s, card })) : []);
  const payable = pl => [
    ...pl.bank.map(card => ({ card, from: 'bank' })),
    ...KEYS.flatMap(s => [...(pl.st[s] || []), ...(pl.attic[s] ? [pl.attic[s]] : [])].filter(c => c.v > 0).map(card => ({ card, from: s }))),
  ];
  const sum = a => a.reduce((t, x) => t + (x.card || x).v, 0);
  const others = (G, p) => G.players.map((_, i) => (p + i) % G.players.length).slice(1);

  function create({ names, rnd = Math.random, first = 0 }) {
    const G = {
      players: names.map(name => ({ name, hand: [], bank: [], st: {}, attic: {}, rung: false })),
      deck: shuffle(buildDeck(), rnd), discard: [], turn: first, left: 0, rush: false, winner: null, turns: 0,
    };
    for (const pl of G.players) pl.hand = G.deck.splice(0, 5);
    return G;
  }

  // Every legal thing player p can do with a play right now.
  function options(G, p) {
    const me = G.players[p], out = [];
    if (G.left < 1) return out;
    for (const c of me.hand) {
      const add = o => out.push({ t: 'play', id: c.id, ...o });
      if (c.kind === 'house') add({ as: 'street', street: c.s });
      if (c.kind === 'wild') c.opts.forEach(street => add({ as: 'street', street }));
      if (['coin', 'act', 'rent'].includes(c.kind)) add({ as: 'bank' });
      if (c.kind === 'rent') for (const street of c.opts) if (count(me, street)) {
        if (c.any) others(G, p).forEach(target => add({ as: 'act', street, target }));
        else add({ as: 'act', street });
      }
      if (c.kind !== 'act') continue;
      if (c.a === 'errand' || c.a === 'party') add({ as: 'act' });
      if (c.a === 'rush' && !G.rush && G.left > 1) add({ as: 'act' });
      if (c.a === 'attic') for (const street of KEYS) if (doneOn(me, street) && !me.attic[street]) add({ as: 'act', street });
      for (const target of others(G, p)) {
        const them = G.players[target];
        if (c.a === 'debt') add({ as: 'act', target });
        if (c.a === 'burglar') for (const l of loose(them)) add({ as: 'act', target, street: l.s, take: l.card.id });
        if (c.a === 'swap') for (const l of loose(them)) for (const m of loose(me))
          add({ as: 'act', target, street: l.s, take: l.card.id, give: m.card.id, giveFrom: m.s });
        if (c.a === 'van') for (const s of KEYS) if (doneOn(them, s)) add({ as: 'act', target, street: s });
      }
    }
    return out;
  }
  const moves = (G, p) => KEYS.flatMap(s => (G.players[p].st[s] || []).filter(c => c.kind === 'wild')
    .flatMap(c => c.opts.filter(o => o !== s).map(street => ({ t: 'move', id: c.id, from: s, street }))));

  // ---- the game loop. ask(p, type, data) gets a decision, emit(type, data) shows something ----
  async function run(G, { ask, emit, rnd = Math.random, resume = false, maxTurns = Infinity }) {
    const P = G.players;
    const pull = (arr, id) => { const i = arr.findIndex(c => c.id === id); if (i < 0) throw Error('card not there: ' + id); return arr.splice(i, 1)[0]; };
    const put = (p, s, c) => (P[p].st[s] = P[p].st[s] || []).push(c);
    const tidy = p => {
      const pl = P[p];
      for (const s of KEYS) {
        if (pl.attic[s] && !doneOn(pl, s)) { pl.bank.push(pl.attic[s]); delete pl.attic[s]; }
        if (pl.st[s] && !pl.st[s].length) delete pl.st[s];
      }
      if (done(pl) < GOAL - 1) pl.rung = false;
    };
    const watch = async (p, fn) => { // announce a street finished by whatever fn does
      const was = done(P[p]); await fn(); P.forEach((_, i) => tidy(i));
      if (done(P[p]) > was) await emit('complete', { p });
    };
    async function draw(p, n) {
      const cards = [];
      for (let i = 0; i < n; i++) {
        if (!G.deck.length) { if (!G.discard.length) break; G.deck = shuffle(G.discard, rnd); G.discard = []; await emit('shuffle', {}); }
        const c = G.deck.pop(); P[p].hand.push(c); cards.push(c);
      }
      await emit('draw', { p, cards });
    }
    async function blocked(from, to, what) { // geese can answer geese
      let at = to, foe = from, stopped = false;
      for (;;) {
        const g = P[at].hand.find(c => c.a === 'goose');
        if (!g || !await ask(at, 'goose', { ...what, by: foe, counter: stopped })) return stopped;
        G.discard.push(pull(P[at].hand, g.id));
        stopped = !stopped;
        await emit('goose', { p: at, against: foe, card: g });
        [at, foe] = [foe, at];
      }
    }
    async function pay(from, to, amount) {
      const all = payable(P[from]);
      if (!all.length) return emit('broke', { p: from, to });
      const ids = sum(all) <= amount ? all.map(x => x.card.id) : await ask(from, 'pay', { to, amount });
      const picked = all.filter(x => ids.includes(x.card.id));
      if (sum(picked) < Math.min(amount, sum(all))) throw Error('underpaid');
      await watch(to, async () => {
        for (const { card, from: src } of picked) {
          const pl = P[from];
          if (src === 'bank') P[to].bank.push(pull(pl.bank, card.id));
          else if (card.a === 'attic') { P[to].bank.push(card); delete pl.attic[src]; }
          else put(to, src, pull(pl.st[src], card.id));
        }
        await emit('pay', { from, to, cards: picked.map(x => x.card) });
      });
    }
    async function charge(p, targets, amount, what) {
      for (const q of targets) if (!await blocked(p, q, { ...what, amount })) await pay(q, p, amount);
    }
    async function play(p, a) {
      const me = P[p], c = pull(me.hand, a.id), them = P[a.target];
      G.left--;
      if (a.as === 'bank') { me.bank.push(c); return emit('bank', { p, card: c }); }
      if (a.as === 'street') return watch(p, async () => { put(p, a.street, c); await emit('build', { p, card: c, street: a.street }); });
      if (c.a === 'attic') { me.attic[a.street] = c; return emit('build', { p, card: c, street: a.street }); }
      G.discard.push(c);
      let amount = 0;
      if (c.kind === 'rent') { amount = rentOf(me, a.street) * (G.rush ? 2 : 1); G.rush = false; }
      await emit('play', { p, card: c, ...a, amount });
      if (c.kind === 'rent') return charge(p, c.any ? [a.target] : others(G, p), amount, { a: 'rent', street: a.street });
      if (c.a === 'errand') return draw(p, 2);
      if (c.a === 'rush') { G.rush = true; return; }
      if (c.a === 'party') return charge(p, others(G, p), 2, { a: 'party' });
      if (c.a === 'debt') return charge(p, [a.target], 5, { a: 'debt' });
      const card = c.a === 'van' ? null : them.st[a.street].find(x => x.id === a.take);
      const giving = c.a === 'swap' ? me.st[a.giveFrom].find(x => x.id === a.give) : null;
      if (await blocked(p, a.target, { a: c.a, street: a.street, card, giving })) return;
      await watch(p, async () => {
        if (c.a === 'van') {
          const cards = them.st[a.street].splice(0, STREETS[a.street].size);
          cards.forEach(x => put(p, a.street, x));
          if (them.attic[a.street] && !me.attic[a.street] && !doneOn(them, a.street)) { me.attic[a.street] = them.attic[a.street]; delete them.attic[a.street]; }
          await emit('take', { from: a.target, to: p, cards });
        } else {
          put(p, a.street, pull(them.st[a.street], a.take));
          await emit('take', { from: a.target, to: p, cards: [card] });
          if (giving) { put(a.target, a.giveFrom, pull(me.st[a.giveFrom], a.give)); await emit('take', { from: p, to: a.target, cards: [giving] }); }
        }
      });
    }

    while (G.winner === null && G.turns < maxTurns) {
      const p = G.turn, me = P[p];
      if (!resume) {
        G.turns++; G.left = PLAYS; G.rush = false;
        await emit('turn', { p });
        await draw(p, me.hand.length ? 2 : 5);
      }
      resume = false;
      for (;;) {
        const w = [p, ...others(G, p)].find(i => done(P[i]) >= GOAL);
        if (w !== undefined) { G.winner = w; break; }
        const a = await ask(p, 'turn', {});
        if (a.t === 'end') break;
        if (a.t === 'bell') { me.rung = true; await emit('bell', { p }); }
        else if (a.t === 'move') await watch(p, async () => { put(p, a.street, pull(me.st[a.from], a.id)); await emit('move', { p, street: a.street }); });
        else await play(p, a);
      }
      if (G.winner !== null) break;
      if (done(me) === GOAL - 1 && !me.rung) {
        // Everyone gets the chance at once. The quickest catches it.
        const by = await new Promise((res, rej) => {
          const tries = others(G, p).map(q => Promise.resolve(ask(q, 'catch', { p })).then(yes => { if (yes) res(q); }));
          Promise.all(tries).then(() => res(null), rej);
        });
        if (by !== null) { await emit('caught', { p, by }); await pay(p, by, SLIP); }
      }
      if (me.hand.length > HAND) {
        const ids = await ask(p, 'discard', { n: me.hand.length - HAND });
        const cards = ids.slice(0, me.hand.length - HAND).map(id => pull(me.hand, id));
        G.discard.push(...cards);
        await emit('discard', { p, cards });
      }
      // Being caught can hand someone their last street.
      const w = P.findIndex(x => done(x) >= GOAL);
      if (w >= 0) { G.winner = w; break; }
      G.turn = (p + 1) % P.length;
    }
    if (G.winner !== null) await emit('win', { p: G.winner });
    return G;
  }

  // ---- computer players ----
  const wealth = pl => sum(payable(pl));
  const frac = (pl, s, d = 0) => { const n = count(pl, s) + d, z = STREETS[s].size; return n <= 0 ? 0 : ((n - 1) % z + 1) / z; };
  function bestPay(G, p, amount) { // cheap, loose things first, then drop whatever turns out unneeded
    const pl = G.players[p];
    const cost = x => x.from === 'bank' ? x.card.v : 10 + x.card.v * 2 + frac(pl, x.from) * 10 + (doneOn(pl, x.from) ? 40 : 0);
    const all = payable(pl).sort((a, b) => cost(a) - cost(b)), pick = [];
    for (const x of all) { if (sum(pick) >= amount) break; pick.push(x); }
    for (const x of [...pick].sort((a, b) => cost(b) - cost(a))) if (sum(pick) - x.card.v >= amount) pick.splice(pick.indexOf(x), 1);
    return pick.map(x => x.card.id);
  }
  function score(G, p, o) {
    const me = G.players[p], c = me.hand.find(x => x.id === o.id), them = G.players[o.target];
    const cash = sum(me.bank), foes = others(G, p).map(i => G.players[i]);
    const danger = them && done(them) >= GOAL - 1 ? 1.4 : 1;
    const gain = s => (count(me, s) + 1) % STREETS[s].size === 0 ? 100 : 25 + 22 * frac(me, s, 1);
    if (o.as === 'street') return gain(o.street) - (c.any ? 12 : c.kind === 'wild' ? 5 : 0);
    if (o.as === 'bank') {
      if (c.kind === 'coin') return (cash < 6 ? 24 : 12) + c.v * 2;
      const keep = { goose: 30, van: 28, burglar: 16, swap: 8, rush: 4, attic: 6 }[c.a] ?? 10;
      return (cash < 3 ? 22 : me.hand.length > HAND ? 18 : 2) - keep + c.v;
    }
    const worth = (pls, amt) => pls.reduce((t, x) => t + Math.min(amt, wealth(x)), 0);
    if (c.kind === 'rent') {
      const amt = rentOf(me, o.street) * (G.rush ? 2 : 1);
      const got = worth(c.any ? [them] : foes, amt);
      return got < 2 ? -5 : 12 + got * 6 * danger;
    }
    switch (c.a) {
      case 'errand': return 105;
      case 'rush': return Math.max(-1, ...me.hand.filter(x => x.kind === 'rent').flatMap(x => x.opts.map(s => rentOf(me, s) >= 3 ? 30 + rentOf(me, s) * 14 : -1)));
      case 'party': return worth(foes, 2) * 6 + 8;
      case 'debt': return worth([them], 5) * 7 * danger + 6;
      case 'attic': return 34;
      case 'van': return 125 * danger;
      case 'burglar': return gain(o.street) * danger + 6;
      case 'swap': {
        const helps = (count(them, o.giveFrom) + 1) % STREETS[o.giveFrom].size === 0;
        if (helps || o.street === o.giveFrom) return -50;
        const g = gain(o.street) - frac(me, o.giveFrom) * 40;
        return g > 25 ? g : -5;
      }
    }
    return -10;
  }
  function bot(G, p, type, data, { sharp = true, rnd = Math.random } = {}) {
    const me = G.players[p];
    if (type === 'pay') return bestPay(G, p, data.amount);
    if (type === 'catch') return rnd() < (sharp ? 0.8 : 0.45);
    if (type === 'discard') {
      const v = c => c.kind === 'house' || c.kind === 'wild' ? 5 : { goose: 9, van: 9, burglar: 7, debt: 6 }[c.a] ?? c.v;
      return [...me.hand].sort((a, b) => v(a) - v(b)).slice(0, data.n).map(c => c.id);
    }
    if (type === 'goose') {
      if (data.counter || data.a === 'van') return true;
      if (!sharp) return rnd() < 0.5;
      if (data.a === 'burglar' || data.a === 'swap') return frac(me, data.street) > 0.6 || rnd() < 0.5;
      return data.amount >= 4 || data.amount > sum(me.bank) && wealth(me) > 0 && data.amount > 2;
    }
    if (done(me) === GOAL - 1 && !me.rung && me.forgot !== G.turns) {
      if (rnd() < (sharp ? 0.7 : 0.45)) return { t: 'bell' };
      me.forgot = G.turns; // slipped its mind: rivals can catch it
    }
    const now = done(me);
    for (const m of moves(G, p)) { // shuffle a wild only when that finishes a street
      const after = now - doneOn(me, m.from) - doneOn(me, m.street)
        + Math.floor((count(me, m.from) - 1) / STREETS[m.from].size) + Math.floor((count(me, m.street) + 1) / STREETS[m.street].size);
      if (after > now) return m;
    }
    if (!sharp && G.left === 1 && rnd() < 0.5) return { t: "end" };
    let best = null, top = 0;
    for (const o of options(G, p)) {
      const s = score(G, p, o) + rnd() * (sharp ? 3 : 130);
      if (s > top) { top = s; best = o; }
    }
    return best || { t: 'end' };
  }

  // ---- seats: each person sees themselves as player 0, and never sees another hand ----
  const spin = (o, by, n) => {
    const out = { ...o };
    for (const k of ['p', 'from', 'to', 'target', 'against', 'by']) if (typeof out[k] === 'number') out[k] = (out[k] + by + n) % n;
    return out;
  };
  const toSeat = (d, seat, n) => spin(d, -seat, n), fromSeat = (d, seat, n) => spin(d, seat, n);
  function view(G, seat) {
    const n = G.players.length, at = i => (i - seat + n) % n;
    return JSON.parse(JSON.stringify({
      players: G.players.map((_, i) => G.players[(seat + i) % n]).map(({ name, face, hand, bank, st, attic, rung }, i) =>
        ({ name, face, bank, st, attic, rung, hand: i ? hand.map(() => ({ id: -1 })) : hand })),
      deck: { length: G.deck.length }, discard: G.discard.slice(-1), turn: at(G.turn), left: G.left, rush: G.rush,
      winner: G.winner === null ? null : at(G.winner), turns: G.turns,
    }));
  }
  const tell = (type, d, seat, n) => ({ ...toSeat(d, seat, n), ...(type === 'draw' && d.p !== seat ? { cards: d.cards.map(() => ({ id: -1 })) } : {}) });
  // Checks an answer from outside. Gives back a clean copy, or undefined if it breaks the rules.
  function legal(G, p, type, data, v) {
    const me = G.players[p];
    if (type === 'goose' || type === 'catch') return typeof v === 'boolean' ? v : undefined;
    if (type === 'pay' || type === 'discard') {
      if (!Array.isArray(v) || new Set(v).size !== v.length) return;
      const pool = type === 'pay' ? payable(me).map(x => x.card) : me.hand, got = v.map(id => pool.find(c => c.id === id));
      if (got.some(c => !c)) return;
      return (type === 'pay' ? sum(got) >= data.amount : got.length === data.n) ? v : undefined;
    }
    if (!v || typeof v !== 'object') return;
    if (v.t === 'end') return { t: 'end' };
    if (v.t === 'bell') return done(me) === GOAL - 1 && !me.rung ? { t: 'bell' } : undefined;
    const keys = ['t', 'id', 'as', 'street', 'target', 'take', 'give', 'giveFrom', 'from'];
    return (v.t === 'move' ? moves(G, p) : options(G, p)).find(o => keys.every(k => o[k] === v[k]));
  }

  return { view, tell, toSeat, fromSeat, legal, STREETS, KEYS, ACTS, ATTIC, HAND, PLAYS, GOAL, SLIP, buildDeck, create, run, options, moves, bot, bestPay, count, doneOn, done, rentOf, payable, sum, others };
})();
if (typeof module !== 'undefined') module.exports = Engine;
