// The table: draws the game, collects your choices and animates what happens.
{
const E = Engine, S = E.STREETS, $ = id => document.getElementById(id);
const NAMES = ['Juniper', 'Barnaby', 'Olive', 'Pickle'], KEY = 'rowhouse-rumble';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms)), never = new Promise(() => {});
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...store.get(), ...o })); } catch {} } };
// G is always the table as one person sees it: they are player 0.
// mode is solo, pass (one shared device) or online. run marks the current session.
let mode = 'solo', run = null, me0 = 0;
let G = null, level = 'easy', turnDone = null, sel = null, msg = '', sound = store.get().sound !== false, saved = store.get().game || null;

// ---- sound, all synthesised ----
let ac;
addEventListener('pointerdown', () => { try { ac = ac || new AudioContext(); ac.resume(); } catch {} }, true);
function tone(f, t = 0, d = .12, type = 'triangle', v = .12, to = f) {
  if (!sound || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + d);
  g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + d);
  o.connect(g).connect(ac.destination); o.start(at); o.stop(at + d);
}
const sfx = {
  card: () => tone(420, 0, .06, 'square', .04, 160), coin: () => { tone(980, 0, .08); tone(1480, .07, .16); },
  honk: () => { tone(330, 0, .16, 'sawtooth', .16, 250); tone(300, .2, .3, 'sawtooth', .16, 205); },
  street: () => [392, 494, 587, 784].forEach((f, i) => tone(f, i * .09, .22)), bell: () => { tone(1320, 0, .5); tone(1760, .02, .5, 'sine', .08); },
  win: () => [392, 523, 659, 784, 659, 1047].forEach((f, i) => tone(f, i * .13, .28)), oops: () => tone(220, 0, .3, 'triangle', .14, 110),
};

