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
  // ---- card pictures: every street has its own building ----
  const O = 'stroke="#14292c" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  const box = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${O}/>`;
  const shp = (d, f) => `<path d="${d}" fill="${f}" ${O}/>`;
  const dot = (x, y, r, f, line = O) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${line}/>`;
  const pane = (x, y, on, w = 9, h = 11) => box(x, y, w, h, on ? '#ffe27a' : '#e8fbff', 1) + `<path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" ${O} style="stroke-width:1.3"/>`;
  const awning = (x, y, w, a, b) => Array.from({ length: 5 }, (_, i) => shp(`M${x + i * w / 5} ${y}h${w / 5}v7q${-w / 10} 6 ${-w / 5} 0z`, i % 2 ? b : a)).join('');
  const tree = (x, y, f) => box(x - 1.5, y, 3, 12, '#7a4a22') + dot(x, y - 3, 8, f);
  const scenes = {
    marigold: (c, d, n) => shp('M22 72V38L50 14l28 24v34z', c) + shp('M16 41 50 11l34 30-5 5-29-25-29 25z', d) + dot(50, 34, 5, '#e8fbff') + pane(29, 47, n % 2) + pane(62, 47, 1) + box(44, 50, 12, 22, d, 2)
      + [27, 33, 39, 61, 67, 73].map(x => dot(x, 62, 3, '#ff7a1a')).join('') + [8, 14, 86, 92].map(x => box(x - 2, 60, 4, 12, '#fff', 1)).join(''),
    teapot: (c, d, n) => shp('M20 72V34h60v38z', c) + box(16, 29, 68, 7, d, 2) + shp('M38 28q-5-17 12-17t12 17z', '#fff') + shp('M61 17q9 0 6 8l-6 1', 'none') + shp('M38 21l-9-6 4 11 6 1', '#fff') + dot(50, 9, 2.5, d) + awning(20, 46, 60, '#fff', d) + pane(26, 57, 1, 14, 10) + pane(60, 57, n % 2, 14, 10) + box(45, 56, 10, 16, d, 2),
    cinder: (c, d, n) => box(24, 10, 8, 26, d) + box(66, 4, 8, 30, d) + dot(30, 6, 4, '#fff') + dot(37, 2, 5, '#fff') + dot(72, 0, 4, '#fff') + shp('M18 72V38h10v-8h10v-8h24v8h10v8h10v34z', c) + ['24 44h8', '68 44h8', '46 30h8', '22 66h7', '71 66h7'].map(m => `<path d="M${m}" ${O}/>`).join('') + pane(35, 36, 1) + pane(56, 36, n % 2) + pane(26, 51, n > 1) + pane(65, 51, 1) + shp('M43 72V59q0-7 7-7t7 7v13z', d),
    plum: (c, d, n) => shp('M42 72V36h42v36z', c) + shp('M38 36h50l-7-13H45z', d) + shp('M16 72V28h24v44z', c) + shp('M12 29 28 4l16 25z', d) + shp('M28 5V-4l9 3-9 4', '#ffd75e') + dot(28, 38, 5, n % 2 ? '#ffe27a' : '#e8fbff') + pane(23, 50, 1) + pane(48, 42, 1) + pane(68, 42, n > 1) + box(56, 53, 13, 19, d, 6),
    lantern: (c, d, n) => shp('M10 66V32l14-12 14 12v34z', c) + shp('M38 66V24l13-14 13 14v42z', '#fff') + shp('M64 66V36h25v30z', c) + shp('M61 37l6-11h19l6 11z', d) + pane(20, 38, 1) + pane(47, 28, n % 2) + pane(47, 44, 1) + pane(72, 43, n > 1) + box(19, 54, 9, 12, d) + `<path d="M0 72q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0V90H0z" fill="#2aa7d6" ${O}/>` + [8, 93].map(x => box(x - 1, 46, 2, 22, d) + dot(x, 43, 5, '#ffe27a')).join(''),
    moss: (c, d, n) => tree(12, 58, c) + tree(90, 54, c) + shp('M24 72V44h52v28z', '#f3dcae') + shp('M16 47q8-32 34-32t34 32q-9 6-17 0-8 6-17 0-8 6-17 0-9 6-17 0z', c) + box(60, 10, 8, 14, d) + [34, 48, 62].map((x, i) => dot(x, 30 - (i === 1 ? 6 : 0), 2, '#fff')).join('') + pane(30, 53, 1) + pane(61, 53, n % 2) + box(44, 53, 12, 19, d, 3),
    biscuit: (c, d, n) => box(66, 14, 9, 20, d) + shp('M18 72V32h64v40z', c) + box(14, 27, 72, 7, d, 2) + dot(44, 22, 13, '#e9b56e') + [[39, 18], [48, 17], [44, 25], [37, 25], [50, 25]].map(([x, y]) => dot(x, y, 1.6, d, '')).join('') + awning(18, 42, 64, '#fff', '#dd4033') + pane(24, 54, 1, 18, 12) + pane(64, 54, n % 2, 12, 12) + box(47, 53, 12, 19, d, 2),
    flamingo: (c, d, n) => shp('M26 72V22h58v50z', c) + shp('M22 23q4-9 11-5 4-9 11-3 6-8 13-1 7-6 12 2 9-4 13 7z', '#fff') + pane(33, 30, 1) + pane(51, 30, n % 2) + pane(69, 30, 1) + box(26, 46, 58, 4, '#fff', 2) + awning(30, 52, 50, d, '#fff') + box(49, 61, 12, 11, d) + shp('M10 72q4-18 1-34h4q4 18 1 34z', '#a8703c') + ['M13 39Q2 30-3 40q9-3 16-1z', 'M13 39q9-11 17-2-9-1-17 2z', 'M13 39Q6 24-2 27q8 4 15 12z', 'M13 39q3-16 12-13-7 5-12 13z'].map(p => shp(p, '#3f9a5a')).join(''),
  };
  function scene(s, n = 0) {
    const { color: c, dark: d } = S[s], tint = `color-mix(in srgb,${c} 26%,#fff)`;
    return svg('0 -6 100 90', `<path d="M0-6h100v90H0z" fill="${tint}"/><circle cx="${n % 2 ? 14 : 86}" cy="10" r="9" fill="#ffd75e"/><path d="M0 60q25-14 50-4t50-4v32H0z" fill="${c}" opacity=".45"/><g ${n % 2 ? 'transform="matrix(-1 0 0 1 100 0)"' : ''}>${scenes[s](c, d, n)}</g><path d="M0 72h100v12H0z" fill="${s === 'lantern' ? 'none' : d}"/>`, 'preserveAspectRatio="xMidYMid slice"');
  }
  const HUE = { errand: '#1f9e8b', party: '#e0468f', debt: '#2f6fd6', burglar: '#7f8fd0', swap: '#7d4cc4', van: '#3b9440', goose: '#ff8b22', attic: '#b4512a', rush: '#d6323a' };
  const NOTE = { 1: ['#7ccf9b', '#1c6b41'], 2: ['#8cc7f2', '#1b5387'], 3: ['#f5a9c4', '#8d2149'], 5: ['#c5a4ee', '#4d2584'] };
  const first = s => S[s].name.split(' ')[0];
  // Everything on a card is sized in em, and 1em is a tenth of the card's width.
  function card(c, { tag = 'div', cls = '', attr = '', street } = {}) {
    let k, style = '', body = '';
    if (!c || !c.kind) { k = 'back'; body = `<span class="seal">${goose()}</span>`; }
    else if (c.kind === 'coin') {
      const [a, b] = NOTE[c.v]; k = 'coin'; style = `--c:${a};--d:${b}`;
      body = `<span class="big">${c.v}</span><span class="stack">${'<i></i>'.repeat(c.v)}</span><span class="nm">${c.v === 1 ? 'Coin' : 'Coins'}</span>`;
    } else if (c.kind === 'house') {
      const h = S[c.s]; k = 'house'; style = `--c:${h.color};--d:${h.dark}`;
      body = `<span class="art">${scene(c.s, c.n)}</span><span class="nm">${h.name}</span><span class="ladder">${h.rent.map((r, i) => `<i class="${i === h.size - 1 ? 'full' : ''}">${r}</i>`).join('')}</span>`;
    } else if (c.kind === 'wild' && c.any) {
      k = 'any'; style = '--c:#fff;--d:#14292c';
      body = `<span class="stripes">${Engine.KEYS.map(s => `<i style="background:${S[s].color}"></i>`).join('')}</span><span class="medal">${svg('0 0 60 60', `<path d="M8 32 30 10l22 22v22H8z" fill="#fff" ${O}/><path d="M30 24l3.500 7.500 8 1-6 5.500 1.600 8-7.100-4-7.100 4 1.600-8-6-5.500 8-1z" fill="#ffd75e" ${O}/>`)}</span><span class="nm">Any street</span>`;
    } else if (c.kind === 'wild') {
      const [a, b] = street === c.opts[1] ? [c.opts[1], c.opts[0]] : c.opts; k = 'two'; style = `--c:${S[a].color};--d:${S[a].dark};--c2:${S[b].color};--d2:${S[b].dark}`;
      body = `<span class="half">${scene(a, 0)}</span><span class="nm">${S[a].name}</span><span class="nm b">${S[b].name}</span><span class="half">${scene(b, 1)}</span>`;
    } else if (c.kind === 'rent') {
      k = 'rent'; const o = c.opts; style = `--d:#14292c;--bg:${c.any ? `conic-gradient(${Engine.KEYS.map((s, i) => `${S[s].color} ${i * 45}deg ${i * 45 + 45}deg`).join(',')})` : `linear-gradient(135deg,${S[o[0]].color} 50%,${S[o[1]].color} 50%)`}`;
      body = `<span class="medal">${pic('rent')}</span><span class="nm">Rent day</span><span class="tx">${c.any ? 'Any street, one rival pays' : `${first(o[0])} or ${first(o[1])}, everyone pays`}</span>`;
    } else {
      k = 'act'; style = `--c:${HUE[c.a]};--d:#14292c`;
      body = `<span class="medal">${pic(c.a)}</span><span class="nm">${Engine.ACTS[c.a].name}</span><span class="tx">${Engine.ACTS[c.a].text}</span>`;
    }
    const val = c && c.kind && c.kind !== 'coin' ? `<span class="val">${c.v}</span>` : c && c.kind ? `<span class="val">${c.v}</span>` : '';
    return `<${tag} class="card ${k} ${cls}" style="${style}" ${c && c.kind ? `data-id="${c.id}" aria-label="${label(c)}"` : ''} ${attr}><span class="face">${body}</span>${val}</${tag}>`;
  }
  function about(c) {
    if (c.kind === 'coin') return 'Bank it to pay rivals later.';
    if (c.kind === 'house') return `Rent grows as you build: ${S[c.s].rent.join(', ')}.`;
    if (c.kind === 'wild') return c.any ? 'Fits any street. Worth nothing as payment.' : `Counts for ${c.opts.map(o => S[o].name).join(' or ')}.`;
    if (c.kind === 'rent') return c.any ? 'Pick any street you own. One rival pays its rent.' : `Every rival pays your rent for ${c.opts.map(o => S[o].name).join(' or ')}.`;
    return Engine.ACTS[c.a].text;
  }
  // The town square everyone sits around.
  function square() {
    const roofs = Array.from({ length: 26 }, (_, i) => { const x = i * 62 - 6, h = 60 + (i * 37 % 50), s = Engine.KEYS[(i * 5) % 8]; return `<g opacity=".9"><path d="M${x} 330V${330 - h}l31-${20 + i % 3 * 8} 31 ${20 + i % 3 * 8}V330z" fill="${S[s].color}"/><path d="M${x} ${330 - h}l31-${20 + i % 3 * 8} 31 ${20 + i % 3 * 8}z" fill="${S[s].dark}"/><path d="M${x + 12} ${345 - h}h12v14h-12zM${x + 38} ${345 - h}h12v14h-12z" fill="#fff3c2"/></g>`; }).join('');
    const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 30q-2-18 18-18 8-18 28-10 18-4 20 14 18 0 16 14z" fill="#fff" opacity=".85"/>`;
    const ring = (rx, ry, w, f) => `<ellipse cx="800" cy="720" rx="${rx}" ry="${ry}" fill="${f}" stroke="#d9a866" stroke-width="${w}"/>`;
    const spokes = Array.from({ length: 48 }, (_, i) => { const a = i * Math.PI / 24, r = i % 2 ? .62 : .3; return `<path d="M${800 + 1000 * r * Math.cos(a)} ${720 + 460 * r * Math.sin(a)}L${800 + 985 * Math.cos(a)} ${720 + 452 * Math.sin(a)}" stroke="#e0b475" stroke-width="4"/>`; }).join('');
    return svg('0 0 1600 1000', `<path d="M0 0h1600v1000H0z" fill="#7fd3ea"/>${cloud(120, 60, 1.7)}${cloud(1180, 40, 2)}${cloud(700, 90, 1.2)}<path d="M0 260q400-90 800-20t800-10v300H0z" fill="#8ccf6a"/>${roofs}<path d="M0 322h1600v700H0z" fill="#6fb552"/><ellipse cx="800" cy="744" rx="1010" ry="470" fill="#a9713a"/>${ring(1000, 460, 10, '#f6d9a6')}${spokes}${ring(620, 285, 5, 'none')}${ring(300, 138, 5, '#fbe6bf')}`, 'preserveAspectRatio="xMidYMid slice"');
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
  return { facade, goose, pic, face, card, label, about, square, terrace };
})();
