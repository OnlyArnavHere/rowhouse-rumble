// All artwork is drawn here in SVG. Nothing is loaded from elsewhere.
const Art = (() => {
  const S = Engine.STREETS, INK = '#14292c';
  const svg = (box, body, extra = '') => `<svg viewBox="${box}" ${extra} aria-hidden="true">${body}</svg>`;
  const roofs = [
    d => `<path d="M0 26 25 4 50 26Z" fill="${d}"/><path d="M36 6h7v13l-7-6z" fill="${d}"/>`,
    d => `<path d="M0 26v-6h8v-7h8V6h18v7h8v7h8v6z" fill="${d}"/>`,
    d => `<path d="M0 26q0-20 25-20t25 20z" fill="${d}"/><circle cx="25" cy="17" r="4" fill="#ffe9a8"/>`,
    d => `<path d="M0 26 6 10h38l6 16z" fill="${d}"/><path d="M19 22v-8l6-5 6 5v8z" fill="#ffe9a8"/>`,
  ];
  // One 50x70 facade. They join edge to edge, so a street reads as a terrace.
  function facade(c, s, lit) {
    const wildAny = c.any, two = c.kind === 'wild' && !wildAny;
    const main = S[s] || S[c.opts[0]], other = two ? S[c.opts.find(o => o !== s) || c.opts[1]] : null;
    const n = c.n ?? 2, glass = lit ? '#ffe680' : '#dff3f5';
    const win = (x, y) => `<rect x="${x}" y="${y}" width="10" height="12" rx="${n % 2 ? 5 : 1}" fill="${glass}" stroke="${main.dark}" stroke-width="2"/>`;
    const wall = wildAny ? Engine.KEYS.map((k, i) => `<rect x="${i * 6.25}" y="25" width="6.500" height="45" fill="${S[k].color}"/>`).join('')
      : `<rect y="25" width="50" height="45" fill="${main.color}"/>${other ? `<path d="M50 25V70H0z" fill="${other.color}"/>` : ''}`;
    return svg('0 0 50 70', roofs[n % 4](wildAny ? INK : main.dark) + wall + win(7, 31) + win(33, 31) + win(33, 50)
      + `<path d="M8 70V56q0-6 6-6t6 6v14z" fill="${main.dark}"/><circle cx="17" cy="61" r="1.300" fill="#ffd75e"/>`);
  }
  const goose = (extra = '') => svg('0 0 120 120', `<path d="M18 76q-12-9-14-20 16 4 28 10 22-9 40 1 8-10 4-32-3-24 15-25 17 0 15 19-1 9-8 16-1 40-24 53-36 13-56-22z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M34 76q14 16 34 4" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="m104 20 15-3-7 9 6 7-15-2z" fill="#ff8b22" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="93" cy="22" r="3.500" fill="${INK}"/><path d="m84 13 10 3" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M44 101v13h10M62 101v13h10" fill="none" stroke="#ff8b22" stroke-width="5" stroke-linecap="round"/>`, extra);
  const st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const pics = {
    errand: `<path d="M20 34q10-26 20 0" fill="none" ${st}/><path d="M10 34h40l-5 24H15z" fill="#f5b921" ${st}/><path d="M22 41v10M30 41v10M38 41v10" ${st}/>`,
    party: `<path d="M4 14q26 18 52 0" fill="none" ${st}/><path d="m10 18 8 3-6 11zM25 23h10l-5 12zM42 21l8-3-2 14z" fill="#f27ca6" ${st}/><path d="M18 58V46h24v12z" fill="#27b3a2" ${st}/><path d="M30 46v-6" ${st}/>`,
    debt: `<rect x="7" y="17" width="46" height="34" rx="3" fill="#fff" ${st}/><path d="m7 19 23 18 23-18" fill="none" ${st}/><circle cx="30" cy="38" r="7" fill="#dd4033" ${st}/>`,
    burglar: `<path d="M12 28 10 8l13 9h14l13-9-2 20q4 26-18 27-22-1-18-27z" fill="#55606b" ${st}/><path d="M10 26q20 9 40 0v11q-20 7-40 0z" fill="${INK}"/><circle cx="22" cy="33" r="3.500" fill="#ffd75e"/><circle cx="38" cy="33" r="3.500" fill="#ffd75e"/><path d="m27 44 3 3 3-3" fill="none" ${st}/>`,
    swap: `<path d="M5 34V22l9-8 9 8v12z" fill="#dd4033" ${st}/><path d="M37 56V44l9-8 9 8v12z" fill="#3f7be0" ${st}/><path d="M31 17q15-2 15 12m-5-5 5 6 5-6M29 52q-15 2-15-11m-5 5 5-6 5 6" fill="none" ${st}/>`,
    van: `<path d="M4 16h33v30H4z" fill="#6aa335" ${st}/><path d="M37 25h11l8 10v11H37z" fill="#ffd75e" ${st}/><circle cx="16" cy="48" r="6" fill="#fff" ${st}/><circle cx="45" cy="48" r="6" fill="#fff" ${st}/><path d="M13 38v-8l7-6 7 6v8z" fill="#fff" ${st}/>`,
    attic: `<path d="M4 50 30 12l26 38z" fill="#8d56c4" ${st}/><path d="M22 46V34l8-7 8 7v12z" fill="#ffe680" ${st}/><path d="M30 30v15M23 38h14" ${st}/>`,
    rush: `<circle cx="30" cy="34" r="21" fill="#fff" ${st}/><path d="M30 21v13l9 6M30 13V6m-6 0h12" fill="none" ${st}/>`,
    rent: `<circle cx="20" cy="22" r="11" fill="#ffd75e" ${st}/><circle cx="20" cy="22" r="3" fill="${INK}"/><path d="m28 30 22 22m-8-8 6-5m-1 11 5-5" fill="none" ${st}/>`,
  };
  const pic = a => a === 'goose' ? goose() : svg('0 0 60 62', pics[a]);
  const faces = { // the neighbours
    Juniper: `<path d="M8 20 6 4l12 7zM42 20l2-16-12 7z" fill="#c9581c"/><circle cx="25" cy="27" r="19" fill="#ee7d32"/><path d="M8 34q17-10 34 0-7 14-17 14T8 34z" fill="#fff"/><circle cx="18" cy="24" r="2.500"/><circle cx="32" cy="24" r="2.500"/><circle cx="25" cy="35" r="3"/>`,
    Barnaby: `<circle cx="10" cy="12" r="6" fill="#444c55"/><circle cx="40" cy="12" r="6" fill="#444c55"/><circle cx="25" cy="27" r="19" fill="#f4f4ee"/><path d="M11 14q9 6 8 22-6 0-10-6-1-9 2-16zM39 14q-9 6-8 22 6 0 10-6 1-9-2-16z" fill="#444c55"/><circle cx="16" cy="26" r="2.500" fill="#fff"/><circle cx="34" cy="26" r="2.500" fill="#fff"/><circle cx="25" cy="38" r="3.500"/>`,
    Olive: `<path d="M8 8l10 5h14l10-5-2 16H10z" fill="#80583a"/><circle cx="25" cy="28" r="19" fill="#a97a52"/><circle cx="17" cy="24" r="8" fill="#fff"/><circle cx="33" cy="24" r="8" fill="#fff"/><circle cx="17" cy="24" r="3.500"/><circle cx="33" cy="24" r="3.500"/><path d="m21 31 4 7 4-7z" fill="#ffb52e"/>`,
  };
  faces.Pickle = `<circle cx="14" cy="13" r="8" fill="#7cbf45"/><circle cx="36" cy="13" r="8" fill="#7cbf45"/><ellipse cx="25" cy="29" rx="21" ry="17" fill="#7cbf45"/><circle cx="14" cy="12" r="4.500" fill="#fff"/><circle cx="36" cy="12" r="4.500" fill="#fff"/><circle cx="14" cy="12" r="2.300"/><circle cx="36" cy="12" r="2.300"/><path d="M13 31q12 9 24 0" fill="none" stroke="#14292c" stroke-width="3" stroke-linecap="round"/>`;
  const face = name => svg('0 0 50 50', faces[name] || '');
  const band = o => `linear-gradient(90deg,${o.length > 2 ? Engine.KEYS.map(k => S[k].color).join(',') : `${S[o[0]].color} 50%,${S[o[1]].color} 50%`})`;
  function card(c, { tag = 'div', cls = '', attr = '', street } = {}) {
    let k = '', style = '', body;
    if (!c) { k = 'back'; body = goose(); }
    else if (c.kind === 'coin') { k = 'coin'; body = `<b>${c.v}</b>`; }
    else {
      let nm, art, tx;
      if (c.kind === 'house') { nm = S[c.s].name; art = facade(c, c.s); tx = 'Rent ' + S[c.s].rent.join(', '); style = `--c:${S[c.s].color}`; }
      else if (c.kind === 'wild') { nm = c.any ? 'Any street' : 'Two-way house'; art = facade(c, street); tx = c.any ? 'Fits all 8 streets' : c.opts.map(o => S[o].name.split(' ')[0]).join(' or '); style = `--c:#ffe9a8`; }
      else if (c.kind === 'rent') { nm = 'Rent day'; art = pic('rent'); tx = c.any ? 'Any street, one rival' : c.opts.map(o => S[o].name.split(' ')[0]).join(' or '); style = `--c:#fff;border-image:${band(c.opts)} 1;border-width:3px 3px 9px`; }
      else { nm = Engine.ACTS[c.a].name; art = pic(c.a); tx = Engine.ACTS[c.a].text; style = '--c:#cfe9e4'; }
      body = `<span class="nm">${nm}</span><span class="val">${c.v}</span><span class="art">${art}</span><span class="tx">${tx}</span>`;
    }
    return `<${tag} class="card ${k} ${cls}" style="${style}" ${c ? `data-id="${c.id}" aria-label="${label(c)}"` : ''} ${attr}>${body}</${tag}>`;
  }
  function label(c) {
    if (c.kind === 'coin') return `${c.v} coin${c.v > 1 ? 's' : ''}`;
    if (c.kind === 'house') return `${S[c.s].name} house`;
    if (c.kind === 'wild') return c.any ? 'any-street house' : `${c.opts.map(o => S[o].name).join(' or ')} house`;
    if (c.kind === 'rent') return c.any ? 'Rent day, any street' : `Rent day, ${c.opts.map(o => S[o].name).join(' or ')}`;
    return Engine.ACTS[c.a].name;
  }
  function terrace() {
    let h = '';
    for (let i = 0; i < 30; i++) { const s = Engine.KEYS[(i * 3) % 8]; h += `<g transform="translate(${i * 50} ${i % 3 * -2 + 8})">${facade({ kind: 'house', n: i * 7 % 4 }, s, i % 3 === 0).replace('<svg', '<svg width="50" height="70"')}</g>`; }
    return svg('0 0 1500 100', `<g>${h}</g><rect y="74" width="1500" height="26" fill="#14292c"/><rect y="74" width="1500" height="5" fill="#d9c7a0"/><g transform="translate(722 26)">${goose('width="62" height="62"')}</g>`, 'preserveAspectRatio="xMidYMax slice"');
  }
  return { facade, goose, pic, face, card, label, terrace };
})();