// ---- drawing ----
const far = p => p > 0 || mode === 'pass'; // on a shared device, "you" would be unclear, so use names
const name = p => far(p) ? G.players[p].name : 'You', does = (p, you, they) => name(p) + ' ' + (far(p) ? they : you), them = p => far(p) ? G.players[p]?.name : 'you';
const clean = s => String(s ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, 12), avatar = pl => Art.face(pl.face || pl.name);
const say = t => { msg = t; $('msg').textContent = t; };
const coins = n => `${n} coin${n === 1 ? '' : 's'}`;
function render() {
  if (!G) return;
  const spread = (n, i, step, max) => (i - (n - 1) / 2) * Math.min(step, max / n);
  $('rivals').innerHTML = G.players.map((pl, p) => p ? `<button class="rival ${G.turn === p ? 'on' : ''}" data-p="${p}" aria-label="Look at ${pl.name}'s table. ${pl.hand.length} cards in hand, ${coins(E.sum(pl.bank))}"><span class="who"><span class="tile">${avatar(pl)}<span class="purse">${E.sum(pl.bank)}</span></span><span class="backs">${pl.hand.slice(0, 9).map((_, i, a) => Art.card(null, { attr: `data-r="${spread(a.length, i, 9, 50).toFixed(1)}"` })).join('')}</span></span><span class="nick">${pl.name}</span><span class="minis">${E.KEYS.filter(s => pl.st[s]).map(s => `<span class="mini ${E.doneOn(pl, s) ? 'done' : ''}" style="--c:${S[s].color}">${Array.from({ length: Math.max(S[s].size, pl.st[s].length) }, (_, i) => `<i class="${i < pl.st[s].length ? 'f' : ''}"></i>`).join('')}</span>`).join('')}</span></button>` : '').join('');
  $('rivals').querySelectorAll('[data-r]').forEach(c => c.style.setProperty('--r', c.dataset.r + 'deg'));
  $('deck').innerHTML = Art.card(null) + `<b>${G.deck.length}</b>`;
  $('discard').innerHTML = G.discard.slice(-4).map(c => Art.card(c)).join('');
  [...$('discard').children].forEach((c, i) => { const k = G.discard.slice(-4)[i].id; c.style.setProperty('--r', k * 47 % 44 - 22 + 'deg'); c.style.setProperty('--x', k * 13 % 11 - 5 + 'px'); c.style.setProperty('--y', k * 29 % 9 - 4 + 'px'); });
  $('msg').textContent = msg;
  const me = G.players[0], mv = turnDone ? E.moves(G, 0) : [];
  $('mine').className = Object.keys(me.st).length > 5 ? 'many' : '';
  $('mine').innerHTML = streetsHTML(me, mv) || '<div class="empty">Build your streets here. Finish any three to win.</div>';
  $('bank').innerHTML = `<b>${E.sum(me.bank)}</b><span>In your<br>bank</span>`;
  const hand = [...me.hand].sort((a, b) => rank(a) - rank(b)), opts = turnDone ? E.options(G, 0) : [];
  $('hand').innerHTML = hand.map(c => Art.card(c, { tag: 'button', cls: (sel === c.id ? 'sel ' : '') + (turnDone && !opts.some(o => o.id === c.id) ? 'no' : '') })).join('');
  fan(); actions(opts);
}
const rank = c => ({ house: 0, wild: 10, rent: 20, act: 30, coin: 50 })[c.kind] + (c.kind === 'house' ? E.KEYS.indexOf(c.s) : c.kind === 'act' ? Object.keys(E.ACTS).indexOf(c.a) : c.v / 10);
function fan(box = $('hand')) {
  const cs = [...box.children], w = cs[0]?.offsetWidth || 90, n = cs.length, turn = Math.min(4, 26 / n);
  const gap = n > 1 ? Math.min(-w * .16, (box.clientWidth - w * 1.15) / (n - 1) - w) : 0;
  cs.forEach((c, i) => { const m = i - (n - 1) / 2; c.style.marginLeft = i ? gap + 'px' : 0; c.style.setProperty('--r', m * turn + 'deg'); c.style.setProperty('--y', m * m * turn * .55 + 'px'); });
}
function streetsHTML(pl, mv = []) {
  return E.KEYS.filter(s => pl.st[s]).map(s => {
    const a = pl.st[s], ok = E.doneOn(pl, s);
    return `<div class="street ${ok ? 'done' : ''}" style="--d:${S[s].dark}"><div class="lots">${a.map(c => mv.some(m => m.id === c.id) ? Art.card(c, { tag: 'button', street: s, attr: `data-move="${c.id}"` }) : Art.card(c, { street: s })).join('')}${pl.attic[s] ? Art.card(pl.attic[s]) : ''}</div><span class="sign">${S[s].name}<small>${a.length} of ${S[s].size}, rent ${E.rentOf(pl, s)}</small></span></div>`;
  }).join('');
}
function actions(opts) {
  const box = $('acts');
  if (!turnDone) { box.innerHTML = ''; return; }
  const me = G.players[0], c = me.hand.find(x => x.id === sel), mine = opts.filter(o => o.id === sel);
  let h = `<span class="tip">${c && G.left ? Art.about(c) : G.left ? 'Pick a card. Tap it twice to play it.' : 'No plays left'}</span><span class="btnrow"><span id="pips" role="img" aria-label="${G.left} plays left">${[1, 2, 3].map(i => `<i class="${i <= G.left ? 'f' : ''}"></i>`).join('')}</span>`;
  if (c && G.left) choices(c, mine).forEach((x, i) => { h += `<button data-c="${i}" class="${i ? '' : 'go'}">${x.label}</button>`; });
  if (E.done(me) === E.GOAL - 1 && !me.rung) h += '<button id="bell">Ring the bell!</button>';
  h += `<button id="end" class="${G.left ? '' : 'go'}">End turn</button>`;
  box.innerHTML = h + '</span>';
}
// Turn the engine's legal options for one card into a few buttons.
function choices(c, opts) {
  const out = [], act = opts.filter(o => o.as === 'act');
  for (const o of opts.filter(o => o.as === 'street')) out.push({ label: c.kind === 'house' ? 'Build it' : S[o.street].name, run: () => o });
  if (c.kind === 'wild' && c.any) out.splice(0, 9, { label: 'Choose a street', run: () => pickStreet('Where should it go?', opts) });
  if (act.length) {
    if (c.kind === 'rent' && !c.any) act.forEach(o => out.push({ label: `Charge for ${S[o.street].name} (${E.rentOf(G.players[0], o.street) * (G.rush ? 2 : 1)})`, run: () => o }));
    else out.push({ label: { attic: 'Add the attic', van: 'Send the van', burglar: 'Steal a house', swap: 'Swap a house', debt: 'Call it in', rent: 'Charge a rival' }[c.a || 'rent'] || 'Play it', run: () => aim(c, act) });
  }
  if (opts.some(o => o.as === 'bank')) out.push({ label: `Bank it for ${c.v}`, run: () => opts.find(o => o.as === 'bank') });
  return out;
}
async function aim(c, act) {
  if (act.length === 1) return act[0];
  if (c.a === 'attic') return pickStreet('Which street gets the attic?', act);
  if (c.kind === 'rent') {
    const streets = [...new Set(act.map(o => o.street))], best = streets.map(s => act.find(o => o.street === s));
    const o = best.length > 1 ? await pickStreet('Charge rent for which street?', best, true) : best[0];
    return o && pickRival('Who pays?', act.filter(x => x.street === o.street));
  }
  if (c.a === 'debt') return pickRival('Who owes you a favour?', act);
  if (c.a === 'van') return pickCard('Take which street?', act, o => G.players[o.target].st[o.street][0], o => o.target);
  const o = await pickCard(c.a === 'swap' ? 'Which house do you want?' : 'Steal which house?', act, o => G.players[o.target].st[o.street].find(x => x.id === o.take), o => o.target);
  if (!o || c.a === 'burglar') return o;
  return pickCard('What will you give for it?', act.filter(x => x.take === o.take), x => G.players[0].st[x.giveFrom].find(y => y.id === x.give), () => 0);
}

// ---- dialogs ----
let closeBox = null;
function dialog(html, wire) {
  closeBox?.(null);
  return new Promise(done => {
    const back = document.activeElement;
    const close = v => { closeBox = null; $('veil').hidden = true; back?.focus?.(); done(v); };
    closeBox = close; $('box').innerHTML = html; $('veil').hidden = false; $('box').scrollTop = 0; $('box').focus();
    $('box').onclick = e => { const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v); };
    wire?.($('box'), close);
  });
}
const cancel = '<div class="btns"><button data-v="">Never mind</button></div>';
const from = async (opts, html) => { const v = await dialog(html); return v ? opts[+v] : null; };
const pickStreet = (title, opts, rent) => from(opts, `<h2>${title}</h2><div class="picks">${opts.map((o, i) => `<button data-v="${i}" style="background:${S[o.street].color}">${S[o.street].name}, ${rent ? 'rent ' + E.rentOf(G.players[0], o.street) * (G.rush ? 2 : 1) : `${E.count(G.players[0], o.street)} of ${S[o.street].size}`}</button>`).join('')}</div>${cancel}`);
const pickRival = (title, opts) => opts.length === 1 ? opts[0] : from(opts, `<h2>${title}</h2><div class="picks">${opts.map((o, i) => { const pl = G.players[o.target]; return `<button class="foe" data-v="${i}">${avatar(pl)}<span>${pl.name}<small>${coins(E.sum(pl.bank))} banked, ${E.done(pl)} finished</small></span></button>`; }).join('')}</div>${cancel}`);
function pickCard(title, opts, get, who) {
  const seen = new Set(), list = []; // several options can point at the same house
  opts.forEach((o, i) => { const c = get(o); if (!seen.has(c.id)) { seen.add(c.id); list.push([i, c, who(o), o.as && who(o) ? o.street : o.giveFrom]); } });
  let last = -1;
  return from(opts, `<h2>${title}</h2><div class="picks">${list.map(([i, c, w, s]) => (w !== last && (last = w, w) ? `<div class="grp">${G.players[w].name}</div>` : '') + Art.card(c, { tag: 'button', attr: `data-v="${i}"`, street: s })).join('')}</div>${cancel}`);
}
function chooseMany(title, note, cards, start, ready) { // cards: [{card, from}]
  const on = new Set(start);
  return dialog(`<h2>${title}</h2><p>${note}</p><div class="picks">${cards.map(x => Art.card(x.card, { tag: 'button', street: S[x.from] ? x.from : undefined })).join('')}</div><div class="btns"><button class="go" id="ok"></button></div>`, (box, close) => {
    const draw = () => { box.querySelectorAll('.picks .card').forEach(b => { const y = on.has(+b.dataset.id); b.classList.toggle('sel', y); b.setAttribute('aria-pressed', y); }); const r = ready([...on].map(id => cards.find(x => x.card.id === id))); $('ok').textContent = r.label; $('ok').disabled = !r.ok; };
    box.onclick = e => { const b = e.target.closest('.card'); if (b) { const id = +b.dataset.id; on.has(id) ? on.delete(id) : on.add(id); sfx.card(); draw(); } if (e.target.closest('#ok') && !$('ok').disabled) close([...on]); };
    draw();
  });
}
const rules = () => dialog(`<h2>How to play</h2><p>Be the first to finish three streets.</p><ul><li>You draw 2 cards each turn, or 5 if your hand is empty. Then play up to 3.</li><li>Build houses, bank cards as coins, or play them for their effect. The number in the corner is what a card is worth.</li><li>You pay rivals from your bank and your streets, never from your hand. Nobody gives change.</li><li>Cat Burglar and House Swap only reach unfinished streets. Moving Van takes a finished one.</li><li>Hold a Guard Goose. When someone targets you, it can cancel the play. A goose can cancel a goose.</li><li>On your turn, tap an outlined house in your streets to move it for free.</li><li>With two streets finished, ring the bell before you end your turn. Forget, and a rival can catch you for ${E.SLIP} coins. You can catch them too.</li><li>You can keep ${E.HAND} cards at the end of a turn.</li></ul><h2>Rent by houses built</h2><div class="rents">${E.KEYS.map(s => `<div style="--c:${S[s].color}">${S[s].name}: ${S[s].rent.join(', ')}</div>`).join('')}</div><div class="btns"><button class="go" data-v="1">Got it</button></div>`);
const inspect = p => { const pl = G.players[p]; return dialog(`<h2>${pl.name}'s table</h2><p>${pl.hand.length} cards in hand, ${coins(E.sum(pl.bank))} banked.</p><div class="town">${streetsHTML(pl) || 'No houses yet.'}</div><div class="btns"><button class="go" data-v="1">Close</button></div>`); };

// ---- animation ----
const spot = (p, zone) => (zone === 'deck' || zone === 'discard' ? $(zone) : p ? document.querySelector(`.rival[data-p="${p}"]`) : zone === 'hand' ? $('hand') : zone === 'bank' ? $('bank') : $('mine'))?.getBoundingClientRect();
async function fly(cards, a, b, hidden) {
  if (calm || !a || !b) return;
  await Promise.all(cards.slice(0, 6).map(async (c, i) => {
    await sleep(i * 90); sfx.card();
    const t = document.createElement('div'); t.innerHTML = Art.card(hidden ? null : c, { cls: 'fly' });
    const el = t.firstChild; document.body.append(el);
    const w = el.offsetWidth / 2, h = el.offsetHeight / 2, at = (r, s, d) => `translate(${r.left + r.width / 2 - w}px,${r.top + r.height / 2 - h}px) scale(${s}) rotate(${d}deg)`;
    await Promise.race([el.animate([{ transform: at(a, .6, -8) }, { transform: at(b, .85, 5) }], { duration: 380, easing: 'cubic-bezier(.3,.7,.3,1)' }).finished, sleep(700)]);
    el.remove();
  }));
}
// A played card swoops up big in the middle, holds, then drops on the pile.
async function spotlight(c, a, b, hold) {
  if (calm || !a || !b) return;
  sfx.card();
  const t = document.createElement('div'); t.innerHTML = Art.card(c, { cls: 'fly' });
  const el = t.firstChild; document.body.append(el);
  const w = el.offsetWidth / 2, h = el.offsetHeight / 2, at = (x, y, s, d) => `translate(${x - w}px,${y - h}px) scale(${s}) rotate(${d}deg)`, big = Math.min(1.9, innerHeight * .5 / (h * 2));
  const ms = 560 + hold, up = 300 / ms, mid = [innerWidth / 2, innerHeight * .44];
  await Promise.race([el.animate([{ transform: at(a.left + a.width / 2, a.top + a.height / 2, .5, -14), easing: 'cubic-bezier(.2,1.3,.4,1)' }, { transform: at(...mid, big, 0), offset: up }, { transform: at(...mid, big, 0), offset: 1 - 260 / ms, easing: 'ease-in' }, { transform: at(b.left + b.width / 2, b.top + b.height / 2, .66, 12) }], { duration: ms, fill: 'forwards' }).finished, sleep(ms + 300)]);
  el.remove();
}
function float(p, text) {
  const r = spot(p, 'bank'); if (calm || !r) return;
  const el = document.createElement('div'); el.className = 'float'; el.textContent = text; el.style.left = r.left + r.width / 2 + 'px'; el.style.top = r.top + r.height / 2 + 'px'; document.body.append(el);
  el.animate([{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: 'translate(-50%,-90%) scale(1.15)', offset: .25 }, { transform: 'translate(-50%,-140%)', opacity: 0 }], { duration: 1100, fill: 'forwards' }); setTimeout(() => el.remove(), 1100);
}
async function splash(html, ms, confetti) {
  const C = E.KEYS.map(k => S[k].color);
  $('splash').innerHTML = `<div>${html}</div>` + (confetti && !calm ? Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${C[i % 8]}"></i>`).join('') : '');
  if (!calm) {
    $('splash').firstChild.animate([{ transform: 'scale(.3) rotate(-9deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(3deg)', opacity: 1, offset: .25 }, { transform: 'scale(1)', opacity: 1, offset: .8 }, { transform: 'scale(1)', opacity: 0 }], { duration: ms, fill: 'forwards' });
    $('splash').querySelectorAll('i').forEach(i => i.animate([{ transform: 'none' }, { transform: `translate(${Math.random() * 160 - 80}px,110vh) rotate(${Math.random() * 900}deg)` }], { duration: ms * (.7 + Math.random() * .5), fill: 'forwards' }));
  }
  await sleep(ms); $('splash').innerHTML = '';
}

// ---- what the engine tells us ----
function playText(d) {
  const { p, card: c, target: t, street: s, amount } = d, st = s && S[s].name;
  if (c.kind === 'rent') return `${does(p, 'charge', 'charges')} ${c.any ? them(t) : 'everyone'} ${amount} rent for ${st}.`;
  return { errand: `${does(p, 'run', 'runs')} a Quick Errand for 2 cards.`, party: `${does(p, 'throw', 'throws')} a Street Party. Everyone chips in 2.`, debt: `${does(p, 'call', 'calls')} in an Old Favour from ${them(t)} for 5.`, rush: `Rush Hour! ${far(p) ? name(p) + "'s" : 'Your'} next rent is doubled.`, burglar: `${does(p, 'send', 'sends')} a Cat Burglar to ${st}.`, swap: `${does(p, 'want', 'wants')} to swap houses with ${them(t)}.`, van: `${does(p, 'send', 'sends')} the Moving Van for all of ${st}!` }[c.a];
}
const shows = {
  async turn({ p }) { say(far(p) ? `${name(p)}'s turn.` : 'Your turn!'); render(); if (!p) tone(660, 0, .15); await sleep(250); },
  async draw({ p, cards }) { await fly(cards, spot(0, 'deck'), spot(p, 'hand'), p > 0); render(); },
  async build({ p, card, street }) { say(card.a ? `${does(p, 'add', 'adds')} an attic to ${S[street].name}.` : `${does(p, 'build', 'builds')} on ${S[street].name}.`); await fly([card], spot(p, 'hand'), spot(p, 'town')); render(); },
  async bank({ p, card }) { say(`${does(p, 'bank', 'banks')} ${coins(card.v)}.`); await fly([card], spot(p, 'hand'), spot(p, 'bank')); sfx.coin(); render(); },
  async play(d) { say(playText(d)); await spotlight(d.card, spot(d.p, 'hand'), spot(0, 'discard'), d.p ? 750 : 250); render(); await sleep(d.p ? 250 : 100); },
  async pay({ from: f, to, cards }) { say(`${does(f, 'pay', 'pays')} ${them(to)} ${E.sum(cards)}.`); await fly(cards, spot(f, 'bank'), spot(to, 'bank')); sfx.coin(); render(); float(f, '-' + E.sum(cards)); float(to, '+' + E.sum(cards)); await sleep(450); },
  async broke({ p }) { say(`${does(p, 'have', 'has')} nothing to pay with.`); await sleep(600); },
  async take({ from: f, to, cards }) { say(`${does(to, 'take', 'takes')} ${cards.length > 1 ? 'a whole street' : 'a house'} from ${them(f)}.`); await fly(cards, spot(f, 'town'), spot(to, 'town')); render(); await sleep(400); },
  async goose({ p, against, card }) { say(`${does(p, 'loose', 'looses')} the goose on ${them(against)}!`); await fly([card], spot(p, 'hand'), spot(0, 'discard')); render(); sfx.honk(); await splash(Art.goose() + 'HONK!', 1150); },
  async complete({ p }) { render(); sfx.street(); say(`${does(p, 'have', 'has')} ${E.done(G.players[p])} of 3 streets finished.`); await splash(far(p) ? `${name(p)} finished a street` : 'Street finished!', 1200, !p); },
  async bell({ p }) { sfx.bell(); say(`${does(p, 'ring', 'rings')} the bell: one street to go!`); render(); await splash('Ding! One to go', 900); },
  async caught({ p, by }) { $('catch')?.remove(); sfx.oops(); say(`${does(p, 'forgot', 'forgot')} the bell. ${does(by, 'collect', 'collects')} ${E.SLIP}.`); await splash(far(p) ? 'Caught!' : 'You forgot the bell!', 1000); },
  async discard({ p, cards }) { say(`${does(p, 'discard', 'discards')} ${cards.length}.`); await fly(cards, spot(p, 'hand'), spot(0, 'discard')); render(); },
  async shuffle() { say('Shuffling the discards back in.'); render(); await sleep(400); },
  async move({ p, street }) { say(`${does(p, 'move', 'moves')} a house to ${S[street].name}.`); sfx.card(); render(); await sleep(p ? 350 : 0); },
  async win({ p }) {
    render(); if (mode !== 'online') keep(null);
    const w = store.get(); if (mode !== 'pass') store.set(p ? { lost: (w.lost || 0) + 1 } : { won: (w.won || 0) + 1 });
    const lost = p && mode !== 'pass';
    lost ? sfx.oops() : sfx.win();
    await splash(lost ? `${name(p)} wins!` : Art.goose() + (far(p) ? `${name(p)} wins!` : 'You win!'), 2200, !lost);
    const again = await dialog(`<h2>${far(p) ? `${name(p)} finished three streets first` : 'Three streets, all yours'}</h2><p>It took ${G.turns} turns. ${lost ? 'You had ' + E.done(G.players[0]) + ' finished.' : 'The goose is proud.'}</p><div class="btns">${mode === 'online' ? '<button class="go" data-v="1">Back to the room</button>' : '<button class="go" data-v="1">Play again</button><button data-v="">Start screen</button>'}</div>`);
    if (mode !== 'online') again ? begin() : home();
  },
};

// ---- your decisions ----
const WHAT = { rent: 'rent', party: 'their party', debt: 'an old favour' };
const human = {
  turn() {
    keep(); sel = null;
    return new Promise(r => {
      turnDone = a => { turnDone = null; sel = null; render(); r(a); };
      const me = G.players[0];
      if (!G.left) say(E.moves(G, 0).length ? 'No plays left. You can still move outlined houses.' : 'No plays left.');
      render();
      const needsBell = E.done(me) === E.GOAL - 1 && !me.rung;
      if (!G.left && !E.moves(G, 0).length && !needsBell) { const mineNow = turnDone; setTimeout(() => turnDone === mineNow && turnDone({ t: 'end' }), 700); }
    });
  },
  async goose(d) {
    const st = d.street && S[d.street].name, who = name(d.by);
    const t = d.counter ? `${who} loosed a goose on your play. Send yours back?` : d.amount ? `${who} wants ${d.amount} coins for ${d.a === 'rent' ? st + ' rent' : WHAT[d.a]}.` : d.a === 'van' ? `${who} is taking all of ${st}.` : d.a === 'swap' ? `${who} wants your ${Art.label(d.card)} for their ${Art.label(d.giving)}.` : `${who} is stealing your ${Art.label(d.card)}.`;
    return !!await dialog(`<h2>Loose the goose?</h2><p>${t}</p><div style="width:130px;margin:auto">${Art.goose()}</div><div class="btns"><button class="go" data-v="1">Honk!</button><button data-v="">${d.counter ? 'Let it go' : 'Allow it'}</button></div>`, (b) => { b.dataset.k = 'goose'; });
  },
  pay: d => chooseMany(`Pay ${name(d.to)} ${d.amount}`, 'We picked the cheapest way. Tap cards to change it. You get no change back.', E.payable(G.players[0]), E.bestPay(G, 0, d.amount), on => { const t = E.sum(on); return { ok: t >= d.amount, label: t >= d.amount ? `Pay ${t}` : `${d.amount - t} short` }; }),
  discard: d => chooseMany(`Discard ${d.n}`, `You can keep ${E.HAND} cards.`, G.players[0].hand.map(card => ({ card })), [], on => ({ ok: on.length === d.n, label: on.length === d.n ? 'Discard' : `Pick ${d.n}, chosen ${on.length}` })),
  catch: ({ p }) => new Promise(r => {
    const b = document.createElement('button'); b.id = 'catch'; b.textContent = `${name(p)} forgot the bell! Catch them`;
    const end = v => { b.remove(); clearTimeout(t); r(v); }, t = setTimeout(() => end(false), 3200);
    b.onclick = () => end(true); document.body.append(b);
  }),
};

// ---- playing on this device: against the computer, or passing it round ----
let real = null; // the whole table, for games this browser runs itself
function keep(gone) {
  if (mode === 'online') return;
  saved = gone === null ? null : { G: JSON.parse(JSON.stringify(real)), level, mode }; store.set({ game: saved });
}
// Cover the table until the next person says they are holding the device.
function handover(p, why) {
  const c = $('curtain'), who = real.players[p].name;
  c.querySelector('.bird').innerHTML = Art.goose(); c.querySelector('h2').textContent = `Pass to ${who}`; c.querySelector('p').textContent = why;
  const b = c.querySelector('button'); b.textContent = `I'm ${who}`; c.hidden = false; b.focus();
  return new Promise(done => { b.onclick = () => { me0 = p; G = E.view(real, p); render(); c.hidden = true; done(); }; });
}
// Whoever at the table shouts first taps their own name.
function shout(p) {
  const btns = real.players.map((pl, i) => i === p ? '' : `<button class="go" data-v="${i}">${pl.name}</button>`).join('');
  let t; const d = dialog(`<h2>${real.players[p].name} forgot the bell!</h2><p>Who caught it?</p><div class="btns">${btns}<button data-v="">Nobody</button></div>`, (_, close) => { t = setTimeout(() => close(''), 7000); });
  return d.then(v => { clearTimeout(t); return v ? +v : null; });
}
function play(game, how, resume) {
  const token = run = {}, n = game.players.length; let shouting = null;
  real = game; mode = how; turnDone = null; sel = null; msg = ''; me0 = mode === 'pass' ? -1 : 0;
  $('home').hidden = $('lobby').hidden = true;
  if (me0 >= 0) { G = E.view(real, 0); $('game').hidden = false; render(); }
  const live = async fn => { if (run !== token) return never; const v = await fn(); return run === token ? v : never; };
  const seat = async (p, why) => { if (mode === 'pass' && p !== me0) { $('game').hidden = false; await handover(p, why); } };
  E.run(game, {
    resume,
    emit: (t, d) => live(async () => {
      if (t === 'turn') { shouting = null; await seat(d.p, 'Your turn. No peeking, everyone else.'); }
      if (run !== token) return;
      G = E.view(real, me0); return shows[t]?.(E.tell(t, d, me0, n));
    }),
    ask: (p, t, d) => live(async () => {
      if (mode === 'solo' && p) { await sleep(t === 'turn' ? 550 : t === 'catch' ? 1800 + Math.random() * 1200 : 350); return E.bot(game, p, t, d, { sharp: level === 'sharp' }); }
      if (mode === 'pass' && t === 'catch') return await (shouting = shouting || shout(d.p)) === p;
      await seat(p, t === 'goose' || t === 'pay' ? 'A rival played something on you.' : 'Back to your turn.');
      if (run !== token) return;
      G = E.view(real, me0);
      const v = await human[t](E.toSeat(d, me0, n));
      return t === 'turn' ? E.fromSeat(v, me0, n) : v;
    }),
  }).catch(e => { console.error(e); say('Something broke in this game. Go back to the start screen and deal again.'); });
}
const picked = k => document.querySelector(`[name=${k}]:checked`).value;
function begin() {
  const how = picked('mode');
  if (how === 'pass') {
    const typed = [1, 2, 3, 4].map(i => clean($('p' + i).value)); store.set({ names: typed });
    const names = typed.map((s, i) => s || (i < 2 ? `Player ${i + 1}` : '')).filter(Boolean);
    const game = E.create({ names, first: Math.floor(Math.random() * names.length) });
    game.players.forEach((pl, i) => { pl.face = NAMES[i]; });
    return play(game, 'pass');
  }
  const n = +picked('n'); level = picked('lv');
  store.set({ n, level }); play(E.create({ names: ['You', ...NAMES.slice(0, n)], first: Math.floor(Math.random() * (n + 1)) }), 'solo');
}

// ---- playing online: the server runs the game, this shows it and sends answers ----
let net = null;
async function post(what, data) {
  let r; try { r = await fetch('/api/' + what, { method: 'POST', body: JSON.stringify(data) }); } catch { throw Error("Can't reach the game server. Check your connection."); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw Error(o.error || 'The server refused that.'); return o;
}
async function enter(what) {
  const nick = clean($('myname').value) || 'Player', code = $('code').value.trim().toUpperCase();
  if (what === 'join' && code.length !== 4) return netSay('Type the 4-letter code from your friend.');
  try { const s = await post(what, { name: nick, room: code }); store.set({ nick, seat: s }); connect(s); } catch (e) { netSay(e.message); }
}
// Free hosts sleep when no requests come in, so an open room checks in now and then.
setInterval(() => { if (net) fetch('/api/ping').catch(() => {}); }, 4 * 60e3);
const netSay = t => { $('netmsg').textContent = $('lobbymsg').textContent = t; if (net && !$('game').hidden) say(t); };
function connect(s) {
  net?.es.close(); run = {}; mode = 'online'; real = null;
  const my = net = { ...s, queue: [], busy: false, asks: new Set(), es: new EventSource(`/api/events?room=${encodeURIComponent(s.room)}&token=${encodeURIComponent(s.token)}`) };
  my.es.onopen = () => netSay('');
  my.es.onerror = () => {
    if (net !== my) return;
    if (my.es.readyState !== 2) return netSay('Connection lost. Trying again.');
    // The browser gave up. Find out whether the room is gone or just out of reach.
    fetch('/api/ping').then(r => { if (r.ok) { store.set({ seat: null }); home(); netSay('That room has closed.'); } else throw 0; }).catch(() => { if (net === my) { netSay('Connection lost. Trying again.'); setTimeout(() => net === my && connect(s), 2500); } });
  };
  my.es.onmessage = e => {
    if (net !== my) return;
    const m = JSON.parse(e.data);
    if (m.k === 'start') { my.queue = []; calloff(my); }
    if (m.k === 'cancel') { if (my.queue.some(q => q.id === m.id)) my.queue = my.queue.filter(q => q.id !== m.id); else if (my.asks.has(m.id)) calloff(my); return; }
    my.queue.push(m); pump(my);
  };
}
function calloff(my) { my.asks.clear(); turnDone = null; sel = null; $('catch')?.remove(); closeBox?.(null); if (G) render(); }
async function pump(my) {
  if (my.busy) return; my.busy = true;
  while (my.queue.length && net === my) {
    const m = my.queue.shift();
    if (m.view) { G = m.view; G.players.forEach(p => { p.name = clean(p.name); }); }
    try {
      if (m.k === 'lobby') showLobby(m);
      if (m.k === 'start') { $('home').hidden = $('lobby').hidden = true; $('game').hidden = false; msg = 'Here we go.'; render(); }
      if (m.k === 'ev') await shows[m.t]?.(m.d);
      if (m.k === 'ask') reply(my, m); // no waiting: the server may call it off
    } catch (e) { console.error(e); }
  }
  my.busy = false;
}
async function reply(my, m) {
  my.asks.add(m.id);
  const value = await human[m.t](m.d);
  if (net !== my || !my.asks.delete(m.id)) return;
  for (let i = 0; i < 5 && net === my; i++) { // ride out a brief drop
    try { await post('answer', { room: my.room, token: my.token, id: m.id, value }); return; } catch (e) { netSay(e.message); if (!/reach/.test(e.message)) return; await sleep(1500); }
  }
}
function showLobby(m) {
  G = null; turnDone = null; $('home').hidden = $('game').hidden = true; $('lobby').hidden = false;
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname), link = (local ? m.share : location.origin) + '/#' + m.code;
  $('roomcode').textContent = m.code; $('link').value = link;
  $('sharing').textContent = local ? 'Friends on your Wi-Fi can open this link, or type the code:' : 'Send friends this link, or have them type the code:';
  $('seats').innerHTML = [0, 1, 2, 3].map(i => { const s = m.seats[i]; return s ? `<div>${Art.face(s.face)}${clean(s.name)}<small>${i === m.you ? 'You' : s.bot ? 'Computer' : s.on ? 'Ready' : 'Reconnecting'}</small></div>` : '<div class="free">Empty seat</div>'; }).join('');
  const bots = m.seats.some(s => s.bot), full = m.seats.length > 3;
  $('lobbybtns').innerHTML = (m.host ? `<button class="go" data-do="start" ${m.seats.length < 2 ? 'disabled' : ''}>Start game</button><button data-do="add" ${full ? 'disabled' : ''}>Add computer player</button>${bots ? '<button data-do="remove">Remove computer player</button>' : ''}` : '') + '<button data-do="copy">Copy link</button><button data-do="leave">Leave</button>';
  $('lobbymsg').textContent = m.host ? (m.seats.length < 2 ? 'You need at least 2 players.' : '') : 'Waiting for the host to start.';
}
$('lobbybtns').onclick = async e => {
  const what = e.target.closest('button')?.dataset.do; if (!what || !net) return;
  const s = { room: net.room, token: net.token };
  if (what === 'copy') { try { await navigator.clipboard.writeText($('link').value); netSay('Link copied.'); } catch { $('link').select(); netSay('Link selected. Copy it from the box above.'); } return; }
  try {
    if (what === 'start') await post('start', s);
    if (what === 'add' || what === 'remove') await post('bot', { ...s, add: what === 'add' });
    if (what === 'leave') { net.es.close(); net = null; store.set({ seat: null }); home(); await post('leave', s); }
  } catch (err) { netSay(err.message); }
};
async function checkServer() {
  let ok = false; try { ok = location.protocol.startsWith('http') && (await (await fetch('/api/ping')).json()).game === 'rowhouse-rumble'; } catch {}
  $('create').disabled = $('join').disabled = !ok;
  $('netmsg').textContent = ok ? '' : 'Online play needs the game server. Run "node server.js" in the game folder, then open the link it prints.';
  const s = store.get().seat; $('rejoin').hidden = !ok || !s; if (s) $('rejoin').textContent = `Rejoin ${s.room}`;
}
function showMode() {
  const m = picked('mode'); document.querySelectorAll('[data-mode]').forEach(d => { d.hidden = d.dataset.mode !== m; });
  $('start').hidden = m === 'online'; if (m === 'online') checkServer();
}
function home() {
  run = {}; net?.es.close(); net = null; G = real = null; turnDone = null; closeBox?.(null); $('catch')?.remove(); $('curtain').hidden = true;
  $('game').hidden = $('lobby').hidden = true; showMode(); $('home').hidden = false; $('resume').hidden = !saved;
  const w = store.get(); $('wins').textContent = w.won || w.lost ? `Won ${w.won || 0}, lost ${w.lost || 0}` : '';
}
const icon = () => { $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9v6h4l5 4V5L7 9z"/><path d="${sound ? 'M16 9q3 3 0 6M19 6q5 6 0 12' : 'm16 9 6 6m0-6-6 6'}"/></svg>`; $('mute').setAttribute('aria-pressed', sound); $('hush').textContent = sound ? 'Sound on' : 'Sound off'; };

$('start').onclick = begin; $('rules').onclick = $('help').onclick = () => { if ($('veil').hidden) rules(); };
$('resume').onclick = () => { const s = saved; level = s.level; play(JSON.parse(JSON.stringify(s.G)), s.mode || 'solo', true); };
$('leave').onclick = home;
$('modes').onchange = () => { store.set({ mode: picked('mode') }); showMode(); };
$('create').onclick = () => enter('create'); $('join').onclick = () => enter('join');
$('code').onkeydown = e => { if (e.key === 'Enter' && !$('join').disabled) enter('join'); };
$('rejoin').onclick = () => connect(store.get().seat);
$('mute').onclick = $('hush').onclick = () => { sound = !sound; store.set({ sound }); icon(); };
$('rivals').onclick = e => { const b = e.target.closest('.rival'); if (b && $('veil').hidden) inspect(+b.dataset.p); };
$('hand').onclick = e => { const b = e.target.closest('.card'); if (b && turnDone) { const id = +b.dataset.id; if (sel === id && G.left) return $('acts').querySelector('[data-c]')?.click(); sel = id; sfx.card(); render(); } };
$('mine').onclick = async e => {
  const b = e.target.closest('[data-move]'); if (!b || !turnDone) return;
  const o = await pickStreet('Move this house to', E.moves(G, 0).filter(m => m.id === +b.dataset.move)); if (o && turnDone) turnDone(o);
};
$('acts').onclick = async e => {
  const b = e.target.closest('button'); if (!b || !turnDone) return;
  if (b.id === 'bell') return turnDone({ t: 'bell' });
  if (b.id === 'end') return turnDone({ t: 'end' });
  const c = G.players[0].hand.find(x => x.id === sel), o = await choices(c, E.options(G, 0).filter(x => x.id === sel))[+b.dataset.c].run();
  if (o && turnDone) turnDone(o);
};
addEventListener('resize', () => G && fan());
document.fonts?.ready.then(() => G && fan());
$('terrace').innerHTML = Art.terrace(); $('scene').innerHTML = Art.square(); icon();
$('fan').innerHTML = [{ kind: 'coin', v: 5 }, { kind: 'house', s: 'teapot', n: 0, v: 2 }, { kind: 'act', a: 'goose', v: 4 }, { kind: 'house', s: 'plum', n: 1, v: 2 }, { kind: 'act', a: 'burglar', v: 3 }].map(c => Art.card(c)).join('');
[...$('fan').children].forEach((c, i) => { c.style.setProperty('--r', (i - 2) * 9 + 'deg'); c.style.setProperty('--y', (i - 2) ** 2 * 5 + 'px'); });
const was = store.get();
const invite = /^#([a-z]{4})$/i.exec(location.hash)?.[1];
if (invite) $('code').value = invite.toUpperCase();
$('myname').value = was.nick || ''; (was.names || []).forEach((s, i) => { $('p' + (i + 1)).value = s; });
for (const [k, v] of [['n', was.n], ['lv', was.level], ['mode', invite ? 'online' : was.mode]]) { const r = v && document.querySelector(`[name=${k}][value="${v}"]`); if (r) r.checked = true; }
const hot = window.claude?.hot, start = d => { if (d?.saved) saved = d.saved; home(); if (d?.playing && saved) $('resume').click(); };
hot?.snapshot?.(() => ({ saved, playing: !!real }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
