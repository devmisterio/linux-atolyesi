// Parça parça canlanan görseller. Görselin üstüne tam oturan bir SVG katmanıdır, koordinatlar görselin kendi pikselleridir.
// Oynayan parçalar görselden kesilir; altlarında images/<ad>-zemin.jpg görünür. Bitince her şey sabit görseldeki yerine döner; EVER verilenler ve loop/show ile yazılanlar sürekli çalışır.
// Hareketler css/style.css içindeki .s-* sınıflarıdır: d başlama, t süre (saniye), n tekrar.
(function (root) {
  const EVER = 'infinite', CYCLE = 10;
  const YEL = '#f7dc7e', ICE = '#c9f1f7';
  const vars = o => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');
  const tm = (d, t, n = 1) => ({ d: d + 's', t: t + 's', n });
  const g = (cls, style, body) => `<g class="${cls}" style="${style}">${body}</g>`;
  const scene = (name, w, h, build) => {
    let ids = 0, defs = '', css = '';
    const clip = shape => { const id = `s-${name}-${ids++}`; defs += `<clipPath id="${id}">${shape}</clipPath>`; return `url(#${id})`; };
    const poly = p => `<polygon points="${p}"/>`, disc = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
    const cut = (shape, from = '') => `<image href="images/${name}${from}.jpg" width="${w}" height="${h}" clip-path="${clip(shape)}"/>`;
    const k = {
      clip, poly, disc, cut,
      // Ortak döngü: frames [[saniye, css], ...]; CYCLE saniyede bir hepsi birlikte başa sarar.
      // p: daha kısa dönem (CYCLE'ı tam bölmeli), d: dönemin neresinden başlayacağı.
      loop: (frames, body, tag = 'g', attrs = '', { p = CYCLE, d = 0 } = {}) => {
        const id = `s-${name}-${ids++}`;
        css += `@keyframes ${id}{${frames.map(([t, v]) => `${+(t / p * 100).toFixed(3)}%{${v}}`).join('')}}`;
        return `<${tag} ${attrs} style="animation:${id} ${p}s linear ${-d}s infinite">${body}</${tag}>`;
      },
      // Yalnızca verilen [baş, son] aralıklarında görünür
      show: (spans, body) => {
        const on = t => spans.some(([a, b]) => t >= a && t < b) ? 1 : 0, at = [...new Set([0, ...spans.flat()])].filter(t => t < CYCLE).sort((a, b) => a - b);
        return k.loop([...at.map(t => [t, `opacity:${on(t)};animation-timing-function:step-end`]), [CYCLE, `opacity:${on(0)}`]], body);
      },
      floor: (shape, end) => g('s-gone', vars(tm(end, .3)), cut(shape, '-zemin')),
      // Işık darbesi: yol boyunca ilerler
      run: (d, path, { n = 1, t = 1, c = ICE, sw = 2.4, len = 16 } = {}) => `<path class="s-run" pathLength="100" d="${path}" stroke="${c}" stroke-width="${sw}" stroke-dasharray="${len} 200" style="${vars({ ...tm(d, t, n), len })}"/>`,
      lit: (d, shape, { n = 3, t = .8, c = YEL, o = .75 } = {}) => `<g class="s-lit" fill="${c}" style="${vars({ ...tm(d, t, n), o })}">${shape}</g>`,
      rect: (x, y, rw, rh, a = 0, r = 1) => `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" rx="${r}"${a ? ` transform="rotate(${a} ${x + rw / 2} ${y + rh / 2})"` : ''}/>`,
      move: (cls, d, t, [x, y], body, more = {}, n = 1) => g(cls, `transform-origin:${x}px ${y}px;${vars({ ...tm(d, t, n), ...more })}`, body)
    };
    const body = build(k);
    return `<svg class="scene" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${css && `<style>${css}</style>`}${body}</svg>`;
  };
  // Kernel çekirdeği iki görselde de aynı: dış dişli, ters dönen göbek, atan ışık
  const core = (k, d, x, y, outer, inner, eye) =>
    k.move('s-turn', 0, 28, [x, y], k.cut(k.disc(x, y, outer)), { a: '-360deg' }, EVER) +
    k.move('s-turn', 0, 20, [x, y], k.cut(k.disc(x, y, inner)), { a: '360deg' }, EVER) +
    k.lit(d, `<circle cx="${x}" cy="${y}" r="${eye}"/>`, { n: EVER, t: 3, c: ICE, o: .55 });

  // Üstünde biçimi yazan paket kolisi, merkezi 0,0
  const parcelBox = t => `<rect x="-33" y="-20" width="66" height="40" rx="2" fill="#b0966f" stroke="#24242a" stroke-width="3"/><rect x="-31.5" y="-18.5" width="63" height="8" fill="#c9b189"/><rect x="-6" y="-18.5" width="12" height="8" fill="${YEL}"/><g transform="translate(0 13) scale(.86)"><text text-anchor="middle" fill="#24242a" font-weight="700">${t}</text></g>`;

  // Yol üzerinde zamanlı darbeler: moves [[baş, son, nereden, nereye], ...], konumlar yolun yüzdesi
  const pulses = (k, path, c, sw, len, moves) => {
    const at = (p, o, e) => `stroke-dashoffset:${-p};opacity:${o};animation-timing-function:${e}`, f = [[0, at(0, 0, 'step-end')]];
    moves.forEach(([a, b, p, q]) => f.push([a, at(p, 1, 'ease-in-out')], [b, at(q, 1, 'step-end')], [b + .01, at(q, 0, 'step-end')]));
    return k.loop([...f, [CYCLE, at(0, 0, 'linear')]], '', 'path', `d="${path}" pathLength="100" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${len} 200"`);
  };
  // Göz kırpma: eyes [[x, y, yarıçap], ...], c göz kapağının rengi, times saniyeler
  const CAT = '#e2953f';
  const blink = (k, eyes, c, times) => k.show(times.map(t => [t, t + .16]), eyes.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="#2b211c" stroke-width="1.600"/>`).join(''));
  const label = (x, y, size, c, t, more = '') => `<g transform="translate(${x} ${y}) scale(${size / 25})"><text fill="${c}" ${more}>${t}</text></g>`;

  // Şerit görsellerdeki terminal ekranı. Prompt parçalıdır: ['ogrenci@atolye:', ['~'], '$'], iç dizi içindekiler vurgulanır.
  // line: satır from'da görünür, type'ta cmd yazılmaya başlar, enter'da imleç gider; hepsi end'de silinir.
  const crt = (k, X, ROWS, end, SIZE = 21, INK = '#e4e1d4', HOT = YEL) => {
    const CH = SIZE * .6;
    const at = (row, col, t, c = INK) => label(X + col * CH, ROWS[row], SIZE, c, t, t.length > 1 ? `textLength="${t.length * 15}"` : '');
    const block = (row, col, spans) => k.show(spans, `<rect x="${X + col * CH}" y="${ROWS[row] - SIZE * .76}" width="${SIZE * .5}" height="${SIZE * .95}" fill="${HOT}"/>`);
    const line = (row, prompt, cmd, from, type, enter) => {
      let n = 0, text = ''; const key = i => type + i * .13, blink = [];
      prompt.forEach(p => { const hot = Array.isArray(p), t = hot ? p[0] : p; text += at(row, n, t, hot ? HOT : undefined) + (hot ? `<rect x="${X + n * CH}" y="${ROWS[row] + 6}" width="${t.length * CH - 1}" height="3" fill="${HOT}"/>` : ''); n += t.length; });
      for (let t = from; t < type; t += 1) blink.push([t, Math.min(type, t + .55)]);
      return k.show([[from, end]], text) + block(row, n + 1, blink) + [...cmd].map((c, i) => k.show([[key(i), end]], at(row, n + 1 + i, c)) + block(row, n + 2 + i, [[key(i), i < cmd.length - 1 ? key(i + 1) : enter]])).join('');
    };
    return { at, line };
  };

  root.LAB.scenes = {
    katmanlar: scene('katmanlar', 1520, 376, k => {
      const { rect, lit, run } = k;
      // Hardware: işlemciden yollara darbeler, sırayla yanan çipler, dönen disk ve okuma kolu
      const traces = ['M190 112.7H195L203 105V83L215 72', 'M122.7 95.5V87L103.7 69.5V62.5', 'M172.7 95.5V87L190 70V65', 'M105.5 112.7H99.5L91.7 105V94.5', 'M122.7 180V190L106 206.5V222', 'M172.7 180V190L193 210.5H215', 'M105.5 163H99.5L93 170V202.5L80.7 216', 'M190 163H197.5L203 169V192.5L215 203'];
      const hw = lit(0, rect(124, 114, 48, 48, 0, 4), { n: EVER, t: 2.5, c: ICE, o: .4 }) +
        traces.map((p, i) => run(i * .31, p, { n: EVER, t: 2.5, len: 24 })).join('') +
        ['M228.3 62V205', 'M242.3 205V62'].map((p, i) => run(i, p, { n: EVER, t: 2, sw: 4, len: 10 })).join('') +
        [[190, 44, 22, 10], [89, 73.5, 10, 9.5], [182.3, 264, 8.5, 7.5], [188, 325, 14.5, 7], [208.3, 325, 14.5, 7]].map(([x, y, a, b], i) => lit(i * .5, rect(x, y, a, b), { n: EVER, t: 2.5, c: ICE, o: .85 })).join('') +
        [[113, 325, 15.5, 7], [283, 290, 11, 16], [306, 248, 10, 51]].map(([x, y, a, b], i) => lit(i * .8, rect(x, y, a, b), { n: EVER, t: 2.5, o: .7 })).join('') +
        '<g class="s-disk">' + k.move('s-turn', 0, 2.5, [300, 116.5], '<path d="M300 101.5V79.5A37 37 0 0 1 318.5 84.5L307.5 103.5A15 15 0 0 0 300 101.5Z M300 131.5V153.5A37 37 0 0 1 281.5 148.5L292.5 129.5A15 15 0 0 0 300 131.5Z"/>', { a: '-360deg' }, EVER) + '</g>' +
        k.cut(k.poly('312,131 320,133 319,141 300,169 292,174 282,173 276,164 281,154'), '-zemin') +
        k.move('s-seek', 0, 5, [289.3, 163], k.cut(k.poly('314.5,133 318.5,135.5 317,141 298,168.5 290.5,173 282.5,170 279,163 283,155')), {}, EVER);
      // Kablolar: sarı istek soldan sağa gider, mavi cevap araçlardan shell'e döner
      const wire = (p, c, starts, back) => {
        const a = back ? -101 : 14, z = back ? 14 : -101, f = [[0, `stroke-dashoffset:${a}`]];
        starts.forEach(t => f.push([t, `stroke-dashoffset:${a};animation-timing-function:ease-in-out`], [t + .9, `stroke-dashoffset:${z};animation-timing-function:step-end`], [t + .91, `stroke-dashoffset:${a}`]));
        return k.loop([...f, [CYCLE, `stroke-dashoffset:${a}`]], '', 'path', `d="${p}" pathLength="100" stroke="${c}" stroke-width="5" stroke-dasharray="14 200"`);
      };
      const W1 = 'M327.5 224V272C327.5 308 342 328 368 328C404 328 420 303 453 301.5', W2 = 'M685 301.5C735 303 738 324 819 324', W3 = 'M1062 325C1118 331 1122 304 1172 302.5';
      const wires = wire(W1, YEL, [.2, 5, 8]) + wire(W2, YEL, [1.1, 5.9, 8.9]) + wire(W3, YEL, [2.6]) + wire(W3, ICE, [4, 7.6], true);
      const kernel = core(k, 0, 567.6, 169.6, 94, 69.4, 14.5) +
        lit(0, rect(640.5, 82, 20, 11, 48, 2), { n: EVER, t: 2.5, o: .9 }) + lit(1.2, rect(648, 253, 28, 5, -47), { n: EVER, t: 2.5, o: .9 }) +
        run(0, 'M670 192L676 193.5C671 224 652 252 625 267L620 262', { n: EVER, t: 2.5, sw: 3, c: YEL, len: 20 });
      // Shell: istek gelince komut yazılır, araçlardan dönen cevap satır satır görünür, sonra ekran temizlenir
      const END = 9.2, text = (from, x, y, t, c) => k.show([[from, END]], `<text x="${x}" y="${y}" fill="${c}">${t}</text>`);
      const cursor = (a, b, x) => { const spans = []; for (let t = a; t < b; t += 1) spans.push([t, Math.min(b, t + .55)]); return [spans, `<rect x="${x}" y="104" width="13" height="25" fill="${YEL}"/>`]; };
      const idle = cursor(0, 2, 890);
      const shell = '<rect x="849" y="95" width="25" height="38" rx="6" fill="#32353a"/>' + `<text x="856" y="126" fill="${YEL}">$</text>` +
        text(2, 890, 126, 'l', '#d9d6c8') + text(2.35, 907, 126, 's', '#d9d6c8') + text(4.9, 856, 164, 'notlar.txt', '#a9bfc4') + text(6.8, 856, 198, 'rapor.txt', '#a9bfc4') +
        k.show([...idle[0], [END, CYCLE]], idle[1]) + k.show([[2, 2.35]], cursor(0, 1, 907)[1]) + k.show(...cursor(2.35, END, 924)) +
        lit(0, rect(833, 278, 11, 11, 0, 2), { n: EVER, t: 2.5, o: .8 }) + lit(0, rect(1012, 320, 9, 5), { n: EVER, t: 1.25, o: .9 }) + lit(1, rect(1021, 277, 21, 12), { n: EVER, t: 2.5, c: ICE, o: .4 });
      // Utilities: istek gelince araçlar çıkar, çalışırken hafifçe oynar, iş bitince kutuya döner
      const tools = [
        k.poly('1221.5,163.5 1228,160.5 1235,159.5 1245,161.5 1251,166 1255.5,174 1256,181 1260.5,188 1308,215.5 1270,215.5 1247,205 1232,206 1221,202.5 1213.5,192.5 1211,181.5 1220,185 1229,188.5 1236,182 1238,175 1234,170'),
        k.poly('1257.5,140 1262.5,135.5 1273.5,143.5 1276,151.5 1308,184.5 1315,182 1320.5,185 1322.5,191 1333,197 1351,215.5 1320,215.5 1312.5,202.5 1303,199.5 1300.5,193.5 1304,187 1271,153.5 1265,151'),
        k.disc(1409, 171.7, 34) + k.poly('1379,193 1389.5,200.5 1382.5,215.5 1358,215.5 1376,199.5')];
      const y = (v, e = 'ease-in-out') => `transform:translateY(${v}px);animation-timing-function:${e}`;
      const work = (body, i) => { const a = 3.3 + i * .3, b = 8.4 + i * .3; return k.loop([[0, y(86)], [a, y(86, 'cubic-bezier(.2,.7,.3,1)')], [a + .7, y(0)], ...[1.4, 2.1, 2.8, 3.5, 4.2].map((t, j) => [a + t, y(j % 2 ? 0 : 7)]), [b, y(0, 'ease-in')], [b + .6, y(86)], [CYCLE, y(86)]], body); };
      const glint = k.loop([[0, 'opacity:0;transform:translateX(0)'], [4.79, 'opacity:0;transform:translateX(0)'], [4.8, 'opacity:.45;transform:translateX(0)'], [5.7, 'opacity:.45;transform:translateX(78px)'], [5.71, 'opacity:0;transform:translateX(0)'], [6.99, 'opacity:0;transform:translateX(0)'], [7, 'opacity:.45;transform:translateX(0)'], [7.9, 'opacity:.45;transform:translateX(78px)'], [7.91, 'opacity:0;transform:translateX(78px)'], [CYCLE, 'opacity:0;transform:translateX(78px)']], '<rect x="1360" y="140" width="13" height="64" transform="skewX(-18) translate(54 0)" fill="#fff"/>');
      const box = `<g clip-path="${k.clip('<rect x="1195" y="40" width="270" height="175.6"/>')}">` + k.cut('<rect x="1206" y="130" width="239" height="86"/>', '-zemin') + tools.map((t, i) => work(k.cut(t), i)).join('') + '</g>' +
        `<g clip-path="${k.clip(k.disc(1409, 171.7, 27))}">${glint}</g>` +
        [[1211, 224], [1407, 224]].map(([x, y2], i) => lit(i * 1.25, rect(x, y2, 36, 20, 0, 3), { n: EVER, t: 2.5, o: .5 })).join('');
      return hw + wires + kernel + shell + box;
    }),

    // Pipe'ın hikâyesi: karışık girdi huniden girer, elek yalnızca sarıları geçirir, kavanozda aradığın kalır
    felsefe: scene('felsefe', 1520, 430, k => {
      const { rect, lit, disc, poly } = k, P = 2.5;
      const at = (x, y, e = 'linear', o = 1) => `transform:translate(${x}px,${y}px);opacity:${o};animation-timing-function:${e}`;
      const bob = (body, dy, d, p = P, dx = 0) => k.loop([[0, at(0, 0, 'ease-in-out')], [p / 2, at(dx, dy, 'ease-in-out')], [p, at(0, 0)]], body, 'g', '', { p, d });
      const inside = (shape, body) => `<g clip-path="${k.clip(shape)}">${body}</g>`;
      // Huni: yığındaki her parça ayrı kıpırdar, üstten yenileri düşer
      const pile = [disc(263, 78, 9), poly('249,51 263,43.5 279,51.5 277,69 263,79 248.5,69'), disc(290, 70, 10.5), disc(232, 67, 10.8), poly('171,72.5 180,61.5 195.5,62 201.5,81 187,89 176.5,89'), disc(211, 84, 11.5), disc(165, 98, 11.5),
        poly('192.5,91 213,82.5 217,92 209,108 197,108'), poly('231,92 243,74 257,84 246,99 237,94'), poly('324.5,95 334,82.5 351,83 357.5,96 345,104 329,104'), disc(296, 86, 11.8), poly('256.5,95 267,77.5 286,89 274,106 262,101'),
        disc(318, 74, 13), disc(311, 101, 12.5), disc(188, 103, 12), disc(254.5, 105, 11.8), disc(285, 106, 12), poly('208,91 225,84.5 239,92 241.5,112 208,110')];
      const bowl = '<path d="M180 -60H330V72L374 80V92A120 19 0 0 1 134 92V80L180 60Z"/>';
      const heap = '<rect x="150" y="42" width="215" height="49" fill="#25242a"/><ellipse cx="254" cy="91" rx="128" ry="25" fill="#24242a"/><ellipse cx="254" cy="91" rx="125.5" ry="22.7" fill="#c5c0b5"/><ellipse cx="254" cy="91.5" rx="120" ry="19.5" fill="#24242a"/><ellipse cx="254" cy="92.5" rx="118" ry="18" fill="#75726c"/>';
      const fall = (body, y0, d) => k.loop([[0, at(0, -y0 - 14, 'cubic-bezier(.5,0,.9,.6)')], [.9, at(0, 62 - y0 + 34)], [.91, at(0, -y0 - 14)], [P, at(0, -y0 - 14)]], body, 'g', '', { p: P, d });
      const grey = k.cut(disc(214.7, 45.7, 10.8)), gold = k.cut(disc(297.7, 38.7, 10.8));
      const shift = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`;
      const drops = fall(grey, 45.7, 0) + fall(gold, 38.7, 1.6) + shift(-56, 0, fall(gold, 38.7, .8)) + shift(60, 0, fall(grey, 45.7, 2.1));
      const funnel = k.cut('<rect x="195" y="0" width="123" height="62"/>', '-zemin') + inside(bowl, heap + drops + pile.map((s, i) => bob(k.cut(s), 3.2, i * .67)).join(''));
      // Boru içinden geçen yük: kapakların ve ayağın arkasında kalır
      const beam = (d, c, n, p) => Array.from({ length: n }, (_, i) => k.loop([[0, 'stroke-dashoffset:9'], [p, 'stroke-dashoffset:-101']], '', 'path', `d="${d}" pathLength="100" stroke="${c}" stroke-width="13" stroke-linecap="round" stroke-dasharray="3 200" opacity=".6"`, { p, d: p / n * i })).join('');
      const gaps = xs => xs.map(([x, y, w, h]) => rect(x, y, w, h)).join('');
      const pipe1 = inside(gaps([[225, 285, 100, 70], [343, 300, 32, 60], [404, 300, 155, 60], [588, 300, 12, 60]]), beam('M254 280V292C254 318 268 325 292 325H610', '#f4f0e4', 5, P));
      const pipe2 = inside(gaps([[904, 300, 11, 60], [949, 300, 131, 60], [1080, 281, 60, 80], [1090, 70, 60, 184], [1150, 70, 150, 89]]), beam('M890 325H1078C1102 325 1115 312 1115 290V140C1115 116 1126 106 1146 106H1238C1258 106 1268 116 1268 140V165', YEL, 9, 5));
      const rings = [[383, 299, 8, 61], [393, 299, 8, 61], [566, 299, 8, 61], [576, 299, 8, 61], [923, 299, 8, 61], [934, 299, 8, 61], [1086, 262, 58, 6], [1086, 271, 58, 6]].map(([x, y, w, h], i) => lit(i * .3, rect(x, y, w, h, 0, 3), { n: EVER, t: P, c: '#fff', o: .28 })).join('') +
        lit(0, rect(602, 304, 9, 51, 0, 3), { n: EVER, t: 1.25, c: ICE, o: .6 }) + lit(.6, rect(893, 304, 9, 51, 0, 3), { n: EVER, t: 1.25, c: ICE, o: .6 }) + lit(1, rect(1240, 164, 58, 7, 0, 3), { n: EVER, t: 1.25, c: ICE, o: .6 });
      // Elek sağa sola sallanır; sarılar telden geçip tabana düşer ve çıkışa yuvarlanır
      const glass = '<rect x="642.5" y="209" width="218" height="156" rx="8"/>', under = '<rect x="642.5" y="298" width="218" height="67" rx="6"/>';
      const small = k.cut(disc(776.3, 232.3, 7.6));
      const hop = k.cut(disc(776.3, 232.3, 9.5), '-zemin') + inside('<rect x="642.5" y="209" width="218" height="54"/>', [[0, 0], [-34, .9], [62, 1.7]].map(([x, d]) => shift(x, 0, k.loop([[0, at(0, -34, 'ease-in')], [.7, at(0, 34, 'ease-out')], [.95, at(3, 26, 'ease-in')], [1.2, at(5, 34, 'ease-in')], [1.35, at(5, 46, 'linear', 0)], [P, at(5, 46, 'linear', 0)]], small, 'g', '', { p: P, d }))).join(''));
      const tray = k.loop([[0, at(0, 0, 'ease-in-out')], [.156, at(2.4, -.8, 'ease-in-out')], [.469, at(-2.4, .8, 'ease-in-out')], [.625, at(0, 0)]], k.cut(poly('655,246 700,246 698,234 712,229 726,234 725,246 742,246 746,240 760,240 766,246 790,246 794,238 805,233.5 816,238 819,246 843,246 859,282 859,297 644,297 644,282')), 'g', '', { p: .625 });
      const floor = [[686, 312.3], [718, 304.3], [737, 321], [759.3, 311], [817, 308.7], [707.3, 337.3], [766, 334], [799.5, 331], [682, 349], [739.5, 354.3]];
      const rain = floor.map(([x, y], i) => { const up = 288 - y, land = 338 + (i * 7) % 18 - y, out = 874 - x, roll = .7 + out / 130; return k.loop([[0, at(0, up, 'cubic-bezier(.5,0,.9,.6)')], [.55, at(0, land, 'ease-out')], [.75, at(3, land - 9, 'ease-in')], [.95, at(7, land, 'ease-in')], [.95 + roll, at(out, land)], [5, at(out, land)]], k.cut(disc(x, y, 7.6)), 'g', '', { p: 5, d: (i * 1.9) % 5 }); });
      const sieve = inside(glass, k.cut('<rect x="642.5" y="298.5" width="218" height="66"/>', '-zemin') + inside(under, rain.join('')) + tray + hop) +
        inside(glass, k.loop([[0, at(0, 0, 'ease-in-out')], [1.8, at(330, 0)], [5, at(330, 0)]], '<rect x="560" y="200" width="22" height="175" transform="skewX(-35) translate(200 0)" fill="#fff" opacity=".13"/>', 'g', '', { p: 5 })) +
        [[624.5, 191], [878, 191], [624.5, 384.5], [878, 384.5]].map(([x, y], i) => lit(i * .6, disc(x, y, 3.8), { n: EVER, t: P, o: .7 })).join('');
      // Kavanoz: sarılar birer birer düşüp yığının içine karışır, yığın her düşüşte hafifçe oturur
      const tops = '1212,309 1214,301 1222,298.5 1231,301 1239,296.5 1243,296 1243,290 1248,284.5 1254,283.5 1261,287 1263.5,292.5 1269,290.5 1274.5,292 1277,286 1285,282.5 1292,286 1295,293 1299,294 1306,297 1310,301 1316,300.5 1323,305 1325,312';
      const jar = `${tops} 1326,340 1322,352 1310,361 1292,366 1268,368 1245,365 1226,360 1214,352 1211,335`;
      const air = `<polygon points="1222,203 1314,203 1330,222 1330,238 1300,247 1268,249.5 1236,247 1206,238 1206,222"/><polygon points="1206,258 1236,263 1268,264.5 1300,263 1331,258 1331,312 ${tops.split(' ').reverse().join(' ')} 1206,309"/>`;
      const yellow = k.cut(disc(1268.7, 356.7, 10.3));
      const into = (x, d) => shift(x, 0, k.loop([[0, at(0, -172, 'cubic-bezier(.5,0,.9,.6)')], [.8, at(0, -78, 'ease-out')], [.95, at(0, -83, 'ease-in')], [1.1, at(0, -78, 'ease-in-out')], [1.7, at(0, -45)], [P, at(0, -45)]], yellow, 'g', '', { p: P, d }));
      const store = inside(air, into(0, 0) + into(-28, 1.65) + into(33, .85)) + k.loop([[0, at(0, 0)], [.2, at(0, 1.5, 'ease-out')], [.6, at(0, 0)], [.834, at(0, 0)]], k.cut(poly(jar)), 'g', '', { p: 10 / 12 }) +
        [[1253, 294], [1285, 293], [1269, 301], [1222, 309], [1314, 311], [1248, 321], [1299, 320], [1269, 324], [1236, 337], [1258, 340], [1280, 340], [1300, 336], [1245, 355], [1269, 357], [1292, 355]].map(([x, y], i) => lit((i * .7) % P, disc(x, y, 8.5), { n: EVER, t: P, c: '#fff3b8', o: .4 })).join('') +
        inside('<polygon points="1206,222 1222,203 1314,203 1331,222 1331,352 1318,368 1220,368 1206,352"/>', k.loop([[0, at(0, 0, 'ease-in-out')], [1.8, at(210, 0)], [5, at(210, 0)]], '<rect x="1170" y="195" width="14" height="180" fill="#fff" opacity=".2"/>', 'g', '', { p: 5, d: 2.5 }));
      return funnel + pipe1 + pipe2 + rings + sieve + store;
    }),

    // Dört dizin: ayar panosu (/etc), ev (/home), kayıt döken yazıcı (/var/log), geçici kutu (/tmp)
    dizinler: scene('dizinler', 1520, 371, k => {
      const { rect, lit, disc, poly } = k, P = 2.5, E = 'ease-in-out';
      const tf = (v, e = E, o = 1) => `transform:${v};opacity:${o};animation-timing-function:${e}`;
      const mv = (x, y) => `translate(${x}px,${y}px)`, about = (x, y, f) => `translate(${x}px,${y}px) ${f} translate(${-x}px,${-y}px)`;
      const loop = (frames, body, p = CYCLE, d = 0) => k.loop(frames, body, 'g', '', { p, d });
      const sway = (a, b, body, p, d) => loop([[0, tf(a)], [p / 2, tf(b)], [p, tf(a)]], body, p, d);
      const inside = (shape, body) => `<g clip-path="${k.clip(shape)}">${body}</g>`;
      const shift = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`;
      const glow = (list, c, o, step, t = P) => list.map((r, i) => lit(+(i * step).toFixed(2), rect(...r), { n: EVER, t, c, o })).join('');
      const beam = (path, col, w, p, d, len = 12) => k.loop([[0, `stroke-dashoffset:${len}`], [p * .6, 'stroke-dashoffset:-101'], [p, 'stroke-dashoffset:-101']], '', 'path', `d="${path}" pathLength="100" stroke="${col}" stroke-width="${w}" stroke-dasharray="${len} 200"`, { p, d });

      // /etc: sürgüler kayar, düğmeler döner, ışıklar sırayla yanar. Sürgülerin altı aynı yolun boş kısmından kopyalanır.
      const under = shift(0, -41.2, k.cut(rect(79, 164, 29, 41.5))) + shift(0, 41.2, k.cut(rect(118, 95.5, 29, 43))) + shift(0, 31, k.cut(rect(157, 101, 29, 22))) + shift(0, -31, k.cut(rect(157, 183, 29, 23)));
      const fader = (x, y, ys, d) => loop([...ys.map((v, i) => [i * CYCLE / ys.length, tf(mv(0, v))]), [CYCLE, tf(mv(0, ys[0]))]], k.cut(rect(x, y, 20.5, 36, 0, 2)), CYCLE, d);
      const knob = (x, y, a, b, p, d) => sway(about(x, y, `rotate(${a}deg)`), about(x, y, `rotate(${b}deg)`), k.cut(disc(x, y, 15.4)), p, d);
      const etc = under + fader(82, 123.8, [0, 34, 10, -22], 0) + fader(121, 140, [0, -30, 18, -8], 1.2) + fader(160.2, 135, [0, 24, -26, 12], 2.1) +
        knob(232.3, 87.3, -50, 60, 5, 0) + knob(288, 87.3, 70, -40, 10, 2) + knob(288, 187.5, -90, 30, 5, 1.5) + knob(232.3, 241.3, 80, -30, 10, 5) + knob(288, 241.3, -60, 60, 5, 3) +
        glow([[82, 66, 19.5, 10.5], [160.5, 66, 19.5, 10.5]], ICE, .7, 1.25) + glow([[121.5, 66, 19.5, 10.5], [213.5, 120, 12, 4.5], [239.5, 120, 12, 4.5]], YEL, .85, .8) +
        glow([[213.5, 133.5, 12, 12.5], [239.5, 133.5, 12, 12.5]], ICE, .3, 1.25) + glow([[82.5, 245, 17, 12], [102, 245, 17.5, 12], [122, 245, 17.5, 12], [141.5, 245, 17.5, 12], [161.5, 245, 17.5, 12]], ICE, .75, .5) +
        [91.5, 111.5, 131, 170.5].map((x, i) => lit(i * .6, disc(x, 229.5, 3.2), { n: EVER, t: P, o: .95 })).join('') +
        beam('M215.5 196A17.5 19 0 0 1 250 190', '#f4fdff', 3.5, P, 0, 22) +
        [[274, 134, 1.25, 0], [279, 128, 2, .4], [294, 131, 1.25, .7], [300, 126, 2, 1.1]].map(([x, y, p, d]) => `<g fill="#7fb4c2">${sway(mv(0, -5), mv(0, 8), rect(x, y, 3, 13, 0, 1.5), p, d)}</g>`).join('');

      // /home: kapı açılır, içerinin ışığı dışarı vurur, pencereler ve baca yaşar
      const doorway = `<rect x="501.5" y="167.5" width="48" height="100" fill="#3a3530"/><rect x="509" y="176" width="40.5" height="91.5" fill="${YEL}" opacity=".8"/><rect x="509" y="250" width="40.5" height="17.5" fill="#8a6f45"/>`;
      const hinge = (v, e) => tf(about(501, 217, `scale(${v},1)`), e);
      const door = doorway + loop([[0, hinge(1)], [1.8, hinge(1)], [2.9, hinge(.22)], [5.6, hinge(.22)], [6.7, hinge(1)], [CYCLE, hinge(1)]], k.cut(rect(501.3, 167.3, 48.4, 100.2)) + lit(0, disc(540.5, 219.7, 3.2), { n: EVER, t: P, c: '#fff3b8', o: .7 })) +
        k.loop([[0, 'opacity:0'], [1.9, 'opacity:0'], [2.9, 'opacity:.4'], [5.6, 'opacity:.4'], [6.6, 'opacity:0'], [CYCLE, 'opacity:0']], poly('503,270 549,270 562,276 490,276') + poly('488,281.5 565,281.5 566,288 484,288'), 'g', `fill="${YEL}"`);
      const panes = [[597, 167, 21.5, 24], [625.5, 167, 21.5, 24], [597, 199, 21.5, 23], [625.5, 199, 21.5, 23]];
      const windows = panes.map(([x, y, w, h], i) => k.loop([[0, 'opacity:0'], [2 + i * .5, 'opacity:0'], [2.4 + i * .5, 'opacity:.6'], [5 + i * .5, 'opacity:.6'], [5.4 + i * .5, 'opacity:0'], [CYCLE, 'opacity:0']], rect(x, y, w, h), 'g', 'fill="#5d5138"', { d: i * 2.1 })).join('') + glow(panes, '#fff0b0', .55, .6);
      const smoke = [0, 1, 2, 3].map(i => loop([[0, tf('translate(641px,34px) scale(.5)', 'linear', 0)], [.6, tf('translate(643px,22px) scale(.8)', 'linear', .5)], [5, tf(`translate(${668 + i * 4}px,-26px) scale(2.1)`, 'linear', 0)]], '<circle r="9" fill="#a8a59d"/>', 5, i * 1.25)).join('');
      const roof = inside(poly('437,133 571.5,24 706,133 699,140 571.5,41 444,140'), loop([[0, tf(mv(0, 0))], [2.4, tf(mv(330, 0))], [5, tf(mv(330, 0))]], '<rect x="400" y="15" width="20" height="135" fill="#fff" opacity=".35"/>', 5));
      const home = inside('<rect x="600" y="-10" width="120" height="39.5"/>', smoke) + roof + windows + door;

      // /var/log: üstteki kâğıt içeri girer, satırlar aşağı akar
      const INK = '#918d86', row = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="2" rx="1" fill="${INK}"/>`;
      const text = (x, ws, from, to, step) => { let out = ''; for (let y = from, i = 0; y < to; y += step, i++) out += row(x, y, ws[i % ws.length]); return out; };
      const flow = (dy, body, p) => loop([[0, tf(mv(0, 0), 'linear')], [p, tf(mv(0, dy), 'linear')]], body, p);
      const page1 = poly('886,175 1009,175 1014,200 1015,229 945,238 938,240 932,246 928,255 925.5,266 922.5,280 917,292 906,302 898,299 890,284 886,262 887,215');
      const page2 = poly('958,243 1044,231.5 1053,236 1058,250 1056,284 1012,293 1001,300 993,315 984,323 971,319 964,300 966,270');
      const log = `<g fill="#dad7ce">${page1}</g>` + inside(page1, flow(42.4, text(897, [106, 88, 110, 58], 91, 296, 10.6), P)) +
        `<g fill="#d8d4cb">${page2}</g>` + inside(page2, `<g transform="rotate(-7.5 1010 270)">${flow(44, text(974, [74, 76, 44, 70], 180, 345, 11), P)}</g>`) +
        inside(poly('1016,297 1110,283 1121,288 1126,303 1131,322 1072,335 1062,350 1048,350 1036,335 1033,312'), `<g transform="rotate(-9 1070 315)" opacity=".5">${flow(48, text(1044, [70, 52, 74, 40], 220, 372, 12), P)}</g>`) +
        inside(poly('872,26 994,26 1003,36 1007,60 1007,105 877,105 877,60'), `<g fill="#8f8b80" opacity=".3">${flow(36, [0, 1, 2, 3, 4].map(i => `<rect x="860" y="${-20 + i * 36}" width="160" height="5"/>`).join(''), P)}</g>`) +
        inside(rect(857, 126, 170, 9), `<g fill="${ICE}">${sway(mv(0, 0), mv(144, 0), '<rect x="857" y="128" width="26" height="4.5" rx="2"/>', P, 0)}</g>`) +
        lit(0, poly('1039,97 1053,97 1057,107 1042,107'), { n: EVER, t: 1.25, c: ICE, o: .8 }) + lit(.6, poly('1044,114 1059,114 1062,120 1046.5,120'), { n: EVER, t: 1.25, o: .9 }) + glow([[822.5, 149.5, 11.5, 17]], ICE, .6, 0);

      // /tmp: buruşuk kâğıtlar düşer, içeride çalkalanır, kapaklar esner
      const ball1 = poly('1248,130 1254,124 1259,113 1270,115 1281,107.5 1299,116 1304,133 1297,145 1249,131'), ball2 = poly('1298,146 1303,137 1322,125 1336,133.5 1346,134 1354,147 1329,154.5'), ball3 = poly('1356,130 1366,126 1370,115 1378,117 1390,111 1400,121 1408,122 1411,131 1358,146.5');
      const mouth = '<polygon points="1204,120 1329,156 1453,120 1453,-60 1204,-60"/>';
      const whole = b => k.cut(b) + `<g transform="rotate(180 1277 131)">${k.cut(b)}</g>`;
      const paper = whole(poly('1251,131 1256,125 1260.5,115 1270,116.5 1281,109.5 1297.5,117.5 1302,133 1296,143'));
      const toss = (x, d) => shift(x, 0, loop([[0, tf(about(1277, 131, 'translate(0px,-175px) rotate(-120deg)'), 'cubic-bezier(.5,0,.9,.6)')], [1, tf(about(1277, 131, 'translate(0px,0px) rotate(20deg)'), 'ease-out')], [1.3, tf(about(1277, 131, 'translate(0px,-9px) rotate(40deg)'), 'ease-in')], [2.1, tf(about(1277, 131, 'translate(0px,62px) rotate(60deg)'), 'linear')], [5, tf(about(1277, 131, 'translate(0px,62px) rotate(60deg)'), 'linear')]], paper, 5, d));
      const walls = '<polygon points="1211,119.5 1327,90 1327,154" fill="#7f6b55"/><polygon points="1331,90 1447,119.5 1331,154" fill="#8f765d"/>';
      const flap = (points, x, y, d) => { const a = about(x, y, 'scale(1)'), b = about(x, y, 'scale(1.06)'); return sway(a, b, k.cut(poly(points)), P, d); };
      const back = flap('1172,79.5 1294,50 1328,87 1204,120', 1266, 103, 0) + flap('1330,87 1363,50 1487,79 1453,120', 1391, 103, .6);
      const front = flap('1204,120 1328,156.5 1291,204 1168,161', 1266, 138, 1.25) + flap('1330,156.5 1453,120 1490,161 1368,204', 1391, 138, 1.8);
      const tmp = back + inside(mouth, walls + toss(0, 0) + toss(95, 1.7) + [[ball1, 0], [ball3, .9], [ball2, 1.7]].map(([b, d]) => sway(mv(0, 0), mv(1, 7), k.cut(b), P, d)).join('') + toss(48, 3.4)) + front +
        lit(0, poly('1247,254 1253,258 1257,256 1262,261 1266,259 1272,262 1272,294 1247,286'), { n: EVER, t: P, c: '#fff', o: .3 }) + lit(1.25, poly('1387,262 1393,261 1397,257 1401,259 1407,254 1411,254 1411,285 1387,294'), { n: EVER, t: P, c: '#fff', o: .3 });

      const W = ['M344 248C370 250 378 263 398 263C420 263 426 250 449 250', 'M695 250C716 250 726 263 748 263C770 263 778 248 801 247', 'M1079 254C1100 259 1125 260 1145 256C1170 251 1185 248 1203 248'];
      const wires = W.map((w, i) => beam(w, YEL, 4.5, P, P - i * .75)).join('');
      return wires + etc + home + log + tmp;
    }),

    // Kalan dizinler: raftaki programlar (/usr), ayrı kutu (/opt), takılan disk (/mnt), güç düğmesi (/boot), canlı process listesi (/proc)
    'dizinler-2': scene('dizinler-2', 1520, 280, k => {
      const { rect, disc, poly } = k, P = 5, E = 'ease-in-out';
      const up = (y, e = E) => `transform:translateY(${y}px);animation-timing-function:${e}`;
      const loop = (frames, body, d = 0, p = P) => k.loop(frames, body, 'g', '', { p, d });
      const fade = (frames, body, attrs, d = 0, p = P) => k.loop(frames.map(([t, o]) => [t, `opacity:${o}`]), body, 'g', attrs, { p, d });

      // /usr: programlar sırayla raftan kalkıp yerine döner
      const usr = ['115.2,80.4 132.4,68.4 176,68.4 176,106.4 160.4,123.2 115.2,123.2', '174,80.4 191.2,68.4 234.8,68.4 234.8,106.4 219.2,123.2 174,123.2', '232.8,80.4 250,68.4 293.6,68.4 293.6,106.4 278,123.2 232.8,123.2', '115.2,165.2 132.4,153.2 176,153.2 176,191.2 160.4,208 115.2,208', '174,165.2 191.2,153.2 234.8,153.2 234.8,191.2 219.2,208 174,208', '232.8,165.2 250,153.2 293.6,153.2 293.6,191.2 278,208 232.8,208']
        .map((b, i) => `<g fill="#6f6d65">${poly(b)}</g>` + loop([[0, up(0)], [.45, up(-6)], [.9, up(0)], [P, up(0)]], k.cut(poly(b)), P - [0, 2, 4, 3, 5, 1][i] * .8)).join('');

      // /opt: kendi içinde kapalı kutu; kapağı açılıp kapanır
      const LID = '403.6,138 402.4,120 403.2,107.2 408.8,102.8 422,102 430,90.4 446.4,87.2 464,96 467.2,88.8 480.8,86.8 485.6,71.2 492.8,66.4 542.4,66.4 549.6,71.2 554,86.8 568,89.6 571.2,96 576,87.2 620,87.2 628.8,92.8 628.8,118.8 604,138.4', LATCH = ['430,136 430,124.8 456,124.8 458.4,138 458.4,154 454,168 436,168 430,154', '550.4,136 550.4,124.8 576.4,124.8 578.8,138 578.8,154 574.4,168 556.4,168 550.4,154'];
      const lift = [[0, up(0)], [.6, up(0)], [1.3, up(-9)], [3, up(-9)], [3.7, up(0)], [P, up(0)]];
      const opt = `<g fill="#232329">${poly('405.2,120 603.2,120 628,102 628,118.8 603.2,138 405.2,138')}</g><g fill="${YEL}" opacity=".85">${poly('406.4,128.8 602.8,128.8 627.6,110.4 627.6,118.8 603.2,137.6 406.4,137.6')}</g>` +
        // Kilitlerin altı: kutunun aynı yükseklikteki boş yüzünden kopya
        [[466, -38], [508, 40]].map(([x, d]) => `<g transform="translate(${d} 0)">${k.cut(rect(x, 139, 35, 36, 0, 0))}</g>`).join('') +
        `<path d="M405.2 138H603.2" stroke="#24242a" stroke-width="1.6"/>` + loop(lift, k.cut(poly(LID) + LATCH.map(poly).join('')));

      // /mnt: kablodan diske veri akar, ışık her darbede yanar
      const CABLE = 'M876 229C895 221 906 212 906 200C906 186 884 177 842 177';
      const data = [0, .625].map(d => k.loop([[0, 'stroke-dashoffset:14'], [1.25, 'stroke-dashoffset:-101']], '', 'path', `d="${CABLE}" pathLength="100" stroke="${ICE}" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="12 200"`, { p: 1.25, d })).join('');
      const mnt = data + fade([[0, .75], [.3, 0], [.625, .75]], disc(739.7, 115, 9.5), 'fill="#23333a"', 0, .625) + k.lit(0, poly('818,172 827,168 827,189 818,194'), { n: EVER, t: 1.25, c: ICE, o: .8 });

      // /boot: düğmeye basılır, halka dolar ve yanık kalır, sonra söner
      const X = 1051.5, Y = 155.5, press = (s, e = E) => `transform:translate(${X}px,${Y}px) scale(${s}) translate(${-X}px,${-Y}px);animation-timing-function:${e}`;
      const boot = `<circle cx="${X}" cy="${Y}" r="39" fill="#24242a"/>` + loop([[0, press(1)], [.2, press(.93)], [.5, press(1)], [P, press(1)]], k.cut(disc(X, Y, 37.4))) +
        k.loop([[0, 'stroke-dashoffset:100;opacity:1'], [.3, 'stroke-dashoffset:100;opacity:1'], [2.3, 'stroke-dashoffset:0;opacity:1'], [4.2, 'stroke-dashoffset:0;opacity:1'], [4.7, 'stroke-dashoffset:0;opacity:0'], [P, 'stroke-dashoffset:0;opacity:0']], '', 'path',
          `d="M${X} ${Y - 40.7}A40.7 40.7 0 0 1 ${X} ${Y + 40.7}A40.7 40.7 0 0 1 ${X} ${Y - 40.7}" pathLength="100" stroke="${YEL}" stroke-width="4.6" stroke-dasharray="100 200"`, { p: P });

      // /proc: çalışan process'ler ve sürekli değişen kullanımları
      const size = (v, e = E) => `transform:translateX(1354px) scaleX(${v}) translateX(-1354px);animation-timing-function:${e}`;
      const use = [[.3, .55, .25, .7], [.8, .35, .95, .5], [.45, .9, .6, .2]];
      const proc = ['1 systemd', '688 sshd', '902 nginx'].map((t, i) => {
        const y = 93 + i * 34, u = use[i];
        return label(1243, y + 6, 18, '#d9d6c8', t) + `<rect x="1354" y="${y - 5}" width="60" height="10" fill="#1f2326"/>` +
          k.loop([...u.map((v, j) => [j * 1.25, size(v)]), [P, size(u[0])]], '', 'rect', `x="1354" y="${y - 5}" width="60" height="10" fill="${i % 2 ? YEL : '#8fc3d0'}"`, { p: P });
      }).join('');
      return usr + opt + mnt + boot + proc;
    }),

    // whoami'nin yolu: tuşlar terminalden shell'e gider, shell yorumlar, kernel çalıştırır, cevap ekrana döner
    terminal: scene('terminal', 1520, 394, k => {
      const { rect, lit, run, disc, poly } = k, P = 2.5, END = 9.5, E = 'ease-in-out';
      const shift = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`;
      const slide = (dx, dy, p, body) => { const t = (x, y) => `transform:translate(${x}px,${y}px);animation-timing-function:${E}`; return k.loop([[0, t(0, 0)], [p / 2, t(dx, dy)], [p, t(0, 0)]], body, 'g', '', { p }); };

      // Terminal: komut yazılırken aynı anda tuşlar yanar, cevap gelince alt satıra yazılır
      const text = (from, x, y, t, c = '#d9d6c8') => k.show([[from, END]], `<text x="${x}" y="${y}" fill="${c}">${t}</text>`);
      const cursor = (a, b, x, y) => { const spans = []; for (let t = a; t < b; t += 1) spans.push([t, Math.min(b, t + .55)]); return k.show(spans, `<rect x="${x}" y="${y}" width="13" height="25" fill="${YEL}"/>`); };
      const at = i => .8 + i * .25, WORD = [...'whoami'], ENTER = 2.6;
      const KEYS = { w: [159, 311], h: [228, 319], o: [270, 311], a: [149, 319], m: [274, 327], i: [254, 311] };
      const keys = WORD.map((c, i) => k.show([[at(i), at(i) + .2]], `<g fill="${YEL}" opacity=".85">${rect(...KEYS[c], 13, 6)}</g>`)).join('') + k.show([[ENTER, ENTER + .3]], `<g fill="${YEL}" opacity=".85">${poly('316,303 329,303 332,316 300,316 301,311 317,311')}</g>`);
      const screen = '<rect x="161" y="103" width="27" height="38" rx="6" fill="#303438"/>' + `<text x="166" y="130" fill="${YEL}">$</text>` +
        WORD.map((c, i) => text(at(i), 196 + i * 15, 130, c)).join('') + cursor(0, at(0), 196, 109) + WORD.map((c, i) => k.show([[at(i), i < 5 ? at(i + 1) : ENTER]], `<rect x="${211 + i * 15}" y="109" width="13" height="25" fill="${YEL}"/>`)).join('') +
        text(7.4, 166, 166, 'ogrenci', '#a9d3dc') + text(7.6, 166, 202, '$', YEL) + cursor(7.6, END, 196, 181) + k.show([[END, CYCLE]], `<rect x="196" y="109" width="13" height="25" fill="${YEL}"/>`) +
        lit(0, rect(343.5, 267.8, 13, 6), { n: EVER, t: 1.25, c: '#fff3b8', o: .8 });

      // Kablolar: sarı istek sağa, mavi cevap sola
      const W1 = 'M404 308C425 307.5 440 309 452 313C460 316 460 320 455 323C449 328 452 332 460 334.5C480 338 505 335 525 327C545 318 560 310.5 579 310', W2 = 'M937 310C955 310 972 317 985 322C1010 332 1030 333.5 1045 333C1070 332 1090 322 1112 314C1125 310.5 1140 310 1149 310';
      const wires = pulses(k, W1, YEL, 4.5, 12, [[ENTER, 3.4, -12, 100]]) + pulses(k, W2, YEL, 4.5, 12, [[4.2, 5, -12, 100]]) + pulses(k, W2, ICE, 4.5, 12, [[5.8, 6.4, 100, -12]]) + pulses(k, W1, ICE, 4.5, 12, [[6.8, 7.4, 100, -12]]);

      // Shell: bağlantılardan sürekli sinyal geçer, istek ve cevap sırasında yuvalar sırayla yanar
      const cords = ['M647 132C641 165 655 192 672 211C688 228 706 236 708 268', 'M646.5 252C647 235 650 225 657 213C665 196 676 190 679 167', 'M709 134C703 160 703 185 713 204C722 222 737 225 738.5 252', 'M744 231C760 205 785 182 808 168C828 155 840 130 838 100', 'M807 133C811 165 803 195 797 212C791 228 789.5 240 789.5 249', 'M840.5 252C841 235 843 215 838 200', 'M869 200C874 215 871 235 870.5 252']
        .map((d, i) => run(+(i * .36).toFixed(2), d, { n: EVER, t: P, sw: 3, c: i % 2 ? '#fff3b8' : '#e9fbff', len: 18 })).join('');
      const holes = [[651, 92], [681.5, 92], [681.5, 125.5], [712, 92], [742.5, 92], [742.5, 125.5], [773.5, 125.5], [773.5, 158.5], [804, 92], [835, 158.5], [865.5, 125.5], [865.5, 92]];
      const chase = (from, c, list) => list.map(([x, y], i) => k.show([[from + i * .065, from + i * .065 + .3]], `<circle cx="${x}" cy="${y}" r="6" fill="${c}"/>`)).join('');
      const jacks = [[742.5, 191.5], [712, 224.5], [773.5, 224.5], [804, 224.5], [865.5, 158.5]].map(([x, y], i) => lit(i * .5, disc(x, y, 5.6), { n: EVER, t: P, c: i % 2 ? YEL : ICE, o: .85 })).join('') +
        lit(0, disc(742.5, 158.5, 9), { n: EVER, t: 1.25, c: '#fffbe0', o: .8 }) + lit(.6, poly('765,192 767,186 773,183 779,184.5 781,187 768,198'), { n: EVER, t: 1.25, c: '#fff3b8', o: .8 });
      const track = shift(0, -15.8, k.cut(rect(763.5, 280, 15, 10))) + shift(0, -10, k.cut(rect(763.5, 280, 15, 10))) + shift(2.2, 15.5, k.cut(rect(801.5, 261, 14, 14.7)));
      const faders = track + slide(0, 12, 5, k.cut(rect(763.5, 264.2, 14, 15.6))) + slide(-1.8, -13, P, k.cut(rect(802.8, 276.2, 13.8, 15.4)));
      const shell = faders + cords + jacks + chase(3.4, YEL, holes) + chase(6.2, ICE, [...holes].reverse());

      // Kernel: dişli hep döner, istek gelince çevresi ışıldar
      const busy = k.loop([[0, 'opacity:0'], [4.9, 'opacity:0'], [5.1, 'opacity:.9'], [5.6, 'opacity:.9'], [5.9, 'opacity:0'], [CYCLE, 'opacity:0']], '', 'circle', `cx="1266.8" cy="177.3" r="98.5" fill="none" stroke="${YEL}" stroke-width="4"`);
      const kernel = core(k, 0, 1266.8, 177.3, 96, 69.5, 15.5) + busy +
        lit(0, poly('1336.5,91 1342.5,84 1361,104 1355,109.5'), { n: EVER, t: P, c: '#fff3b8', o: .9 }) + lit(1.2, poly('1349,277 1369,254 1373,258 1352,280'), { n: EVER, t: P, c: '#fff3b8', o: .9 }) +
        run(0, 'M1371 200L1377 202C1374 232 1355 258 1322 275L1320 271', { n: EVER, t: P, sw: 3, c: '#fff3b8', len: 20 });
      return keys + screen + wires + shell + kernel;
    }),

    // Dört shell: aynı ls hepsinde aynı çalışır, değişken tanımı Fish'te farklı yazılır
    kabuklar: scene('kabuklar', 1520, 372, k => {
      const { rect, lit, disc } = k, P = 2.5, END = 9.4, E = 'ease-in-out', CH = 13.2, SIZE = 22, INK = '#d9d6c8';
      const shift = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`;
      const loop = (frames, body, p, d = 0) => k.loop(frames.map(([t, v]) => [t, `transform:${v};animation-timing-function:${E}`]), body, 'g', '', { p, d });

      // Ekranlar: komut dört shell'de aynı anda yazılır
      const LS = 1, OUT = 1.9, SET = 3.2, DONE = 5.4, STEP = .22;
      const screen = (x, y, mark, set) => {
        const row = i => y + i * 28, col = n => x + n * CH;
        const put = (from, n, i, t, c = INK, to = END) => k.show([[from, to]], label(col(n), row(i), SIZE, c, t));
        const block = (spans, n, i) => k.show(spans, `<rect x="${col(n)}" y="${row(i) - 18}" width="11" height="22" fill="${YEL}"/>`);
        const blink = (a, b) => { const s = []; for (let t = a; t < b; t += 1) s.push([t, Math.min(b, t + .55)]); return s; };
        const type = (word, from, i, enter) => [...word].map((c, j) => (c === ' ' ? '' : put(from + j * STEP, 2 + j, i, c)) + block([[from + j * STEP, j < word.length - 1 ? from + (j + 1) * STEP : enter]], 3 + j, i)).join('');
        return k.show([[DONE + .2, END]], `<rect x="${x - 5}" y="${row(2) - 20}" width="${CH * 9 + 10}" height="27" rx="3" fill="${YEL}" opacity=".2"/>`) +
          label(x, row(0), SIZE, YEL, mark) + block([...blink(0, LS), [END, CYCLE]], 2, 0) + type('ls', LS, 0, OUT) + put(OUT, 0, 1, 'notlar.txt', '#a9d3dc') +
          put(OUT + .1, 0, 2, mark, YEL) + block(blink(OUT + .1, SET), 2, 2) + type(set, SET, 2, DONE) + put(DONE, 0, 3, mark, YEL) + block(blink(DONE, END), 2, 3);
      };
      const screens = screen(155, 150, '$', 'x=5') + screen(510, 151, '%', 'x=5') + screen(864, 148, '&gt;', 'set x 5') + screen(1218, 152, '$', 'x=5');

      // Kasalar: düğmeler döner, ışıklar sırayla yanar, fan döner, sürgüler kayar
      const knob = (x, a, b, p, d) => { const t = v => `translate(${x}px,308.8px) rotate(${v}deg) translate(${-x}px,-308.8px)`; return loop([[0, t(a)], [p / 2, t(b)], [p, t(a)]], k.cut(disc(x, 308.8, 16.8)), p, d); };
      const lamps = [515, 561, 607, 653].map((x, i) => lit(i * .5, disc(x, 302.6, 8.4), { n: EVER, t: P, c: i % 3 ? '#fff6c4' : '#e9fbff', o: .85 })).join('');
      const fan = k.move('s-turn', 0, 2.5, [936.4, 302.6], k.cut(disc(936.4, 302.6, 26.8)), { a: '360deg' }, EVER);
      // Kapağın altı, aynı yolun boş kısmından (from) kopyalanır
      const fader = (x, y, from, stops, p, d) => shift(x - from, 0, k.cut(rect(from, y - 1, 24, 17))) +
        loop([...stops, stops[0]].map((v, i) => [i * p / stops.length, `translateX(${v}px)`]), k.cut(rect(x + 1, y, 22, 13.4, 0, 3)), p, d);
      const faders = fader(1298.4, 277.4, 1335, [0, 52, 14, -32], 10, 0) + fader(1325.4, 295.8, 1356, [0, -58, 24], 5, 0) + fader(1282.2, 314.2, 1330, [0, 66, 30, -16], 10, 1.4);
      const bars = [281, 299.4, 317.6].map((y, i) => lit(i * .6, rect(1199, y, 22.5, 7, 0, 3), { n: EVER, t: P, c: YEL, o: .9 })).join('') + lit(0, disc(1216, 18, 4), { n: EVER, t: 1.25, o: .95 });
      return knob(155.4, 0, 120, 5, 0) + knob(216.8, 30, -130, 10, 0) + lamps + fan + faders + bars + screens;
    }),

    // Tek komut sekiz sunucuda sırayla çalışır, terminal biten sunucuları sayar
    'neden-shell': scene('neden-shell', 1520, 383, k => {
      const { rect, lit, disc } = k, END = 9.4, SIZE = 18, CH = 10.8, INK = '#d9d6c8';
      const RACKS = [478, 603.7, 731, 856.7, 984.7, 1110.7, 1237, 1364], ENTER = 1.9, GO = 2.9, STEP = .55, DONE = GO + RACKS.length * STEP;
      const put = (from, to, x, y, t, c = INK) => k.show([[from, to]], label(x, y, SIZE, c, t));
      const block = (spans, x, y) => k.show(spans, `<rect x="${x}" y="${y - 14}" width="9" height="17" fill="${YEL}"/>`);
      const blink = (a, b) => { const s = []; for (let t = a; t < b; t += 1) s.push([t, Math.min(b, t + .55)]); return s; };

      // Terminal: betik yazılır, her sunucu bitince sayı artar
      const word = [...'./tara'], at = i => .6 + i * .2;
      const screen = '<rect x="135.5" y="66" width="19" height="25" rx="5" fill="#2f3437"/>' + label(140, 85, SIZE, YEL, '$') + block([...blink(0, .6), [END, CYCLE]], 140 + 2 * CH, 85) +
        word.map((c, i) => put(at(i), END, 140 + (2 + i) * CH, 85, c) + block([[at(i), i < word.length - 1 ? at(i + 1) : ENTER]], 140 + (3 + i) * CH, 85)).join('') +
        RACKS.map((_, i) => put(GO + (i + 1) * STEP, i < RACKS.length - 1 ? GO + (i + 2) * STEP : END, 140, 107, `${i + 1}/8 OK`, '#a9d3dc')).join('') +
        put(DONE + .3, END, 140, 129, '$', YEL) + block(blink(DONE + .3, END), 140 + 2 * CH, 129) + lit(0, rect(229, 149.5, 7.5, 3.6, 0, 1), { n: EVER, t: 1.25, c: '#fff3b8', o: .9 });
      const KEYS = [[150, 183], [205, 178], [160, 178], [137, 183], [147, 178], [137, 183]];
      const keys = word.map((_, i) => k.show([[at(i), at(i) + .16]], `<g fill="${YEL}" opacity=".85">${rect(...KEYS[i], 7, 4)}</g>`)).join('') + k.show([[ENTER, ENTER + .25]], `<g fill="${YEL}" opacity=".85">${rect(218, 173, 9, 8)}</g>`);
      const wire = pulses(k, 'M273 188.5C285 190 298 189 310 190C330 192 341 212 342.5 245C342 275 345 295 360 308C380 321 400 317 420 311C432 307.5 445 307 454 308', YEL, 4, 9, [[ENTER, GO, -9, 100]]);

      // Sunucular: ışıklar ve havalandırma hep çalışır; sırası gelenin çerçevesi yanar, göstergesi dolar
      const racks = RACKS.map((x, i) => {
        const a = GO + i * STEP, b = a + STEP, size = v => `transform:translateX(${x + 1.5}px) scaleX(${v}) translateX(${-x - 1.5}px)`;
        const leds = [86, 112, 137.7, 163.5].map((y, j) => lit(+(((i * 3 + j * 5) % 8) * .3).toFixed(2), disc(x + (j % 2 ? 66.3 : 58.7), y, 2.6) + disc(x + (j % 2 ? 58.7 : 66.3), y + 8.2, 2.6), { n: EVER, t: 1.25 + (i + j) % 3 * .6, c: j % 2 ? ICE : YEL, o: 1 })).join('');
        const air = `<g clip-path="${k.clip(rect(x - 1, 267, 72, 20) + rect(x - 1, 297.5, 72, 20))}">` + k.loop([[0, 'transform:translateX(0)'], [2.5, 'transform:translateX(100px)']], `<rect x="${x - 26}" y="265" width="20" height="54" fill="#fff" opacity=".22"/>`, 'g', '', { p: 2.5, d: (i * .4) % 2.5 }) + '</g>';
        const bar = k.loop([[0, size(0)], [a, size(0)], [b, size(1)], [END, size(1)], [END + .3, size(0)], [CYCLE, size(0)]], '', 'rect', `x="${x + 1.5}" y="189" width="45" height="9" fill="${YEL}"`) + k.show([[b, END]], `<rect x="${x + 1.5}" y="189" width="45" height="9" fill="#8fc3d0"/>`);
        const frame = k.loop([[0, 'opacity:0'], [a, 'opacity:0'], [a + .1, 'opacity:.95'], [b - .1, 'opacity:.95'], [b + .15, 'opacity:0'], [CYCLE, 'opacity:0']], '', 'rect', `x="${x - 11.5}" y="77" width="91.5" height="245" rx="2" fill="none" stroke="${YEL}" stroke-width="3"`);
        return leds + air + bar + frame + lit(+(i * .3).toFixed(1), disc(x + 61, 193.5, 4.6), { n: EVER, t: 2.5, c: '#e9fbff', o: .9 });
      }).join('');
      return screen + keys + wire + racks;
    }),

    // Kablo takılı değil: bilgisayardan gelen sinyal fişte biter, sunucudaki tmux oturumu çalışmayı sürdürür
    tmux: scene('tmux', 1520, 423, k => {
      const { rect, lit, disc, poly } = k, P = 2.5, SIZE = 18, INK = '#d9d6c8';
      const inside = (shape, body) => `<g clip-path="${k.clip(shape)}">${body}</g>`;
      const slide = (x, y, p, body, d = 0) => k.loop([[0, 'transform:translate(0px,0px)'], [p, `transform:translate(${x}px,${y}px)`]], body, 'g', '', { p, d });

      // Senin bilgisayarın
      const lid = poly('160,42 555,42 566,50 598,256 590,268 125,268 119,256 148,52');
      const sheen = inside(lid, k.loop([[0, 'transform:translateX(0)'], [2.4, 'transform:translateX(640px)'], [5, 'transform:translateX(640px)']], '<polygon points="60,30 100,30 40,280 0,280" fill="#fff" opacity=".18"/>', 'g', '', { p: 5 }));
      const CABLE = 'M604 305C640 307 670 322 671 341C670 365 630 379 585 379C540 379 510 367 475 367C462 367 452 368 444 371';
      const signal = k.loop([[0, 'stroke-dashoffset:10;opacity:1'], [1.4, 'stroke-dashoffset:-92;opacity:1;animation-timing-function:step-end'], [1.41, 'stroke-dashoffset:-92;opacity:0'], [P, 'stroke-dashoffset:-92;opacity:0']], '', 'path', `d="${CABLE}" pathLength="100" stroke="${YEL}" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="8 200"`, { p: P });
      const spark = k.loop([[0, 'opacity:0'], [1.38, 'opacity:0'], [1.45, 'opacity:1'], [1.6, 'opacity:.2'], [1.75, 'opacity:1'], [2.1, 'opacity:0'], [P, 'opacity:0']], poly('378,397 387,395 387,404 378,408'), 'g', 'fill="#fff3b8"', { p: P });
      const pins = [463.5, 468, 472, 476, 480.5].map((x, i) => lit(i * .25, rect(x - 1.4, 303.5, 2.8, 5), { n: EVER, t: 1.25, c: '#fff3b8', o: 1 })).join('');
      const pc = sheen + signal + spark + pins + lit(0, rect(312, 299, 96, 3, 0, 1.5), { n: EVER, t: P, o: .8 });

      // Sunucu: üç bölmede üç ayrı iş; ilerleme, akan log ve yük grafiği
      const clean = [960, 1084, 1208].map(x => `<rect x="${x + 1.5}" y="99" width="30" height="37" rx="4" fill="#303437"/>`).join('');
      const STEPS = 20, job = label(968, 122, SIZE, INK, 'yedek') + Array.from({ length: STEPS }, (_, i) => k.show([[i * CYCLE / STEPS, (i + 1) * CYCLE / STEPS]], label(968, 146, SIZE, '#a9d3dc', `%${(i + 1) * 5}`))).join('') +
        '<rect x="968" y="158" width="99" height="10" fill="#1f2326"/>' + k.loop([[0, 'transform:translateX(968px) scaleX(.05) translateX(-968px)'], [CYCLE, 'transform:translateX(968px) scaleX(1) translateX(-968px)']], '', 'rect', `x="968" y="158" width="99" height="10" fill="${YEL}"`);
      const W = [[84, 0], [58, 0], [92, 1], [40, 0], [74, 0], [66, 2]], rows = Array.from({ length: 14 }, (_, i) => { const [w, c] = W[i % 6]; return `<rect x="1094" y="${104 + i * 13}" width="${w}" height="4.5" rx="2" fill="${[INK, YEL, '#8fc3d0'][c]}" opacity=".8"/>`; }).join('');
      const log = inside(rect(1085, 97, 113, 84), slide(0, -78, 5, rows));
      const wave = x => `L${x + 10} 150L${x + 17} 122L${x + 25} 164L${x + 33} 138L${x + 44} 152L${x + 52} 130L${x + 60} 156`;
      const chart = inside(rect(1209, 97, 113, 84), '<path d="M1210 125H1322M1210 153H1322" stroke="#454b4f" stroke-width="1.5"/>' + slide(-60, 0, P, `<path d="M1200 156${[1200, 1260, 1320].map(wave).join('')}" stroke="${ICE}" stroke-width="3" stroke-linejoin="round"/>`));
      const gear = k.move('s-turn', 0, 10, [1141.2, 259], k.cut(disc(1141.2, 259, 35.8)), { a: '360deg' }, EVER) + lit(0, disc(1141.2, 259, 6), { n: EVER, t: P, c: ICE, o: .8 }) + lit(.6, disc(1140.3, 218.5, 2.6), { n: EVER, t: 1.25, o: 1 });
      const lamps = [[1249.5, 204.5, 11, 8.5], [1269.2, 204.5, 11, 8.5]].map((r, i) => lit(i * .6, rect(...r, 0, 2), { n: EVER, t: 1.25, c: i ? ICE : YEL, o: .95 })).join('') +
        inside(rect(1290, 204.5, 40, 8, 0, 3), k.loop([[0, 'transform:translateX(0)'], [P / 2, 'transform:translateX(28px)'], [P, 'transform:translateX(0)']], `<rect x="1290" y="204" width="12" height="9" rx="3" fill="${ICE}"/>`, 'g', '', { p: P }));
      return pc + clean + job + log + chart + gear + lamps;
    }),

    // İki kök: her şeyin çıktığı ağaç (/) ve root'un kilitli evi (/root)
    kokler: scene('kokler', 1520, 548, k => {
      const { rect, lit, disc, poly } = k, P = 2.5, E = 'ease-in-out';
      const tf = (v, e = E, o = 1) => `transform:${v};opacity:${o};animation-timing-function:${e}`;
      const about = (x, y, f) => `translate(${x}px,${y}px) ${f} translate(${-x}px,${-y}px)`;
      const loop = (frames, body, p = CYCLE, d = 0) => k.loop(frames, body, 'g', '', { p, d });
      const sway = (a, b, body, p, d) => loop([[0, tf(a)], [p / 2, tf(b)], [p, tf(a)]], body, p, d);
      const inside = (shape, body) => `<g clip-path="${k.clip(shape)}">${body}</g>`;
      // Işık from-to saniyeleri arasında yolu bir kez geçer, 5 saniyede bir yinelenir
      const beam = (path, from, to, w = 5, col = YEL, len = 18) => k.loop([[0, `stroke-dashoffset:${len + 2}`], [from, `stroke-dashoffset:${len + 2}`], [to, 'stroke-dashoffset:-101'], [5, 'stroke-dashoffset:-101']], '', 'path', `d="${path}" pathLength="100" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${len} 200" opacity=".8"`, { p: 5 });
      const flash = (t, shape, o = .9) => k.loop([[0, 'opacity:0'], [t, 'opacity:0'], [t + .25, `opacity:${o}`], [t + 1.3, 'opacity:0'], [5, 'opacity:0']], shape, 'g', `fill="${YEL}"`, { p: 5 });

      // Ağaç: ışık köklerden gövdeye, oradan dallarla çekmecelere yürür
      const roots = ['M220 490C250 480 275 484 298 473C325 462 345 462 362 425', 'M277 525C300 508 318 512 330 492C345 476 360 470 372 440', 'M361 520C362 505 350 500 352 488C362 474 375 465 378 440', 'M441 529C436 512 424 510 424 495C418 475 405 470 398 445', 'M498 525C475 518 470 505 445 500C425 490 415 480 408 445', 'M530 504C510 495 495 480 475 473C445 468 430 455 415 425', 'M541 486C520 478 505 480 490 466C475 452 450 460 432 440'].map((r, i) => beam(r, i * .06, 1.1 + i * .06)).join('') +
        ['M364 432C378 400 376 370 380 337', 'M385 445V337', 'M410 432C396 400 398 370 392 337'].map(r => beam(r, 1, 1.9, 6)).join('');
      const boxes = [
        ['241,187 242,181 248,179.5 252,182 253,187 273,187 273,222 256,228.5 219,227.5 219,190 232,186.5', 247, 181, [230, 197, 14, 7], 'M382 335C380 290 370 250 350 225C335 205 300 198 285 187C270 172 260 171 246 170V181'],
        ['304,226 305,220 310,217 315,220 316.5,226 340,226 340,265 323,274 281.5,272.5 281.5,231 297,226', 310.5, 218, [294.5, 239, 14, 7.5], 'M382 335C380 290 370 250 350 225C335 205 325 200 310 200V218'],
        ['364,157 373,144 384,144 386,138 391,137 395,140 396,144 416,146 416,186 377,186.5 364,182', 390, 138, [390, 154, 13, 6.5], 'M384 335C380 280 375 250 360 215C345 180 345 165 360 148C375 130 380 130 390 124V138'],
        ['441,227 442.5,221 448,218.5 453,221 454.5,227 473,229 472,267 436,268 422,261 422,229 427,226', 448, 219, [448.5, 237.5, 13, 6], 'M390 335C395 280 405 240 430 215C440 203 445 203 449 203V219'],
        ['513,204 515,198 521,195.5 526,199 528,204 552,206.5 552,248.5 510,251 492,242 492,204 500,202.5', 521, 197, [525, 215.5, 13.5, 6.5], 'M390 335C395 280 405 240 430 215C450 200 480 195 500 184C510 180 515 182 521 181V196'],
        ['259,326 260,320 265,317 271,320 272.5,326 296,323.5 296,362 277,373.5 235,371 234.5,330 244,326', 266, 318, [248.5, 338.5, 13.5, 6], 'M382 335C365 318 345 300 320 296C300 288 285 296 265 297V318'],
        ['502,316 503,311 508,306.5 514,310 516,316 542,318 541.5,361 499.5,364 479.5,354 479.5,314 490,312.5', 508, 308, [514, 328.5, 14, 6], 'M392 335C420 300 455 285 480 284C495 285 505 287 510 287L508 308']];
      // Zemin yaması parçadan biraz büyük olsun ki kenar çizgisi altta kalmasın
      const grow = points => { const q = points.split(' ').map(v => v.split(',').map(Number)), mid = j => (Math.min(...q.map(v => v[j])) + Math.max(...q.map(v => v[j]))) / 2; return q.map(v => v.map((n, j) => +(n + Math.sign(n - mid(j)) * 2).toFixed(1)).join(',')).join(' '); };
      const hang = ([shape, x, y, label], i) => sway(about(x, y, `rotate(${i % 2 ? 5 : -5}deg)`), about(x, y, `rotate(${i % 2 ? -5 : 5}deg)`), k.cut(poly(shape)) + flash(3 + i * .1, rect(...label)), P, i * .37);
      const buds = [[205, 142, 14], [300, 75, 11], [320, 182, 11], [507, 104, 10], [478, 166, 11], [455, 181, 8], [178, 246, 10], [606, 258, 9], [566, 300, 10]].map(([x, y, r], i) => lit(+(i * .43 % P).toFixed(2), `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .8}"/>`, { n: EVER, t: P, o: .2 })).join('');
      const tree = loop([[0, tf('translate(0px,335px) skewX(-.9deg) translate(0px,-335px)')], [P, tf('translate(0px,335px) skewX(.9deg) translate(0px,-335px)')], [5, tf('translate(0px,335px) skewX(-.9deg) translate(0px,-335px)')]],
        k.cut(rect(100, 5, 570, 330)) + boxes.map(b => k.cut(poly(grow(b[0])), '-zemin')).join('') + buds + boxes.map((b, i) => beam(b[4], 1.8, 3.1 + i * .1, 4, YEL, 14)).join('') + boxes.map(hang).join(''), 5);
      // Düşen yapraklar
      const leaf = (x, y0, y1, col, d) => loop([[0, tf(`translate(${x}px,${y0}px) rotate(20deg)`, E, 0)], [.3, tf(`translate(${x + 3}px,${y0 + 6}px) rotate(35deg)`)], [1.4, tf(`translate(${x + 26}px,${y0 + (y1 - y0) * .35}px) rotate(-30deg)`)], [2.6, tf(`translate(${x - 8}px,${y0 + (y1 - y0) * .7}px) rotate(50deg)`)], [3.7, tf(`translate(${x + 14}px,${y1}px) rotate(5deg)`)], [4.5, tf(`translate(${x + 14}px,${y1}px) rotate(5deg)`, E, 0)], [5, tf(`translate(${x + 14}px,${y1}px) rotate(5deg)`, E, 0)]], `<ellipse rx="7.5" ry="3" fill="${col}" stroke="#24242a" stroke-width="1.2"/>`, 5, d);
      const leaves = leaf(170, 335, 470, '#d9c069', 0) + leaf(205, 330, 500, '#7d9dab', 1.7) + leaf(318, 330, 452, '#d9c069', 3.1) + leaf(452, 320, 455, '#7d9dab', .9) + leaf(565, 325, 485, '#d9c069', 2.4) + leaf(612, 300, 468, '#7d9dab', 4);

      // /root: çekmeceler sırayla öne gelir, asma kilit sallanır
      const LOCK = '1094,425 1096,412 1104,403 1112,401 1124,408 1127,424 1132.5,427 1133,455 1127,461 1096,459 1091.5,452 1091.5,428';
      const drawers = [['972,260 1042,262.5 1042,333 972,330', 1007, 297, 994.5, 276], ['1049,262.5 1121,265 1121,337.5 1049,333.5', 1085, 300, 1072.5, 279], ['1127,265 1201.5,268 1201.5,341 1127,337.5', 1164, 303, 1152, 282], ['1127,345 1201.5,349 1201.5,422 1127,416.5', 1164, 383, 1152, 362], ['1127,425 1201.5,430 1201.5,503 1127,497', 1164, 464, 1152, 442.5], ['972,414 1042,419 1042,490 972,484', 1007, 452, 994.5, 431.5], ['972,337 1042,341 1042,411.5 972,407', 1007, 374, 994.5, 353.5]];
      const pull = ([shape, x, y, lx, ly], i) => {
        const a = i * 1.35 + .1, shut = tf(about(x, y, 'translate(0px,0px) scale(1)')), open = tf(about(x, y, 'translate(-1.5px,2.5px) scale(1.09)'));
        const frames = (u, v) => [[0, u], [a, u], [a + .6, v], [a + 1.1, v], [a + 1.7, u], [CYCLE, u]];
        return k.loop(frames('opacity:0', 'opacity:.35'), poly(shape.split(' ').map(q => q.split(',').map((v, j) => +v + (j ? 7 : 5)).join(',')).join(' ')), 'g', 'fill="#17171b"') +
          loop(frames(shut, open), k.cut(poly(shape)) + (i === 4 ? inside(poly(shape), k.cut(poly(grow(LOCK)), '-zemin')) : '') + k.loop(frames('opacity:0', 'opacity:.8'), rect(lx, ly, 22, 11), 'g', `fill="${YEL}"`));
      };
      const lock = sway(about(1111, 399, 'rotate(-7deg)'), about(1111, 399, 'rotate(7deg)'), k.cut(poly(LOCK)) + lit(0, disc(1109, 441, 4) + rect(1107, 443, 4.5, 9), { n: EVER, t: P, o: .9 }), P, 0) + k.cut(poly('1106,391 1121,391 1121,398 1116,400 1117,414 1112,417 1107,412 1105,401'));
      const panes = [[1066, 190, 17, 20.5], [1087.5, 190, 18, 21], [1066, 215.5, 17, 20], [1087.5, 215.5, 18, 20]];
      const smoke = [0, 1, 2, 3].map(i => loop([[0, tf('translate(1207px,107px) scale(.5)', 'linear', 0)], [.6, tf('translate(1209px,94px) scale(.8)', 'linear', .5)], [5, tf(`translate(${1240 + i * 5}px,4px) scale(2.6)`, 'linear', 0)]], '<circle r="10" fill="#a8a59d"/>', 5, i * 1.25)).join('');
      const glint = (shape, x, dx, d, o, skew = -25) => inside(shape, loop([[0, tf('translate(0px,0px)')], [2.2, tf(`translate(${dx}px,0px)`)], [5, tf(`translate(${dx}px,0px)`)]], `<g transform="translate(${x} 0) skewX(${skew})"><rect y="100" width="20" height="420" fill="#fff" opacity="${o}"/></g>`, 5, d));
      const vents = [[285, 275.5], [292.5, 282.5], [300, 290], [308.5, 297.5], [445.5, 423], [453, 431], [461, 438], [468, 445], [476, 452]].map(([a, b], i) => beam(`M1239 ${a}L1300 ${b}`, i * .25, 1.4 + i * .25, 2.5, ICE, 25)).join('');
      const house = glint(poly('1083,125 1184,129 1184,140 1211,158 1229,158 1229,142 1340,232 1229,245'), 960, 390, 0, .22, 30) + glint(poly('1225,268 1313,257 1313,463 1225,498'), 1330, 260, 1.4, .13) +
        panes.map((r, i) => k.loop([[0, 'opacity:0'], [2, 'opacity:0'], [2.4, 'opacity:.6'], [4.6, 'opacity:.6'], [5, 'opacity:0'], [CYCLE, 'opacity:0']], rect(...r), 'g', 'fill="#5d5138"', { d: i * 2.4 })).join('') + panes.map((r, i) => lit(i * .6, rect(...r), { n: EVER, t: P, c: '#fff0b0', o: .5 })).join('') +
        vents + glint(poly('1052,351 1116,354.5 1116,390 1090,425 1090,460 1116,463 1116,496 1052,491'), 1190, 170, 3, .2) +
        k.cut(poly(grow(LOCK)), '-zemin') + drawers.map(pull).join('') + lock +
        [[1051, 380], [1051, 463], [967, 256.5], [1207, 264], [967, 489.5], [1206.5, 509]].map(([x, y], i) => lit(i * .4, disc(x, y, 2.6), { n: EVER, t: P, o: .9 })).join('');
      return inside('<rect x="1150" y="-10" width="200" height="113"/>', smoke) + tree + roots + leaves + house;
    }),

    // Kasa farklı, çekirdek aynı: dört çekirdek birlikte atar, her distro'ya kendi biçiminde paket iner
    distrolar: scene('distrolar', 1520, 408, k => {
      const { rect, lit, disc, poly } = k, P = 2.5, E = 'ease-in-out';
      const tf = (v, e = E, o = 1) => `transform:${v};opacity:${o};animation-timing-function:${e}`;
      const about = (x, y, f) => `translate(${x}px,${y}px) ${f} translate(${-x}px,${-y}px)`;
      const loop = (frames, body, p = CYCLE, d = 0) => k.loop(frames, body, 'g', '', { p, d });
      const sway = (x, y, a, b, body, p, d) => loop([[0, tf(about(x, y, `rotate(${a}deg)`))], [p / 2, tf(about(x, y, `rotate(${b}deg)`))], [p, tf(about(x, y, `rotate(${a}deg)`))]], body, p, d);
      const inside = (shape, body) => `<g clip-path="${k.clip(shape)}">${body}</g>`;
      const many = (list, c, o, step, t = P) => list.map((r, i) => lit(+(i * step).toFixed(2), rect(...r), { n: EVER, t, c, o })).join('');
      const beam = (path, col, w, p, d, len) => k.loop([[0, `stroke-dashoffset:${len + 2}`], [p, 'stroke-dashoffset:-101']], '', 'path', `d="${path}" pathLength="100" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${len} 200"`, { p, d });
      const cores = [[186, 246], [572.5, 257], [939.5, 215], [1313, 248]].map(([x, y]) => core(k, 0, x, y, 86, 63, 14)).join('');

      // Paket kasanın üst kenarının arkasına iner; d: kaçıncı saniyede
      const parcel = (t, x, top, d, p = 5) => inside(`<rect x="${x - 60}" y="-80" width="120" height="${top + 80}"/>`, loop([[0, tf(`translate(${x}px,-30px) rotate(-8deg)`, 'cubic-bezier(.5,0,.9,.6)')], [.8, tf(`translate(${x}px,${top - 18}px) rotate(0deg)`, 'ease-out')], [1.3, tf(`translate(${x}px,${top - 18}px) rotate(0deg)`, 'ease-in')], [2, tf(`translate(${x}px,${top + 26}px) rotate(0deg)`)], [p, tf(`translate(${x}px,${top + 26}px) rotate(0deg)`)]], parcelBox(t), p, d));
      const parcels = parcel('.deb', 186, 85.5, 0) + parcel('.deb', 572, 126.5, 3.7) + parcel('.rpm', 925, 50, 0, P) + parcel('.deb', 1206, 104, 1.6);

      // Debian: kararlı, vidalar sırayla sıkılır
      const screws = [[53, 122], [75.5, 143], [110, 172], [262, 172], [297, 143], [320, 122], [320, 369], [297, 348], [262, 320], [110, 320], [76, 348], [53, 369]].map(([x, y], i) => { const a = i * .7 + .2, r = v => tf(about(x, y, `rotate(${v}deg)`)); return loop([[0, r(0)], [a, r(0)], [a + .8, r(180)], [CYCLE, r(180)]], k.cut(disc(x, y, 5.2))) + k.loop([[0, 'opacity:0'], [a, 'opacity:0'], [a + .4, 'opacity:.55'], [a + 1.2, 'opacity:0'], [CYCLE, 'opacity:0']], disc(x, y, 5), 'g', `fill="${YEL}"`); }).join('');

      // Ubuntu: herkes için, radyo gibi çalar
      const slide = (a, b, body, p, d) => loop([[0, tf(`translate(${a}px,0px)`)], [p / 2, tf(`translate(${b}px,0px)`)], [p, tf(`translate(${a}px,0px)`)]], body, p, d);
      const slat = (y, i) => { const t = [1.25, 2.5, 1.25, .625, 1.25, 2.5, 1.25, .625][i], l = 424 + (7 - i) * 1.1, r = 717 - (7 - i) * 1.1; return `<g fill="${YEL}">` + inside(rect(l, y - 3, [55, 50, 49, 46, 46, 48, 50, 53][i], 6, 0, 3), slide(-52, -14, `<rect x="${l}" y="${y - 3}" width="56" height="6"/>`, t, i * .21)) + inside(rect(r - [54, 50, 48, 47, 47, 48, 51, 55][i], y - 3, [54, 50, 48, 47, 47, 48, 51, 55][i], 6, 0, 3), slide(52, 14, `<rect x="${r - 56}" y="${y - 3}" width="56" height="6"/>`, t, i * .21)) + '</g>'; };
      const dial = (x, y, a, b, p) => sway(x, y, a, b, k.cut(disc(x, y, 17.5)) + `<rect x="${x - 1.5}" y="${y - 12}" width="3" height="8" rx="1.5" fill="#24242a"/>`, p, 0);
      const radio = [207, 219.3, 231.5, 243.8, 256, 268, 280.3, 292.5].map(slat).join('') + dial(462.5, 333.5, -70, 80, 5) + dial(682.5, 333.5, 60, -90, 10) + many([[460, 179, 21, 6, 0, 3]], YEL, .9, 0, 1.25) + lit(.6, disc(671, 181.5, 6.5), { n: EVER, t: P, c: ICE, o: .7 });

      // Fedora: yeni sürümler, numara ilerler ve hava akışı yukarı çekilir
      const ver = [42, 43, 44].map((n, i) => k.show([[i * 10 / 3, (i + 1) * 10 / 3]], `<text x="937" y="96" text-anchor="middle" fill="${ICE}">v${n}</text>`)).join('');
      const screen = '<rect x="892" y="70" width="90" height="36" rx="4" fill="#24282c" stroke="#24242a" stroke-width="3"/>' + ver;
      const tower = screen + many([...[351, 343.7, 336.4, 329, 321.7, 314.4, 307].map(y => [840, y - 1.8, 25, 3.6, 0, 1.8]), ...[121, 113.8, 106.6, 99.4, 92, 85, 77.6].map(y => [840, y - 1.8, 25, 3.6, 0, 1.8])], ICE, .85, .18) +
        [[1009.5, 77, 126], [1016.5, 77, 132], [1023.5, 77, 139], [1030.5, 77, 147], [1037.5, 77, 156], [1009.5, 307, 353], [1016.5, 300, 353], [1023.5, 292, 353], [1030.5, 283, 353], [1037.5, 274, 353]].map(([x, a, b], i) => beam(`M${x} ${b}V${a}`, ICE, 3, 1.25, (i * .2) % 1.25, 22)).join('');

      // Kali: aletler kımıldar, halkanın çevresinde tarama ışığı döner
      const wrench = '1422,215 1424,196 1431,192 1433,205 1444,207 1446,198 1441,190 1452,191 1458,206 1451,219 1447,232 1447,262 1449,300 1448,308 1439,312 1431,308 1429,300 1431,262 1431,232 1425,222', probe = '1177,202 1181,197 1190,196.5 1194,202 1194,284 1190,287 1189.5,297 1188,317 1184,317 1183,297 1181,287 1177.5,284', pliers = '1483,204 1487,175 1494,175 1497,204 1497,223 1498,232 1498,297 1490,299 1482,292 1480,230 1483,222';
      const kit = k.cut(poly(wrench), '-zemin') + k.cut(poly(probe), '-zemin') + k.cut(poly(pliers), '-zemin') +
        sway(1439, 250, -9, 9, k.cut(poly(wrench)), P, 0) + sway(1186, 250, 5, -5, k.cut(poly(probe)) + lit(0, rect(1183.5, 298, 5, 19), { n: EVER, t: 1.25, c: YEL, o: .95 }), P, .6) + sway(1489, 244, -5, 5, k.cut(poly(pliers)), P, 1.2) +
        k.cut(rect(1418, 238, 60, 24.5)) + k.cut(rect(1148, 238, 60, 24.5)) + k.cut(rect(1477.5, 233, 23, 21)) +
        beam('M1313 153A95 95 0 0 1 1313 343A95 95 0 0 1 1313 153', ICE, 4, P, 0, 14) +
        beam('M1149 181C1138 183 1136 192 1136 204', YEL, 3, 1.25, 0, 25) + beam('M1136 283C1136 296 1140 303 1149 305', YEL, 3, 1.25, .6, 25) +
        [[1173, 149], [1454, 149], [1454, 351.5], [1173, 351.5]].map(([x, y], i) => lit(i * .6, disc(x, y, 3.8), { n: EVER, t: P, o: .95 })).join('') + lit(0, rect(1128, 216, 16, 14, 0, 2), { n: EVER, t: 1.25, c: ICE, o: .5 });
      return parcels + screws + radio + tower + kit + cores;
    }),

    // Debian ailesi: bant her adımda bir makine boyu ilerler. Duran koli Debian'ın lambası altında test edilip onay alır, onaylı koliler üç distro'nun önünde apt ile kurulur.
    aile: scene('aile', 1520, 428, k => {
      const { rect, poly } = k, P = 5, GO = 2, STEP = 287, E = 'ease-in-out', INK = '#1b1c1f';
      const fill = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
      const beat = (frames, body, tag, attrs) => k.loop(frames, body, tag, attrs, { p: P });
      // Adım içi görünürlük: her P saniyede bir tekrar eder
      const show = (spans, body) => k.show(spans.concat(spans.map(([a, b]) => [a + P, b + P])), body);
      const text = (x, y, size, c, t, more = '') => `<g transform="translate(${x} ${y}) scale(${size / 25})"><text fill="${c}" ${more}>${t}</text></g>`;
      const tick = (x, y, z, c, w = 5) => `<path d="M${x - 10 * z} ${y}L${x - 3 * z} ${y + 8 * z}L${x + 11 * z} ${y - 9 * z}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

      // Görseldeki kolinin altı: duvar, arka ayak, tezgâh ve bant kenarı
      const under = fill(483, 224, 139, 48, '#25262a') + fill(483, 271, 141, 31, '#aea99b') + '<polygon points="483,271 512,271 487,288 483,291" fill="#8c887c"/>' + `<path d="M483 271H624" stroke="${INK}" stroke-width="1.5"/>` +
        '<g transform="translate(0 208) scale(1 5.2) translate(0 -208)">' + k.cut(rect(512, 208, 35, 18, 0, 0)) + '</g><g transform="translate(-138 0)">' + k.cut(rect(620, 300.5, 145, 9.5, 0, 0)) + '</g>';

      // Bant: çizgiler ortaya göre eğiktir, kayarken eğimleri de değişir
      const GAP = STEP / 8, LEAN = .0895, slats = [...Array(54)].map((_, n) => { const x = -300 + n * GAP; return `M${x.toFixed(1)} 0L${(x + LEAN * (x - 760)).toFixed(1)} 30`; }).join('');
      const still = 'transform:matrix(1,0,0,1,0,0)', moved = `transform:matrix(1,0,${(LEAN * STEP / 30).toFixed(4)},1,${STEP},0)`;
      const belt = fill(0, 309.5, 1520, 29.5, '#8c8c8a') + `<g clip-path="${k.clip(rect(0, 309.5, 1520, 29.5, 0, 0))}"><g transform="translate(0 309)">` + beat([[0, `${still};animation-timing-function:${E}`], [GO, moved], [P, moved]], `<path d="${slats}" stroke="#55585b" stroke-width="2"/>`) + '</g></g>';
      const rollers = [31.5, 112.5, 193, 274, 435, 516, 597, 679, 759.5, 840, 892, 972, 1052.5, 1133, 1213.5, 1294, 1375, 1455].map(x => `<g transform="translate(${x} 358)">` + beat([[0, `transform:rotate(0deg);animation-timing-function:${E}`], [GO, 'transform:rotate(720deg)'], [P, 'transform:rotate(720deg)']], `<path d="M0 -10V-6M8.7 5L5.2 3M-8.7 5L-5.2 3" stroke="${INK}" stroke-width="2"/>`) + '</g>').join('');

      // Koliler: i. koli i. duraktan sonrakine gider. 1. durak test lambasıdır, onay orada verilir.
      const box = '<polygon points="560,337 620,309 668,309 622,337" fill="#000" fill-opacity=".22"/>' + k.cut(poly('485.5,247 541,226.5 618.5,238 619.5,309 569,337.5 485.5,322.5')) + `<g transform="matrix(1 .17 0 1 527 311) scale(1.1)"><text text-anchor="middle" fill="#3a2f1e" font-weight="700">.deb</text></g>`;
      const stamp = `<circle cx="594" cy="291" r="16" fill="${ICE}" stroke="${INK}" stroke-width="3"/>` + tick(594, 291, .8, INK, 4);
      const boxes = [-1, 0, 1, 2, 3, 4].map(i => `<g transform="translate(${183 + STEP * i} 331) scale(.75) translate(-553 -331)">` + box + (i > 0 ? stamp : i ? '' : show([[4.1, P]], stamp)) + '</g>').join('');
      const line = beat([[0, `transform:translateX(0);animation-timing-function:${E}`], [GO, `transform:translateX(${STEP}px)`], [P, `transform:translateX(${STEP}px)`]], boxes);

      // Test: lamba yanar, tarama çizgisi koliden iki kez geçer
      const beam = beat([[0, 'opacity:0'], [GO, 'opacity:0'], [GO + .3, 'opacity:.34'], [4.2, 'opacity:.34'], [4.6, 'opacity:0'], [P, 'opacity:0']], `<polygon points="470,146 505,130 524,322 420,322" fill="${YEL}"/>`) +
        beat([[0, 'opacity:0;transform:translateY(0)'], [GO + .3, 'opacity:0;transform:translateY(0)'], [GO + .4, `opacity:.95;transform:translateY(0);animation-timing-function:${E}`], [3.2, `opacity:.95;transform:translateY(56px);animation-timing-function:${E}`], [4, 'opacity:.95;transform:translateY(0)'], [4.1, 'opacity:0;transform:translateY(0)'], [P, 'opacity:0;transform:translateY(0)']], fill(421, 264, 98, 3.5, ICE)) +
        k.lit(0, '<ellipse cx="485" cy="132" rx="10" ry="5" transform="rotate(-22 485 132)"/>', { n: EVER, t: 2.5, c: '#fff6d8', o: .9 });
      const leg = k.cut(poly('358.5,256 402.5,256 402.5,378 358.5,378'));

      // Ekranlar: komut yazılır, çubuk dolar, onay sıradaki koli yola çıkana kadar kalır
      const type = (x, y, size, t, from) => [...t].map((ch, n) => show([[from + n * .09, 4.2]], text(x + n * size * .6, y, size, '#f0ecdf', ch))).join('');
      const bar = (x, y, w, h) => show([[3.1, 4.2]], fill(x, y, w, h, '#20272b') + `<g transform="translate(${x} ${y})">` + beat([[0, 'transform:scaleX(0)'], [3.1, `transform:scaleX(0);animation-timing-function:${E}`], [4.1, 'transform:scaleX(1)'], [P, 'transform:scaleX(1)']], fill(0, 0, w, h, YEL)) + '</g>');
      const done = body => show([[0, 1.2], [4.2, P]], body);
      const idle = body => show([[1.3, 1.6], [1.9, 2.2]], body);
      const ubuntu = show([[1.2, 4.2]], text(706, 138, 27, YEL, '#')) + idle(fill(737, 118, 13, 23, YEL)) + type(738, 138, 27, 'apt', 2.2) + type(706, 167, 27, 'install', 2.5) + bar(706, 178, 112, 9) + done(tick(761, 153, 2.6, ICE, 9));
      const kali = idle(fill(990, 128, 10, 19, YEL)) + type(990, 145, 26, 'apt', 2.2) + bar(989, 151, 50, 6) + done(tick(1013, 139, 1.4, ICE, 6));
      const parrot = '<g transform="matrix(1 .037 -.07 1 1286 128)">' + show([[1.2, 4.2]], text(0, 30, 27, YEL, '#')) + idle(fill(31, 10, 13, 23, YEL)) + type(32, 30, 27, 'apt', 2.2) + type(0, 58, 27, 'install', 2.5) + bar(0, 67, 108, 8) + done(tick(55, 42, 2.4, ICE, 9)) + '</g>';

      // Makinelerin küçük parçaları sürekli çalışır
      const lit = (shape, d, t, c = YEL, o = .95) => k.lit(d, shape, { n: EVER, t, c, o });
      const parts = core(k, 0, 216, 191, 51.5, 36, 9) + [277.5, 283.5, 289.5, 296].map((y, i) => lit(rect(267, y - 1, 34, 2), i * .3, 2.5, ICE, .8)).join('') +
        k.move('s-nudge', 0, 5, [831, 240], k.cut(k.disc(831, 240, 9)) + `<path d="M831 239V233" stroke="${INK}" stroke-width="2"/>`, { a: '110deg' }, EVER) +
        lit(k.disc(706.5, 267, 3.2), 0, 2) + lit(rect(720, 265, 11, 4), 1, 2.5) + [0, 1, 2, 3, 4].map(i => lit(rect(680, 226.5 + i * 6.1, 69, 2), i * .25, 2.5, '#8dbcc4', .8)).join('') +
        ['M980 196C972 204 974 215 974 234', 'M992 196C982 206 984 220 986 234', 'M1005 196C996 206 996 220 996 234', 'M1019 196C1010 208 1012 220 1012 234'].map((p, i) => k.run(i * .5, p, { n: EVER, t: 2, len: 26, sw: 2.2 })).join('') +
        k.run(0, 'M1070 130V182Q1069 193 1053 193', { n: EVER, t: 2.5, c: YEL, sw: 2 }) + lit(k.disc(1042.5, 172, 3.6), .4, 2) + [[979, 0], [988.5, .5], [998, 1]].map(([x, d]) => lit(rect(x + .5, 170.5, 6, 3), d, 2.5, ICE)).join('') +
        [9, 16, 23].map((q, i) => lit(`<path d="M${1255 + q * .7} ${84 - q * .7}A${q} ${q} 0 0 1 ${1255 + q * .7} ${84 + q * .7}M${1255 - q * .7} ${84 - q * .7}A${q} ${q} 0 0 0 ${1255 - q * .7} ${84 + q * .7}" stroke="${ICE}" stroke-width="2.4" stroke-linecap="round"/>`, i * .35, 2.5, 'none', .85)).join('') + lit(k.disc(1338, 120.5, 2), 0, 2.5, ICE);
      return under + belt + rollers + parts + ubuntu + kali + parrot + line + beam + leg;
    }),

    // Destek süresi: soldaki eski makinenin kumu biter, bakım kolu bir daha kalkamaz. Sağdaki makineye kol düzenli olarak yeni yama plakası takar.
    destek: scene('destek', 1520, 460, k => {
      const { rect, poly } = k, SKY = '#25262a', GLASS = '#b9c9ca', SAND = '#c9ae5f', E = 'ease-in-out';
      const hide = (p, more = '') => `<polygon points="${p}" fill="${SKY}" stroke="${SKY}" stroke-width="5" stroke-linejoin="round" ${more}/>`;
      // (x, y) çevresinde dönme; frames [[saniye, derece], ...]
      const swing = (x, y, frames, body) => k.loop(frames.map(([t, a]) => [t, `transform:translate(${x}px,${y}px) rotate(${a}deg) translate(${-x}px,${-y}px);animation-timing-function:${E}`]), body);
      const stream = (d, w) => k.loop([[0, 'stroke-dashoffset:0'], [.5, 'stroke-dashoffset:-14.01']], '', 'path', `d="${d}" stroke="${SAND}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray=".1 4.57"`, { p: .5 });

      // Sol: kum akarken kol çalışır, kum bitince boşta sallanıp kalır
      const CLAW = '519,229 533,227 541,232 556,262 554,272 545,296 510,296 498,270 498,264 511,244 511,232';
      const claw = hide(CLAW) + swing(521, 217, [[0, 0], [.7, 9], [1.4, -9], [2.1, 7], [2.8, -5], [3.5, 3.5], [4.2, -2.5], [4.9, 1.5], [5.6, 0], [6.6, 0], [7, -8], [7.5, 5], [8.1, -3], [8.7, 1.5], [9.3, 0], [CYCLE, 0]], k.cut(poly('518,222 533,220 533,228 541,232 556,262 554,272 545,296 510,296 498,270 498,264 511,244 511,232'))) + k.cut('<ellipse cx="522" cy="217" rx="15" ry="12"/>');
      const small = `<g clip-path="${k.clip(poly('510,370 535,370 531,380 526,387 525,391 520,391 518,387 513,380'))}">` + k.loop([[0, 'transform:translateY(-22px)'], [2.4, 'transform:translateY(0)'], [9.3, 'transform:translateY(0)'], [CYCLE, 'transform:translateY(-22px)']], rect(508, 369, 28, 23, 0, 0).replace('/>', ` fill="${GLASS}"/>`)) + '</g>' +
        `<path d="M522.5 389V406" stroke="${GLASS}" stroke-width="4"/>` + k.show([[0, 2.5], [9.6, CYCLE]], stream('M522.5 387V407', 1.8));
      // Makine çalışmayı sürdürür: ışığı hep yanıp söner
      const old = k.lit(0, '<circle cx="435" cy="400" r="2.6"/><circle cx="390" cy="389.5" r="2.2"/>', { n: EVER, t: 1.6, o: 1 }) + k.lit(.6, '<circle cx="425.5" cy="402" r="2.4"/>', { n: EVER, t: 2.4, c: ICE, o: .9 });

      // Büyük kum saati: kum akmaya devam eder
      const big = `<path d="M905 326V369" stroke="${GLASS}" stroke-width="6"/>` + stream('M905 318V371', 2.8) +
        k.loop([[0, 'transform:translate(905px,374px) scale(.6);opacity:.9'], [1, 'transform:translate(905px,377px) scale(1.6,1);opacity:0']], '<ellipse rx="9" ry="3" fill="#ecd88f"/>', 'g', '', { p: 1 });

      // Çekirdek eğik yüzeyde: önce yüzey düzleştirilir, döndürülür, sonra yeniden eğilir
      const [CX, CY, A, B] = [1077, 292, .92, .09];
      const tilt = body => `<g transform="translate(${CX} ${CY}) matrix(${A} ${B} 0 1 0 0)">${body}</g>`;
      const flat = r => `<g transform="matrix(${1 / A} ${-B / A} 0 1 0 0) translate(${-CX} ${-CY})">` + k.cut(poly([...Array(48)].map((_, n) => { const a = n * Math.PI / 24, x = r * Math.cos(a), y = r * Math.sin(a); return `${(CX + A * x).toFixed(1)},${(CY + B * x + y).toFixed(1)}`; }).join(' '))) + '</g>';
      const gear = tilt(k.move('s-turn', 0, 28, [0, 0], flat(44.5), { a: '-360deg' }, EVER) + k.move('s-turn', 0, 20, [0, 0], flat(33.5), { a: '360deg' }, EVER)) +
        k.lit(0, `<ellipse cx="${CX}" cy="${CY}" rx="13" ry="14"/>`, { n: EVER, t: 2.5, c: ICE, o: .6 });

      // Bakım kolu: iner, plakayı bırakır, kalkar, yenisini alır. Üst kol dirsekten, el bilekten döner; plaka yere paralel kalır.
      const DOWN = -18, arm = sign => [[0, 0], [1, 0], [2.6, sign * DOWN], [3.3, sign * DOWN], [4.8, 0], [CYCLE, 0]];
      const LINK = '1288,28 1292,36 1378,111 1364,118 1357,138 1342,137 1262,53 1262,40 1270,25';
      const HAND = '1151,76 1150,72 1168,45 1170,40 1176,38 1183,39 1210,39 1212,36 1218,30 1228,25 1236,28 1238,22 1243,15 1251,11 1262,14 1272,13 1284,18 1290,32 1287,47 1278,53 1268,54 1258,51 1250,52 1248,60 1240,67 1232,71 1228,73 1223,84 1223,93 1217,99 1210,98 1184,103 1178,98 1180,95 1204,87 1212,83 1216,68 1208,62 1204,56 1182,53 1178,54 1162,75 1156,78';
      const PLATE = '1071,87 1131,64 1152,69 1202,79 1202,84 1145,110 1071,93';
      const plate = k.cut(poly(PLATE)) + '<polygon points="1148,69 1152,69.5 1176,75 1168,83 1148,82" fill="#c1baa9"/>';
      const carried = k.loop([[0, 'opacity:1'], [3.2, 'opacity:1;animation-timing-function:step-end'], [3.21, 'opacity:0'], [5.6, 'opacity:0'], [6.4, 'opacity:1'], [CYCLE, 'opacity:1']], plate);
      // Bırakılan plaka kasanın üstünde parlar ve kasaya işlenir
      const rad = DOWN * Math.PI / 180, dx = 1272 - 1384, dy = 33 - 139;
      const mx = dx * Math.cos(rad) - dy * Math.sin(rad) - dx, my = dx * Math.sin(rad) + dy * Math.cos(rad) - dy;
      const placed = `<g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)})">` + k.loop([[0, 'opacity:0;animation-timing-function:step-end'], [3.2, 'opacity:1'], [4.4, 'opacity:1'], [5.4, 'opacity:0'], [CYCLE, 'opacity:0']], plate + k.loop([[0, 'opacity:0'], [3.4, 'opacity:0'], [4, 'opacity:.75'], [5.2, 'opacity:.5'], [CYCLE, 'opacity:0']], `<polygon points="${PLATE}" fill="${ICE}"/>`)) + '</g>';
      const arms = hide(LINK) + hide(HAND) + hide(PLATE) + placed +
        swing(1384, 139, arm(1), k.cut(poly(LINK)) + swing(1272, 33, arm(-1), carried + k.cut(poly(HAND)))) + k.cut('<ellipse cx="1380.5" cy="139" rx="23" ry="26.5"/>');

      // Kasa: ışıklar sırayla gezer, yama takılınca gösterge dolar
      const leds = [[1028.5, 203], [1038.5, 204.5], [1048, 206], [1057.5, 207], [1067, 208]].map(([x, y], i) => k.lit(i * .25, `<circle cx="${x}" cy="${y}" r="3"/>`, { n: EVER, t: 2.5, o: 1 })).join('') +
        [[1023, 377], [1038, 379.5], [1055.5, 382]].map(([x, y], i) => k.lit(i * .5, `<ellipse cx="${x}" cy="${y}" rx="2.8" ry="1.6"/>`, { n: EVER, t: 2, o: 1 })).join('');
      const bar = '1021,365.5 1065,371.5 1065,377 1021,371';
      const meter = `<polygon points="${bar}" fill="#33454b"/><g clip-path="${k.clip(poly(bar))}">` + k.loop([[0, 'transform:translateX(0)'], [3.3, 'transform:translateX(0);animation-timing-function:step-end'], [3.31, 'transform:translateX(-45px)'], [5.4, 'transform:translateX(0)'], [CYCLE, 'transform:translateX(0)']], `<rect x="1021" y="362" width="45" height="18" fill="#a5dbe4"/>`) + '</g>';
      return claw + small + old + big + gear + leds + meter + arms;
    }),

    // Ders sonu, Linux'un Yapısı: "ls /" yazılır; istek araçlara, kernel'a ve diske iner, dizinler sırayla okunur, çıktı ekrana döner.
    'yapi-son': scene('yapi-son', 1520, 550, k => {
      const { rect, poly } = k, lit = (s, d, t) => k.lit(d, s, { n: EVER, t, o: .95 }), INK = '#1b1c1f', E = 'ease-in-out', END = 9.4;
      const fill = (x, y, w, h, c, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${more}/>`;
      const type = (x, y, size, t, from, c = '#f0ecdf') => [...t].map((ch, n) => ch === ' ' ? '' : k.show([[from + n * .14, END]], label(x + n * size * .6, y, size, c, ch))).join('');

      // Araçlar: komut çalışınca sırayla kalkar
      const TOOLS = ['715,67 720,72 719,77 724,77 727,73 725,67 731,70 733,77 727,85 727,125 734,133 733,140 729,144 726,136 720,136 718,146 712,141 711,133 717,126 717,85 712,78 712,71',
        '753,66 759,66 760,74 758,78 758,107 763,112 761,117 763,143 759,147 752,147 748,143 750,117 748,112 753,107 753,78 752,74',
        '790,66 795,66 800,80 799,92 804,101 803,107 808,125 806,143 800,147 797,143 800,125 794,105 792,98 789,106 784,125 787,143 783,147 778,143 777,125 781,105 781,100 786,94 785,80'];
      const tools = fill(703, 62, 112, 47, '#232227') + fill(699.5, 108, 120.5, 5.5, '#d3cdbe', `stroke="${INK}" stroke-width="1.6"`) + fill(703, 114.5, 114, 35, '#b9b4a4') + fill(703, 114.5, 114, 4, '#97937f') +
        TOOLS.map((p, i) => { const a = 2.1 + i * .22, y = v => `transform:translateY(${v}px);animation-timing-function:${E}`; return k.loop([[0, y(0)], [a, y(0)], [a + .35, y(-8)], [a + .7, y(0)], [a + 1.05, y(-5)], [a + 1.4, y(0)], [CYCLE, y(0)]], k.cut(poly(p))); }).join('');

      // Ekran
      const cursor = (x, y, spans) => k.show(spans, fill(x, y, 10, 17, YEL));
      const screen = label(720, 211, 19, YEL, '$') + type(742.8, 211, 19, 'ls /', .7) + cursor(742.8, 196, [[0, .3], [.5, .7], [END, 9.7]]) + type(720, 235, 19, 'etc var', 7.9, ICE) + lit(rect(782, 256, 9, 3.5), 0, 2);

      // Kernel: dişliler arkadan görünür, bu yüzden biçimiyle kesilir
      const [CX, CY] = [759.8, 340.8];
      const teeth = [...Array(24)].flatMap((_, n) => [[-5.6, 44.5], [-3, 51.6], [3, 51.6], [5.6, 44.5]].map(([d, r]) => { const a = (n * 15 + d) * Math.PI / 180; return `${(CX + r * Math.sin(a)).toFixed(1)},${(CY - r * Math.cos(a)).toFixed(1)}`; })).join(' ');
      const back = `<g clip-path="${k.clip(k.disc(CX, CY, 53))}">` + fill(700, 286, 120, 87, '#232227') + fill(700, 373, 120, 8, '#8d897d') + fill(700, 380.5, 120, 14, '#aaa598') + '<ellipse cx="760" cy="385.500" rx="46" ry="7.500" fill="#827f74"/></g>';
      const kernel = back + k.move('s-turn', 0, 28, [CX, CY], k.cut(poly(teeth)), { a: '-360deg' }, EVER) + k.move('s-turn', 0, 20, [CX, CY], k.cut(k.disc(CX, CY, 37)), { a: '360deg' }, EVER) +
        k.lit(0, k.disc(CX, CY, 10), { n: EVER, t: 2.5, c: ICE, o: .7 });

      // Donanım: disk döner, işlemci çalışır
      const wedge = a => [0, 12, 24, 36].map(d => { const r = (a + d) * Math.PI / 180; return `${(27 * Math.cos(r)).toFixed(1)},${(27 * Math.sin(r)).toFixed(1)}`; }).join(' ');
      const disk = '<g transform="translate(817.500 453.500) scale(1 .49)" opacity=".5">' + k.move('s-turn', 0, 2.5, [0, 0], `<polygon points="0,0 ${wedge(0)}" fill="#fff"/><polygon points="0,0 ${wedge(180)}" fill="#fff"/>`, { a: '360deg' }, EVER) + '</g>' +
        k.cut('<ellipse cx="817.500" cy="453.500" rx="9.500" ry="5"/>') + k.cut(poly('829,458.500 832,460 824,470 818,475 809,473 807,469 812,466'));
      const hw = disk + k.lit(0, poly('704,461 718,461 716.500,469.500 702,469.500'), { n: EVER, t: 1.6, c: ICE, o: .8 }) + lit(k.disc(736.5, 490, 2.2), 0, 1.2) + ['M725 464H731L738 459', 'M725 474L731 479V484L737 489', 'M694 470H687L680 477', 'M697 460L692 455'].map((p, i) => k.run(i * .4, p, { n: EVER, t: 2, sw: 1.8, len: 30 })).join('');

      // Kablo raf tahtalarının arkasından geçer. Çalışan katın rafı yanar.
      const CABLE = 'M820 126C850 126 862 122 871 132C877 139 879 145 879 155V445C879 462 872 468 862 468';
      const shelves = [[700, 100, 200, 50], [860, 169, 40, 95], [860, 286, 40, 100], [850, 410, 50, 66]].map(a => rect(...a, 0, 0)).join('');
      const cable = `<g clip-path="${k.clip(shelves)}">` + pulses(k, CABLE, YEL, 3.6, 6, [[1.5, 2.1, 38, 2], [3.2, 3.9, 2, 66], [4.2, 4.6, 66, 93]]) + pulses(k, CABLE, ICE, 3.6, 6, [[7.2, 7.8, 93, 38]]) + '</g>';
      const on = (spans, x, y, w, h) => k.show(spans, fill(x, y, w, h, YEL, 'opacity=".75"'));
      const glow = on([[.6, 1.5], [7.8, END]], 630, 274.5, 260, 8.5) + on([[2.1, 3.2]], 630, 152.5, 260, 8) + on([[3.9, 4.6]], 630, 399, 260, 8.5) + on([[4.6, 7.2]], 628, 507, 265, 11);

      // Çekmeceler: disk okunurken sırayla öne çıkar
      const drawers = ['/bin', '/dev', '/etc', '/home', '/tmp', '/var'].map((t, i) => {
        const x = i % 2 ? 332 : 206, y = [253, 339.5, 426][i >> 1], cx = x + 59, cy = y + 39.5, a = 4.6 + i * .42;
        const s = v => `transform:translate(${cx}px,${cy}px) scale(${v}) translate(${-cx}px,${-cy}px);animation-timing-function:${E}`;
        const o = v => `opacity:${v};animation-timing-function:${E}`;
        const face = k.cut(rect(x, y, 118, 79, 0, 1)) + fill(cx - 37, y + 9, 74, 29, '#f1ead6', `rx="2" stroke="${INK}" stroke-width="2.4"`) + label(cx, y + 30.5, 21, '#24242a', t, 'text-anchor="middle" font-weight="700"');
        return k.loop([[0, o(0)], [a, o(0)], [a + .3, o(.45)], [a + .7, o(.45)], [a + 1.05, o(0)], [CYCLE, o(0)]], fill(x + 2, y + 5, 122, 85, '#000', 'rx="3"')) +
          k.loop([[0, s(1)], [a, s(1)], [a + .3, s(1.075)], [a + .7, s(1.075)], [a + 1.05, s(1)], [CYCLE, s(1)]], face);
      }).join('');

      // Liste: shell, ls, kernel ve disk işini bitirdikçe işaretlenir
      const ticks = [[1140, 320, 1.5], [1136.5, 349.5, 3.2], [1133, 379, 4.3], [1129.5, 408.5, 7.2]].map(([x, y, t]) => k.show([[t, END]], `<path d="M${x - 7} ${y}L${x - 1} ${y + 7}L${x + 11} ${y - 11}" stroke="#2f7488" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`)).join('');
      return tools + kernel + hw + cable + glow + screen + drawers + ticks;
    }),

    // Lokanta: garson siparişi alıp cevabı getirir, aşçı yorumlar; ocaktaki tencereler garson uzaktayken de pişer
    'shell-son': scene('shell-son', 1520, 610, k => {
      const { rect, disc, poly, show, lit, loop, cut } = k, E = 'ease-in-out', PALE = '#e4e1d4', INK = '#24242a', RUST = '#e0a07a', CH = 13.2, X = 172;
      const box = (x, y, w, h, tail) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#2b2e33" stroke="#8d9699" stroke-width="2.5"/><path d="${tail}" style="fill:#2b2e33" stroke="#8d9699" stroke-width="2.5" stroke-linejoin="round"/>`;
      const typed = (t, from, end) => show([[from - .3, end]], label(X, 122, 22, YEL, '$')) + [...t].map((c, i) => show([[from + i * .1, end]], label(X + (i + 2) * CH, 122, 22, PALE, c))).join('');
      const talk = box(152, 88, 214, 86, 'M330 174L362 202L356 174') + typed('ls', .6, 5.2) + show([[4.6, 5.2]], label(X, 156, 22, ICE, 'rapor.txt')) +
        show([[5.5, 7.4]], label(X, 137, 21, RUST, 'bağlantı koptu')) + typed('tmux attach', 7.7, 9.8) + show([[9, 9.8]], label(X, 156, 22, ICE, '3 iş sürüyor'));
      // Sipariş kâğıdı aşçıya gider, cevap masaya döner
      const fly = (a, b, from, to, c) => { const at = (x, y, o, e = E) => `opacity:${o};transform:translate(${x}px,${y}px);animation-timing-function:${e}`, m = (from + to) / 2, x = (a[0] + b[0]) / 2;
        return loop([[0, at(...a, 0)], [from, at(...a, 0, 'step-end')], [from + .01, at(...a, 1, 'ease-out')], [m, at(x, 205, 1, 'ease-in')], [to, at(...b, 1, 'step-end')], [to + .01, at(...b, 0)], [CYCLE, at(...b, 0)]], `<rect x="-13" y="-17" width="26" height="34" rx="2" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M-7 -8H7M-7 0H7M-7 8H2" stroke="${INK}" stroke-width="2"/>`); };
      const paper = fly([322, 342], [714, 352], 1.1, 2.2, YEL) + fly([714, 352], [266, 388], 3.7, 4.6, ICE);
      const cook = show([[2.3, 3.8]], box(880, 176, 214, 46, 'M898 222L884 240L916 222') + label(987, 206, 20, YEL, 'ls = program', 'text-anchor="middle"'));
      // Aşçı kaşığını sallar, lamba ve gözler yaşar
      const tilt = a => `transform-origin:751px 305px;transform:rotate(${a}deg);animation-timing-function:${E}`;
      const spoon = '<rect x="717" y="236" width="42" height="68" fill="#212325"/>' + loop([[0, tilt(-5)], [.625, tilt(5)], [1.25, tilt(-5)]], cut(poly('719,238 749,238 758,304 744,306 731,284 719,268')), 'g', '', { p: 1.25 });
      const shut = (spans, eyes) => show(spans, `<g fill="#8f8a7c">${eyes.map(([x, y]) => disc(x, y, 8.6)).join('')}</g>`);
      const alive = shut([[1.4, 1.55], [5.5, 7.4]], [[405.5, 277], [436, 277.5]]) + shut([[.8, .95], [4.2, 4.35], [8, 8.15]], [[827.3, 258], [858, 258.5]]) + lit(0, disc(432.7, 223.7, 5), { n: EVER, t: 1.25, c: YEL, o: 1 }) +
        lit(0, poly('703,128 817,128 870,362 650,362'), { n: EVER, t: 5, c: '#ffe9a0', o: .09 }) + lit(.2, disc(760, 123, 7), { n: EVER, t: 5, c: '#fffbe0', o: 1 });
      // Ocak: ateş ve buhar hiç durmaz, işler bağlantıdan bağımsız ilerler
      const JOBS = [['log', 1149.5, 303, .2, .5], ['tarama', 1252, 280, .1, .75], ['yedek', 1358, 252, .35, .95]];
      const stove = JOBS.map(([name, x, y, a, b], i) => {
        const fire = [-15, -1, 13].map((d, j) => lit((i + j) * .17 % .5, poly(`${x + d - 5},351 ${x + d},339 ${x + d + 5},351`), { n: EVER, t: .5, c: '#ffe9a0', o: 1 })).join('');
        const up = (o, dy) => `opacity:${o};transform:translateY(${dy}px)`, steam = [-14, 4, 18].map((d, j) => loop([[0, up(0, 6)], [.7, up(.7, -4)], [2, up(0, -24)], [2.5, up(0, -24)]], '', 'path', `d="M${x + d} ${y}q-6 -7 0 -14t0 -14" stroke="#cfd4d0" stroke-width="3" stroke-linecap="round"`, { p: 2.5, d: j * .8 + i * .3 })).join('');
        const size = v => `transform:translateX(${x - 33}px) scaleX(${v}) translateX(${33 - x}px)`, ly = y - 76;
        return fire + steam + label(x, ly, 21, PALE, name, 'text-anchor="middle"') + `<rect x="${x - 33}" y="${ly + 10}" width="66" height="8" rx="2" fill="#3b4045"/>` + loop([[0, size(a)], [9.8, size(b)], [CYCLE, size(a)]], '', 'rect', `x="${x - 33}" y="${ly + 10}" width="66" height="8" rx="2" fill="${YEL}"`) +
          show([[8.9, 9.8]], `<rect x="${x - 36}" y="${ly + 7}" width="72" height="14" rx="4" fill="none" stroke="${ICE}" stroke-width="3"/>`);
      }).join('');
      return spoon + alive + talk + cook + paper + stove;
    }),

    // Ders sonu, Prompt'u Okumak: istasyondaki yapraklı pano prompt'un dört parçasını gösterir, her komut yalnızca ilgili bölmeleri çevirir
    'prompt-son': scene('prompt-son', 1520, 520, k => {
      const { rect, disc } = k, INK = '#efe9d8', TOP = 45, MID = 108, LOW = 171, FLIP = .26, CARD = '#343638';
      const mid = (x, y, t, size, c) => label(x, y + size * .33, size, c, t, 'text-anchor="middle" font-weight="700"');
      const squash = v => `transform:translateY(${MID}px) scaleY(${v}) translateY(${-MID}px)`;

      // seq: [[saniye, yazı], ...]. Üst yarı eskiyi örten yaprakla kapanır, alt yarı yeni yazıyla açılır.
      const panel = (x1, x2, size, seq, changes) => {
        const x = (x1 + x2) / 2, w = x2 - x1, half = (top, t) => `<g clip-path="${k.clip(rect(x1, top ? TOP : MID + 1, w, top ? MID - TOP - 1 : LOW - MID - 1, 0, 0))}"><rect x="${x1}" y="${TOP}" width="${w}" height="${LOW - TOP}" fill="${CARD}"/>${mid(x, MID, t, size, INK)}</g>`;
        const next = i => i + 1 < seq.length ? seq[i + 1][0] : CYCLE;
        return seq.map(([t, s], i) => k.show([[t, next(i)]], half(true, s)) + k.show([[i ? t + FLIP : 0, i + 1 < seq.length ? next(i) + FLIP : CYCLE]], half(false, s))).join('') +
          seq.slice(1).map(([t, s], i) => { const h = t + FLIP / 2, e = t + FLIP;
            return k.show([[t, h]], k.loop([[0, squash(1)], [t, squash(1)], [h, squash(0)], [CYCLE, squash(0)]], half(true, seq[i][1]))) + k.show([[h, e]], k.loop([[0, squash(0)], [h, squash(0)], [e, squash(1)], [CYCLE, squash(1)]], half(false, s))); }).join('') +
          k.show(changes, `<rect x="${x1 - 10}" y="33" width="${w + 21}" height="154" rx="4" fill="none" stroke="${YEL}" stroke-width="4.500"/>`);
      };
      // cd /var/log, sudo -i, exit, cd. Pano gerçeği gibi aradaki yaprakları da çevirir.
      const [A, B, C, D] = [1.9, 4.3, 6.9, 9.1], turn = (t, words) => words.map((s, i) => [t + i * .28, s]);
      const board = panel(357, 540, 40, [[0, 'ogrenci'], ...turn(B, ['ayse', 'root']), ...turn(C, ['svc-web', 'ogrenci'])], [[B, C + 2]]) +
        panel(567, 748, 40, [[0, 'atolye']], []) +
        panel(775, 1051, 50, [[0, '~'], ...turn(A, ['/etc', '/home', '/var/log']), ...turn(B, ['/tmp', '~']), ...turn(C, ['/srv', '/var/log']), ...turn(D, ['~'])], [[A, C + 2], [D, 9.8]]) +
        panel(1080, 1163, 84, [[0, '$'], ...turn(B + .28, ['#']), ...turn(C + .28, ['$'])], [[B, C + 2]]);

      // Değişikliği yapan komut panonun altında yazılır
      const cmds = [['cd /var/log', .5, A], ['sudo -i', 3.2, B], ['exit', 6.2, C], ['cd', 8.7, D]].map(([t, from, at], i, all) => {
        const size = 38, x = 772 - t.length * size * .3, end = i + 1 < all.length ? all[i + 1][1] - .15 : 9.9, step = Math.min(.1, (at - from) / t.length);
        return [...t].map((ch, n) => ch === ' ' ? '' : k.show([[from + n * step, end]], label(x + n * size * .6, 268, size, YEL, ch, 'font-weight="700"'))).join('');
      }).join('');
      const crown = k.show([[B + .28, C + .28]], `<path style="fill:${YEL}" stroke="#24242a" stroke-width="3" stroke-linejoin="round" d="M344 282L336 250L354 263L368 240L382 263L400 250L392 282Z"/>`);
      const lamp = k.lit(0, disc(1332, 138, 30), { n: EVER, t: 5, c: '#fff6c4', o: .45 }) + k.lit(0, disc(1332, 138, 62), { n: EVER, t: 5, o: .13 });
      const windows = [[26, 385], [82, 403], [148, 368], [208, 403], [588, 392], [676, 417], [851, 413], [918, 401], [1040, 392], [1062, 377], [1118, 410], [1393, 371], [1445, 402]].map(([x, y], i) => k.lit(i * .7 % 4, rect(x - 3, y - 4, 7, 9), { n: EVER, t: 5, o: .7 })).join('');
      const stars = [[60, 60], [170, 130], [250, 50], [300, 210], [560, 330], [1010, 300], [1250, 60], [1440, 90], [1490, 230], [120, 250]].map(([x, y], i) => k.lit(i * .5, disc(x, y, 2.2), { n: EVER, t: 2.5, c: '#e9eefb', o: .9 })).join('');
      return stars + windows + board + cmds + lamp + crown + blink(k, [[372.5, 326, 6.5], [393.8, 319, 6]], CAT, [1.4, 3.9, 6.4, 8.8]) + blink(k, [[1184.5, 344, 8], [1215, 349.8, 10]], '#c9c6c2', [2.4, 5.6, 8.1]);
    }),

    // Ders sonu, Sistemi Tanımak: dedektif kedinin panosu. Her kâğıtta bir komutun cevabı belirir, ip onu sunucuya bağlar; dördü tamamlanınca makine tanınır
    'sistem-son': scene('sistem-son', 1520, 560, k => {
      const { rect, disc, lit, show, loop } = k, DARK = '#2f2a26', SOFT = '#7d7362', BLUE = '#2f6f80', END = 9.6, SIZE = 20, CH = 12, HUB = [762, 101];
      const CARDS = [
        [.3, 216, 313, [['whoami', ['ogrenci']], ['id', ['27(sudo)']]]],
        [2.3, 439, 536, [['hostname', ['atolye']], ['uname -r', ['6.1.0-18-amd64']]]],
        [4.3, 890, 986, [['ps aux', ['root      sshd', 'root     nginx', 'www-data nginx']]]],
        [6.3, 1113, 1211, [['lsblk', ['sda        40G', '├─sda1     39G', '└─sda2      1G']]]]];
      const line = (x, y, c, t) => label(x, y, SIZE, c, t, 'xml:space="preserve" font-weight="600"' + (t.length > 1 ? ` textLength="${t.length * 15}"` : ''));
      const cards = CARDS.map(([t, x, pin, asks]) => {
        let at = t, y = 146;
        const body = asks.map(([cmd, out]) => {
          const typed = at + .1, done = typed + cmd.length * .07, row = y; at = done + .3; y += 34 + out.length * 27 + (asks.length > 1 ? 24 : 0);
          return show([[typed - .1, END]], line(x + 10, row, SOFT, '$')) + [...cmd].map((c, i) => c === ' ' ? '' : show([[typed + i * .07, END]], label(x + 10 + (2 + i) * CH, row, SIZE, BLUE, c, 'font-weight="700"'))).join('') +
            out.map((o, i) => show([[done + .15 + i * .14, END]], line(x + 10, row + 31 + i * 27, DARK, o))).join('');
        }).join('');
        const str = t + 1.45, off = v => `stroke-dashoffset:${v}`;
        const string = loop([[0, off(100)], [str, off(100)], [str + .4, off(0)], [END, off(0)], [END + .3, off(100)], [CYCLE, off(100)]], '', 'path', `d="M${pin} 98Q${(pin + HUB[0]) / 2} 66 ${HUB[0]} 98" pathLength="100" stroke="#b4472f" stroke-width="4" stroke-dasharray="100 200"`);
        return show([[t, str + .4]], `<path d="M${x + 95} 95H${x}V345H${x > 300 && x < 1100 ? x + 191 : x + 95}M${x + 95} 95H${x + 191}V${x > 300 && x < 1100 ? 345 : 300}" stroke="${YEL}" stroke-width="5"/>`) + body + string + k.cut(disc(pin, 99, 9.5));
      }).join('');
      // Fotoğraftaki sunucu: ışıklar hep çalışır, son kâğıtla birlikte adı yazılır
      const server = lit(0, disc(752, 240, 4), { n: EVER, t: .8, o: 1 }) + lit(.4, disc(742, 240, 3), { n: EVER, t: 1.25, c: ICE, o: 1 }) + lit(.2, rect(711, 172, 40, 4) + rect(711, 188, 40, 4), { n: EVER, t: 2.5, c: ICE, o: .55 }) + k.cut(disc(HUB[0], 101, 10)) +
        show([[8.2, END]], `<path d="M665 98L852 96L857 339L668 343Z" stroke="${YEL}" stroke-width="6"/>${k.cut(disc(HUB[0], 101, 10))}<g transform="rotate(-4 762 312)"><rect x="692" y="290" width="140" height="44" rx="4" fill="${YEL}" stroke="#24242a" stroke-width="3"/>${label(762, 322, 31, '#24242a', 'atolye', 'text-anchor="middle" font-weight="700"')}</g>`);
      const glass = `<g clip-path="${k.clip('<ellipse cx="445" cy="351" rx="15" ry="18"/>')}">` + loop([[0, 'transform:translateX(0)'], [1.2, 'transform:translateX(70px)'], [5, 'transform:translateX(70px)']], '<polygon points="412,374 424,328 434,328 422,374" fill="#fff" opacity=".8"/>', 'g', '', { p: 5 }) + '</g>';
      const wow = show([[8.2, END]], `<g stroke="${YEL}" stroke-width="5" stroke-linecap="round"><path d="M300 330L282 320M296 356H276M432 318L446 306"/></g>`);
      const room = loop([[0, 'opacity:.14'], [2.5, 'opacity:0'], [5, 'opacity:.14']], rect(0, 0, 1520, 560, 0, 0), 'g', 'fill="#10151a"', { p: 5 });
      return room + cards + server + glass + wow + blink(k, [[366.8, 372.5, 8], [395, 363, 7]], CAT, [1.1, 3.6, 5.8, 7.8]) + show([[2, 2.16], [4.8, 4.96], [7.2, 7.36], [9.1, 9.26]], `<g fill="#3a3a40">${disc(1204.5, 351.5, 6)}${disc(1234, 356, 6)}</g>`);
    }),

    // Ders sonu, Ağ ve Uzak Bağlantı: makine bir havalimanıdır. Tabela adres, kapılar port, görevliler process, körük SSH.
    'ag-son': scene('ag-son', 1520, 560, k => {
      const DARK = '#2f2a26', PALE = '#efe9d8', BLUE = '#2f6f80', END = 9.7, mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const CMD = [[.3, 2.400, 'ip a'], [2.500, 4.700, 'ss -tln'], [4.8, 7.1, 'sudo ss -tlnp'], [7.2, END, 'ssh svc-web@10.10.20.7']], X = 440, CH = 21.6;
      const line = label(X - 2 * CH, 90, 36, '#8fb0b8', '$', 'font-weight="700"') + CMD.map(([a, b, cmd]) => [...cmd].map((c, i) => c === ' ' ? '' : k.show([[a + .1 + i * .05, b]], label(X + i * CH, 90, 36, YEL, c, 'font-weight="700"'))).join('') +
        k.show([[a + .2 + cmd.length * .05, b]], k.lit(0, `<rect x="${X + 4 + cmd.length * CH}" y="61" width="17" height="36"/>`, { n: EVER, t: 1, c: YEL, o: .9 }))).join('');
      const sign = k.show([[.9, END]], mid(202, 283, 25, BLUE, 'eth0') + mid(202, 313, 27, DARK, '10.10.14.23')) + k.show([[.9, 2.4]], `<rect x="91" y="251" width="222" height="75" fill="none" stroke="${YEL}" stroke-width="5"/>`);
      const GATE = [[496, '22', 3.1, 'sshd 688', 5.7], [715, '443', 3.4], [934, '80', 3.7, 'nginx 902', 6]];
      const gates = GATE.map(([x, port, t, name, p], i) => k.show([[t, END]], mid(x, 262, 36, DARK, port)) + (name ? k.show([[t, t + .6]], `<rect x="${x - 89}" y="225" width="178" height="50" fill="none" stroke="${YEL}" stroke-width="5"/>`) +
        k.show([[p, END]], `<rect x="${x - 74}" y="476" width="148" height="38" rx="5" fill="${DARK}"/>` + mid(x, 502, 23, PALE, name)) + k.show([[p, p + 1.2]], `<g stroke="${YEL}" stroke-width="5" stroke-linecap="round"><path d="M${x - 46} 372L${x - 58} 362M${x} 340V326M${x + 46} 372L${x + 58} 362"/></g>`) : k.show([[t, END]], mid(x, 380, 24, '#3a4a52', 'kapalı')))).join('');
      const lamps = k.lit(.4, '<ellipse cx="499" cy="303" rx="17" ry="4"/><ellipse cx="715" cy="303" rx="17" ry="4"/><ellipse cx="932" cy="303" rx="17" ry="4"/>', { n: EVER, t: 2, c: '#fffbe0', o: .95 }) + k.lit(0, '<polygon points="450,336 545,336 575,470 420,470"/><polygon points="886,336 978,336 1010,470 855,470"/>', { n: EVER, t: 5, c: '#fff6c4', o: .16 });
      const tube = pulses(k, 'M940 384H1200', YEL, 7, 9, [[7.900, 8.6, 0, 91], [8.4, 9.1, 0, 91], [8.900, END, 0, 91]]);
      const wins = Array.from({ length: 11 }, (_, i) => i === 4 ? '' : k.show([[8.5 + i * .05, END]], `<rect x="${1218 + i * 12.2}" y="361" width="7" height="13" rx="3.500" fill="${YEL}"/>`)).join('') + k.show([[8.5, END]], k.lit(0, '<path style="fill:inherit" d="M1396 361L1408 361L1408 374H1392Z"/><path style="fill:inherit" d="M1412 361H1430L1442 374H1412Z"/>', { n: EVER, t: 1.6, o: .7 }));
      const far = k.show([[8.6, END]], `<rect x="1228" y="186" width="224" height="70" rx="6" fill="${PALE}" stroke="${YEL}" stroke-width="4"/>` + mid(1340, 216, 26, DARK, 'depo-02') + mid(1340, 245, 22, BLUE, '10.10.20.7'));
      const tower = k.lit(0, '<polygon points="138,154 160,154 168,192 148,192"/><polygon points="166,154 234,154 230,192 172,192"/><polygon points="240,154 263,154 254,192 235,192"/>', { n: EVER, t: 5, c: ICE, o: .3 }) + k.lit(.5, '<circle cx="243" cy="88" r="5"/><circle cx="159" cy="104" r="4"/>', { n: EVER, t: 1.25, c: '#e2645a', o: 1 }) + k.lit(1, '<circle cx="1072" cy="362" r="0"/><circle cx="1484" cy="370" r="5"/>', { n: EVER, t: 1.25, c: '#ff8a7a', o: 1 });
      const stars = [[70, 60], [330, 180], [560, 170], [900, 160], [1040, 200], [1180, 60], [1390, 130], [1470, 50], [300, 40], [760, 190]].map(([x, y], i) => k.lit(i * .4, `<circle cx="${x}" cy="${y}" r="2.200"/>`, { n: EVER, t: 2.5, c: PALE, o: .8 })).join('');
      return stars + tower + line + sign + lamps + gates + tube + wins + far + blink(k, [[639, 422.8, 5], [655.5, 421.5, 5]], CAT, [1, 3.9, 6.7, 9]) + blink(k, [[500.5, 388.8, 5.5], [517, 387.5, 5]], '#c9c6c2', [2.1, 5, 7.8]);
    }),

    // Ders sonu, Yardım Almak: tek iş dört görevliden geçer. Köstebek ls'i bulur, kaz kısa özeti gösterir, baykuş ayrıntıyı açar, ayı komutu parçalar.
    'yardim-son': scene('yardim-son', 1520, 550, k => {
      const { rect } = k, DARK = '#24242a', GREY = '#c4b99f', HOT = '#b4472f', BLUE = '#2f6f80', GREEN = '#3a8443', END = 9.6, [A, B, C, D] = [.3, 2.6, 4.8, 7];
      const on = (from, body, to = END) => k.show([[from, to]], body), text = (x, y, size, c, t, more = '') => label(x, y, size, c, t, `font-weight="700" ${more}`), mid = 'text-anchor="middle"';
      const bar = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="6" rx="3" fill="${GREY}"/>`, hit = (x, y, w, at) => on(at, `<rect x="${x}" y="${y}" width="${w}" height="25" rx="3" fill="${YEL}"/>`);
      const typed = (t, x, y, size, from, c = HOT) => [...t].map((ch, i) => ch === ' ' ? '' : on(from + i * .05, text(x + i * size * .6, y, size, c, ch))).join('');
      const head = (cx, y, t, from) => typed(t, cx - t.length * 6.3, y, 21, from);

      const s1 = head(318, 131, 'apropos directory', A) + hit(212, 166, 214, A + 1.7) + ['find', 'ls', 'pwd'].map((t, i) => on(A + 1 + i * .15, text(222, 159 + i * 26.5, 21, DARK, t) + bar(284, 150 + i * 26.5, [118, 92, 104][i]))).join('');
      const s2 = head(612, 101, 'ls --help', B) + hit(505, 135, 214, B + 1.5) + hit(505, 162, 214, B + 1.5) + ['-a', '-h', '-l'].map((t, i) => on(B + .6 + i * .2, text(515, 128 + i * 27, 21, DARK, t) + bar(556, 119 + i * 27, [128, 146, 108][i]))).join('');
      const s3 = head(908, 101, 'man ls', C) + ['NAME', 'SYNOPSIS', 'DESCRIPTION'].map((t, i) => on(C + .5 + i * .4, text(801, 128 + i * 27, 19, DARK, t) + bar(809 + t.length * 11.4, 120 + i * 27, [150, 106, 70][i]))).join('');
      const PARTS = [['ls', 0, HOT, 'listeler'], ['-l', 3, BLUE, 'ayrıntılı'], ['-h', 6, GREEN, 'okunur boyut']], X = 1201 - 8 * 8.7;
      const s4 = typed('ls -l -h', X, 58, 29, D, DARK) + PARTS.map(([t, col, c, why], i) => { const at = D + .8 + i * .4, y = 85 + i * 23; return on(at, text(X + col * 17.4, 58, 29, c, t) + `<rect x="${X + col * 17.4}" y="63" width="34" height="4" fill="${c}"/>` + text(1096, y, 20, c, t) + label(1134, y, 20, DARK, why, 'font-weight="600"')); }).join('');

      // Konuşan görevlinin tabelası yanar, kedinin sorusu tezgâhta yazar
      const SIGN = [[A, B, 199, 104, 'Dizinle ilgili komut hangisi?'], [B, C, 492, 74, 'ls neler yapabiliyor?'], [C, D, 788, 74, 'Ayrıntısı nerede?'], [D, END, 1081, 29, 'Bu komut ne demek?']];
      const mark = SIGN.map(([a, b, x, y, q]) => k.show([[a, b]], `<rect x="${x}" y="${y}" width="240" height="129" fill="none" stroke="${YEL}" stroke-width="6"/>` + text(446, 442, 27, '#fbeed0', q, mid))).join('');
      const lamp = k.lit(0, k.disc(318, 247, 10), { n: EVER, t: 2.5, c: '#fffbe0', o: .8 });
      return mark + s1 + s2 + s3 + s4 + lamp + blink(k, [[303.5, 275.5, 4.5], [336, 275.5, 4.5]], '#55525a', [1.2, 4, 6.8, 9]) + blink(k, [[600.8, 226, 5], [623, 226, 5]], '#f4efe4', [.6, 3.4, 5.9, 8.3]) + blink(k, [[891, 267.8, 9.5], [924.5, 267.8, 9.5]], '#c9c6c2', [2, 5.4, 7.7]) + blink(k, [[1182, 206.5, 5], [1219.8, 206.5, 5]], '#8a5a38', [1.6, 4.6, 7.3, 8.8]);
    }),

    // Ders sonu, Linux Dağıtımları: dört distro'da da uname yazılır. İstekler aynı kernel'a gider, hepsine aynı cevap döner.
    'dagitimlar-son': scene('dagitimlar-son', 1520, 390, k => {
      const { rect, disc } = k, END = 9.3;
      const lit = (shape, d, t, c = YEL, o = .95) => k.lit(d, shape, { n: EVER, t, c, o });
      const type = (x, y, size, t, from, c = '#f0ecdf') => [...t].map((ch, n) => k.show([[from + n * .13, END]], label(x + n * size * .6, y, size, c, ch))).join('');
      const block = (x, y, size, spans) => k.show(spans, `<rect x="${x}" y="${y - size * .78}" width="${size * .52}" height="${size * .92}" fill="${YEL}"/>`);
      const term = (x, y, size, gap, from, prompt) => {
        const s = prompt ? x + size * 1.2 : x;
        return (prompt ? label(x, y, size, YEL, '$') : '') + block(s, y, size, [[0, .4], [.7, from], [END, 9.7]]) + type(s, y, size, 'uname', from) + k.show([[4.3, END]], label(x, y + gap, size, ICE, 'Linux'));
      };
      const screens = term(181, 161, 22, 24, 1, false) + term(426, 143, 27, 34, 1.1, true) + term(986, 130, 18.5, 20, 1.2, false) + '<g transform="matrix(1 .044 -.08 1 1270 116)">' + term(12, 38, 27, 33, 1.3, true) + '</g>';

      const CABLES = ['M216 297C216 318 205 326 195 335C180 350 184 368 215 368H705C733 368 737 345 737 325C737 305 738 298 742 288', 'M482 292C482 310 474 322 470 329C464 340 475 346 492 346H675C698 346 701 330 701 315C701 300 705 288 711 279',
        'M1048 300C1048 312 1054 322 1056 330C1058 342 1040 346 1020 346H845C821 346 819 330 819 312C818 298 812 288 807 279', 'M1301 307C1290 322 1302 331 1312 342C1326 356 1312 368 1285 368H815C786 368 782 345 782 325C782 305 778 295 775 287'];
      // İlk tur komutun isteği ve cevabı; sonra makineler çalıştıkça trafik sırayla sürer
      const cables = CABLES.map((p, i) => { const len = i % 3 ? 11 : 6, far = 100 - len, s = 5.6 + i * .5; return pulses(k, p, YEL, 4.4, len, [[2, 3, 0, far], [s, s + .9, 0, far]]) + pulses(k, p, ICE, 4.4, len, [[3.4, 4.3, far, 0], [s + 1.1, s + 2, far, 0]]); }).join('');
      const X = 759.4, Y = 166.4;
      const kernel = core(k, 0, X, Y, 84, 61, 14) + k.loop([[0, 'opacity:0'], [2.9, 'opacity:0'], [3.2, 'opacity:.9'], [3.9, 'opacity:0'], [CYCLE, 'opacity:0']], `<circle cx="${X}" cy="${Y}" r="64" fill="none" stroke="${ICE}" stroke-width="5"/>`);

      const parts = k.move('s-nudge', 0, 5, [549.5, 234], k.cut(disc(549.5, 234, 9.5)) + '<path d="M549.500 233V227" stroke="#1b1c1f" stroke-width="2.200"/>', { a: '110deg' }, EVER) +
        lit(disc(429, 261.3, 3.2), 0, 2) + lit(rect(518.5, 258, 15, 6.5), .5, 2.5, ICE) + lit(rect(543, 258, 14, 6.5), 1.2, 2.5) + [0, 1, 2, 3, 4].map(i => lit(rect(403, 220.8 + i * 6.1, 67, 2), i * .25, 2.5, '#8dbcc4', .8)).join('') +
        ['M981 188C973 196 974 210 974 228', 'M992 188C981 198 984 212 985 228', 'M1005 188C995 198 996 212 996 228', 'M1020 188C1010 198 1012 212 1012 228'].map((p, i) => k.run(i * .5, p, { n: EVER, t: 2, len: 26, sw: 2 })).join('') +
        lit(disc(1042.5, 165.8, 3), .4, 2) + [979.5, 989, 998].map((x, i) => lit(rect(x + .5, 164.5, 5.5, 2.6), i * .5, 2.5, ICE)).join('') +
        [9, 16, 23].map((q, i) => lit(`<path d="M${1255.5 + q * .7} ${74 - q * .7}A${q} ${q} 0 0 1 ${1255.5 + q * .7} ${74 + q * .7}M${1255.5 - q * .7} ${74 - q * .7}A${q} ${q} 0 0 0 ${1255.5 - q * .7} ${74 + q * .7}" stroke="${ICE}" stroke-width="2.4" stroke-linecap="round"/>`, i * .35, 2.5, 'none', .85)).join('') + lit(disc(1338, 114.7, 1.8), 0, 2.5, ICE);
      return cables + kernel + parts + screens;
    }),

    // Prompt kedinin sürdüğü otobüsün tepesindeki tabeladır: şoför kullanıcı, otobüsün adı makine, yol tabelası dizin. sudo -i ile direksiyona aslanın yetkisi geçer.
    '02-the-shell': scene('02-the-shell', 1520, 330, k => {
      const { rect, disc } = k, INK = '#efe9d8', DARK = '#24242a', SIZE = 30, CH = 18, X = 296, Y = 62;
      const CD = 3.8, ROOT = 6, EXIT = 9.2, SUDO = [[ROOT, EXIT]], USER = [[0, ROOT], [EXIT, CYCLE]], E = 'animation-timing-function:ease-in-out';
      const mid = (x, y, t, size, c = DARK) => label(x, y + size * .33, size, c, t, 'text-anchor="middle" font-weight="700"');
      const at = (col, t, c = INK) => label(X + col * CH, Y, SIZE, c, t, t.length > 1 ? `textLength="${t.length * 15}"` : '');

      // Tabeladaki prompt ve yazılan komut
      const ROWS = [['ogrenci@atolye:~$', 'cd /etc', 0, 2.8, CD], ['ogrenci@atolye:/etc$', 'sudo -i', CD, 5, ROOT], ['root@atolye:~#', 'exit', ROOT, 8.5, EXIT], ['ogrenci@atolye:~$', '', EXIT, CYCLE, CYCLE]];
      const board = ROWS.map(([p, cmd, from, type, end]) => k.show([[from, end]], at(0, p)) + [...cmd].map((c, i) => c === ' ' ? '' : k.show([[type + i * .1, end]], at(p.length + 1 + i, c, YEL))).join('')).join('');

      // Anlatılan parça tabelada ve kendi yerinde birlikte yanar
      const RING = [rect(908, 96, 74, 118, 0, 6), rect(478, 192, 172, 42, 0, 6), rect(1098, 17, 168, 82, 0, 6), rect(682, 96, 98, 82, 0, 6)];
      const marks = [[.2, .8, 0, 'ogrenci', 0, 'kullanıcı', 'kim olduğun'], [.8, 1.4, 8, 'atolye', 1, 'hostname', 'hangi makine'], [1.4, 2, 15, '~', 2, 'dizin', 'nerede olduğun'], [2, 2.7, 16, '$', 0, 'yetki', 'normal kullanıcı'],
        [CD + .3, 4.9, 15, '/etc', 2, 'dizin', 'değişti'], [6.1, 6.8, 0, 'root', 3, 'kullanıcı', 'değişti'], [6.8, 7.5, 12, '~', 2, 'dizin', '/root'], [7.5, 8.4, 13, '#', 3, 'yetki', 'root']]
        .map(([a, b, col, t, r, head, note]) => k.show([[a, b]], at(col, t, YEL) + `<rect x="${X + col * CH}" y="${Y + 5}" width="${t.length * CH - 1}" height="4" fill="${YEL}"/><g fill="none" stroke="${YEL}" stroke-width="5">${RING[r]}</g>` + mid(1398, 46, head, 27) + mid(1398, 80, note, 19, '#6f5a4e'))).join('');
      const plate = (x, y, w, t, spans) => k.show(spans, `<rect x="${x - w / 2}" y="${y - 14}" width="${w}" height="28" rx="4" fill="#fbf2dc" stroke="${DARK}" stroke-width="2.500"/>` + mid(x, y, t, 20));
      const names = plate(946, 304, 108, 'ogrenci', USER) + plate(731, 209, 70, 'root', SUDO) + mid(564, 212, 'atolye', 32, '#f1ead6');

      // Dizin değişince eski yol tabelası geride kalır, yenisi gelir; tekerlekler o sırada döner
      const dx = v => `transform:translateX(${v}px);${E}`, go = t => [[t - .5, dx(0)], [t - .1, dx(-330)], [t - .09, dx(440)], [t + .35, dx(0)]];
      const road = `<g clip-path="${k.clip(rect(1040, 0, 480, 330, 0, 0))}">` + k.cut(rect(1082, 0, 202, 280, 0, 0), '-zemin') + k.loop([[0, dx(0)], ...go(CD), ...go(ROOT + .1), [CYCLE, dx(0)]], k.cut(k.poly('1178,2 1187,3 1189,10 1263,10 1263,11 1265,10 1265,11 1267,11 1267,13 1269,15 1271,15 1270,17 1272,18 1272,20 1271,20 1271,100 1270,100 1270,102 1267,105 1261,106 1261,107 1189,107 1188,108 1188,247 1189,247 1188,267 1189,266 1223,267 1223,269 1218,268 1218,269 1210,270 1187,271 1187,272 1186,271 1178,271 1178,270 1176,270 1176,271 1168,270 1168,267 1174,266 1174,268 1175,268 1175,256 1174,256 1175,255 1175,253 1174,253 1174,250 1175,250 1174,249 1175,248 1175,108 1174,107 1106,107 1106,106 1097,106 1092,100 1092,62 1091,62 1092,61 1092,20 1091,20 1091,18 1093,17 1093,15 1097,11 1101,11 1101,10 1174,10 1175,9 1175,4 1178,3')) +
        k.show([[0, CD - .1], [ROOT, CYCLE]], mid(1182, 58, '~', 52)) + k.show([[CD - .1, ROOT]], mid(1182, 57, '/etc', 42))) + '</g>';
      const wheels = [402, 840].map(x => { const r = v => `transform-origin:${x}px 275px;transform:rotate(${v}deg);${E}`; return k.loop([[0, r(0)], [CD - .5, r(0)], [CD + .4, r(720)], [ROOT - .4, r(720)], [ROOT + .5, r(1440)], [CYCLE, r(1440)]], k.cut(disc(x, 275, 29))); }).join('');
      const crown = k.show(SUDO, `<path style="fill:${YEL}" stroke="${DARK}" stroke-width="2.200" stroke-linejoin="round" d="M716 102L712 84L723 92L732 78L741 92L752 84L748 102Z"/>`);
      const idle = k.lit(0, rect(879, 196, 15, 8, 0, 2), { n: EVER, t: 1.25, o: .9 }) + k.lit(0, '<ellipse cx="1027" cy="233" rx="5" ry="10"/>', { n: EVER, t: 5, c: '#fff6c4', o: .9 });
      return road + wheels + board + names + crown + marks + idle + blink(k, [[948.3, 148.8, 4], [960.5, 147.5, 3.6]], CAT, [1.1, 4.4, 7.8]) + blink(k, [[739, 128.8, 3], [754, 128.8, 3]], '#c9853c', [2.6, 5.2, 8.8]);
    }),

    // cd /etc: kedi scooter'la evden (~) ayar değirmenine (/etc) gider; varınca prompt'taki dizin de değişir
    cd: scene('cd', 1520, 330, k => {
      const { rect } = k, DARK = '#24242a', HOT = '#b4472f', X = 585, ROWS = [62, 104], ENTER = 2.6, THERE = 4.6, END = 9.3, E = 'animation-timing-function:ease-in-out';
      const { line } = crt(k, X, ROWS, END, 24, DARK, HOT), dir = d => ['ogrenci@atolye:', [d], '$'];
      const screen = line(0, dir('~'), 'cd /etc', 0, 1.4, ENTER) + line(1, dir('/etc'), '', THERE, END, END);
      const plate = (x, y, w, h, t, size, spans) => label(x + w / 2, y + h / 2 + size * .33, size, DARK, t, 'text-anchor="middle" font-weight="700"') + k.show(spans, `<g fill="none" stroke="${HOT}" stroke-width="4.500">${rect(x, y, w, h, 0, 6)}</g>`);
      const plates = plate(184, 85, 107, 39, '~', 40, [[0, ENTER], [END, CYCLE]]) + plate(1305, 53, 107, 39, '/etc', 29, [[THERE, END]]);

      // Yolculuk: kalkarken öne eğilir, yolda sekerek gider, varınca durur
      const to = (x, y = 0, a = 0, o = 1) => `transform-origin:450px 295px;transform:translate(${x}px,${y}px) rotate(${a}deg);opacity:${o};${E}`, GO = 585;
      const ride = [[0, to(0)], [ENTER, to(0)], [ENTER + .15, to(4, 0, -3)]]; for (let i = 1; i < 8; i++) ride.push([ENTER + .15 + i * .2, to(GO * i / 9, i % 2 ? -4 : 0)]);
      ride.push([THERE - .2, to(GO - 12, 0, 2)], [THERE, to(GO)], [END, to(GO)], [END + .2, to(GO, 0, 0, 0)], [END + .21, to(-40, 0, 0, 0)], [END + .6, to(0)], [CYCLE, to(0)]);
      const puff = [0, .28, .56, .84, 1.12, 1.4].map((d, i) => { const x = 372 + GO * (d + .25) / 2, t = ENTER + .15 + d; return k.show([[t, t + .8]], k.loop([[0, 'transform:translate(0,0);opacity:.75'], [t, 'transform:translate(0,0);opacity:.75'], [t + .8, 'transform:translate(-26px,-22px);opacity:0'], [CYCLE, 'transform:translate(-26px,-22px);opacity:0']], `<g fill="#fff">${k.disc(x, 276, 7 + i % 2 * 3)}</g>`)); }).join('');
      const cat = k.cut(rect(360, 116, 186, 188, 0, 0), '-zemin') + puff + k.loop(ride, k.cut(k.poly('443,125 450,125 454,129 454,131 456,131 456,134 459,135 458,137 460,137 460,139 469,138 469,139 475,140 476,144 473,147 470,147 470,149 465,150 465,152 466,152 465,156 468,158 467,160 473,161 473,162 470,162 468,164 472,164 473,166 470,166 471,169 466,167 466,169 463,170 461,173 454,175 454,179 456,179 458,181 458,183 460,183 462,185 462,187 464,186 464,188 466,187 469,190 476,191 479,188 487,188 490,191 489,192 490,195 491,195 491,199 489,200 490,203 488,203 487,206 482,206 482,208 484,208 484,210 486,210 486,214 488,215 488,218 490,219 490,222 492,223 492,226 494,227 494,230 497,232 497,234 500,234 500,237 502,237 501,245 507,244 507,243 508,244 511,243 511,244 514,244 514,245 516,244 516,246 520,249 520,251 523,253 523,255 526,256 524,260 521,260 522,263 524,263 523,265 527,266 527,267 525,267 525,269 526,269 526,280 525,281 526,282 524,283 524,286 522,286 522,288 520,290 518,290 517,293 514,293 514,294 511,294 511,295 497,294 497,295 499,295 498,297 483,297 483,298 412,298 412,297 411,298 403,298 403,297 399,298 398,297 397,298 397,297 378,297 378,296 388,296 388,295 390,296 390,294 375,294 375,293 378,293 378,292 373,292 373,291 380,291 380,292 383,292 383,291 381,291 378,287 376,287 376,285 374,283 374,279 372,277 373,272 370,269 368,270 368,265 369,265 368,264 368,259 371,260 370,258 368,258 368,254 369,254 368,251 369,250 372,251 371,250 372,247 370,247 370,249 368,249 368,245 372,242 375,242 375,241 378,241 378,240 380,241 386,235 386,233 384,232 384,223 386,221 393,220 393,219 396,220 396,219 394,217 390,216 390,213 388,213 387,210 386,210 386,206 384,204 384,199 383,199 384,194 383,194 382,189 381,189 382,187 380,187 379,184 376,185 375,183 373,184 372,182 370,182 369,178 370,178 370,175 373,174 373,173 382,173 382,174 384,174 391,181 392,186 394,187 393,190 395,192 395,195 394,195 395,200 396,201 404,201 404,202 408,201 408,198 409,198 408,196 410,196 412,190 414,189 414,186 416,186 418,181 421,180 420,178 422,178 421,176 423,176 422,174 424,174 423,172 425,172 424,171 425,167 422,166 423,164 422,163 421,164 413,163 411,161 412,157 414,157 419,151 422,150 422,148 424,148 423,147 423,138 424,138 423,135 425,134 425,132 428,129 432,128 432,127 441,127')) + blink(k, [[453.5, 157, 5]], CAT, [.7, 2.2, 5.6, 8.2]));

      // Değirmenin çarkı sürekli döner: üst yarısı ters çevrilip alta da konur, göbek ve önündeki taş ayak yerinde kalır
      const FLAT = .788, half = `<g transform="translate(1392 191) scale(${1 / FLAT} 1) translate(-1392 -191)">${k.cut('<path d="M1340 191A52 66 0 0 1 1444 191.500Z"/>')}</g>`, spin = a => `transform-origin:1392px 191px;transform:scaleX(${FLAT}) rotate(${a}deg)`;
      const wheel = k.loop([[0, spin(0)], [CYCLE, spin(-360)]], half + `<g transform="rotate(180 1392 191)">${half}</g>`) + k.cut(k.poly('1387,202 1383,194 1384,183 1390,178 1397,178 1403,183 1410,183 1415,189 1415,202 1424,201 1434,254 1378,256')) + k.cut(k.poly('1328,240 1340,238 1348,238 1354,248 1374,252 1382,262 1328,264'));
      const lamp = k.show([[THERE, END]], `<g fill="${YEL}" opacity=".85">${rect(1225, 75, 17, 25)}</g>`) + k.show([[0, ENTER], [END, CYCLE]], `<g fill="${YEL}" opacity=".75">${rect(178, 171, 26, 32)}${rect(279, 171, 23, 30)}</g>`);
      const water = [0, .6, 1.2, 1.8].map(d => k.run(d, 'M1318 262C1290 262 1262 268 1210 264', { n: EVER, t: 2.4, c: '#eefaff', sw: 3, len: 12 })).join('');
      return wheel + cat + lamp + plates + screen + water + k.lit(0, '<ellipse cx="1342" cy="246" rx="12" ry="7"/>', { n: EVER, t: 1.25, c: '#fff', o: .7 });
    }),

    // Göreli yol: kedi ağaç evin platformunda (/var). cd www sepeti bir kulübeye indirir, cd .. geri çıkarır. Görevin cevabı (log) gösterilmez.
    relative: scene('relative', 1520, 330, k => {
      const { rect } = k, DARK = '#24242a', DOWN = 2.4, IN = 3.5, UP = 6.4, OUT = 7.5, END = 9.6, E = 'animation-timing-function:ease-in-out';
      const { line } = crt(k, 52, [102, 158, 214], END, 27), dir = d => ['ogrenci@atolye:', [d], '$'];
      const screen = line(0, dir('/var'), 'cd www', 0, 1.2, DOWN) + line(1, dir('/var/www'), 'cd ..', IN, 5.2, UP) + line(2, dir('/var'), '', OUT, END, END);
      const ring = (shape, spans) => k.show(spans, `<g fill="none" stroke="${YEL}" stroke-width="5">${shape}</g>`), mid = (x, y, t, size, a = 0) => `<g transform="rotate(${a} ${x} ${y})">${label(x, y + size * .33, size, DARK, t, 'text-anchor="middle" font-weight="700"')}</g>`;
      const signs = ring(rect(1031, 12, 187, 51, 0, 6), [[0, DOWN], [OUT, CYCLE]]) + mid(1124, 37, '/var', 36) + mid(968, 218.5, 'log', 19, 2) + mid(1336, 204.5, 'www', 19, -3) + ring(rect(1310, 194, 52, 21, -3, 3), [[IN, UP]]);

      // Sepet ip boyunca iner ve çıkar; ipin platformun önündeki kısmı görselde durur
      const y = v => `transform:translateY(${v}px);${E}`, bob = (a, b, v) => { const f = []; for (let t = a, i = 0; t < b - .4; t += .7, i++) f.push([t, y(v + (i % 2 ? 3 : 0))]); return f; };
      const rope = `<path d="M1245 -60V214" stroke="${DARK}" stroke-width="7"/><path d="M1245 -60V214" stroke="#a98a5e" stroke-width="4"/><path d="M1245 -60V214" stroke="#7d6240" stroke-width="4" stroke-dasharray="2 5"/>`;
      const move = body => k.loop([...bob(0, DOWN, -128), [DOWN, y(-128)], ...bob(IN, UP, 0), [UP, y(0)], ...bob(OUT, CYCLE, -128), [CYCLE, y(-128)]], body);
      const basket = k.cut(rect(1204, 98, 82, 206, 0, 0), '-zemin') + `<g clip-path="${k.clip(rect(1200, 98, 100, 232, 0, 0))}">${move(rope)}</g>` + move(k.cut(k.poly('1241,206 1255,207 1255,208 1261,210 1262,212 1264,212 1270,218 1270,220 1274,224 1274,227 1276,228 1276,232 1278,234 1278,239 1279,239 1279,244 1280,244 1280,253 1281,253 1282,259 1283,259 1283,262 1282,262 1281,267 1280,267 1279,279 1278,279 1278,282 1277,282 1277,285 1276,285 1274,291 1271,294 1269,294 1267,296 1264,296 1264,297 1252,298 1235,298 1235,297 1230,297 1230,296 1222,294 1219,291 1219,289 1218,289 1218,287 1215,283 1213,270 1212,270 1212,264 1210,263 1210,257 1212,255 1213,239 1214,239 1214,235 1215,235 1216,229 1218,227 1218,224 1220,223 1222,218 1229,211 1231,211 1232,209 1234,209 1236,207 1241,207')) + blink(k, [[1237, 240.5, 2.4], [1246, 240.5, 2.4]], CAT, [1.4, 4.4, 5.9, 8.7]));
      const windows = k.lit(0, '<path style="fill:inherit" d="M874 280V252A21 21 0 0 1 916 252V280Z"/>', { n: EVER, t: 5, c: '#fff6c4', o: .3 }) + k.lit(1.2, '<path style="fill:inherit" d="M1389 266V238A21 21 0 0 1 1432 238V266Z"/>', { n: EVER, t: 5, c: '#fff6c4', o: .3 }) + k.show([[IN, UP]], `<g fill="${YEL}">${rect(1330, 233, 14, 22, 0, 6)}</g>`);
      const stars = [[90, 40], [250, 285], [380, 30], [560, 60], [610, 250], [660, 24], [700, 300], [470, 300]].map(([x, y1], i) => k.lit(i * .6, k.disc(x, y1, 2.2), { n: EVER, t: 2.5, c: '#fff6e0', o: .9 })).join('');
      return stars + basket + signs + windows + screen;
    }),

    // sudo -i gemide: dümen aslana geçer, yelkendeki prompt'un kullanıcısı ve işareti değişir, sandıklar açılır
    root: scene('root', 1520, 330, k => {
      const { rect, disc } = k, DARK = '#24242a', E = 'animation-timing-function:ease-in-out', ENTER = 2.4, ROOT = 4, PWD = 6.4, END = 9.4, X = 134, SIZE = 24, CH = 14.4;
      const text = (x, y, t) => label(x, y, SIZE, DARK, t, 'font-weight="700"'), type = (y, t, from, end) => [...t].map((c, i) => c === ' ' ? '' : k.show([[from + i * .13, end]], text(X + i * CH, y, c))).join('');
      const mark = (col, n) => `<rect x="${X + col * CH - 3}" y="80" width="${n * CH + 6}" height="30" rx="3" fill="${YEL}"/>`;
      const sail = k.show([[0, ROOT], [END, CYCLE]], text(X, 102, 'ogrenci@atolye:~$')) + type(142, 'sudo -i', 1.1, ROOT) + k.show([[ROOT, END]], mark(0, 4) + mark(12, 1) + mark(13, 1) + text(X, 102, 'root@atolye:~#')) + type(142, 'pwd', 5.5, END) + k.show([[PWD, END]], text(X, 182, '/root'));

      // Dümenin kolları tam tur basamaklarıyla döner; jant ve pençeler yerinde kalır
      const O = 'transform-origin:616px 182px;transform:rotate', spokes = Array.from({ length: 8 }, (_, i) => `<rect x="611.500" y="126" width="9" height="42" rx="3" fill="#8a5a36" stroke="${DARK}" stroke-width="2" transform="rotate(${i * 45} 616 182)"/>`).join('');
      const wheel = `<g clip-path="${k.clip(disc(616, 182, 55))}">` + k.cut(disc(616, 182, 57), '-zemin') + k.loop([[0, `${O}(0deg);${E}`], [ENTER, `${O}(0deg);${E}`], [ROOT, `${O}(225deg);${E}`], [END, `${O}(225deg);${E}`], [CYCLE, `${O}(0deg)`]], spokes) + '</g>' + k.cut(disc(616, 182, 18));
      const crown = k.lit(0, disc(745, 66, 26), { n: EVER, t: 2.5, o: .28 }) + k.show([[ROOT, END]], k.lit(0, disc(745, 60, 50), { n: EVER, t: 2.5, o: .3 }) + `<g stroke="${YEL}" stroke-width="4" stroke-linecap="round"><path d="M706 40L692 30M722 24L714 10M768 24L776 10M786 40L800 30"/></g>`);
      const chests = [[917.5, 'ayar'], [1035.5, 'hesap'], [1153.5, 'servis']].map(([x, t], i) => { const at = ROOT + .4 + i * .4; return label(x, 270.500, 15, DARK, t, 'text-anchor="middle" font-weight="700"') +
        k.show([[at, END]], k.lit(i * .3, `<polygon points="${x - 42},204 ${x + 42},204 ${x + 74},112 ${x - 74},112"/>`, { n: EVER, t: 2.5, o: .5 }) + `<rect x="${x - 57}" y="206" width="103" height="86" rx="7" fill="none" stroke="${YEL}" stroke-width="5"/>`); }).join('');
      const sea = [[470, 152], [860, 168], [1000, 140], [1240, 156], [1360, 142]].map(([x, y], i) => k.loop([[0, 'transform:translateX(0);opacity:0'], [1.2, 'transform:translateX(14px);opacity:.9'], [2.5, 'transform:translateX(30px);opacity:0']], '', 'path', `d="M${x} ${y}q9 -5 18 0t18 0" stroke="#e6fbf6" stroke-width="2.600" stroke-linecap="round"`, { p: 2.5, d: i * .5 })).join('');
      return sea + sail + wheel + crown + chests + blink(k, [[521, 212, 3.8], [532, 211, 3.2]], CAT, [.8, 3.2, 6.9, 8.6]) + blink(k, [[720.8, 106, 3.5], [738.8, 106, 4.5]], '#cf8f42', [1.9, 5, 7.8]);
    }),

    // Üst üste shell'ler matruşkadır: dıştaki root shell kapanınca içinden kendi shell'in çıkar. Yazılacak komut soru işaretiyle gizlidir.
    exit: scene('exit', 1520, 330, k => {
      const { rect } = k, DARK = '#24242a', ENTER = 3.4, OUT = 4.3, END = 9.2, BACK = 9.9, E = 'animation-timing-function:ease-in-out';
      const { at, line } = crt(k, 196, [92, 134, 176, 218], END, 23.5), me = [['ogrenci'], '@atolye:~', ['$']];
      const screen = line(0, me, '', 0, 0, 0) + k.show([[0, END]], at(0, 18, 'sudo -i')) + line(1, [['root'], '@atolye:~', ['#']], '????', 0, 2.3, ENTER) + k.show([[ENTER, END]], at(2, 0, 'logout')) + line(3, me, '', ENTER + .4, END, END);
      // Aslan yarısı önce kapaktır, exit ile kalkıp yanına konur
      const p = (x, y, a = 0) => `transform-origin:980px 200px;transform:translate(${x}px,${y}px) rotate(${a}deg);${E}`, ON = p(-237, -57);
      const lion = k.cut(rect(862, 52, 240, 278, 0, 0), '-zemin') + k.loop([[0, ON], [ENTER, ON], [ENTER + .15, p(-237, -51)], [ENTER + .45, p(-200, -72, 5)], [OUT, p(0, 0)], [END, p(0, 0)], [BACK, ON], [CYCLE, ON]], k.cut(k.poly('979,61 982,61 985,64 985,68 983,69 983,72 984,72 984,74 986,75 987,79 989,80 989,82 991,84 998,77 997,72 999,70 1002,70 1004,72 1004,76 1002,77 1004,86 1009,81 1011,81 1011,79 1013,78 1012,73 1014,71 1018,71 1020,73 1020,76 1019,76 1019,78 1016,79 1013,94 1012,94 1012,99 1022,100 1022,101 1026,102 1028,105 1030,105 1036,111 1040,112 1043,115 1048,116 1048,117 1042,118 1042,119 1045,120 1051,126 1051,128 1053,129 1054,134 1056,136 1056,140 1058,142 1058,145 1059,145 1060,149 1062,150 1063,153 1066,154 1066,155 1059,155 1058,154 1058,156 1062,160 1064,168 1065,168 1067,195 1068,195 1068,198 1069,198 1070,202 1074,205 1074,206 1070,206 1070,205 1065,203 1066,209 1067,209 1067,222 1066,222 1066,225 1069,229 1070,236 1075,240 1075,242 1078,245 1078,248 1079,248 1078,256 1079,256 1079,258 1082,262 1081,267 1083,267 1084,270 1085,270 1085,274 1086,274 1086,277 1087,277 1086,279 1087,279 1088,291 1089,291 1089,298 1084,303 1076,306 1076,307 1085,307 1085,308 1081,308 1081,309 1076,310 1076,311 1079,311 1079,310 1081,311 1079,313 1079,315 1078,314 1076,315 1076,313 1075,313 1075,316 1064,317 1064,318 1053,318 1053,319 1051,318 1051,319 1042,319 1042,320 1039,319 1039,320 1028,320 1028,321 1017,321 1017,322 1016,321 1015,322 993,322 988,322 988,321 983,322 983,321 975,321 975,320 971,321 971,320 943,319 943,318 934,318 934,317 926,317 926,316 919,316 919,315 915,315 915,314 909,314 909,313 905,313 905,312 901,312 901,311 889,308 889,307 887,307 883,304 882,305 880,305 880,304 879,305 873,305 874,304 873,299 875,299 875,298 872,297 872,293 870,292 872,290 874,291 876,271 877,271 878,267 880,267 879,263 880,263 881,259 883,258 883,247 885,245 885,242 892,236 893,229 896,226 895,225 895,219 894,219 894,212 895,212 896,205 894,205 892,207 889,207 888,205 891,203 891,201 894,197 894,194 895,194 895,190 896,190 895,176 896,176 896,171 897,171 898,164 899,164 903,154 899,155 899,156 895,155 895,154 897,154 902,149 902,147 904,145 906,135 907,135 907,132 908,132 910,126 912,125 912,123 917,118 924,115 924,114 917,114 917,113 930,108 933,104 935,104 939,101 949,99 946,82 945,82 945,79 941,77 941,73 943,71 947,71 948,74 949,74 948,79 955,86 957,86 958,80 959,80 959,77 957,76 957,72 958,71 963,71 963,73 964,73 963,77 970,84 971,81 973,80 973,78 975,77 977,71 978,71 978,69 976,68 976,64')) + blink(k, [[957.5, 164.8, 7.5], [1004.5, 164.8, 7.5]], '#cf8f42', [1.2, 2.8, 5.6, 8.1]));
      const tag = (t, c, spans) => k.show(spans, `<rect x="1308" y="60" width="190" height="86" rx="8" fill="#f6ecd2" stroke="${DARK}" stroke-width="3"/>` + label(1403, 89, 17, '#6f6a5e', 'açık shell', 'text-anchor="middle" font-weight="600"') + label(1403, 125, 27, c, t, 'text-anchor="middle" font-weight="700"'));
      const shine = k.show([[OUT, END]], `<g stroke="${YEL}" stroke-width="4" stroke-linecap="round"><path d="M668 40L652 32M662 74H644M820 40L836 32M826 74H844"/></g>`);
      return k.show([[0, ENTER], [BACK, CYCLE]], `<g transform="translate(-167 0)">${k.cut(rect(862, 0, 95, 55, 0, 0))}</g>`) + lion + screen + shine + tag('root #', '#a8412f', [[0, ENTER + .4], [BACK, CYCLE]]) + tag('ogrenci $', DARK, [[ENTER + .4, BACK]]) + blink(k, [[1204, 161, 3]], '#55525a', [2, 4.9, 7.4]);
    }),

    // Sade prompt sisli bir göldür: nerede olduğunu gösteren hiçbir şey yoktur. Her komut bir tabelanın fenerini yakar. Sorudaki # gösterilmez.
    bare: scene('bare', 1520, 330, k => {
      const { disc } = k, INK = '#f6ecd2', END = 9.5, mid = (x, y, t, size, c, more = 'font-weight="700"') => label(x, y + size * .33, size, c, t, 'text-anchor="middle" ' + more);
      const ASK = [['whoami', 'www-data', 'kullanıcı', .7, 1.9, 650], ['hostname', 'web01', 'makine', 3.2, 4.7, 974], ['pwd', '/var/www', 'dizin', 6, 6.8, 1298]];
      const boards = ASK.map(([cmd, out, name, type, enter, x], i) => {
        const left = x - 108, from = i ? ASK[i - 1][4] + .5 : 0;
        return k.show([[enter, END]], `<g fill="${YEL}"><ellipse cx="${x - 5}" cy="60" rx="9" ry="13" opacity=".95"/><circle cx="${x - 5}" cy="60" r="34" opacity=".25"/><path style="fill:inherit" d="M${x - 30} 84H${x + 20}L${x + 118} 222H${x - 124}Z" opacity=".22"/></g>`) +
          k.show([[from, END]], label(left, 119, 23, YEL, '$')) + [...cmd].map((ch, n) => k.show([[type + n * .13, END]], label(left + (n + 2) * 13.8, 119, 23, INK, ch, 'font-weight="600"'))).join('') +
          k.show([[enter, END]], mid(x, 159, out, 37, YEL) + mid(x, 205, name, 19, INK));
      }).join('');
      const fog = [[-200, 250, 210, 26, 0], [420, 285, 260, 22, 3], [900, 245, 230, 20, 6], [1300, 292, 260, 24, 8]].map(([x, y, rx, ry, d]) => k.loop([[0, 'transform:translateX(-60px);opacity:0'], [3, 'transform:translateX(10px);opacity:.16'], [7, 'transform:translateX(110px);opacity:.16'], [CYCLE, 'transform:translateX(180px);opacity:0']], `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#dfeef0"/>`, 'g', '', { d })).join('');
      const lost = mid(250, 54, '$', 58, YEL) + mid(250, 104, 'kim, hangi makine, nerede?', 19, '#a9c3c7');
      const ripples = [[300, 316, 120], [650, 303, 40], [975, 303, 40], [1299, 303, 40]].map(([x, y, r], i) => k.loop([[0, `transform-origin:${x}px ${y}px;transform:scale(.6);opacity:0`], [1, `transform-origin:${x}px ${y}px;transform:scale(.9);opacity:.7`], [2.5, `transform-origin:${x}px ${y}px;transform:scale(1.35);opacity:0`]], `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="7" fill="none" stroke="#a9ced2" stroke-width="2"/>`, 'g', '', { p: 2.5, d: i * .6 })).join('');
      return boards + fog + ripples + lost + k.lit(0, disc(349, 238, 30), { n: EVER, t: 2.5, o: .3 }) + blink(k, [[303.5, 196, 5.5], [323, 192, 5.5]], CAT, [.5, 2.7, 5.4, 8.6]);
    }),

    // Değişkenler eczanedeki kavanozlardır: ad etikette, değer içeride. $ olmadan istenirse kavanoz açılmaz. PS1 öğrenciye kalır.
    variable: scene('variable', 1520, 330, k => {
      const { rect } = k, DARK = '#24242a', HOT = '#b4472f', END = 9.5, E = 'animation-timing-function:ease-in-out';
      const mid = (x, y, t, size, c = DARK) => label(x, y + size * .33, size, c, t, 'text-anchor="middle" font-weight="700"');
      const ASK = [['USER', 'USER', 0, .8, 2], ['$USER', 'ogrenci', 3.2, 3.6, 4.8], ['$SHELL', '/bin/bash', 6.2, 6.6, 7.8]], S = 25, CH = 15;
      // Balonda komut, altında aldığı cevap
      const talk = ASK.map(([name, out, from, type, enter], i) => { const end = i < 2 ? ASK[i + 1][2] : END, cmd = 'echo ' + name, x0 = 431 - (cmd.length + 2) * CH / 2;
        return k.show([[from, end]], label(x0, 64, S, HOT, '$', 'font-weight="700"')) + [...cmd].map((c, n) => c === ' ' ? '' : k.show([[type + n * .1, end]], label(x0 + (n + 2) * CH, 64, S, n > 4 && name[0] === '$' ? HOT : DARK, c, 'font-weight="700"'))).join('') +
          k.show([[enter, end]], mid(431, 101, out, 31, i ? HOT : DARK) + (i ? '' : mid(431, 132, 'yalnızca yazıldı', 15, '#6f6a5e'))); }).join('');
      // Kavanozdaki kâğıt: sorulunca yüzünü döner, mantar hafifçe kalkar
      const jar = (x, name, value, at) => { const sx = v => `transform-origin:${x}px 173px;transform:scaleX(${v});${E}`, card = (fill, body) => `<rect x="${x - 66}" y="153" width="132" height="40" rx="4" fill="${fill}" stroke="${DARK}" stroke-width="2.200"/>` + body;
        const back = card('#d8c7a0', mid(x, 173, '?', 24, '#7d6a48')), y = v => `transform:translateY(${v}px);${E}`;
        const paper = at ? k.show([[0, at + .2], [END + .2, CYCLE]], k.loop([[0, sx(1)], [at, sx(1)], [at + .2, sx(0)], [END + .2, sx(0)], [END + .4, sx(1)], [CYCLE, sx(1)]], back)) + k.show([[at + .2, END + .2]], k.loop([[0, sx(0)], [at + .2, sx(0)], [at + .4, sx(1)], [END, sx(1)], [END + .2, sx(0)], [CYCLE, sx(0)]], card('#fff6dc', mid(x, 173, value, 22, HOT)))) +
          k.show([[at, END]], `<ellipse cx="${x}" cy="206" rx="86" ry="82" fill="none" stroke="${YEL}" stroke-width="5"/>`) : back;
        return paper + mid(x, 233, name, 25); };
      const no = k.show([[2, 3.1]], k.loop([[0, 'transform:translateX(0)'], ...[0, 4, -4, 3, -3, 0].map((d, i) => [2 + i * .09, `transform:translateX(${d}px)`]), [CYCLE, 'transform:translateX(0)']], `<g fill="none" stroke="${HOT}" stroke-width="4"><rect x="779" y="211" width="124" height="46"/></g>`));
      return talk + jar(841.5, 'USER', 'ogrenci', 4.8) + jar(1033.5, 'SHELL', '/bin/bash', 7.8) + jar(1226, 'PS1') + no + blink(k, [[520, 251.5, 6.5]], CAT, [1.6, 4.2, 7.2]) + blink(k, [[627, 123.5, 4.5]], '#f4efe4', [.4, 3, 5.6, 8.9]);
    }),

    // PS1 kalıbı ilan panosunda: her kaçış dizisi bir boya kutusudur. Üst satır kalıp, alt satır panoda görünen prompt. \t öğrenciye kalır.
    ps1: scene('ps1', 1520, 330, k => {
      const { rect } = k, DARK = '#24242a', SOFT = '#8a7f6a';
      const CASE = { '\\u': [215, 202, '#c2392f'], '\\h': [281, 202, '#2f6db0'], '\\w': [346, 202, '#a8780a'], '\\$': [216, 283, '#3a8443'], '\\t': [281, 283, '#c96a1e'], '\\d': [346, 283, '#7a4a9c'] };
      const cans = Object.entries(CASE).map(([t, [x, y, c]]) => `<rect x="${x - 19}" y="${y - 11.500}" width="38" height="23" fill="#f4e8ce" stroke="#5a4a3a" stroke-width="1.500"/>` + label(x, y + 6.5, 21, c, t, 'text-anchor="middle" font-weight="700"')).join('') + k.lit(0, `<rect x="255" y="243" width="52" height="66" rx="6" fill="none" stroke="${YEL}" stroke-width="4"/>`, { n: EVER, t: 2.5, o: 1 });
      // [başlar, biter, kalıp ve her parçanın panoda görünen hali]
      const JOBS = [[.3, 4.9, [['\\u', 'ogrenci'], [':', ':'], ['\\w', '~'], ['\\$', '$']]], [5.1, 9.8, [['[', '['], ['\\h', 'atolye'], [']', ']'], ['\\$', '$']]]];
      const S = 54, CH = S * .6, jobs = JOBS.map(([t0, end, parts]) => {
        const len = i => parts.reduce((a, p) => a + p[i].length, 0), row = (i, y, start, step) => { let n = 0; const x0 = 761 - len(i) * CH / 2;
          return parts.map((p, j) => { const x = x0 + n * CH, c = (CASE[p[0]] || [])[2] || DARK, at = start + j * step; n += p[i].length;
            return k.show([[at, end]], label(x, y, S, c, p[i], 'font-weight="700"')) + (i && CASE[p[0]] ? k.show([[at, end]], `<rect x="${x + 2}" y="${y + 12}" width="${p[1].length * CH - 4}" height="5" rx="2" fill="${c}"/>`) : '') +
              (!i && CASE[p[0]] ? k.show([[at - .1, at + .45]], `<rect x="${CASE[p[0]][0] - 27}" y="${CASE[p[0]][1] - 38}" width="54" height="64" rx="6" fill="none" stroke="#fff6c4" stroke-width="5"/>`) : ''); }).join(''); };
        return row(0, 88, t0, .55) + row(1, 180, t0 + 2.4, .3);
      }).join('');
      const notes = label(480, 34, 18, SOFT, 'PS1 kalıbı', 'font-weight="600"') + label(480, 126, 18, SOFT, 'görünen prompt', 'font-weight="600"') + `<path d="M480 104H1042" stroke="#d9c9a6" stroke-width="2.500" stroke-dasharray="7 7"/>`;
      return cans + notes + jobs + blink(k, [[1115.5, 45, 5.5], [1136.8, 49.5, 6]], CAT, [1.2, 3.7, 6.4, 9]) + blink(k, [[1246, 121, 3.5], [1268, 127, 4]], '#8a5a38', [2.2, 5.3, 7.7]);
    }),

    // ~/.bashrc uyanınca okunan listedir: shell'de verilen PS1 bir uykuluktur, yeni shell açılınca bash listeyi satır satır okuyup prompt'u yeniden kurar
    bashrc: scene('bashrc', 1520, 330, k => {
      const { rect } = k, DARK = '#24242a', END = 9.5, READ = [4.6, 5.3, 6], NEW = 6.8;
      const { line } = crt(k, 716, [68, 116, 164], END, 15);
      const screen = line(0, [['ogrenci@atolye:~$']], "PS1='deneme> '", 0, .7, 2.6) + line(1, [['deneme>']], 'bash', 2.6, 3.2, 4.1) + line(2, [['ogrenci@atolye:~$']], '', NEW, END, END);
      const rows = ['# açılışta okunur', 'HISTSIZE=1000', "PS1='\\u@\\h:\\w\\$ '"].map((t, i) => { const y = 102 + i * 42;
        return k.show([[READ[i], i < 2 ? READ[i + 1] : END]], `<g fill="${YEL}">${rect(1086, y - 18, 252, 34, 0, 4)}</g>`) + label(1098, y + 5.5, 20, i ? DARK : '#7d7362', t, 'font-weight="600"'); }).join('');
      // Çalar saat yeni shell'le birlikte çalar, kedi o ana kadar uyur
      const O = 'transform-origin:610px 228px;transform:rotate', ring = [[0, `${O}(0)`], [4.1, `${O}(0)`]]; for (let i = 0; i < 10; i++) ring.push([4.15 + i * .1, `${O}(${i % 2 ? 7 : -7}deg)`]); ring.push([5.2, `${O}(0)`], [CYCLE, `${O}(0)`]);
      const clock = `<circle cx="610" cy="204" r="29" fill="#a9b9cb"/>` + k.cut(rect(579, 226, 62, 6, 0, 0)) + k.loop(ring, k.cut('<path d="M588 230L593 219A24 24 0 0 1 587 200L584 190A12 11 0 0 1 602 178A14 9 0 0 1 618 178A12 11 0 0 1 636 190L633 200A24 24 0 0 1 627 219L632 230L624 227A25 25 0 0 1 596 227Z"/>')) + k.show([[4.1, 5.2]], `<g stroke="${YEL}" stroke-width="4" stroke-linecap="round"><path d="M574 178L562 170M572 200H558M646 178L658 170M648 200H662"/></g>`);
      const sleep = k.show([[0, 4.2], [END + .2, CYCLE]], [[445, 189], [465, 188.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.500" fill="${CAT}"/><path d="M${x - 6} ${y}Q${x} ${y + 7} ${x + 6} ${y}" stroke="${DARK}" stroke-width="2"/>`).join(''));
      const zzz = k.show([[0, 4.1], [END + .3, CYCLE]], [0, .9, 1.7].map((d, i) => k.loop([[0, 'transform:translate(0,0);opacity:0'], [.5, 'transform:translate(4px,-10px);opacity:1'], [2.5, 'transform:translate(26px,-58px);opacity:0']], label(484, 150, 22 + i * 3, '#f4f7fb', 'z', 'font-weight="700"'), 'g', '', { p: 2.5, d })).join(''));
      const day = k.show([[4.1, END]], `<g fill="#fff3b8" opacity=".55">${rect(1412, 32, 36, 72) + rect(1455, 32, 33, 72) + rect(1412, 112, 36, 72) + rect(1455, 112, 33, 72)}</g>`);
      return clock + screen + label(1212, 60, 27, DARK, '~/.bashrc', 'text-anchor="middle" font-weight="700"') + rows + day + sleep + zzz + blink(k, [[445, 189, 6], [465, 188.5, 6]], CAT, [5.8, 7.6, 8.8]);
    }),

    // ls gölette: sandık dizin, balık dosyadır. Komut yazılınca su durulur ve içindekilerin adları alfabetik sırayla belirir.
    ls: scene('ls', 1520, 330, k => {
      const { rect, poly } = k, DARK = '#1f3a46', ENTER = 2, OPEN = 2.8, END = 9.3, E = 'animation-timing-function:ease-in-out', o = v => `opacity:${v}`;
      const mid = (x, y, t, size, c, more = '') => label(x, y + size * .33, size, c, t, 'text-anchor="middle" font-weight="700" ' + more);
      const board = label(420, 74, 40, '#b4472f', '$', 'font-weight="700"') + ['l', 's'].map((c, i) => k.show([[1 + i * .3, END]], label(468 + i * 24, 74, 40, DARK, c, 'font-weight="700"'))).join('') + k.show([[0, 1], [ENTER - .4, ENTER]], `<g fill="#b4472f">${rect(468, 44, 20, 34, 0, 0)}</g>`) + label(600, 72, 22, '#7d7362', 'home dizini', 'font-weight="600"');
      const ITEMS = [['Belgeler', 369, 1], ['Indirilenler', 541, 1], ['notlar.txt', 690], ['rapor.txt', 851], ['Resimler', 1012, 1], ['yedek.tar', 1154]];
      const names = ITEMS.map(([t, x, dir], i) => k.show([[OPEN + .2 + i * .35, END]], mid(x, 144, t, 18.5, DARK)) + k.show([[OPEN + 2.8, END]], mid(x, 170, dir ? 'dizin' : 'dosya', 17, '#2f6478'))).join('');
      // Balıklar bulundukları yerde yüzer
      const FISH = [['680,201 684,201 684,202 689,203 698,212 709,215 710,217 715,219 723,227 723,229 725,230 727,235 724,236 725,240 722,243 720,243 718,246 716,246 715,248 713,248 711,250 701,252 699,254 699,256 694,261 688,260 687,262 681,262 680,259 681,259 681,254 683,252 679,252 679,251 676,251 676,250 673,250 673,251 671,251 669,253 666,253 666,254 663,253 662,250 659,248 659,244 662,243 662,242 660,242 658,240 653,241 647,248 645,248 641,251 635,251 634,250 634,247 635,247 636,241 637,241 637,239 640,235 640,232 638,231 638,229 637,229 637,227 634,223 633,215 634,214 641,215 644,218 646,218 647,220 649,220 654,226 659,226 662,223 664,223 661,220 662,217 667,212 669,212 673,208 677,207 679,205', 1, 0], ['847,230 852,230 854,235 856,235 857,237 859,237 860,239 862,239 866,243 868,243 869,246 872,248 872,251 868,252 868,253 871,254 874,257 881,257 886,251 888,251 889,249 891,249 895,246 898,246 898,245 903,245 904,246 903,253 902,253 899,261 896,264 896,266 898,268 898,271 900,273 900,276 901,276 902,284 892,283 889,280 887,280 885,277 883,277 880,273 874,273 874,274 871,275 871,276 875,277 875,280 872,283 872,285 870,287 864,287 864,286 862,286 858,283 853,284 853,285 847,285 850,289 850,294 848,296 844,296 840,293 839,293 839,295 836,295 830,289 829,285 825,285 825,284 821,284 819,282 816,282 816,281 810,279 808,276 806,276 801,271 801,269 803,269 803,268 800,266 800,264 804,260 804,258 808,255 808,253 810,253 813,249 815,249 816,247 818,247 818,246 820,246 824,243 832,242 835,237 837,237 840,233 842,233 844,231 847,231', -1, 1.7], ['1148,206 1154,206 1156,211 1158,211 1158,212 1162,213 1163,215 1165,215 1166,217 1168,217 1174,224 1174,226 1170,227 1170,228 1175,230 1175,231 1178,231 1178,232 1185,229 1189,224 1191,224 1194,221 1201,220 1201,219 1204,220 1203,228 1202,228 1199,236 1196,239 1197,242 1199,243 1200,248 1201,248 1203,257 1202,258 1193,257 1192,255 1188,254 1185,250 1183,250 1181,247 1176,247 1176,248 1172,249 1172,250 1176,251 1176,254 1174,256 1171,261 1164,260 1160,257 1155,258 1155,259 1150,259 1152,261 1152,269 1151,270 1147,270 1143,267 1142,267 1142,269 1139,269 1134,265 1132,260 1120,257 1120,256 1112,253 1109,249 1107,249 1104,246 1104,244 1106,244 1106,243 1103,241 1103,239 1107,236 1107,234 1110,232 1110,230 1114,226 1116,226 1118,223 1120,223 1120,222 1122,222 1122,221 1124,221 1128,218 1135,217 1135,215 1139,211 1141,211 1143,208 1148,207', -1, 3.1]], zone = [rect(624, 192, 112, 78, 0, 0), rect(791, 222, 123, 80, 0, 0), rect(1094, 196, 120, 82, 0, 0)].join('');
      const fish = k.cut(zone, '-zemin') + FISH.map(([p, s, d]) => { const at = (x, y, a) => `transform-box:fill-box;transform-origin:center;transform:translate(${x * s}px,${y}px) rotate(${a}deg);${E}`; return k.loop([[0, at(0, 0, 0)], [1.2, at(9, -4, -2)], [2.5, at(16, 0, 2)], [3.8, at(5, 4, 1)], [5, at(0, 0, 0)]], k.cut(poly(p)), 'g', '', { p: 5, d }); }).join('');
      const murk = k.loop([[0, o(.86)], [ENTER, o(.86)], [OPEN, o(0)], [END, o(0)], [END + .5, o(.86)], [CYCLE, o(.86)]], '<path style="fill:#2f6e84" d="M0 184C120 184 220 190 312 188C520 178 900 192 1100 184S1400 184 1520 184V330H0Z"/>') + k.cut(rect(224.5, 188, 26, 142, 0, 0) + rect(289, 188, 22, 111, 0, 0));
      const bubbles = [[448, 236, 0], [612, 248, 1.6], [752, 218, .7], [930, 250, 2.4], [1090, 246, 3.2], [1230, 226, 1.1], [1360, 270, 2]].map(([x, y, d], i) => k.loop([[0, 'transform:translateY(20px);opacity:0'], [.8, 'transform:translateY(8px);opacity:.9'], [4, 'transform:translateY(-34px);opacity:.7'], [5, 'transform:translateY(-44px);opacity:0']], `<circle cx="${x}" cy="${y}" r="${3 + i % 3 * 1.500}" fill="none" stroke="#dff4f8" stroke-width="2"/>`, 'g', '', { p: 5, d })).join('');
      const waves = k.loop([[0, 'transform:translateX(0)'], [5, 'transform:translateX(-80px)']], '', 'path', `d="M350 126${'q20 -4 40 0t40 0'.repeat(16)}" stroke="#d7edf2" stroke-width="2.600"`, { p: 5 });
      return fish + murk + bubbles + `<g clip-path="${k.clip(rect(345, 110, 1175, 40, 0, 0))}">${waves}</g>` + names + board + blink(k, [[281, 38, 6], [303.8, 37.8, 6]], CAT, [.8, 2.5, 5.1, 7.7]);
    }),
    // man bir derstir: komutla tahtalar dolar, ışık bölümleri gezer, / kelimeyi bulur, q tahtayı siler
    man: scene('man', 1520, 330, k => {
      const { rect } = k, INK = '#f2eedd', MUTE = '#a9c4ae', S = 18, CH = S * .6, ENTER = 1.9, OPEN = 2.5, FIND = 6.2, HIT = 7.1, QUIT = 8.6, SHUT = 9.3;
      const BOARDS = [['NAME', 'ne işe yarar', [['ls - list directory', 0], ['contents', 186]]], ['SYNOPSIS', 'nasıl yazılır', [['ls [OPTION]...', 0], ['[FILE]...', 0]]], ['DESCRIPTION', 'ne yapar', [['List information about', 0], ['the FILEs', 0], ['-l use a long listing', 0]]]];
      // Baykuş ilk tahtanın önünde durur, tahta kararırken o aydınlık kalır
      const OWL = '250,275 257.5,220 267.5,205 280,195 281.25,172.5 288,160 280,152.5 278.25,143.25 285.5,142.5 291.25,131.25 310,121.25 330,115.75 345,118.75 356.25,131.25 355,137.5 348,146.25 353.75,152.5 361.25,141.75 360.75,155 357.5,161.25 364.5,172.5 362.5,190 361.25,200 370,202.5 390,193.75 403.75,188 448,125 450,127.5 410,190 415,195 411.25,207.5 405,220 392.5,235 360,246.25 345,275';
      const boards = BOARDS.map(([head, note, rows], i) => {
        const x = [272, 624, 974][i], y = r => 112 + r * 24, from = 3.1 + i;
        const hits = rows.flatMap(([t, dx], r) => [...t.matchAll(/list/gi)].map(m => rect(x + dx + m.index * CH - 2, y(r) - 17, 4 * CH + 4, 23, 0, 2))).join('');
        const dim = `<g fill="#22372c" opacity=".62">${i < 2 ? rect([257, 607][i], 26, 306, 178, 0, 0) : k.poly('957,26 1263,26 1263,182 1238,179 1230,166 1200,164 1190,177 1178,182 1184,192 1190,204 957,204')}</g>` + (i ? '' : k.cut(k.poly(OWL)));
        const body = label(x, 57, 26, YEL, head, 'font-weight="700"') + label(x, 82, 17, MUTE, note, 'font-weight="600"') + (hits && k.show([[HIT, SHUT]], `<g fill="#b8963a">${hits}</g>`)) + rows.map(([t, dx], r) => label(x + dx, y(r), S, INK, t)).join('');
        return k.show([[OPEN + i * .15, SHUT]], body) + k.show([[3.1, from], [from + 1, 6.1]], dim);
      }).join('');
      const X = 470, DARK = '#24242a', HOT = '#b4472f', put = (t, from, step, end) => [...t].map((c, i) => c === ' ' ? '' : k.show([[from + i * step, end]], label(X + i * 17.4, 266, 29, i || t[0] !== '$' ? DARK : HOT, c, 'font-weight="700"'))).join('');
      const note = (t, from, end, x) => k.show([[from, end]], label(x, 265, 21, '#7d7362', t, 'font-weight="600"'));
      const keys = put('$ man ls', .5, .14, OPEN) + put('↓', 3.1, 0, 6.1) + note('aşağı in', 3.1, 6.1, 505) + put('/list', FIND, .15, QUIT - .2) + note('kelimeyi ara', HIT, QUIT - .2, 575) + put('q', QUIT - .1, 0, SHUT + .4) + note('çık', QUIT - .1, SHUT + .4, 505);
      const dust = k.show([[SHUT - .1, SHUT + .5]], [420, 700, 860, 1060].map(x => `<ellipse cx="${x}" cy="110" rx="70" ry="26" fill="#e9f0e4" opacity=".28"/>`).join(''));
      return boards + dust + keys + blink(k, [[320, 176.5, 8.5], [348.5, 175, 8]], '#c9c6c2', [1.4, 4.1, 7.6]) + blink(k, [[1199, 203, 5], [1220, 207, 6]], CAT, [.6, 3.3, 5.9, 8.9]);
    }),
    // Gizli dosyalar saklambaç oynar: ls yalnızca görünen çalıların adını okur, doğru seçenek saklananları çıkarır. Seçenek öğrenciye kalır, ? yazılır.
    gizli: scene('gizli', 1520, 330, k => {
      const { rect, poly } = k, DARK = '#24242a', LIGHT = '#e9e5d6', ENTER = 1.7, DEEP = 5.6, END = 9.4, X = 44, S = 28, CH = S * .6, E = 'animation-timing-function:ease-in-out';
      const type = (y, t, from, step, prompt) => k.show([[prompt, END]], label(X, y, S, YEL, '$')) + [...t].map((c, i) => c === ' ' ? '' : k.show([[from + i * step, END]], label(X + (i + 2) * CH, y, S, c === '?' ? YEL : LIGHT, c, 'font-weight="700"'))).join('');
      // [çalı, saklananın kutusu, levha, levhadaki ad, gizli ad, çalıdaki yazı yeri]
      const COL = [['505,270 509,215 513,211 517,182 521,179 525,178 529,167 533,166 537,154 541,154 545,156 549,142 553,125 557,125 561,127 565,129 569,130 573,122 577,124 581,118 585,107 589,106 593,108 597,111 601,115 605,114 609,112 613,110 617,109 621,112 625,115 629,113 633,112 637,115 641,113 645,112 649,112 653,112 657,111 661,111 665,112 669,113 673,112 677,110 681,110 685,109 689,106 693,106 697,107 701,109 705,110 709,106 713,106 717,120 721,117 725,116 729,115 733,127 737,133 741,132 745,141 749,141 753,143 757,141 761,140 765,160 769,175 773,175 777,177 781,180 785,221 789,226 790,300 505,300', [602, 8, 108, 122], 711, 238, 'Belgeler', 'bash_history', 598], ['832,218 836,213 840,210 844,181 848,179 852,177 856,166 860,155 864,154 868,155 872,151 876,125 880,125 884,126 888,128 892,131 896,123 900,123 904,127 908,118 912,106 916,107 920,107 924,106 928,109 932,112 936,110 940,109 944,111 948,109 952,108 956,107 960,107 964,116 968,117 972,117 976,117 980,123 984,121 988,111 992,112 996,112 1000,113 1004,113 1008,111 1012,111 1016,110 1020,106 1024,107 1028,108 1032,109 1036,111 1040,121 1044,118 1048,117 1052,116 1056,116 1060,128 1064,132 1068,133 1072,140 1076,144 1080,142 1084,141 1088,141 1092,170 1096,175 1100,176 1104,178 1108,206 1112,223 1116,271 1118,300 832,300', [918, 28, 120, 98], 1038, 238, 'notlar.txt', 'bashrc', 926], ['1158,215 1162,212 1166,183 1170,180 1174,178 1178,167 1182,166 1186,153 1190,154 1194,157 1198,142 1202,125 1206,126 1210,127 1214,129 1218,133 1222,122 1226,124 1230,118 1234,107 1238,107 1242,108 1246,111 1250,109 1254,108 1258,107 1262,110 1266,111 1270,110 1274,113 1278,111 1282,110 1286,109 1290,109 1294,114 1298,119 1302,113 1306,114 1310,114 1314,114 1318,111 1322,112 1326,110 1330,107 1334,108 1338,109 1342,110 1346,107 1350,107 1354,109 1358,106 1362,106 1366,119 1370,117 1374,116 1378,116 1382,127 1386,133 1390,132 1394,141 1398,142 1402,143 1406,141 1410,140 1414,161 1418,175 1422,175 1426,177 1430,180 1434,221 1438,226 1442,270 1444,300 1158,300', [1246, 34, 108, 104], 1362, 238, 'rapor.txt', 'profile', 1252]];
      // Saklanan yokken çalının tepesini yapraklar kapatır
      const leaf = (x, y, a, s, c, line = 1) => `<path style="fill:${c}" d="M0 0Q-9 -13 0 -27Q9 -13 0 0Z" transform="translate(${x} ${y}) rotate(${a}) scale(${s})"${line ? ' stroke="#1d2f22" stroke-width="1.800" stroke-linejoin="round"' : ''}/>`;
      const tuft = x => `<g transform="translate(${x} 0)">` + [[-58, 130, -34], [-44, 128, -8], [-31, 126, -24], [-18, 125, 6], [-4, 124, -12], [9, 125, 16], [22, 125, -4], [35, 127, 24], [47, 129, 8], [59, 132, 36]].map(([a, y, r], i) => leaf(a, y, r, 1 + i % 3 * .1, i < 4 ? '#6f9c5c' : i < 7 ? '#5b8a52' : '#4a7848')).join('') +
        '<path style="fill:#4d7c48" d="M-66 128Q-40 114 0 113Q42 114 66 130Q60 150 0 149Q-58 149 -66 128Z"/>' + [[-40, 140, -40], [-14, 134, 30], [18, 142, -20], [44, 138, 38]].map(([a, y, r]) => leaf(a, y, r, .6, '#6f9c5c', 0)).join('') + '</g>';
      const bushes = COL.map(([bush, [x, y, w, h], sx, sy, up, down, tx], i) => {
        const at = DEEP + i * .45, dy = v => `transform:translateY(${v}px);${E}`, box = rect(x, y, w, h, 0, 0);
        // Ortaya çıkana kadar yalnızca çalı kıpırdar
        const a = v => `transform-origin:${tx + 40}px 300px;transform:rotate(${v}deg)`, rustle = [[0, a(0)]]; [2.6 + i * .5, at - .5].forEach(t => [1.2, -1.2, .8, -.8, 0].forEach((v, j) => rustle.push([t + j * .09, a(v)]))); rustle.push([CYCLE, a(0)]);
        const hide = k.show([[0, at + .5], [END, CYCLE]], k.cut(box, '-zemin') + `<g clip-path="${k.clip(rect(x, 0, w, y + h, 0, 0))}">` + k.loop([[0, dy(h)], [at, dy(h)], [at + .38, dy(-6)], [at + .5, dy(0)], [END, dy(0)], [END + .4, dy(h)], [CYCLE, dy(h)]], k.cut(box)) + '</g>' + k.loop(rustle, k.cut(poly(bush), '-zemin') + tuft([656, 978, 1300][i])));
        return hide + k.show([[ENTER + .2 + i * .35, END]], `<g transform="rotate(6 ${sx} ${sy})">${label(sx, sy + 5, 13.8, DARK, up, 'text-anchor="middle" font-weight="700"')}</g>`) +
          k.show([[at + .5, END]], label(tx, 174, 24, LIGHT, `<tspan fill="${YEL}">.</tspan>${down}`, `text-anchor="middle" font-weight="700" stroke="#1f3a28" stroke-width="5" paint-order="stroke"`));
      }).join('');
      const beam = COL.map(([, , sx], i) => { const a = DEEP + i * .45, b = a + (i < 2 ? .45 : 1.2); return k.show([[a, b]], `<polygon points="354,214 ${sx - 190},40 ${sx + 50},60 ${sx + 20},250 356,240" fill="${YEL}" opacity="${i < 2 ? .22 : .16}"/>`); }).join('');
      const fire = [[470, 60], [560, 40], [800, 60], [880, 150], [1140, 40], [1200, 90], [1420, 70], [1470, 180], [70, 200], [120, 240]].map(([x, y], i) => k.loop([[0, 'transform:translate(0,0);opacity:0'], [1.2, 'transform:translate(8px,-6px);opacity:1'], [2.5, 'transform:translate(16px,4px);opacity:0']], `<circle cx="${x}" cy="${y}" r="2.600" fill="${YEL}"/>`, 'g', '', { p: 2.5, d: i * .37 % 2.5 })).join('');
      return bushes + beam + fire + type(62, 'ls', .6, .2, 0) + type(108, 'ls -?', 4.2, .18, ENTER + .3) + blink(k, [[278.8, 187.5, 6.5], [304, 184.5, 5.5]], CAT, [1.1, 3.6, 6.8, 8.8]) + k.show([[7.8, 7.96], [8.9, 9.06]], `<g fill="#3a3a40">${k.disc(959, 87.5, 6)}${k.disc(986, 87.5, 6)}</g>`);
    }),
    // Boyuta göre sıralama grup fotoğrafıdır: arkadaşlar önce ada göre dizilir, doğru seçenekle büyükten küçüğe yer değiştirir. Seçenek öğrenciye kalır, ? yazılır.
    boyut: scene('boyut', 1520, 330, k => {
      const { rect, poly } = k, DARK = '#3a2430', ENTER = 1.7, SORT = 5.7, DONE = 7.3, END = 9.3, X = 40, S = 30, CH = S * .6, E = 'animation-timing-function:ease-in-out';
      const type = (y, t, from, step, prompt) => k.show([[prompt, END]], label(X, y, S, '#a8412f', '$', 'font-weight="700"')) + [...t].map((c, i) => c === ' ' ? '' : k.show([[from + i * step, END]],
        (c === '?' ? `<g fill="${DARK}">${rect(X + (i + 2) * CH - 3, y - 26, CH + 6, 34, 0, 3)}</g>` : '') + label(X + (i + 2) * CH, y, S, c === '?' ? YEL : DARK, c, 'font-weight="700"'))).join('');
      // [ad, boyut, dış hat, görseldeki yeri, boyuta göre yeri, gözler, kapak rengi]; büyükler arkada kalsın diye önce çizilir
      const FRIENDS = [['yedek.tar', '5.0M', '1155,20 1158,20 1160,22 1161,21 1164,22 1165,25 1168,26 1168,28 1171,28 1172,25 1175,26 1174,24 1176,24 1176,26 1177,26 1178,24 1180,24 1180,25 1183,24 1183,23 1187,24 1187,23 1189,23 1189,22 1191,23 1193,21 1193,22 1200,23 1202,25 1203,24 1206,24 1207,26 1209,25 1210,27 1212,27 1214,29 1217,26 1217,24 1219,24 1219,22 1221,22 1221,21 1223,22 1225,20 1228,20 1230,23 1231,22 1234,23 1236,25 1236,28 1238,28 1238,30 1239,30 1238,31 1239,34 1240,34 1239,41 1237,41 1238,43 1236,43 1236,45 1234,45 1233,48 1232,48 1234,50 1233,52 1235,53 1235,57 1236,57 1235,59 1237,59 1236,62 1238,62 1237,65 1239,65 1238,68 1240,68 1240,70 1239,70 1240,73 1239,73 1239,76 1238,76 1238,81 1239,82 1237,84 1235,84 1235,86 1236,86 1235,88 1236,88 1236,91 1237,91 1236,93 1238,93 1237,95 1239,95 1240,100 1242,100 1243,104 1245,104 1245,107 1247,107 1249,109 1249,111 1252,113 1251,115 1254,116 1253,118 1255,118 1255,120 1256,120 1254,122 1255,122 1255,124 1257,124 1257,126 1260,129 1260,132 1261,132 1260,134 1262,134 1262,137 1263,137 1262,139 1264,139 1264,142 1265,142 1264,144 1266,144 1265,147 1267,147 1266,150 1268,151 1269,159 1270,159 1270,161 1268,163 1269,168 1270,168 1270,170 1269,170 1270,171 1270,178 1269,178 1269,183 1268,183 1269,188 1267,188 1268,192 1266,192 1267,194 1265,195 1265,199 1263,199 1260,206 1257,206 1257,208 1255,207 1254,209 1253,208 1249,209 1249,214 1250,214 1249,233 1247,234 1248,237 1246,239 1247,240 1246,245 1244,245 1245,248 1244,248 1244,250 1242,251 1242,254 1241,254 1241,261 1243,261 1246,265 1258,267 1258,268 1262,269 1265,273 1260,277 1247,280 1241,280 1241,281 1237,281 1237,282 1227,282 1227,283 1216,283 1216,284 1171,284 1171,283 1158,283 1158,282 1149,282 1149,281 1144,281 1144,280 1137,280 1137,279 1132,279 1132,278 1126,277 1123,274 1121,274 1121,271 1124,268 1139,265 1140,263 1142,263 1142,261 1144,261 1146,259 1145,258 1146,254 1144,253 1144,251 1143,251 1144,249 1142,248 1143,246 1141,245 1142,243 1139,242 1139,239 1138,239 1139,235 1137,234 1137,231 1135,230 1135,228 1136,228 1135,213 1134,213 1135,210 1134,209 1132,210 1132,208 1129,209 1128,207 1125,208 1125,205 1122,202 1120,202 1120,200 1118,199 1118,197 1116,195 1117,192 1115,191 1116,188 1114,187 1115,181 1114,181 1113,175 1114,175 1114,166 1115,166 1114,160 1116,158 1116,157 1114,157 1114,155 1116,154 1115,152 1117,151 1116,149 1118,148 1117,147 1118,143 1120,143 1119,142 1120,138 1122,138 1121,137 1123,135 1122,133 1124,133 1123,132 1123,131 1125,131 1124,129 1126,129 1128,122 1130,122 1129,117 1134,112 1134,110 1136,108 1138,108 1138,105 1141,104 1141,101 1143,101 1143,98 1145,97 1146,92 1148,92 1147,90 1149,89 1149,87 1147,87 1148,84 1145,84 1145,82 1144,82 1145,75 1143,73 1143,71 1144,71 1143,68 1145,68 1144,65 1145,65 1145,62 1147,60 1146,57 1148,57 1148,55 1149,55 1148,53 1149,53 1149,50 1150,50 1150,46 1148,46 1147,43 1145,43 1146,41 1144,41 1145,38 1143,37 1143,34 1144,34 1144,30 1146,30 1145,28 1147,27 1147,25 1150,24 1151,22 1153,23', 1192, 745, [[1174.8, 58, 4], [1207.8, 58, 4]], '#8a5a38'], ['Belgeler', '4.0K', '740,7 742,7 742,8 744,7 747,10 746,11 747,14 744,15 744,16 746,16 745,18 747,18 746,20 748,20 747,22 749,22 749,24 752,24 755,21 754,18 756,17 756,15 757,16 759,15 761,18 763,18 763,20 759,21 761,23 762,27 767,22 766,20 769,17 769,15 773,15 773,17 776,18 775,22 773,24 771,24 772,28 770,28 771,32 769,34 770,34 770,36 773,36 773,37 776,36 776,37 780,38 781,41 784,42 784,46 787,45 787,47 790,49 789,51 791,51 792,54 793,54 792,57 794,57 794,59 793,59 795,61 794,64 796,64 796,67 799,68 798,71 799,72 801,71 801,73 803,73 803,74 801,74 801,76 799,76 799,75 796,75 796,76 798,77 797,79 799,79 799,81 801,83 800,85 802,86 802,89 801,89 801,91 802,91 802,100 803,100 802,104 805,107 804,107 804,109 799,108 800,114 799,114 799,117 798,117 798,120 797,120 798,122 796,124 795,130 793,131 794,132 793,134 798,139 797,141 799,141 798,142 798,143 800,143 799,145 801,145 801,148 802,148 801,150 803,151 802,153 804,153 805,160 806,160 805,163 807,164 806,167 810,171 810,173 809,173 809,174 811,174 810,177 812,177 812,183 813,183 812,186 814,188 813,194 815,195 814,202 816,204 815,209 817,211 816,217 818,218 818,223 817,224 819,225 819,229 818,229 820,231 820,236 819,237 821,238 821,244 820,245 822,247 822,255 821,255 820,259 818,259 817,263 814,263 813,266 810,266 810,267 812,267 812,268 814,268 818,271 818,273 814,276 811,276 811,277 808,277 808,278 805,278 805,279 791,280 791,281 784,281 784,282 761,283 761,284 743,284 701,282 701,281 687,280 687,279 681,279 681,278 670,276 670,275 667,274 667,271 670,270 670,269 676,268 676,267 673,267 673,265 670,265 664,259 665,258 665,257 663,257 664,255 662,255 662,244 664,243 663,236 665,235 664,229 666,228 665,223 667,222 666,221 666,216 668,215 667,210 668,210 668,207 669,207 668,206 668,201 670,200 669,192 671,191 670,186 672,185 672,183 671,183 672,180 673,180 672,177 674,176 673,173 675,173 674,170 677,169 676,168 677,163 679,163 678,160 680,159 679,157 681,156 680,153 681,153 682,147 684,147 683,144 685,143 686,139 688,139 688,136 690,135 690,133 692,133 692,132 689,131 690,128 688,128 687,122 684,119 685,116 683,115 683,112 684,112 685,108 683,108 681,110 678,108 679,105 680,105 680,102 682,101 682,99 681,99 681,90 682,90 681,86 683,85 682,81 684,81 684,79 686,79 686,77 684,77 684,75 682,76 681,74 686,69 687,65 689,64 688,62 690,60 689,58 691,57 690,55 692,55 691,53 694,52 693,50 696,47 698,48 697,44 699,44 699,42 702,42 706,38 708,38 708,37 712,38 715,35 713,33 713,29 712,29 713,24 711,24 711,22 708,21 708,18 711,15 712,16 715,15 715,17 717,19 716,23 719,24 722,27 724,21 721,20 721,17 723,15 728,16 730,18 729,23 731,23 732,26 733,26 734,23 736,23 735,21 738,17 738,14 737,14 738,11 737,10', 742, 925, [[725.5, 82.5, 5], [758, 82.5, 5]], '#e0a24c'], ['rapor.txt', '600', '996,109 1001,109 1002,111 1005,110 1005,112 1007,111 1007,113 1009,112 1013,116 1012,118 1014,118 1015,121 1016,121 1016,124 1017,124 1016,127 1018,129 1018,142 1016,142 1017,143 1017,148 1015,148 1016,152 1015,152 1014,158 1015,157 1020,158 1023,155 1029,155 1030,156 1030,154 1033,154 1033,153 1037,154 1037,156 1035,156 1036,159 1034,159 1035,161 1032,162 1032,164 1033,164 1032,166 1035,167 1033,169 1039,169 1040,171 1037,173 1036,176 1034,175 1034,177 1032,177 1032,178 1023,178 1019,175 1020,181 1022,181 1022,183 1026,183 1027,185 1031,184 1032,186 1035,185 1035,186 1040,187 1040,189 1041,188 1044,189 1045,192 1048,192 1049,195 1052,195 1057,200 1065,198 1067,196 1071,197 1071,199 1072,199 1073,196 1075,197 1075,195 1076,195 1076,197 1078,197 1078,202 1076,203 1076,204 1078,204 1077,205 1078,206 1078,208 1077,208 1078,211 1076,211 1077,213 1075,213 1076,215 1074,216 1074,218 1071,219 1071,222 1067,226 1068,228 1066,228 1067,230 1065,230 1066,232 1064,233 1064,235 1061,236 1061,238 1057,242 1055,242 1054,245 1052,244 1052,246 1050,246 1050,247 1048,246 1048,248 1046,248 1046,249 1043,248 1042,251 1040,250 1040,252 1041,252 1041,264 1062,266 1062,267 1066,267 1066,268 1071,270 1072,273 1070,275 1066,276 1066,277 1059,278 1059,279 1053,279 1053,280 1035,281 1035,282 1008,282 1008,281 991,280 991,279 981,278 981,277 976,276 972,273 972,271 974,269 976,269 978,267 981,267 981,266 986,266 986,265 990,266 990,265 994,265 996,263 1000,264 1002,262 1003,263 1007,262 1006,261 1006,251 1007,250 1005,250 1000,245 1001,243 999,243 998,240 996,240 994,237 992,237 988,233 988,231 986,231 984,229 985,227 983,227 982,224 980,224 978,222 979,220 976,219 975,213 974,213 974,209 975,209 974,208 974,203 976,202 975,199 977,199 976,197 977,197 978,193 980,193 980,190 982,190 981,188 983,188 982,187 983,184 984,184 983,178 985,178 984,176 987,173 986,172 987,167 991,166 991,164 993,163 993,157 995,158 995,156 994,156 995,149 994,149 993,145 990,142 988,142 986,144 974,144 974,143 971,143 971,141 969,141 969,138 971,138 973,136 973,134 976,134 976,132 979,129 981,129 982,123 984,122 983,119 985,119 984,117 987,116 989,112 991,112 993,110 996,110', 1027, 1078, [[1002, 122, 4]], '#f4efe4'], ['notlar.txt', '35', '908,206 914,208 915,211 917,212 917,216 918,216 918,219 916,220 917,222 915,222 916,224 913,227 910,226 910,228 909,228 910,230 912,229 913,231 916,231 916,233 913,232 912,234 915,234 917,236 917,235 920,235 921,233 922,234 926,233 926,235 922,236 919,240 920,248 921,248 920,251 922,251 922,254 921,254 922,259 921,259 920,263 918,263 917,266 914,266 914,268 912,268 912,267 909,268 909,269 907,268 907,270 917,271 919,273 919,275 916,276 916,277 913,277 913,278 899,279 899,280 882,279 882,278 877,278 877,277 874,277 874,276 870,275 871,272 876,271 876,270 880,270 880,268 877,264 877,257 878,257 878,253 880,251 880,246 881,246 880,244 883,240 882,237 877,237 876,239 874,239 876,236 878,236 878,234 873,235 874,233 872,231 878,230 879,227 878,226 876,227 872,224 872,222 871,222 872,219 870,219 870,217 872,215 871,213 872,213 872,211 874,211 874,209 876,209 876,207 877,208 882,207 882,209 884,209 887,212 886,214 890,214 890,213 894,212 894,213 898,213 898,215 899,215 902,212 902,210 905,207 908,207', 895, 1206, [[888, 226, 2.5], [901, 226, 2.5]], '#a59a94']];
      const row = FRIENDS.map(([name, size, shape, x, to, eyes, c], i) => { const at = v => `transform:translateX(${v}px);${E}`, d = to - x, hop = v => `transform:translateY(${v}px);${E}`, steps = [[0, hop(0)], [SORT, hop(0)]];
        for (let n = 0; n < 8; n++) steps.push([SORT + .1 + n * .2, hop(n % 2 ? 0 : -7)]); steps.push([CYCLE, hop(0)]);
        return k.loop([[0, at(0)], [SORT, at(0)], [DONE, at(d)], [END, at(d)], [CYCLE, at(0)]], k.loop(steps, k.cut(poly(shape)) + blink(k, eyes, c, [.9 + i * .3, 3.4 + i * .4, 8 + i * .2])) +
          k.show([[ENTER, SORT], [DONE, END]], label(x, 301, 18.5, DARK, name, 'text-anchor="middle" font-weight="700"') + label(x, 322, 17, '#6d4452', size, 'text-anchor="middle" font-weight="600"'))); }).join('');
      // Sıra kurulunca kedi fotoğrafı çeker
      const o = v => `opacity:${v}`, SHOT = DONE + .5, flash = k.loop([[0, o(0)], [SHOT, o(0)], [SHOT + .05, o(.8)], [SHOT + .4, o(0)], [CYCLE, o(0)]], rect(0, 0, 1520, 330, 0, 0), 'g', 'fill="#fffdf2"') + k.lit(0, k.disc(493, 162, 7), { n: EVER, t: 2.5, c: '#dff4ff', o: .8 }) + k.show([[SHOT - .1, SHOT + .5]], `<g fill="#fffbe0">${k.disc(493, 162, 14)}</g>`);
      return k.cut(rect(560, 0, 960, 330, 0, 0), '-zemin') + type(82, 'ls', .6, .2, 0) + type(130, 'ls -?', 4.2, .18, ENTER + .3) + row + flash + blink(k, [[402.5, 172, 5.5], [422.8, 169.5, 5]], CAT, [1.3, 4.8, 6.6, 9]);
    }),
    // Hata mesajı röntgendir: üç film soldan sağa okunur. İlk mesajı bash, ikincisini çalışan komut verir; sorudaki mesaj burada geçmez.
    hata: scene('hata', 1520, 330, k => {
      const { rect } = k, DARK = '#24303a', SOFT = '#6a7a80';
      const mid = (x, y, t, size, c, w = 700) => label(x, y, size, c, t, `text-anchor="middle" font-weight="${w}"`);
      const FILM = [[512, 405, 'kim söylüyor'], [759.5, 653, 'neyle ilgili'], [1006.5, 899, 'sorun ne']];
      const MSGS = [[.6, 5.1, ['bash:', 'merhaba:', 'command not found'], 'komut hiç çalışmadı'], [5.4, 9.8, ['grep:', 'Belgeler:', 'Is a directory'], 'grep çalıştı, işi yapamadı']];
      const films = FILM.map(([x, l, part], i) => MSGS.map(([from, end, words]) => { const at = from + i * .9, size = i < 2 ? 32 : 19.5;
        return k.show([[at, at + .9]], `<g fill="${YEL}">${rect(l + 4, 78, 206, 50, 0, 4)}</g>`) + k.show([[at, end]], mid(x, 103 + size * .33, words[i], size, DARK) + mid(x, 158, part, 20, SOFT, 600)); }).join('')).join('');
      const sums = MSGS.map(([from, end, , sum]) => k.show([[from + 2.7, end]], mid(759.5, 244, sum, 26, '#1f4a3c'))).join('');
      // Lamba kutuları hafifçe titrer, okunan filmin üstünden tarama çizgisi iner
      const glow = FILM.map(([, l], i) => k.lit(i * .7, rect(l, 26, 213, 158, 0, 2), { n: EVER, t: 5, c: '#fff6d0', o: .5 })).join('');
      const scan = MSGS.flatMap(([from]) => FILM.map(([, l], i) => { const at = from + i * .9, y = v => `transform:translateY(${v}px)`; return k.show([[at, at + .5]], k.loop([[0, y(0)], [at, y(0)], [at + .5, y(152)], [CYCLE, y(152)]], `<g fill="#7fb7c4" opacity=".8">${rect(l, 27, 213, 5, 0, 0)}</g>`)); })).join('');
      const beat = k.loop([[0, 'transform-origin:328px 210px;transform:scale(1)'], [.2, 'transform-origin:328px 210px;transform:scale(1.18)'], [.45, 'transform-origin:328px 210px;transform:scale(1)'], [1.25, 'transform-origin:328px 210px;transform:scale(1)']], `<path style="fill:#d9604c" stroke="${DARK}" stroke-width="2" d="M302 222C290 212 286 202 294 196C299 193 302 197 302 200C302 197 306 193 311 196C318 202 314 212 302 222Z"/>`, 'g', '', { p: 1.25 });
      return glow + scan + films + sums + beat + blink(k, [[1162.5, 154, 6], [1188.8, 159, 7]], CAT, [1.5, 4.3, 7, 9.2]) + blink(k, [[326, 109.5, 4.5], [350.8, 107.5, 4]], '#8a5a38', [.8, 3.1, 5.9, 8.4]);
    }),
    // Üç otomatta aynı düğme, üç farklı sonuç: -h curl'de yardım açar, ls'te başka iş yapar, uname tanımaz. Doğru seçenek burada yazılmaz.
    yardim: scene('yardim', 1520, 330, k => {
      const { rect, disc } = k, DARK = '#24242a', SOFT = '#6a665c', HOT = '#b4472f', END = 9.4;
      const mid = (x, y, t, size, c, w = 700) => label(x, y, size, c, t, `text-anchor="middle" font-weight="${w}"`);
      // [camın ortası, tabela ortası, düğme, makine ortası, basılma anı, komut, zeminde yazan sonuç, camdaki]
      return [
        [497, 514, 590, 524, 1.2, 'curl -h', 'yardım açıldı', x => mid(x, 98, 'Usage: curl', 17, DARK) + mid(x, 121, '[options...]', 16, DARK, 400) + mid(x, 142, '&lt;url&gt;', 16, DARK, 400) + `<g fill="#b9b196">${[156, 170, 184].map((y, i) => rect(x - 50, y, 22, 6) + rect(x - 22, y, [70, 54, 64][i], 6)).join('')}</g>`],
        [742, 760, 835, 760, 3.8, 'ls -h', 'yardım değil, liste', x => ['Belgeler', 'notlar.txt', 'rapor.txt', 'yedek.tar'].map((t, i) => mid(x, 100 + i * 27, t, 17, DARK)).join('')],
        [988, 1006, 1080, 997, 6.4, 'uname -h', '-h tanınmadı', x => `<g transform="rotate(-3 ${x} 137)"><g fill="#f3d8cc" stroke="${HOT}" stroke-width="2.500">${rect(x - 56, 106, 112, 62, 0, 4)}</g>${mid(x, 132, 'invalid', 18, HOT)}${mid(x, 155, 'option', 18, HOT)}</g>`]
      ].map(([x, px, bx, mx, at, cmd, sum, inside], i) => {
        const y = v => `transform:translateY(${v}px);animation-timing-function:cubic-bezier(.4,0,.4,1.3)`, shake = [0, 3, -3, 3, -2, 0].map((d, j) => [at + .2 + j * .09, `transform:translateX(${d}px)`]);
        const drop = `<g clip-path="${k.clip(rect(x - 60, 70, 121, 133, 0, 4))}">` + k.show([[at + .25, END]], k.loop([[0, y(-140)], [at + .25, y(-140)], [at + .7, y(0)], [CYCLE, y(0)]], inside(x))) + '</g>';
        // Kedi jeton atar: jeton düğmeye uçar, sonra makine çalışır
        const p = (a, b, e = 'ease-out') => `transform:translate(${a}px,${b}px);animation-timing-function:${e}`, dx = bx - 392, coin = k.show([[at - .7, at]], k.loop([[0, p(0, 0)], [at - .7, p(0, 0)], [at - .35, p(dx / 2, -150 + i * 12, 'ease-in')], [at, p(dx, -56)], [CYCLE, p(dx, -56)]], `<circle cx="392" cy="213" r="8" fill="#e9b93c" stroke="${DARK}" stroke-width="2"/>`));
        return (i === 2 ? k.loop([[0, 'transform:translateX(0)'], ...shake, [CYCLE, 'transform:translateX(0)']], k.cut('<path d="M889 292V40Q889 26 903 24H935V10H1077V24H1090Q1104 26 1104 40V292Z"/>')) : '') +
          k.show([[0, CYCLE]], mid(px, 36, cmd, 21, DARK)) + drop + k.show([[at, at + .5]], `<g fill="#fff3b0" stroke="${DARK}" stroke-width="2">${disc(bx, 157, 12)}</g>`) + k.show([[at + .8, END]], mid(mx, 320, sum, 18, i === 2 ? HOT : DARK)) + k.lit(i * .8, rect(px - 65, 13, 131, 31, 0, 4), { n: EVER, t: 5, c: '#fff6c4', o: .35 }) + coin;
      }).join('') + blink(k, [[353, 184.5, 5.5], [374, 181.8, 5]], CAT, [.9, 3.3, 5.6, 8.4]) + blink(k, [[1167, 133, 3.5]], '#f4efe4', [2.2, 5, 7.6]);
    }),
    // ls -l satırının yedi sütunu, kedinin uçağının çektiği yedi pankarttır. -h eklenince hangisinin değiştiği sorunun cevabı olduğu için gösterilmez, yalnızca sorulur.
    sutunlar: scene('sutunlar', 1520, 330, k => {
      const { rect, poly } = k, DARK = '#24303a', SOFT = '#3f6275', HOT = '#b4472f', END = 9.6, ASK = 6.4, S = 29, CH = S * .6, X = 452, E = 'animation-timing-function:ease-in-out';
      const mid = (x, y, t, size, c, w = 700) => label(x, y, size, c, t, `text-anchor="middle" font-weight="${w}"`);
      const flags = [['-rw-r--r--', 'tür ve', 'izinler'], ['1', 'bağlantı', 'sayısı'], ['ogrenci', 'sahip'], ['ogrenci', 'grup'], ['5242880', 'boyut'], ['Sep 30 23:00', 'tarih'], ['yedek.tar', 'ad']].map(([v, a, b], i) => {
        const x = 511 + i * 143.8, at = 1.5 + i * .55, y = d => `transform:translateY(${d}px);${E}`, size = v.length > 10 ? 15 : v.length > 9 ? 15.5 : v.length > 8 ? 18 : 20;
        // Rüzgâr dalgası soldan sağa geçer; gökyüzü düz olduğu için pankart çevresiyle birlikte kesilir
        return k.loop([[0, y(-3)], [1.25, y(3)], [2.5, y(-3)]], k.cut(rect(x - 71.900, 80, 143.800, 110, 0, 0)) + k.show([[at, at + .55]], `<g fill="${YEL}" opacity=".8">${rect(x - 55, 104, 110, 62, 0, 3)}</g>`) + k.show([[at, END]], mid(x, 141, v, size, DARK)), 'g', '', { p: 2.5, d: 2.5 - i * .3 }) +
          k.show([[at, END]], mid(x, 214, a, 19, SOFT) + (b ? mid(x, 236, b, 19, SOFT) : ''));
      }).join('');
      const cmd = label(X, 52, S, HOT, '$', 'font-weight="700"') + [...'ls -l'].map((c, i) => c === ' ' ? '' : k.show([[.5 + i * .14, END]], label(X + (i + 2) * CH, 52, S, DARK, c, 'font-weight="700"'))).join('') +
        k.show([[ASK, END]], label(X + 7 * CH, 52, S, HOT, 'h', 'font-weight="700"') + label(X + 10 * CH, 51, 23, DARK, 'hangi pankart değişir?', 'font-weight="600"') + mid(942, 288, 'Terminalde dene ve satırları karşılaştır.', 21, SOFT, 600));
      // Pervane döner, bulutlar geriye akar: uçak sola gidiyor
      const prop = k.loop([[0, 'transform-origin:95px 133px;transform:scaleY(1)'], [.0625, 'transform-origin:95px 133px;transform:scaleY(.15)'], [.125, 'transform-origin:95px 133px;transform:scaleY(1)']], '<ellipse cx="95" cy="133" rx="6" ry="55" fill="#f4f1e6" opacity=".6"/>', 'g', '', { p: .125 }) + k.cut('<path d="M84 133Q92 121 104 122V143Q92 144 84 133Z"/>');
      const clouds = [[60, 268, 1, 0], [1100, 34, .8, 4], [500, 300, .7, 7]].map(([x, y, z, d]) => k.loop([[0, `transform:translate(${x - 260}px,${y}px) scale(${z});opacity:0`], [1.5, `transform:translate(${x - 190}px,${y}px) scale(${z});opacity:.75`], [8.5, `transform:translate(${x + 180}px,${y}px) scale(${z});opacity:.75`], [CYCLE, `transform:translate(${x + 250}px,${y}px) scale(${z});opacity:0`]], '<path style="fill:#fff" d="M0 20A18 18 0 0 1 20 -4A26 26 0 0 1 68 -8A20 20 0 0 1 100 20Z"/>', 'g', '', { d })).join('');
      return clouds + flags + prop + cmd + blink(k, [[229.8, 83, 4.8], [245, 84.5, 5]], CAT, [.8, 3.4, 6.1, 8.7]);
    }),
    // apropos bir dedektördür: aranan kelime açıklamasında geçen levhalarda öter ve altındaki hazineyi çıkarır. Kelime görevdekilerden farklıdır.
    miknatis: scene('miknatis', 1520, 330, k => {
      const { rect } = k, DARK = '#24242a', HOT = '#b4472f', S = 26, CH = S * .6, X = 380, END = 9.4, E = 'animation-timing-function:ease-in-out';
      const mid = (x, y, t, size, c, w = 400) => label(x, y, size, c, t, `text-anchor="middle" font-weight="${w}"`);
      const key = t => t.replace('process', `<tspan font-weight="700" fill="${HOT}">process</tspan>`);
      const BOARD = [[479, 'date', ['print or set the', 'system date and time'], 3], [718, 'ps', ['report a snapshot of', 'the current processes'], 4.2, 1], [957, 'uname', ['print system', 'information'], 5.6], [1197, 'kill', ['send a signal', 'to a process'], 6.8, 1]];
      const boards = BOARD.map(([x, name, desc, at, hit]) => { const text = on => mid(x, 113, name, 25, DARK, 700) + desc.map((t, i) => mid(x, 144 + i * 23, on ? key(t) : t, 13.7, DARK, 600)).join(''), hx = x + 57, y = v => `transform:translateY(${v}px);${E}`;
        const ring = `<rect x="${x - 98}" y="76" width="196" height="124" rx="4" fill="none" stroke="${HOT}" stroke-width="5"/>`;
        const coin = `<g clip-path="${k.clip(rect(hx - 40, 180, 80, 72, 0, 0))}">` + k.loop([[0, y(44)], [at + .4, y(44)], [at + .8, y(-4)], [at + 1, y(0)], [END, y(0)], [END + .3, y(44)], [CYCLE, y(44)]], `<circle cx="${hx}" cy="226" r="15" fill="#e9b93c" stroke="${DARK}" stroke-width="2.500"/><circle cx="${hx}" cy="226" r="9" fill="none" stroke="#b98a1c" stroke-width="2.500"/>`) + '</g>';
        return (hit ? k.show([[0, at]], text(0)) + k.show([[at, END], [END, CYCLE]], text(1)) + k.show([[at, at + .25], [at + .45, at + .7], [at + .9, END]], ring) + coin + k.cut(`<path d="M${x - 10} 290L${hx - 40} 262L${hx - 14} 244L${hx} 240L${hx + 14} 246L${hx + 42} 264L${hx + 62} 290Z"/>`) : text(0)) +
          k.show([[at - .3, at + .5]], `<g stroke="${hit ? HOT : '#a89a80'}" stroke-width="3.500" stroke-linecap="round"><path d="M${x + 22} 286q35 14 70 0M${x + 34} 298q23 10 46 0"/></g>`); }).join('');
      // Dalga dedektörden çıkıp levhaların altından geçer
      const wave = pulses(k, 'M372 288H1310', HOT, 5, 3, [[2.4, 7.3, 0, 97]]), ping = [0, .4, .8].map(d => k.loop([[0, 'transform-origin:337px 277px;transform:scale(.4);opacity:.9'], [1.25, 'transform-origin:337px 277px;transform:scale(1.7);opacity:0']], `<ellipse cx="337" cy="277" rx="34" ry="13" fill="none" stroke="${HOT}" stroke-width="2.600"/>`, 'g', '', { p: 1.25, d })).join('');
      const cmd = label(X, 44, S, HOT, '$', 'font-weight="700"') + [...'apropos process'].map((c, i) => c === ' ' ? '' : k.show([[.4 + i * .11, END]], label(X + (i + 2) * CH, 44, S, i > 7 ? HOT : DARK, c, 'font-weight="700"'))).join('');
      return ping + wave + boards + cmd + blink(k, [[230.8, 134.8, 7.5], [260.8, 133.5, 7]], CAT, [.7, 3.5, 6.2, 8.8]);
    }),
    // Man bölümleri bir kitaplığın sekiz gözüdür: numara yoksa fener ilk bulunan sayfada durur, numara verilince o göze gider. Örnek (printf) görevdekilerden farklıdır.
    radyo: scene('radyo', 1520, 330, k => {
      const { rect, disc } = k, INK = '#efe6cf', DARK = '#24242a', S = 27, CH = S * .6, X = 34, END = 9.4;
      const mid = (x, y, t, size, c, w = 700) => label(x, y, size, c, t, `text-anchor="middle" font-weight="${w}"`), at = n => 657 + (n - 1) * 116.4;
      const shelf = ['komutlar', 'çağrılar', 'kütüphane', 'aygıtlar', 'dosya biçimi', 'oyunlar', 'çeşitli', 'yönetim'].map((t, i) => { const x = at(i + 1), on = { 1: [3, 5.8], 3: [6.9, END] }[i + 1];
        return mid(x, 37, i + 1, 19, DARK) + mid(x, 308, t, 14, INK, 600) + (on ? k.show([on], `<g fill="${YEL}"><g opacity=".2">${rect(x - 52, 48, 108, 242, 0, 0)}</g></g><rect x="${x - 54}" y="46" width="111" height="246" fill="none" stroke="${YEL}" stroke-width="5"/><g transform="translate(0 0)">${`<g fill="${YEL}">${rect(x - 33, 23, 66, 17, 0, 3)}</g>` + mid(x, 37, i + 1, 19, DARK)}</g>`) : ''); }).join('');
      // Işık konisi: önce arar, sonra bulduğu gözde durur
      const cone = (n, spans, o) => k.show(spans, `<polygon points="466,200 ${at(n) - 52},48 ${at(n) + 54},48 ${at(n) + 54},176 468,212" fill="#fff0b0" opacity="${o}"/>`);
      const beams = cone(1, [[2.2, 2.45], [3, 5.8]], .24) + cone(2, [[2.45, 2.7]], .18) + cone(3, [[2.7, 3], [6.9, END]], .24) + cone(2, [[6.6, 6.9]], .18) + cone(1, [[6.4, 6.6]], .18);
      const type = (y, t, from, span) => k.show([span], label(X, y, S, YEL, '$')) + [...t].map((c, i) => c === ' ' ? '' : k.show([[from + i * .1, span[1]]], label(X + (i + 2) * CH, y, S, c === '3' ? YEL : INK, c, 'font-weight="700"'))).join('');
      const say = (y, span, t) => k.show([span], label(X, y, 19, '#b9b3a2', t, 'font-weight="600"'));
      const owl = k.cut('<path d="M497 178L493 184L496 215L468 262L464 300L500 296L552 298L566 262L568 214L560 184L562 168L540 154L510 158Z"/>');
      const dust = [[540, 60], [580, 110], [420, 90], [500, 130], [350, 60], [560, 30]].map(([x, y], i) => k.loop([[0, 'transform:translate(0,0);opacity:0'], [2, 'transform:translate(10px,8px);opacity:.7'], [5, 'transform:translate(22px,26px);opacity:0']], `<circle cx="${x}" cy="${y}" r="1.900" fill="#f4e7bd"/>`, 'g', '', { p: 5, d: i * .8 })).join('');
      return beams + owl + shelf + dust + type(56, 'man printf', .5, [0, END]) + say(84, [3, END], 'printf(1), ilk bulunan') + type(126, 'man 3 printf', 4.9, [4.4, END]) + say(154, [6.9, END], 'printf(3), istenen') + k.lit(0, disc(466, 206, 8), { n: EVER, t: 2.5, c: '#fffbe0', o: .9 }) + blink(k, [[410.5, 187.5, 5.5], [427.8, 185.8, 5]], CAT, [1.2, 4.1, 7.5]) + blink(k, [[527, 207, 8], [552.5, 205.8, 7]], '#c9c6c2', [2.3, 5.3, 8.6]);
    }),
    // explainshell uzun komutu dilimler: suşi ustası her kesişte bir parçayı ayırır, altında ne işe yaradığı yazar. Komut simülasyonda da çalışır.
    ekmek: scene('ekmek', 1520, 330, k => {
      const { rect, poly } = k, DARK = '#24242a', BROWN = '#3a2415', INK = '#f2ecd8', E = 'animation-timing-function:ease-in-out', BACK = 9.3, GAP = 7;
      const mid = (x, y, t, size, c, w = 700) => label(x, y, size, c, t, `text-anchor="middle" font-weight="${w}"`);
      const EDGE = [284, 462, 572, 682, 868, 1242], CUT = [1.6, 3, 4.4, 5.8], PARTS = [['grep', 'eşleşen satırları göster'], ['-i', 'büyük küçük harf ayırma'], ['-n', 'satır numarasını da yaz'], ['started', 'aranan kelime'], ['/var/log/syslog', 'içinde aranacak dosya']];
      const dx = v => `transform:translateX(${v}px);${E}`;
      const roll = k.cut(rect(272, 92, 976, 126, 0, 0), '-zemin') + PARTS.map(([t, why], i) => {
        const l = EDGE[i], r = EDGE[i + 1], x = i ? i === 4 ? 1028 : (l + r) / 2 : 402, steps = [[0, dx(0)]];
        CUT.slice(0, i).forEach((c, j) => steps.push([c, dx(j * GAP)], [c + .35, dx((j + 1) * GAP)])); if (i) steps.push([BACK, dx(i * GAP)]); steps.push([CYCLE, dx(0)]);
        // Kesilen yüzde pirinç görünür
        const face = (at, u, s) => k.show([[at, BACK + .3]], `<path d="M${u} 102Q${u + s * 7} 157 ${u} 210" stroke="${DARK}" stroke-width="8"/><path d="M${u} 104Q${u + s * 7} 157 ${u} 208" stroke="#fbf7ea" stroke-width="4.500"/>`), done = (CUT[i] ?? CUT[3]) + .45, y = [262, 288, 314, 262, 262][i];
        const note = k.show([[done, BACK]], `<path d="M${x} 216V${y - 20}" stroke="${BROWN}" stroke-width="2.500" stroke-dasharray="3 5"/>` + mid(x - [22, 17, 0, 0, 0][i], y, why, 17, BROWN));
        return k.loop(steps, k.cut(rect(l, 94, r - l, 121, 0, 0)) + (i ? face(CUT[i - 1], l + 4, 1) : '') + (i < 4 ? face(CUT[i], r - 4, -1) : '') + mid(x, 168, t, 30, INK)) + note;
      }).join('');
      // Bıçak kediden çıkar, her sınıra iner ve yerine döner
      const at = (x, y, a = 0) => `transform-origin:268px 132px;transform:translate(${x}px,${y}px) rotate(${a}deg);${E}`, path = [[0, at(0, 0)], [.9, at(0, 0)]];
      CUT.forEach((c, i) => { const x = EDGE[i + 1] + i * GAP - 276; path.push([c - .3, at(x, -30, -8)], [c, at(x, 68, -8)], [c + .2, at(x, 68, -8)], [c + .5, at(x, -30, -8)]); }); path.push([7.2, at(0, 0)], [CYCLE, at(0, 0)]);
      const BLADE = '287,40 283,46 275,64 269,86 262,114 260,120 259,130 257,138 267,141 270,132 272,125 278,122 283,104 288,84 291,64 290,50';
      const knife = k.cut(poly('244,34 300,34 300,126 262,126 262,96 250,96'), '-zemin') + k.loop(path, `<path d="M263 134L253 162" stroke="${DARK}" stroke-width="13" stroke-linecap="round"/><path d="M263 134L253 162" stroke="#6b4429" stroke-width="8.500" stroke-linecap="round"/>` + k.cut(poly(BLADE)));
      const lamps = k.lit(0, [1, .85, .7, .55, .4].map(s => `<ellipse cx="760" cy="0" rx="${620 * s}" ry="${88 * s}" opacity=".3"/>`).join(''), { n: EVER, t: 5, c: '#ffcf8a', o: .13 });
      return lamps + roll + knife + k.cut('<path d="M226 126L262 118L272 124L272 142L262 152L244 152L228 146Z"/>') + blink(k, [[199.5, 99.3, 8], [230.5, 96.5, 7]], CAT, [.6, 2.6, 5.3, 8.4]);
    }),
    // Tanımadığın bir sunucudasın: karanlık depoda kedi feneriyle kolileri tarar, görevli uyur, rakun saklanır. Görev komutu olmadığı için yazı yalnızca sorudur.
    'depo-02': scene('depo-02', 1520, 330, k => {
      const { rect, disc } = k, E = 'animation-timing-function:ease-in-out', o = v => `opacity:${v}`;
      const night = k.loop([[0, o(.16)], [2.5, o(.05)], [5, o(.16)]], rect(0, 0, 1520, 330, 0, 0), 'g', 'fill="#0b1420"', { p: 5 });
      // Fener kolileri gezer: ışık aşağıdan yukarıya, uzağa ve geriye
      const beam = (pts, spans) => k.show(spans, `<polygon points="349,207 ${pts} 351,232" fill="${YEL}" opacity=".2"/>`);
      const beams = beam('568,30 704,30 704,150 634,150', [[2.4, 4.4]]) + beam('719,68 830,68 830,276 700,276', [[4.4, 6.4]]) + beam('300,30 534,20 534,140 440,150', [[6.4, 8.2]]);
      const what = [[540, 235, 0, 2.4, 38], [636, 98, 2.4, 4.4, 34], [765, 212, 4.4, 6.4, 34], [480, 100, 6.4, 8.2, 30], [540, 235, 8.2, CYCLE, 38]].map(([x, y, a, b, s]) => k.show([[a + .3, b]], label(x, y, s, YEL, '?', 'text-anchor="middle" font-weight="700" stroke="#24242a" stroke-width="5" paint-order="stroke"'))).join('');
      const asks = [['Kimim?', .4, 3.1], ['Hangi gruplardayım?', 3.4, 9.6]].map(([t, a, b]) => { const w = t.length * 12.6 + 32; return k.show([[a, b]], `<path style="fill:#f6eedb" stroke="#24242a" stroke-width="2.500" stroke-linejoin="round" d="M268 104L282 124L292 104Z"/><rect x="${280 - w / 2}" y="64" width="${w}" height="42" rx="10" fill="#f6eedb" stroke="#24242a" stroke-width="2.500"/><path d="M270 104.500H291" stroke="#f6eedb" stroke-width="4"/>` + label(280, 92, 21, '#24242a', t, 'text-anchor="middle" font-weight="700"')); }).join('');
      const zzz = [0, .9, 1.7].map((d, i) => k.loop([[0, 'transform:translate(0,0);opacity:0'], [.5, 'transform:translate(4px,-8px);opacity:1'], [2.5, 'transform:translate(26px,-46px);opacity:0']], label(1004, 74, 22 + i * 4, '#c9d6df', 'z', 'font-weight="700"'), 'g', '', { p: 2.5, d })).join('');
      const lamp = k.lit(0, disc(1042, 222, 60), { n: EVER, t: 2.5, o: .2 }) + k.lit(0, '<ellipse cx="1042" cy="223" rx="9" ry="13"/>', { n: EVER, t: 1.25, c: '#fff6c4', o: .8 });
      const eyes = k.show([[1.5, 1.66], [4.9, 5.06], [7.6, 7.76]], `<g fill="#3a3a40">${disc(1364.5, 204.8, 5)}${disc(1384, 213, 5)}</g>`);
      return night + beams + what + asks + zzz + lamp + eyes + k.lit(0, disc(351, 219, 8), { n: EVER, t: 2.5, c: '#fffbe0', o: .8 }) + blink(k, [[278.5, 180.5, 6.5], [303.8, 178, 5.5]], CAT, [1.2, 3.9, 6.6, 9]);
    }),

    // Lunapark aynaları: aynı soru, üç cevap. Aynadaki kim olduğun gücünü belirler; servis hesabı fare, sıradan kullanıcı kedi, root aslan.
    aynalar: scene('aynalar', 1520, 330, k => {
      const { disc } = k, DARK = '#3a2622', END = 9.4, KEY = .06, ASK = 'Ben kimim?', o = v => `opacity:${v}`;
      const oval = (x, y, rx, ry, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${more}/>`;
      const ARCH = '<path style="fill:inherit" d="M1131 235.500V108C1160 107 1172 78 1204.500 78C1237 78 1249 107 1278.500 108V235.500Z"/>';
      // cam, ayna ortası ve yarı boyu, tabela, gözler [x, y, rx, ry], göz kapağı rengi
      const MIRRORS = [
        [oval(453.7, 159, 45.5, 51.5), 454, 52, 608.5, 'www-data', 19, [[443.7, 166.7, 4, 4.4], [463.7, 166.7, 4, 4.4]], '#c4854a'],
        [oval(816.3, 158.7, 54.5, 70), 816, 70, 983, 'mert', 27, [[802.7, 155.9, 6.8, 6], [829.3, 155.9, 6.8, 6]], '#d98f48'],
        [ARCH, 1204, 80, 1386, 'root', 27, [[1187.3, 144.3, 7, 4.8], [1222.3, 144.3, 7, 4.8]], '#c98f4a']];
      const at = i => .3 + i * 3, lit = i => at(i) + 1.1;
      const blink = (eyes, c, times) => k.show(times.map(t => [t, t + .16]), eyes.map(([x, y, rx, ry]) => oval(x, y, rx, ry, `fill="${c}"`) + `<path d="M${x - rx} ${y + 1}Q${x} ${y + ry} ${x + rx} ${y + 1}" stroke="${DARK}" stroke-width="1.600"/>`).join(''));

      const mirrors = MIRRORS.map(([glass, x, half, px, name, size, eyes, lid], i) => {
        const t = lit(i), dim = i < 2 ? .42 : 0, next = i < 2 ? lit(i + 1) : END;
        // Karanlık cam: sırası gelince açılır, sıra ötekine geçince yarı kararır
        const shade = k.loop([[0, o(.96)], [t, o(.96)], [t + .35, o(0)], [next, o(0)], [next + .3, o(dim)], [END, o(dim)], [END + .4, o(.96)], [CYCLE, o(.96)]], glass, 'g', 'fill="#2f3b45"');
        const shine = `<g clip-path="${k.clip(glass.replace('style="fill:inherit" ', ''))}">` + k.show([[t, t + .7]], k.loop([[0, `transform:translateX(${-2 * half}px)`], [t, `transform:translateX(${-2 * half}px)`], [t + .7, `transform:translateX(${2 * half}px)`], [CYCLE, `transform:translateX(${2 * half}px)`]],
          `<polygon points="${x - 6},70 ${x + 26},70 ${x - 24},245 ${x - 56},245" fill="#ffffff" opacity=".55"/>`)) + '</g>';
        const step = .5 / name.length, plate = [...name].map((ch, n) => k.show([[t + .35 + n * step, END + .2]], label(px + (n - name.length / 2) * size * .6, 170.7 + size * .33, size, DARK, ch, 'font-weight="700"'))).join('');
        return blink(eyes, lid, [t + 1.1, t + 1.45]) + shade + shine + plate;
      }).join('');

      // Kedi her aynaya aynı soruyu sorar
      const bubble = [0, 1, 2].map(i => [...ASK].map((ch, n) => ch === ' ' ? '' : k.show([[at(i) + n * KEY, i < 2 ? at(i + 1) - .15 : END + .2]], label(184 + (n - ASK.length / 2) * 13.2, 149, 22, DARK, ch, 'font-weight="700"'))).join('')).join('');
      const wag = a => `transform-origin:219px 310px;transform:rotate(${a}deg);animation-timing-function:ease-in-out`;
      const tail = k.cut(k.poly('140,270 152,270 164,276 180,294 219,297 222,318 200,324 176,322 158,308 142,294'), '-zemin') +
        k.loop([[0, wag(0)], [.6, wag(7)], [1.25, wag(-2)], [1.9, wag(4)], [2.5, wag(0)]], k.cut(k.poly('144.500,284 147.500,276.500 157,276.700 171,289 178,299 190,304 218,300 224,304 224,318 200,322.500 179,319.500 164,308 154,294 146,291')), 'g', '', { p: 2.5 });
      const eye = blink([[305.7, 188.3, 5.4, 6.4]], '#d18a42', [.15, 2.6, 5.9, 8.8]);

      const bulbs = [[133, 37.3], [188, 25.7], [239.3, 6.7], [308.7, 4.7], [369, 21.3], [434, 27], [497.3, 22], [553.3, 5.7], [620, 6.7], [672, 23.7], [729, 32.3], [789.7, 32.3], [846.3, 23.7], [897.3, 7.3], [958, 5.7], [1013.7, 22], [1077, 27], [1142, 21.7], [1201.7, 4.7], [1280.7, 6], [1331.7, 25], [1387.3, 37.7], [1443.3, 42], [1496.7, 39.3]]
        .map(([x, y], i) => k.lit(i % 4 * .5, disc(x, y, 8.6), { n: EVER, t: 2, c: '#fffbe0', o: .85 }) + k.lit(i % 4 * .5, disc(x, y, 17), { n: EVER, t: 2, c: YEL, o: .22 })).join('');
      return tail + eye + bubble + mirrors + bulbs;
    }),

    // Pasaport kontrolü: kimlik sayfası uid ve gid'dir, gruplar tek tek basılan damgalardır. Memur standart olmayan damgayı sorar.
    pasaport: scene('pasaport', 1520, 330, k => {
      const { disc } = k, INK = '#3a2d28', END = 9.4, o = v => `opacity:${v}`;
      const fade = (from, body) => k.loop([[0, o(0)], [from, o(0)], [from + .08, o(1)], [END, o(1)], [END + .4, o(0)], [CYCLE, o(0)]], body);
      const type = (x, y, size, t, from, step, bold = 0) => [...t].map((ch, n) => k.show([[from + n * step, END + .2]], label(x + n * size * .6, y, size, INK, ch, bold ? 'font-weight="700"' : ''))).join('');
      const page = type(665, 118, 26, 'mert', .4, .08, 1) + type(601, 190, 24, 'uid=1004', .9, .06) + type(601, 224, 24, 'gid=1004', 1.5, .06) + type(601, 258, 24, 'groups=', 2, .06);

      // Damgalar: [yazı, x, y, açı, mürekkep, basılma anı]
      const STAMPS = [['4(adm)', 834, 76, -7, '#2f5f8a', 2.9], ['27(sudo)', 860, 127, 5, '#a23a35', 4.1], ['998(docker)', 844, 180, -4, '#2f5f8a', 5.3], ['1042(web)', 852, 235, 7, '#7a4a86', 6.5]];
      const ink = STAMPS.map(([t, x, y, a, c, at], i) => {
        const w = t.length * 11.4 + 18;
        return fade(at + .04, `<g transform="rotate(${a} ${x} ${y})" opacity=".88"><rect x="${x - w / 2}" y="${y - 18}" width="${w}" height="36" rx="${i === 1 ? 18 : 5}" stroke="${c}" stroke-width="3" fill="none"/><rect x="${x - w / 2 + 4.5}" y="${y - 13.5}" width="${w - 9}" height="27" rx="${i === 1 ? 13 : 2}" stroke="${c}" stroke-width="1.200" fill="none"/>${label(x, y + 6.3, 19, c, t, 'text-anchor="middle" font-weight="700"')}</g>`);
      }).join('');

      // Damga: tabanının ortası 1037,297; hedefe iner, basar, kenara çekilir, iş bitince yerine döner
      const to = (x, y, e = 'ease-in-out') => `transform:translate(${(x - 1037).toFixed(1)}px,${(y - 297).toFixed(1)}px);animation-timing-function:${e}`, home = to(1037, 297);
      const path = [[0, home], [2.3, home]];
      STAMPS.forEach(([, x, y, , , at]) => path.push([at - .16, to(x + 6, y - 26, 'ease-in')], [at, to(x, y + 8)], [at + .14, to(x, y + 8)], [at + .5, to(x + 168, y - 14)]));
      path.push([7.5, home], [CYCLE, home]);
      const BODY = '1038,175.500 1050,178 1059,185 1064,198 1060,215 1053,232 1052,256 1056,262 1092,269.500 1098,291 1094,302 1061,314 981.500,300 976.500,288 984,265.500 1015,256.500 1021,257 1025,232 1015,212 1012.500,196 1018,183 1027,177';
      const stamp = k.cut(k.poly('974,152 1112,152 1112,322 974,322'), '-zemin') + k.loop(path, k.cut(k.poly(BODY)));

      // Standart olmayan grup: damga işaretlenir, memur sorar
      const ask = fade(7.7, `<path style="fill:none" d="M786 238C786 208 818 202 856 204C900 206 922 222 918 244C914 266 880 270 846 268C808 266 786 258 788 232" stroke="${YEL}" stroke-width="4.500" stroke-linecap="round"/>`) +
        fade(7.7, `<path style="fill:#f6eedb" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round" d="M1118 84a25 23 0 1 1 22 34l12 14l-24 -18a25 23 0 0 1 -10 -30Z"/>${label(1141, 106, 32, INK, '?', 'text-anchor="middle" font-weight="700"')}`);

      const lid = (x, y, rx, ry, c, times) => k.show(times.map(t => [t, t + .16]), `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/><path d="M${x - rx} ${y + 1}Q${x} ${y + ry} ${x + rx} ${y + 1}" stroke="${INK}" stroke-width="1.600"/>`);
      const blinks = [1.2, 4.6, 7.4], eyes = lid(306.7, 179, 5.4, 6, '#dc9247', [.6, 3.4, 6.9, 9]) + lid(1161.7, 175, 6.8, 7, '#8f8078', blinks) + lid(1197.3, 176.7, 10.2, 7.6, '#8f8078', blinks);
      const wag = a => `transform-origin:194px 276px;transform:rotate(${a}deg);animation-timing-function:ease-in-out`;
      const tail = k.cut(k.poly('163,190 212,190 212,272.500 163,272.500'), '-zemin') + `<g clip-path="${k.clip(k.rect(120, 150, 100, 123.3, 0, 0))}">` +
        k.loop([[0, wag(0)], [.7, wag(6)], [1.6, wag(-8)], [2.5, wag(0)]], k.cut(k.poly('170,203 176,199 183,199 193,209 199,228 197,250 206,276 181,276 176.500,256 180,232 172,214')), 'g', '', { p: 2.5 }) + '</g>';
      const lamp = k.lit(0, disc(1318, 190.5, 9), { n: EVER, t: 5, c: '#fffbe0', o: .8 }) + k.lit(0, k.poly('1290,180 1342,209 1305,293 1190,293'), { n: EVER, t: 5, o: .14 });
      return tail + lamp + page + ink + ask + stamp + eyes;
    }),

    // Gece hanı: ışığı yanan her pencere açık bir oturumdur. Tahtadaki who çıktısı o anı gösterir, giden misafir bir sonraki çıktıda yoktur.
    han: scene('han', 1520, 330, k => {
      const END = 9.5, INK = '#2b211c', ROOM = '#1f2740', CLOTH = '#2b3554';
      // [kullanıcı, terminal, zaman, adres, pencerenin solu, ışığın yandığı ve söndüğü an]
      const GUESTS = [['mert', 'pts/0', '21:40', '10.10.20.4', 915.5, .3, END], ['selin', 'pts/1', '21:52', '10.10.20.11', 1128, 1, 5.7], ['can', 'pts/2', '22:05', '10.10.20.17', 1342, 1.7, END]];
      const COLS = [122, 232, 340, 436];

      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r + .4}" fill="${c}"/><path d="M${x - r} ${y + 1}Q${x} ${y + r} ${x + r} ${y + 1}" stroke="${INK}" stroke-width="1.300"/>`);
      const eyes = lid(978, 159.700, 4.600, '#d98a40', [2.2, 5, 8.4]) + lid(995.500, 159, 4.200, '#d98a40', [2.2, 5, 8.4]) + lid(1185.600, 123, 2.800, '#f1ede4', [2.7, 4.6]) + lid(1386.600, 137.200, 3.800, '#8a5a38', [3.6, 6.4, 8.9]) + lid(1412.600, 137, 3.800, '#8a5a38', [3.6, 6.4, 8.9]);
      const wag = a => `transform-origin:940px 200px;transform:rotate(${a}deg);animation-timing-function:ease-in-out`;
      const tail = k.cut(k.rect(927, 158, 26, 42, 0, 0), '-zemin') + `<g clip-path="${k.clip(k.rect(918, 150, 60, 50, 0, 0))}">` + k.loop([[0, wag(0)], [.7, wag(6)], [1.6, wag(-6)], [2.5, wag(0)]], k.cut(k.poly('931.500,169 934,163.500 940,162.500 945,167 946.500,176 943.500,187 944.500,194 947,200.500 934,200.500 933.500,192 936,181 936,174')), 'g', '', { p: 2.5 }) + '</g>' + k.cut(k.poly('946.500,200.500 951,192 958,185 968,180 968,200.500'));

      const dark = GUESTS.map(([, , , , x, on, off], i) => k.show([[0, on], [off, CYCLE]],
        (i ? '' : k.cut(k.rect(962, 199, 56, 9, 0, 0), '-zemin')) + `<rect x="${x}" y="77.500" width="113.500" height="122.500" fill="${ROOM}"/><path style="fill:${CLOTH}" d="M${x} 77.500h22q-3 48 -20 71q8 22 10 51.500h-12ZM${x + 113.5} 77.500h-22q3 48 20 71q-8 22 -10 51.500h12Z"/><rect x="${x - 7}" y="70" width="127.500" height="137" fill="#10152a" opacity=".3"/>`)).join('');
      const doors = GUESTS.map(([, tty, , , x, on, off]) => k.show([[on, off]], label(x + 57, 250, 21, YEL, tty, 'text-anchor="middle" font-weight="700"'))).join('');

      // Tahta: komut iki kez çalışır, her çıktı yalnızca o an ışığı yananları yazar
      const run = (from, to, guests, step) => [...'$ who'].map((ch, n) => k.show([[from + n * .09, to]], label(COLS[0] + n * 13.8, 85, 23, n ? '#f4f1e6' : ICE, ch, 'font-weight="700"'))).join('') +
        k.show([[from + .7, to]], ['kullanıcı', 'terminal', 'zaman', 'adres'].map((t, i) => label(COLS[i], 113, 16, ICE, t)).join('')) +
        guests.map((g, i) => k.show([[from + .8 + i * step, to]], g.slice(0, 4).map((t, c) => label(COLS[c], 145 + i * 32, 22, c ? '#f4f1e6' : YEL, t)).join(''))).join('');
      const board = run(2.3, 6.4, GUESTS, .5) + run(6.6, END, [GUESTS[0], GUESTS[2]], .1);

      const lamp = k.lit(0, k.poly('856,110 876,110 874,137 859,137'), { n: EVER, t: 3.4, c: '#ffe9a0', o: .5 }) + k.lit(0, k.disc(865, 126, 34), { n: EVER, t: 3.4, o: .13 });
      return tail + eyes + dark + doors + lamp + board;
    }),

    // Aslanın fermanı: root yetkisi yalnızca yazılı komut için ödünç verilir. Taç o komutta iner, listede olmayanda geri kalkar.
    saray: scene('saray', 1520, 330, k => {
      const INK = '#3a2d28', END = 9.1, OPEN = [.3, 1.7], SHUT = [9.3, 9.95], FAR = -758;
      const roll = v => `transform:translateX(${v}px);animation-timing-function:ease-in-out`;
      const steps = v => [[0, roll(v)], [OPEN[0], roll(v)], [OPEN[1], roll(0)], [SHUT[0], roll(0)], [SHUT[1], roll(v)], [CYCLE, roll(v)]];

      // Kâğıt, silindirin geçtiği yere kadar görünür: pencere silindirle gider, resim yerinde kalır
      const paper = k.loop(steps(FAR), `<g clip-path="${k.clip(k.rect(407, 30, 776, 180, 0, 0))}">${k.loop(steps(-FAR), k.cut(k.rect(407, 38, 776, 162, 0, 0)))}</g>`);
      const roller = k.loop(steps(FAR), k.cut(k.poly('1176,9 1183,6.500 1190,9 1192.500,17 1190,27 1201.500,31 1202.500,37 1198,40 1198,195 1202,199 1200,205 1190,209 1192.500,221 1190,228 1183,230.500 1176,228 1174,220 1176.500,209 1166,205 1164.500,199 1169,195 1169,40 1165,36 1166,31 1177,27 1174,17')));
      const open = k.cut(k.rect(406, 0, 803, 233, 0, 0), '-zemin') + paper + roller;

      const type = (x, y, size, t, from, to, c = INK) => [...t].map((ch, n) => k.show([[from + n * .06, to]], label(x + n * size * .6, y, size, c, ch, 'font-weight="700"'))).join('');
      // Kuralın parçaları: [yazı, açıklama, x, renk, an]
      const PARTS = [['(root)', 'kimin yetkisiyle', 440, '#2f5f8a', 2.9], ['NOPASSWD:', 'parola sorulmaz', 640, '#7a4a86', 3.6], ['/usr/bin/apt update', 'izin verilen komut', 846, '#a23a35', 4.3]];
      const rule = k.show([[2.5, END]], PARTS.map(([t, , x]) => label(x, 112, 26, INK, t, 'font-weight="700"')).join('')) +
        PARTS.map(([t, why, x, c, at]) => k.show([[at, END]], `<path d="M${x} 120H${x + t.length * 15.6}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>` + label(x, 142, 19, c, why))).join('');
      const tryIt = (cmd, word, c, from, to) => type(440, 180, 22, cmd, from, to) + k.show([[from + 1.2, to]], label(846, 180, 22, c, word, 'font-weight="700"'));
      const text = type(440, 74, 22, '$ sudo -l', 1.8, END) + rule + tryIt('$ sudo apt update', 'root olarak çalıştı', '#2f7a45', 5, 7) + tryIt('$ sudo cat /etc/shadow', 'listede yok', '#a23a35', 7.1, END);

      const at = (x, y, r, e = 'ease-in-out') => `transform-origin:1281px 118px;transform:translate(${x}px,${y}px) rotate(${r}deg);animation-timing-function:${e}`;
      const crown = k.cut(k.rect(1252, 88, 62, 55, 0, 0), '-zemin') + k.loop([[0, at(0, 0, 0)], [1.5, at(0, -5, 4)], [3, at(0, 0, 0)], [4.5, at(0, -5, 4)], [6, at(0, -2, 0, 'ease-in')], [6.35, at(-10, 25, -10)], [7.4, at(-10, 25, -10, 'ease-out')], [7.8, at(0, -8, 6)], [8.6, at(0, 0, 0)], [CYCLE, at(0, 0, 0)]],
        k.cut(k.poly('1258,97 1262,95 1264.500,98 1264,103 1269,99.500 1273,101 1273,106 1280,106 1282.500,98 1286,95.500 1289,98 1288.500,106 1292,110 1293,107 1297,106.500 1298.500,110 1297,115 1301.500,111 1306,110.500 1309,114 1307,118 1303,120 1296,136.500 1284,136 1268,131 1258.500,124 1259,104')));

      const lid = (x, y, rx, c, times) => k.show(times.map(t => [t, t + .16]), `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * .9}" fill="${c}"/><path d="M${x - rx} ${y + 1}Q${x} ${y + rx} ${x + rx} ${y + 1}" stroke="${INK}" stroke-width="1.400"/>`);
      const eyes = lid(304.500, 72, 5.4, '#d79a50', [2.1, 5.6, 8.8]) + lid(328.500, 72, 3.6, '#d79a50', [2.1, 5.6, 8.8]) + lid(1247.600, 165, 4, '#e39d52', [1.1, 4.1, 6.9, 9.2]) + lid(1265.500, 169.300, 5.6, '#e39d52', [1.1, 4.1, 6.9, 9.2]);
      const wag = a => `transform-origin:1326px 272px;transform:rotate(${a}deg);animation-timing-function:ease-in-out`;
      const tail = k.cut(k.poly('1331,189 1364,189 1364,268 1327,268 1326,240'), '-zemin') + k.loop([[0, wag(0)], [.7, wag(5)], [1.6, wag(-5)], [2.5, wag(0)]], k.cut(k.poly('1324,264 1333,259 1339,250 1339,236 1334,218 1335,205 1342,197 1350,195 1355.500,200 1354,206 1347,211 1346.500,222 1351,238 1350,256 1343,267 1331,275 1324,275')), 'g', '', { p: 2.5 });
      return tail + open + text + crown + eyes;
    }),

    // Sisli istasyon: peronlar birbirine benzer, sade prompt yer söylemez. hostname çalışınca sis açılır ve tabela makinenin adını gösterir.
    istasyon: scene('istasyon', 1520, 330, k => {
      const INK = '#3a2d28', FOG = '#dad9e5';
      const o = (v, e = 'ease-in-out') => `opacity:${v};animation-timing-function:${e}`;
      // [ad, prompt'un geldiği an, sisin açıldığı ve sahnenin kapandığı an]
      const STOPS = [['web01', .2, 2.3, 4.9], ['db01', 5.8, 7.7, 9.8]];
      const names = STOPS.map(([t, from, , to]) => k.show([[from, to]], label(1071, 133, 62, '#2f4a74', t, 'text-anchor="middle" font-weight="700"'))).join('');
      const panel = STOPS.map(([t, from, clear, to]) => k.show([[from, to]], label(116, 116, 32, '#f4f1e6', '$', 'font-weight="700"')) +
        [...'hostname'].map((ch, n) => k.show([[from + .8 + n * .09, to]], label(154.4 + n * 19.2, 116, 32, '#f4f1e6', ch, 'font-weight="700"'))).join('') +
        k.show([[from + .1, from + .4], [from + .6, from + .8]], `<rect x="154" y="90" width="17" height="31" fill="${YEL}"/>`) +
        k.show([[clear - .4, to]], label(116, 161, 32, YEL, t, 'font-weight="700"'))).join('');

      // Tabelanın sisi yalnızca adı örter, yol sisi istasyondan ayrılınca bütün peronu kaplar
      const puff = (list, more = '') => `<g fill="${FOG}" style="filter:blur(9px)">${list.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join('')}${more}</g>`;
      const veil = k.loop([[0, o(1)], [1.9, o(1)], [2.9, o(0)], [4.5, o(0)], [5, o(1)], [7.3, o(1)], [8.3, o(0)], [9.4, o(0)], [9.9, o(1)], [CYCLE, o(1)]],
        k.loop([[0, 'transform:translateX(-7px);animation-timing-function:ease-in-out'], [2.5, 'transform:translateX(7px);animation-timing-function:ease-in-out'], [5, 'transform:translateX(-7px)']],
          puff([[930, 95, 95, 66], [1040, 82, 110, 62], [1150, 92, 110, 66], [1215, 120, 62, 62], [980, 140, 105, 54], [1110, 146, 115, 52], [908, 130, 56, 58]], '<rect x="872" y="26" width="398" height="154" rx="30"/>'), 'g', '', { p: 5 }));
      const ride = k.loop([[0, o(0)], [4.6, o(0)], [5, o(1)], [5.6, o(1)], [6.1, o(0)], [CYCLE, o(0)]], `<g clip-path="${k.clip(k.rect(790, 0, 730, 330, 0, 0))}">` + puff([[850, 160, 60, 170]], '<rect x="815" y="-30" width="760" height="390"/>') +
        [[60, 900], [118, 1120], [176, 960], [232, 1230], [284, 1040]].map(([y, x], i) => k.loop([[0, 'transform:translateX(0px)'], [4.6 + i * .06, 'transform:translateX(420px)'], [5.9 + i * .06, 'transform:translateX(-620px)'], [CYCLE, 'transform:translateX(-620px)']], `<path d="M${x} ${y}h190" stroke="#f3f2f8" stroke-width="5" stroke-linecap="round" fill="none"/>`)).join('') + '</g>');

      // Kedi uykulu durur, ad görününce gözleri açılır
      const eye = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5.400" ry="5" fill="#f3d765" stroke="${INK}" stroke-width="1.400"/><ellipse cx="${x + 1}" cy="${y}" rx="2.300" ry="3.800" fill="${INK}"/>`;
      const awake = k.show([[2.4, 3.6], [3.76, 4.9], [7.8, 9.1], [9.26, 9.7]], eye(600, 128.500) + eye(615.500, 128));
      const lid = (x, r) => k.show([1, 4, 6.8, 9].map(t => [t, t + .16]), `<ellipse cx="${x}" cy="198" rx="${r}" ry="${r}" fill="#b7aba3"/><path d="M${x - r} 199Q${x} ${198 + r} ${x + r} 199" stroke="${INK}" stroke-width="1.400"/>`);
      const turn = (x, y, a) => `transform-origin:${x}px ${y}px;transform:rotate(${a}deg);animation-timing-function:ease-in-out`;
      const tail = k.cut(k.rect(528, 116, 21, 46, 0, 0), '-zemin') + k.loop([[0, turn(541, 162, 0)], [.8, turn(541, 162, 5)], [1.7, turn(541, 162, -4)], [2.5, turn(541, 162, 0)]], k.cut(k.poly('530,122 533,117.500 539,118.500 544,125 546,135 542,147 543,162 535,162 532.500,152 535,138 535.500,129')), 'g', '', { p: 2.5 });
      const wave = [[0, 0], [3.9, 0], [4.1, -14], [4.35, 10], [4.6, -14], [4.85, 0], [CYCLE, 0]].map(([t, a]) => [t, turn(1288, 222, a)]);
      const paddle = k.cut(k.rect(1261, 150, 45, 62.5, 0, 0), '-zemin') + k.loop(wave, k.cut(k.poly('1264.500,175 1267,164.500 1274,158 1283.500,155.500 1293,158 1300,165 1302.500,175 1300,185 1291,193 1293,213.500 1286,213.500 1283,194 1273,191.500 1266,184')));
      return tail + awake + names + veil + paddle + lid(1332.700, 5.8) + lid(1357.500, 7) + ride + panel;
    }),

    // Denizaltı: gövdedeki ekran uname -a satırını sırayla okur. Kernel, geminin motorudur; sıra release'e gelince motor dairesi parlar.
    denizalti: scene('denizalti', 1520, 330, k => {
      const INK = '#3a2d28', PALE = '#e9ecea', END = 9.5, W = 13.2;
      // [parça, sütun, satırın y'si, açıklama, yandığı ve söndüğü an]
      const PARTS = [['Linux', 0, 176, 'kernel adı', 1.6, 2.5], ['db02', 6, 176, 'makinenin adı', 2.5, 3.4], ['5.10.0-28-amd64', 11, 176, 'kernel release: çalışan kernel\'ın sürümü', 3.4, 5.9], ['#1 SMP Debian 5.10.209-2', 0, 205, 'kernel version: derleme bilgisi', 5.9, 7.1], ['x86_64', 25, 205, 'işlemci mimarisi', 7.1, 8], ['GNU/Linux', 32, 205, 'işletim sistemi', 8, 9.1]];
      const X = 572, panel = [...'$ uname -a'].map((ch, n) => k.show([[.3 + n * .07, END]], label(X + n * W, 146, 22, PALE, ch, 'font-weight="700"'))).join('') +
        k.show([[1.2, END]], PARTS.map(([t, c, y]) => label(X + c * W, y, 22, PALE, t)).join('')) +
        PARTS.map(([t, c, y, why, on, off]) => k.show([[on, off]], `<rect x="${X + c * W - 5}" y="${y - 19}" width="${t.length * W + 10}" height="26" rx="4" fill="${YEL}"/>` + label(X + c * W, y, 22, INK, t, 'font-weight="700"') + label(X, 245, 22, YEL, why))).join('');

      // Balıklar gemiyi geçer, kulenin arkasından dolanır
      const swim = (dy, d) => k.loop([[0, 'transform:translateX(-380px)'], [CYCLE, 'transform:translateX(1330px)']], k.loop([[0, `transform:translateY(0px);animation-timing-function:ease-in-out`], [d / 2, `transform:translateY(${dy}px);animation-timing-function:ease-in-out`], [d, 'transform:translateY(0px)']], dy > 0
        ? k.cut(k.poly('273,11 285,17 297,18 312,12 316,7 328,14 342,17 352,26 340,34 326,39 314,36 304,35 293,29 276,34 281,24')) : k.cut(k.poly('213,37 223,44 236,42 242,35 250,39 260,41 268,48 258,54 247,57 236,54 222,49 213,54 217,46')), 'g', '', { p: d }));
      const fish = k.cut(k.rect(203, 0, 156, 62, 0, 0), '-zemin') + swim(5, 2) + swim(-4, 2.5) + k.cut(k.poly('943,66 951,58 972,16 988,10 992,0 1070,0 1070,10 1090,14 1098,28 1106,56 1116,66'));

      // Pervane yandan dönerken kanatlar kısalıp uzar
      const turn = v => `transform-origin:117px 190px;transform:scaleY(${v});animation-timing-function:ease-in-out`;
      const prop = k.cut(k.rect(94, 111, 40, 158, 0, 0), '-zemin') + k.loop([[0, turn(1)], [.25, turn(.12)], [.5, turn(1)]], k.cut(k.poly('112,116.500 121,118 129,131 130,148 122,166 122,182 112,180 105,155 103,134 107,121')) + k.cut(k.poly('112,198 126,204 129,220 128,245 124,260 116,264 105,259 99,244 101,225 108,212')), 'g', '', { p: .5 }) +
        k.cut(k.poly('91,191 98,183 106,178.500 122,175.500 134,178 134,208 122,207 106,203 97,198'));
      const bubbles = [0, .7, 1.3, 2.1, 2.6].map((d, i) => k.loop([[0, 'opacity:0;transform:translate(0px,0px)'], [.3, 'opacity:.75;transform:translate(-8px,-6px)'], [3, `opacity:0;transform:translate(${-46 - i * 9}px,${-88 - i * 14}px)`]], `<circle cx="${92 - i * 3}" cy="${172 + i * 13}" r="${3 + i % 3 * 1.5}" stroke="#cfe9ec" stroke-width="1.800" fill="none"/>`, 'g', '', { p: 3, d })).join('');

      const fire = k.lit(0, k.disc(366, 209, 13), { n: EVER, t: 1.3, c: '#fff0a8', o: .6 }) + k.show([[3.4, 5.9]], k.lit(0, k.disc(399, 190, 78), { n: EVER, t: .9, c: '#ff9a3c', o: .42 }) + `<circle cx="399" cy="190" r="87" stroke="${YEL}" stroke-width="6" fill="none"/>`);
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${c}"/><path d="M${x - r} ${y + 1}Q${x} ${y + r} ${x + r} ${y + 1}" stroke="${INK}" stroke-width="1.300"/>`);
      const eyes = lid(425, 171.500, 3.6, '#8a5a38', [1.8, 5, 8.3]) + lid(441.500, 171.500, 3.8, '#8a5a38', [1.8, 5, 8.3]) + lid(1314, 161, 4.8, '#e0984a', [.9, 4.2, 7.3, 9.3]) + lid(1330.300, 159.300, 4.6, '#e0984a', [.9, 4.2, 7.3, 9.3]);
      return fish + prop + bubbles + fire + eyes + panel;
    }),

    // Şifreli kilit: üç halka kernel release'in üç parçası. Sürüm aynı kalırken derleme numarası artar, düzeltme gelince kilit kapanır.
    kilit: scene('kilit', 1520, 330, k => {
      const INK = '#3a2d28', E = 'animation-timing-function:ease-in-out', END = 9.2, inside = (shape, body) => `<g clip-path="${k.clip(shape)}">${body}</g>`;
      const slide = (frames, body) => k.loop([[0, `transform:translate(0px,0px);${E}`], ...frames.map(([t, x, y]) => [t, `transform:translate(${x}px,${y}px);${E}`]), [CYCLE, 'transform:translate(0px,0px)']], body);
      const mid = (x, y, size, c, t) => label(x - t.length * size * .3, y, size, c, t, 'font-weight="700"');

      // Kilidin kolu: 30 numaralı derlemede deliklere girer
      const shut = [[5.6, 0, 0], [6.1, -112, 0], [9.3, -112, 0], [9.8, 0, 0]];
      const shackle = k.cut(k.rect(985, 50, 303, 221, 0, 0) + k.rect(1000, 290, 290, 30, 0, 0), '-zemin') +
        slide(shut, '<ellipse cx="1118" cy="304" rx="122" ry="7" fill="#5d3c28" opacity=".3"/>') +
        inside('<rect x="947" y="40" width="360" height="235"/><ellipse cx="947" cy="85" rx="9" ry="26"/><ellipse cx="947" cy="244" rx="9" ry="26"/>',
          slide(shut, k.cut('<path clip-rule="evenodd" d="M1010 61H1170C1235 61 1275 105 1275 164S1235 267 1170 267H1010C993 267 993 221 1010 221H1021L1027 240H1041L1048 221H1172C1207 221 1229 200 1229 164S1207 107 1172 107H1048L1041 97H1027L1021 107H1010C993 107 993 61 1010 61Z"/>')));

      // Rakun, kilit kapanınca tezgâhın arkasına iner
      const thief = k.cut(k.rect(1287, 162, 138, 122, 0, 0), '-zemin') +
        inside(k.rect(1280, 150, 150, 121, 0, 0), slide([[6.3, 0, 0], [6.5, 0, -6], [6.9, 0, 112], [9.3, 0, 112], [9.8, 0, 0]], k.cut(k.poly('1300,240 1307,222 1322,208 1320,190 1324,180 1336,182 1345,174 1370,172 1392,184 1408,188 1406,206 1414,236 1404,250 1418,272 1312,272 1324,256 1309,244')))) +
        k.show([[0, 6.6], [9.7, CYCLE]], k.cut(k.poly('1294,276 1296,266 1306,263 1321,266 1318,276 1306,279') + k.poly('1371,276 1374,266 1386,264 1399,268 1394,277 1382,280')));

      // Halkalardaki yazılar. Ortadaki derleme numarası döner: 28, 29, 30
      const drum = inside('<path d="M611 100H704Q696 166 704 231H611Q602 166 611 100Z"/>', slide([[3.9, 0, 0], [4.4, 0, 130], [4.9, 0, 130], [5.4, 0, 260], [9.3, 0, 260], [9.8, 0, 0]], [28, 29, 30].map((n, i) => mid(654, 172 - i * 130, 54, INK, '' + n) + mid(654, 212 - i * 130, 19, '#8a3431', 'derleme')).join('')));
      const rings = mid(487, 167, 31, INK, '5.10.0') + mid(487, 212, 19, INK, 'sürüm') + mid(799, 166, 25, INK, 'amd64') + mid(799, 212, 19, INK, 'mimari') + drum;
      const hot = (spans, x, y, w) => k.show(spans, `<rect x="${x}" y="${y}" width="${w}" height="152" rx="5" stroke="${YEL}" stroke-width="6" fill="none"/>`);
      const marks = hot([[1.4, 2.2]], 416, 90, 148) + hot([[2.2, 3], [3.9, 6.3]], 600, 90, 108) + hot([[3, 3.8]], 746, 90, 110);

      const say = [...'$ uname -r'].map((c, i) => k.show([[.3 + i * .07, END]], label(24 + i * 14.4, 44, 24, INK, c, 'font-weight="700"'))).join('') +
        k.show([[1.1, 3.9]], label(24, 76, 24, INK, '5.10.0-28-amd64', 'font-weight="700"')) + k.show([[6.3, END]], label(24, 76, 24, INK, '5.10.0-30-amd64', 'font-weight="700"'));
      const note = (spans, c, a, b) => k.show(spans, label(1292, 60, 24, INK, a) + label(1292, 92, 24, c, b, 'font-weight="700"'));
      const notes = note([[2.2, 5.4]], '#8f2f2b', 'eski derleme', 'açık duruyor') + note([[6.1, END]], '#24553a', 'yeni derleme', 'düzeltme geldi');

      // Kedi: kuyruk ve göz
      const wag = a => `transform-origin:219px 241px;transform:rotate(${a}deg);${E}`;
      const cat = k.cut(k.poly('170,158 210,158 210,220 216,230 215,247 205,250 180,240'), '-zemin') + k.loop([[0, wag(0)], [.6, wag(-6)], [1.8, wag(5)], [2.5, wag(0)]], k.cut(k.poly('174,160 190,158 202,170 206,190 204,215 212,228 219,231 218,247 200,245 188,226 185,190 175,174')), 'g', '', { p: 2.5 }) +
        k.show([[1.2, 1.36], [4.6, 4.76], [7.6, 7.76]], '<ellipse cx="304" cy="144.500" rx="5" ry="6" fill="#e39a4d"/><path d="M299.500 145Q304 149 308.500 145" stroke="#3a2d28" stroke-width="1.500"/>');
      return shackle + thief + rings + marks + say + notes + cat;
    }),

    // Köstebek yuvası: karanlıkta kalan kedi pwd yazar, lambalar kökten başlayıp onun odasına kadar sırayla yanar.
    yuva: scene('yuva', 1520, 330, k => {
      const PALE = '#fff3d6', END = 9.4, OUT = '/var/log/nginx', X = 470, W = 15.6;
      const at = (dx, pts) => pts.split(' ').map(p => { const [x, y] = p.split(','); return `${(dx + x / 3).toFixed(1)},${(y / 3).toFixed(1)}`; }).join(' ');
      // [odanın sınırı, lamba x, tabela x, tabelada yazan, yolun kaçıncı harfinden, yandığı an]
      const ROOMS = [
        [at(90, '445,38 620,38 625,180 650,215 740,225 870,262 950,310 1000,385 1030,455 1060,478 1095,480 1095,690 1030,700 985,765 920,820 820,862 620,884 410,868 290,820 230,740 213,660 185,560 210,440 225,380 290,310 345,265 420,228 445,180'), 249, 332, '/', 0, 2],
        [at(90, '1095,480 1150,472 1185,400 1230,330 1310,275 1450,235 1560,218 1680,238 1730,240 1830,290 1890,350 1930,450 1955,478 2005,480 2005,690 1945,700 1910,770 1860,820 1780,860 1660,868 1560,884 1350,866 1230,815 1190,740 1165,700 1095,690'), 532, 618, 'var', 1, 3],
        [at(740, '55,480 120,470 150,420 180,350 260,285 440,235 545,217 620,235 730,242 830,305 900,370 940,460 970,480 1015,480 1015,690 935,700 905,770 840,830 740,868 500,882 330,862 215,800 165,720 130,695 55,690'), 842, 930, 'log', 5, 4],
        [at(740, '1015,480 1070,470 1100,400 1180,300 1290,260 1380,237 1480,216 1560,230 1640,237 1720,265 1800,325 1850,400 1865,480 1890,580 1880,680 1840,770 1780,830 1690,865 1480,884 1370,862 1280,850 1180,810 1120,740 1080,695 1015,690'), 1155, 1243, 'nginx', 9, 5]];
      const mid = (x, y, size, c, t) => label(x - t.length * size * .3, y, size, c, t, 'font-weight="700"');

      const wag = a => `transform-origin:1289px 266px;transform:rotate(${a}deg);animation-timing-function:ease-in-out`;
      const tail = k.cut(k.rect(1291, 211, 22, 42, 0, 0), '-zemin') + k.loop([[0, wag(0)], [.6, wag(-5)], [1.8, wag(6)], [2.5, wag(0)]], k.cut(k.poly('1290,255 1294,240 1291,222 1298,214 1309,214 1311,222 1304,230 1305,246 1301,262 1290,271')), 'g', '', { p: 2.5 });

      const rooms = ROOMS.map(([shape, lx, sx, name, , on]) =>
        k.show([[on, END]], mid(sx, 138, 30, PALE, name) + k.lit(0, `<circle cx="${lx}" cy="133" r="24" style="filter:blur(9px)"/>`, { n: EVER, t: 1.6 + on / 10, c: '#ffd873', o: .7 })) +
        k.loop([[0, 'opacity:.82'], [on, 'opacity:.82'], [on + .25, 'opacity:0'], [END, 'opacity:0'], [CYCLE - .1, 'opacity:.82'], [CYCLE, 'opacity:.82']], `<polygon points="${shape}" fill="#17110e" stroke="#17110e" stroke-width="7" stroke-linejoin="round"/>`)).join('');

      // Karanlıkta köstebeğin baret lambası ve kedinin gözleri görünür
      const dark = on => [[0, on], [END + .3, CYCLE]];
      const beam = k.show(dark(4), '<path d="M896 172L1000 152V208Z" style="fill:#ffe9a0;opacity:.3;filter:blur(7px)"/><circle cx="894" cy="172" r="7" fill="#fff0b4"/>');
      const eye = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4.600" ry="5.600" fill="#f4f1e6"/><circle cx="${x - 1}" cy="${y}" r="2.400" fill="#1d1a1c"/>`;
      const eyes = k.show([[0, 1.1], [1.26, 3.4], [3.56, 5], [END + .3, CYCLE]], eye(1230.3, 201) + eye(1247.7, 204.5));
      const lids = k.show([[6.2, 6.36], [8.3, 8.46]], [[1230.3, 201], [1247.7, 204.5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="6" fill="#e39a4d"/><path d="M${x - 4.5} ${y + 1}q4.500 4 9 0" stroke="#3a2d28" stroke-width="1.500"/>`).join(''));

      const term = [...'$ pwd'].map((c, i) => k.show([[.4 + i * .1, END]], label(X + i * W, 28, 26, PALE, c))).join('') + k.show([[1.4, END]], label(X, 58, 26, PALE, OUT)) +
        ROOMS.map(([, , , name, i, on], n) => k.show([[on, n < 3 ? on + 1 : END]], label(X + i * W, 58, 26, YEL, name, 'font-weight="700"'))).join('');
      return tail + rooms + beam + eyes + lids + term + k.show([[2, END]], mid(332, 190, 22, '#3a2d28', 'kök dizin')) + k.show([[5.3, END]], mid(1243, 54, 26, YEL, 'buradasın'));
    }),

    // Tiyatro: ps yalnızca perdenin önündeki kediyi görür, ps aux perdeyi açıp arkada çalışan servisleri gösterir.
    tiyatro: scene('tiyatro', 1520, 330, k => {
      const PALE = '#fff3d6', INK = '#3a2d28', END = 9.3, E = 'animation-timing-function:ease-in-out';
      const at = (dx, pts) => pts.split(' ').map(p => { const [x, y] = p.split(',').map(Number); return `${dx + x / 4},${y / 4}`; }).join(' ');

      // Perde: sağdaki kumaş iki yana kullanılır, kapanınca ortaya kadar uzar ve ayakları da örter
      const cloth = k.poly('1185,0 1520,0 1520,226 1250,227 1236,228 1216,224 1204,224 1190,222 1181,222 1185,120');
      const drape = (ox, open, shut, body) => { const v = (x, y) => `transform-origin:${ox}px 0px;transform:scale(${x},${y});${E}`; return k.loop([[0, v(shut, 1.12)], [3.9, v(shut, 1.12)], [5, v(open, 1.01)], [END, v(open, 1.01)], [CYCLE, v(shut, 1.12)]], body); };
      const curtain = drape(0, 1.075, 2.28, `<g transform="translate(1520 0) scale(-1 1)">${k.cut(cloth)}</g>`) + drape(1520, 1, 2.28, k.cut(cloth));

      // Kedi perdenin önünde kalır
      const wag = a => `transform-origin:245.5px 193px;transform:rotate(${a}deg);${E}`;
      const cat = k.loop([[0, wag(0)], [.6, wag(-6)], [1.8, wag(6)], [2.5, wag(0)]], k.cut(k.poly(at(180, '168,555 190,535 225,545 255,585 262,640 255,700 295,765 255,805 235,780 215,690 212,610 180,580'))), 'g', '', { p: 2.5 }) +
        k.cut(k.poly(at(180, '280,748 350,718 430,710 455,680 440,648 388,645 385,620 420,590 408,540 425,535 435,500 515,468 555,485 575,495 590,525 655,522 645,550 615,580 645,625 640,660 585,695 588,760 555,850 555,950 575,965 575,993 530,995 505,930 495,885 485,940 500,965 480,982 445,975 430,900 395,930 410,995 405,1015 365,1017 320,950 305,915 275,965 292,990 270,1005 240,1000 228,920 240,850 240,780')));
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${c}"/><path d="M${x - r} ${y + 1}Q${x} ${y + r} ${x + r} ${y + 1}" stroke="${INK}" stroke-width="1.300"/>`);

      // Kulis ekibi çalışırken: saatin kolları döner, baret lambası yanar, gözler kırpılır
      const hand = (len, w, p) => k.loop([[0, 'transform-origin:849.3px 133.2px;transform:rotate(0deg)'], [p, 'transform-origin:849.3px 133.2px;transform:rotate(360deg)']], `<path d="M849.300 133.200V${133.2 - len}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`, 'g', '', { p });
      const crew = '<circle cx="849.300" cy="132.500" r="12.500" fill="#f4ecd8"/>' + hand(8, 2.4, 10) + hand(12, 1.6, 2) + k.lit(0, k.disc(1075, 88, 10), { n: EVER, t: 1.4, c: '#fff2b0', o: .8 }) +
        [[480, 65, 4.5, '#a9703f'], [507, 64, 4.5, '#a9703f']].map(([x, y, r, c]) => lid(x, y, r, c, [6.1, 8.4])).join('') + [[700, 125.7], [724.5, 125.7]].map(([x, y]) => lid(x, y, 7, '#b5aea6', [5.7, 7.6])).join('') + lid(896, 71, 3.6, '#efece4', [6.6, 8.9]);

      // Seçeneksiz ps, sonra ps aux
      const X = 620, W = 14.4, row = (y, c, t) => label(X, y, 24, c, t, 'font-weight="700"');
      const type = (from, end, cmd) => [...cmd].map((c, i) => k.show([[from + i * .09, end]], label(X + i * W, 40, 24, PALE, c, 'font-weight="700"'))).join('');
      const term = type(.3, 2.8, '$ ps') + k.show([[1, 2.8]], row(72, PALE, '1311 pts/0 bash') + row(108, YEL, 'yalnızca bu terminal')) + type(2.9, END, '$ ps aux') + k.show([[7, END]], label(934, 40, 24, YEL, 'servisler: TTY ?', 'font-weight="700"'));
      const plate = (x, t, on) => k.show([[on, END]], label(x - t.length * 5.7, 313, 19, INK, t, 'font-weight="700"'));
      const plates = plate(504, 'systemd 1', 5) + plate(705, 'sshd 688', 5.5) + plate(903, 'cron 731', 6) + plate(1100, 'mysqld 911', 6.5) + k.show([[1, END]], label(216, 313, 19, PALE, 'bash 1311', 'font-weight="700"'));
      return crew + curtain + cat + lid(331, 152, 4, '#e39a4d', [1.7, 4.4, 7.9]) + plates + term;
    }),

    // Kış kampı: her process çantasında ortam değişkenleriyle gelir; env çantayı tek tek boşaltır, kasanın anahtarı da ortadadır.
    kamp: scene('kamp', 1520, 330, k => {
      const INK = '#3a2d28', END = 9.3, E = 'animation-timing-function:ease-in-out', mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const at = (dx, pts) => pts.split(' ').map(p => { const [x, y] = p.split(',').map(Number); return `${dx + x / 3},${y / 3}`; }).join(' ');
      const snow = [[60, 9, 0], [150, 11, 4], [330, 10, 7], [430, 12, 2], [560, 9, 5], [640, 11, 8], [780, 10, 1], [860, 12, 6], [980, 9, 3], [1090, 11, 9], [1190, 10, 5], [1330, 12, 0], [1400, 9, 6], [1480, 11, 2]].map(([x, p, d], i) =>
        k.loop([[0, 'transform:translate(0px,-12px)'], [p / 2, `transform:translate(${i % 2 ? 14 : -14}px,85px)`], [p, 'transform:translate(0px,182px)']], `<circle cx="${x}" cy="0" r="${2 + i % 3 * .7}" fill="#fff" opacity=".8"/>`, 'g', '', { p, d })).join('');

      // Eşya çantanın ağzından küçük çıkar, yerine konar, döngü biterken geri girer
      const things = [
        [517, 1.2, at(120, '955,690 1000,535 1100,398 1210,400 1212,360 1280,362 1284,392 1385,515 1385,545 1362,560 1420,660 1360,700 1300,725 1215,740 1130,745 1020,705')],
        [703, 2.8, at(120, '1440,695 1540,545 1598,408 1720,396 1815,440 1945,424 2068,464 1990,740 1965,765 1800,722 1700,738 1590,690')],
        [899, 4.4, at(720, '325,700 328,625 495,412 750,452 752,545 765,570 640,740 612,755 440,720')],
        [1086, 6, at(720, '800,682 852,665 854,505 1000,436 1122,455 1122,410 1185,386 1255,415 1255,475 1282,485 1282,625 1340,630 1352,700 1300,740 1190,745 1000,720')]
      ].map(([x, t, shape]) => {
        const go = (dx, dy, s, o) => `transform-origin:${x}px 200px;transform:translate(${dx}px,${dy}px) scale(${s});opacity:${o};${E}`, bag = [272 - x, -128];
        return k.loop([[0, go(...bag, .12, 0)], [t, go(...bag, .12, 0)], [t + .12, go(...bag, .25, 1)], [t + .5, go(bag[0] * .5, -122, .75, 1)], [t + .95, go(0, 0, 1, 1)], [END, go(0, 0, 1, 1)], [END + .4, go(...bag, .12, 0)], [CYCLE, go(...bag, .12, 0)]], k.cut(k.poly(shape)));
      });
      // Yazılar en üstte: uçan eşya altlarından geçer
      const texts = [['HOME', '/home/elif', 517, 512, 1.2], ['PATH', '/usr/bin:/bin', 703, 705, 2.8], ['LANG', 'tr_TR.UTF-8', 899, 904, 4.4], ['API_KEY', 'k7f9-2c1e', 1086, 1103, 6]].map(([name, value, x, tag, t]) =>
        k.show([[t + 1, END]], mid(tag, 296, name === 'API_KEY' ? 19 : 22, INK, name) + mid(x, 104, 21, INK, value))).join('');
      const type = [...'$ env'].map((c, i) => k.show([[.2 + i * .12, END]], label(430 + i * 15.6, 48, 26, INK, c, 'font-weight="700"'))).join('');
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="${INK}" stroke-width="1.300"/>`);
      const eyes = lid(410.7, 132.3, 6, '#e2953f', [1, 3.9, 7.4]) + lid(431, 131, 5.5, '#e2953f', [1, 3.9, 7.4]) + lid(1231, 126, 5, '#3f3a3a', [2.3, 5.4, 8.6]) + lid(1257, 125.700, 5, '#3f3a3a', [2.3, 5.4, 8.6]);
      const spy = k.show([[7.2, END]], mid(1262, 62, 21, '#8c2f2a', 'sızan da okur'));
      return k.cut('<rect x="436" y="95" width="734" height="167"/>', '-zemin') + snow + things.join('') + eyes + texts + type + spy;
    }),

    // Telefon kulübeleri: /etc/passwd rehberi satır satır okunur; shell'i bash olan konuşur, nologin olan kulübe zincirlidir.
    kulube: scene('kulube', 1520, 330, k => {
      const PALE = '#fff3d6', INK = '#3a2d28', T = 1.9, mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const booths = [['root', 0, '/root', 350], ['elif', 1001, '/home/elif', 555], ['www-data', 33, '/var/www', 761], ['deniz', 1002, '/home/deniz', 965], ['sshd', 105, '/run/sshd', 1170]];
      const body = booths.map(([name, uid, home, x], i) => {
        const a = .3 + i * T, b = a + T, open = i % 2 === 0 ? i === 0 : true, shell = open ? 'bash' : 'nologin', wx = x + (i === 2 ? .5 : 1);
        const row = (n, key, value) => k.show([[a + n * .18, b]], label(28, 92 + n * 40, 21, '#c9a9c4', key, 'font-weight="700"') + label(104, 92 + n * 40, 21, n === 3 ? YEL : PALE, value, 'font-weight="700"'));
        const pop = v => `transform-origin:${x}px 212px;transform:scale(${v});animation-timing-function:ease-in-out`, px = [0, 0, 761, 0, 1173][i];
        const effect = open
          ? k.show([[a + .54, b]], k.lit(0, `<rect x="${wx - 48}" y="96" width="95" height="132"/>`, { n: EVER, t: 1.2, c: '#ffd98a', o: .3 }))
          : k.loop([[0, pop(1)], [a + .5, pop(1)], [a + .7, pop(1.22)], [a + .9, pop(1.03)], [a + 1.1, pop(1.18)], [a + 1.4, pop(1)], [CYCLE, pop(1)]], k.cut(`<rect x="${px - 14}" y="202" width="28" height="40" rx="8"/>`));
        return effect + mid(x, 61, 18, INK, name) + mid(x - (i > 2 ? 1 : 0), 270, 19, PALE, shell) + mid(x, 323, 16, INK, 'uid ' + uid) +
          k.show([[a, b]], `<rect x="${x - 58.5}" y="45" width="117" height="21" fill="none" stroke="${YEL}" stroke-width="3"/>`) +
          row(0, 'ad', name) + row(1, 'uid', String(uid)) + row(2, 'home', home) + row(3, 'shell', open ? '/bin/bash' : 'nologin') +
          k.show([[a + .7, b]], mid(1383, 128, 22, open ? YEL : '#c9a9c4', 'terminal') + mid(1383, 160, 22, open ? YEL : '#c9a9c4', open ? 'açılır' : 'açılmaz'));
      }).join('');
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="${INK}" stroke-width="1.100"/>`);
      const eyes = lid(361.500, 142, 3.6, '#c98a48', [1.4, 5.2, 8.3]) + lid(377, 141.500, 3.2, '#c98a48', [1.4, 5.2, 8.3]) + lid(565, 173.500, 4.4, '#e2953f', [2.9, 6.4]) + lid(579.700, 172, 4, '#e2953f', [2.9, 6.4]) + lid(962, 143.200, 3.2, '#efece4', [3.8, 6.9, 9.2]);
      return label(28, 48, 24, PALE, '/etc/passwd', 'font-weight="700"') + body + eyes;
    }),

    // Su deposu: disk iki bölmelidir; mount hortumu açınca bölmedeki suya kovadan (dizinden) ulaşılır.
    sudeposu: scene('sudeposu', 1520, 330, k => {
      const INK = '#3a2d28', END = 9.5, WATER = '#8ecbe6', mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const HOSE = 'M492 270C476 284 462 288 452 287C428 284 424 262 427 245C431 220 436 205 428 186C420 166 404 160 392 162';
      // Sol taraf çizilir, sağ taraf aynalanır; t: hortumun açıldığı an
      const side = (t, flip) => {
        const grow = v => `transform-origin:316px 197px;transform:scale(${v});opacity:${v ? 1 : 0};animation-timing-function:ease-out`;
        const flow = k.loop([[0, 'stroke-dashoffset:0'], [1, 'stroke-dashoffset:-40']], '', 'path', `d="${HOSE}" stroke="${WATER}" stroke-width="5" stroke-linecap="round" stroke-dasharray="14 26"`, { p: 1 });
        const jet = k.loop([[0, 'stroke-dashoffset:0'], [.5, 'stroke-dashoffset:-9']], '', 'path', 'd="M352 185Q345 188 343 199" stroke="#d8f2fb" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 3"', { p: .5 });
        const pool = k.loop([[0, grow(0)], [t + .8, grow(0)], [t + 2, grow(1)], [END, grow(1)], [END + .2, grow(0)], [CYCLE, grow(0)]], `<path d="M236 192Q316 187 396 192Q388 203 316 204Q244 203 236 192Z" style="fill:${WATER}"/>` + k.lit(0, '<rect x="276" y="195" width="34" height="2" rx="1"/><rect x="318" y="199" width="26" height="2" rx="1"/>', { n: EVER, t: 1.6, c: '#fff', o: .8 }));
        const art = pool + k.show([[t + .5, END]], flow) + k.show([[t + .9, END]], jet);
        return flip ? `<g transform="translate(1521 0) scale(-1 1)">${art}</g>` : art;
      };
      const wheel = (x, t, d) => { const v = a => `transform-origin:${x}px 249.3px;transform:rotate(${a}deg);animation-timing-function:ease-in-out`; return k.loop([[0, v(0)], [t, v(0)], [t + 1, v(360 * d)], [CYCLE, v(360 * d)]], k.cut(k.disc(x, 249.3, 30))); };
      const type = (x, from, cmd) => [...cmd].map((c, i) => c === ' ' ? '' : k.show([[from + i * .06, END]], label(x + i * 13.2, 50, 22, INK, c, 'font-weight="700"'))).join('');
      const room = (x, name, dir, t) => mid(x, 172, 27, INK, name) + mid(x, 200, 20, INK, '100G') + k.show([[t + 1.2, END]], mid(x, 230, 21, '#8c2f2a', dir));
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="${INK}" stroke-width="1.300"/>`);
      const eyes = lid(263, 137, 6, '#e2953f', [1.5, 5.6, 8.7]) + lid(287, 137.500, 5.4, '#e2953f', [1.5, 5.6, 8.7]) + lid(1269.800, 142.700, 3.4, '#5d5657', [2.4, 6.3, 9]);
      const shine = k.lit(0, '<rect x="560" y="122" width="90" height="2.500" rx="1"/><rect x="800" y="121" width="80" height="2.500" rx="1"/>', { n: EVER, t: 2.6, c: '#fff', o: .8 }) + k.lit(1.3, '<rect x="670" y="127" width="70" height="2.500" rx="1"/><rect x="900" y="128" width="90" height="2.500" rx="1"/>', { n: EVER, t: 2.6, c: '#fff', o: .8 });
      return shine + side(2.3) + side(6.6, true) + wheel(514.5, 2.3, -1) + wheel(1006.5, 6.6, 1) + mid(760, 58, 27, INK, 'sdb 200G') + room(632, 'sdb1', '/yedek', 2.3) + room(888, 'sdb2', '/arsiv', 6.6) +
        mid(316, 247, 23, INK, '/yedek') + mid(1206, 247, 23, INK, '/arsiv') + type(60, .4, '$ sudo mount /dev/sdb1 /yedek') + type(1090, 4.7, '$ sudo mount /dev/sdb2 /arsiv') + eyes;
    }),

    // Kernel gişesi: üç program sırayla ister, kernel rafa uzanır, payı banttan geri gelir
    gise: scene('gise', 1520, 470, k => {
      const { rect, lit, disc, poly, show, loop } = k, E = 'ease-in-out';
      const about = (x, y, f) => `translate(${x}px,${y}px) ${f} translate(${-x}px,${-y}px)`;
      const sway = (x, y, a, b, body, p, d = 0) => { const s = f => `transform:${about(x, y, f)};animation-timing-function:${E}`; return loop([[0, s(a)], [p / 2, s(b)], [p, s(a)]], body, 'g', '', { p, d }); };
      // Sıra: robotun başı, kâğıdı, istediği; [başlangıç saniyesi]
      const ASK = [[0.3, 391, 'disk', '453,249 481,257 470,295 442,287'], [3.5, 257, 'bellek', '303,240 332,236 338,276 310,279'], [6.7, 116, 'işlemci', '175,251 204,259 194,296 166,289']];
      const keys = [[63.5, 334], [205.5, 334], [339, 334]].map(([x, y], i) => `<rect x="${x - 11}" y="${y - 23}" width="20" height="46" fill="#212325"/>` + sway(x, y, 'scaleY(1)', 'scaleY(-1)', k.cut(rect(x - 11, y - 23, 20, 46)), 2.5, i * .8)).join('');
      const eyes = [[126, 272, 140.5, 270.5], [268, 270, 282, 268.5], [401.5, 271, 415.5, 270]].map(([a, b, c, d], i) => lit(i * .9, disc(a, b, 5) + disc(c, d, 5), { n: EVER, t: 2.5, c: '#fff3b8', o: .8 })).join('') + lit(.4, disc(115.5, 235.5, 4), { n: EVER, t: 1.25, o: .95 }) + lit(.8, disc(240, 239, 4) + disc(271, 237, 4), { n: EVER, t: 1.25, o: .95 }) + lit(0, disc(373.5, 243.5, 4) + disc(405.5, 242, 4), { n: EVER, t: 1.25, o: .95 });
      const GOODS = [
        `<circle cx="1064" cy="218" r="55" fill="none" stroke="${YEL}" stroke-width="4"/>`,
        `<g fill="${YEL}" opacity=".85">${[[1238.5, 159.5], [1233.5, 185], [1227.5, 209.5], [1217.5, 253.5], [1212, 279], [1206.5, 303.5]].map(([x, y]) => rect(x - 18, y - 9.5, 36, 19, 9)).join('')}</g>`,
        `<g fill="${YEL}" opacity=".7">${rect(1343, 233, 67, 67, 0, 6)}</g>`];
      const legs = k.clip(rect(488, 380, 108, 60) + rect(656, 380, 212, 60) + rect(925, 380, 480, 60));
      const serve = ASK.map(([t, x, word, paper], i) => {
        const px = [1064, 1222, 1376][i], tick = paper.split(' ').map(p => p.split(',').map(Number)), cx = tick.reduce((s, p) => s + p[0], 0) / 4, cy = tick.reduce((s, p) => s + p[1], 0) / 4 - 5;
        const at = (v, o, e = 'linear') => `transform:translateX(${v}px);opacity:${o};animation-timing-function:${e}`;
        return show([[t, t + 2.9]], `<g text-anchor="middle">${label(x, 212, 27, YEL, word)}</g>` + `<g fill="${YEL}" opacity=".55">${poly(paper)}</g>`) +
          pulses(k, `M${cx} ${cy - 22}C${cx + 30} 120 520 95 640 160`, YEL, 5, 10, [[t + .3, t + 1, -10, 100]]) + show([[t + .9, t + 1.5]], `<circle cx="760" cy="195" r="124" fill="none" stroke="${YEL}" stroke-width="5"/>`) +
          show([[t + 1.2, t + 2]], GOODS[i]) +
          `<g clip-path="${legs}">` + loop([[0, at(px, 0, 'step-end')], [t + 1.5, at(px, 1, E)], [t + 2.8, at(512, 1, 'step-end')], [t + 2.85, at(512, 0, 'step-end')], [CYCLE, at(px, 0)]], `<rect x="-15" y="392" width="30" height="25" rx="3" fill="${YEL}" stroke="#24242a" stroke-width="3"/><path d="M-15 403H15" stroke="#24242a" stroke-width="2"/>`) + '</g>' +
          // Payını alanın kâğıdına onay işareti düşer
          show([[t + 2.8, 9.8]], `<path d="M${cx - 8} ${cy}L${cx - 2} ${cy + 7}L${cx + 9} ${cy - 8}" stroke="#3f7f8f" stroke-width="5" stroke-linecap="round"/>`);
      }).join('');
      const belt = `<g clip-path="${legs}">` + loop([[0, 'transform:translateX(0)'], [1, 'transform:translateX(-40px)']], `<path d="M520 418H1440" stroke="#d9d6c8" stroke-width="3" stroke-dasharray="12 28" opacity=".45"/>`, 'g', '', { p: 1 }) + '</g>';
      const platter = `<g clip-path="${k.clip(disc(1064, 218, 55))}">` + k.move('s-turn', 0, 2.5, [1064, 218], `<g fill="#fff" opacity=".3">${poly('1064,218 1040,150 1062,150')}${poly('1064,218 1066,286 1088,286')}</g>`, { a: '360deg' }, EVER) + '</g>';
      return core(k, 0, 760.5, 195, 118, 84, 20) + keys + eyes + platter + belt + serve;
    }),

    // Dört basamak: daktilo Unix'i, alet sandığı GNU'yu, çekirdek Linux'u, cihazlar bugünü anlatır; yıllar sırayla yanar
    basamak: scene('basamak', 1520, 470, k => {
      const { rect, lit, disc, show, loop } = k, END = 9.7, INK = '#4a4640';
      const STEP = [[.3, 253, 405, '1970', 'M73 343H416'], [2.5, 591, 370, '1983', 'M412 270H756'], [4.7, 929, 330, '1991', 'M752 199H1100'], [6.9, 1268, 290, 'bugün', 'M1092 129H1448']];
      const mid = (x, y, s, c, t) => `<g text-anchor="middle">${label(x, y, s, c, t)}</g>`;
      const years = STEP.map(([t, x, y, w, edge]) => mid(x, y, 44, '#8d8878', w) + show([[t, END]], mid(x, y, 44, INK, w) + `<path d="${edge}" stroke="${YEL}" stroke-width="5"/>`)).join('');
      const climb = STEP.slice(0, 3).map(([t], i) => pulses(k, ['M416 343V270', 'M756 270V199', 'M1100 199L1092 129'][i], YEL, 6, 40, [[t + 1.8, t + 2.2, -40, 100]])).join('');
      // Daktilo: tuşlar yanar, kâğıda yazı düşer
      const KEYS = [[178, 266], [248, 278], [213, 272], [284, 266], [201, 284], [260, 272], [237, 290], [296, 278]];
      const type = KEYS.map(([x, y], i) => show([[.4 + i * .24, .52 + i * .24]], `<g fill="${YEL}">${rect(x - 5, y - 3, 11, 7)}</g>`)).join('') + [...'unix'].map((c, i) => show([[.5 + i * .45, END]], label(262 + i * 17, 186, 27, '#3a2d28', c))).join('');
      // Alet sandığı: aletler sırayla parlar
      const TOOLS = ['M494 162L512 187', 'M517 146L533 190', 'M547 152L552 190', 'M573 142L577 190', 'M632 134L598 188', 'M660 135L646 186', 'M684 150L666 188'];
      const chest = TOOLS.map((d, i) => show([[2.6 + i * .28, 2.95 + i * .28]], `<path d="${d}" stroke="${YEL}" stroke-width="7" stroke-linecap="round" opacity=".8"/>`)).join('') + lit(0, disc(574, 206, 5), { n: EVER, t: 2.5, o: .9 });
      const gear = core(k, 0, 925.5, 92.5, 77.5, 41, 15.5) + k.cut(rect(840, 82, 11, 24) + rect(1000, 82, 11, 24)) + show([[4.7, 5.5]], `<circle cx="925.5" cy="92.5" r="62" fill="none" stroke="${YEL}" stroke-width="4"/>`);
      // Bugün: sunucu ışıkları, router dalgaları, telefon bildirimi
      const waves = [16, 30, 44].map((r, i) => loop([[0, 'opacity:0'], [.3 + i * .35, 'opacity:0'], [.5 + i * .35, 'opacity:.95'], [1.7, 'opacity:.95'], [2.1, 'opacity:0'], [2.5, 'opacity:0']], '', 'path', `d="M${1291 - r * .8} ${66 - r * .6}A${r} ${r} 0 0 1 ${1291 + r * .8} ${66 - r * .6}" stroke="${ICE}" stroke-width="4" stroke-linecap="round"`, { p: 2.5 })).join('');
      const now = lit(0, rect(1176, 97, 6, 7) + rect(1176, 108, 6, 7), { n: EVER, t: .8, o: 1 }) + lit(.4, [0, 1, 2, 3, 4].map(i => rect(1196 + i * 6, 110, 3, 5)).join(''), { n: EVER, t: 1.25, c: ICE, o: 1 }) + lit(.2, disc(1322, 109.5, 2.6) + disc(1330, 109.5, 2.6), { n: EVER, t: .8, o: 1 }) + waves +
        show([[6.9, END]], `<g transform="rotate(-2 1381 80)"><rect x="1367" y="56" width="29" height="47" fill="#a9d3dc" opacity=".85"/><rect x="1371" y="62" width="21" height="9" rx="2" fill="${YEL}"/><path d="M1372 80H1391M1372 87H1386" stroke="#3a5560" stroke-width="3"/></g>`);
      return years + climb + type + chest + gear + now;
    }),

    // Fener: dalga vurur ama ışık sönmez (kararlı), robot sökük taşları yeniler (güncelleme), sağda zor yanı: uzun merdiven ve uymayan fiş
    fener: scene('fener', 1520, 540, k => {
      const { rect, lit, disc, show, loop, cut, poly } = k, INK = '#24242a', PALE = '#e4e1d4', E = 'ease-in-out', RED = '#e2645a';
      const mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle"');
      const swell = (x, y, a, b, shape, p, d = 0) => { const s = (sx, sy) => `transform-origin:${x}px ${y}px;transform:scale(${sx},${sy});animation-timing-function:${E}`; return loop([[0, s(1, 1)], [p * .4, s(a, b)], [p, s(1, 1)]], cut(shape), 'g', '', { p, d }); };
      // Dalga 2,5 saniyede bir kabarır, kayaya çarpınca serpinti yükselir
      const waves = swell(170, 540, 1, 1.09, poly('0,538 60,535 130,505 190,460 240,444 270,443 310,454 332,470 334,500 326,510 318,500 300,494 285,497 276,510 280,530 290,540 0,540'), 2.5, 1.2) + swell(474, 540, 1.12, 1.6, poly('441,540 448,512 457,516 460,493 466,491 473,500 480,503 486,511 492,509 495,520 501,524 498,540'), 2.5);
      const drops = [[452, 486, -14], [470, 478, 4], [488, 482, 18], [462, 470, -4]].map(([x, y, dx], i) => loop([[0, 'transform:translate(0,30px);opacity:0'], [.5, 'transform:translate(0,20px);opacity:1'], [1.1, `transform:translate(${dx}px,-26px);opacity:1`], [1.8, `transform:translate(${dx * 1.5}px,24px);opacity:0`], [2.5, 'transform:translate(0,30px);opacity:0']], `<ellipse cx="${x}" cy="${y}" rx="3" ry="4.5" fill="#f3efdf"/>`, 'g', '', { p: 2.5, d: i * .08 })).join('');
      const sea = [[20, 512, 5], [360, 508, 2.5], [1010, 508, 5], [1070, 518, 2.5]].map(([x, y, p]) => loop([[0, 'transform:translateX(0)'], [p / 2, 'transform:translateX(26px)'], [p, 'transform:translateX(0)']], `<path d="M${x} ${y}q14 -5 28 0t28 0" stroke="#a9d3dc" stroke-width="2.5" stroke-linecap="round"/>`, 'g', '', { p })).join('');
      // Işık iki yana sırayla uzanır, dişli hiç durmaz
      const beam = (pts, d) => loop([[0, 'opacity:0'], [1, 'opacity:.2'], [2, 'opacity:.2'], [2.5, 'opacity:0'], [5, 'opacity:0']], poly(pts), 'g', `fill="${YEL}"`, { p: 5, d });
      const light = beam('604,112 604,154 0,250 0,20', 0) + beam('725,112 725,154 1520,250 1520,20', 2.5) + lit(0, rect(608, 95, 113, 76), { n: EVER, t: 2.5, c: '#fff3b8', o: .35 });
      const gear = k.move('s-turn', 0, 10, [664.5, 133.5], cut(disc(664.5, 133.5, 36)), { a: '360deg' }, EVER) + lit(.4, disc(664.5, 133.5, 5), { n: EVER, t: 2.5, o: 1 });
      const days = label(70, 330, 26, PALE, 'açık kalma süresi') + [212, 213, 214, 215].map((n, i) => show([[i * 2.5, i * 2.5 + 2.5]], label(70, 372, 34, YEL, n + ' gün', 'font-weight="700"'))).join('');
      // Güncellemeler: her turda iki yeni taş yerine oturur
      const STONE = [['705,272 731,272 734,291 705,291', '686,291 711,291 711,311 686,311'], ['711,291 735,291 737,311 711,311', '704,311 737,311 738,330 704,330'], ['687,330 713,330 713,349 687,349', '713,330 739,330 739,349 713,349']];
      const wall = STONE.map((pair, i) => {
        const t = .6 + i * 2.7, at = (x, y, o, e = 'linear') => `transform:translate(${x}px,${y}px);opacity:${o};animation-timing-function:${e}`, y = [282, 311, 340][i];
        return loop([[0, at(770, 304, 0, 'step-end')], [t, at(770, 304, 1, 'ease-out')], [t + .35, at(742, y - 22, 1, 'ease-in')], [t + .7, at(714, y, 1, 'step-end')], [t + .72, at(714, y, 0, 'step-end')], [CYCLE, at(770, 304, 0)]], `<rect x="-14" y="-10" width="28" height="20" rx="2" fill="#d8caa9" stroke="${INK}" stroke-width="2"/>`) +
          show([[t + .7, 9.8]], `<g fill="#d8caa9" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">${pair.map(poly).join('')}</g>`) + show([[t + .7, t + 1.2]], `<g fill="none" stroke="${YEL}" stroke-width="4">${pair.map(poly).join('')}</g>`) +
          show([[t, t + 2.4]], label(880, 262, 26, PALE, 'güncelleme') + label(880, 300, 30, YEL, (i + 1) + ' / 3', 'font-weight="700"'));
      }).join('');
      const tilt = v => `transform-origin:778px 256px;transform:rotate(${v}deg);animation-timing-function:${E}`;
      const wrench = '<rect x="757" y="228" width="42" height="47" fill="#1e2326"/>' + cut(poly('775,254 784,250 799,272 799,275 786,275 778,264')) + loop([[0, tilt(0)], [.6, tilt(-16)], [1.25, tilt(0)]], cut(poly('759,274 759,257 770,250 775,234 788,229 799,240 794,253 785,262 775,266 772,274')), 'g', '', { p: 1.25 });
      const robot = wrench + lit(0, disc(812, 254, 4) + disc(825, 254, 4), { n: EVER, t: 2.5, c: '#fff3b8', o: .9 }) + lit(.3, disc(824.5, 224.5, 3.5), { n: EVER, t: 1.25, o: 1 });
      // Merdiven yavaş yavaş çıkılır
      const RUNG = [[1364, 512], [1366, 493], [1370, 473], [1372, 453], [1376, 432], [1378, 413], [1381, 394], [1385, 375], [1389, 355], [1391, 336], [1395, 318]];
      const climb = RUNG.map(([x, y], i) => show([[.4 + i * .8, 9.7]], `<path d="M${x - 11} ${y - .5}L${x + 12} ${y + .5}" stroke="${YEL}" stroke-width="5" stroke-linecap="round"/>`)).join('') + mid(1395, 262, 26, PALE, 'öğrenme yolu');
      // Akım fişe kadar gelir, prize geçemez
      const TRY = [[1, 2.2], [4.4, 5.6], [7.8, 9]];
      const plug = pulses(k, 'M1310 478C1326 500 1322 539 1364 539S1402 514 1413 506', YEL, 5, 14, TRY.map(([a, b]) => [a, b, 0, 86])) + show(TRY.map(([, b]) => [b, b + .8]), `<path d="M1460 452L1482 474M1482 452L1460 474" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>`);
      return light + gear + sea + waves + drops + days + wall + robot + climb + plug;
    }),

    // Terzi: askıdaki paltolar birbirinin aynı; robot her kararla iş önlüğüne bir cep diker, dağıtım işe göre biçim alır
    terzi: scene('terzi', 1520, 540, k => {
      const { rect, lit, disc, show, loop, cut } = k, PALE = '#e4e1d4', E = 'ease-in-out', BG = '#222327', END = 9.8;
      const mid = (x, y, s, c, t, more = '') => label(x, y, s, c, t, 'text-anchor="middle" ' + more);
      const same = mid(297, 60, 27, PALE, 'hepsi aynı') + [229, 265, 301].map((y, i) => lit(i * .5, [206, 300, 392].map(x => disc(x, y, 4)).join(''), { n: EVER, t: 2.5, o: 1 })).join('');
      // Dikiş makinesi: kol çevrilir, iğne iner çıkar, dikiş ilerler
      const flip = v => `transform-origin:633px 234px;transform:scaleY(${v});animation-timing-function:${E}`, wheel = `<rect x="602" y="201" width="46" height="67" fill="${BG}"/>` + loop([[0, flip(1)], [.625, flip(-1)], [1.25, flip(1)]], cut(rect(602, 201, 46, 67)), 'g', '', { p: 1.25 });
      const dip = v => `transform:translateY(${v}px);animation-timing-function:${E}`, needle = loop([[0, dip(0)], [.25, dip(6)], [.5, dip(0)]], cut(rect(777, 203, 11, 46)), 'g', '', { p: .5 });
      const seam = loop([[0, 'stroke-dashoffset:0'], [1.25, 'stroke-dashoffset:36']], '', 'path', 'd="M704 372Q742 384 778 376" stroke="#eaf5f7" stroke-width="3" stroke-dasharray="11 7" stroke-linecap="round"', { p: 1.25 });
      const face = lit(0, disc(856.5, 117, 8) + disc(890.5, 117, 8), { n: EVER, t: 2.5, c: '#fff3b8', o: .85 }) + lit(.3, disc(882, 64.5, 4), { n: EVER, t: 1.25, o: 1 }) + lit(.8, disc(839, 83, 3.5) + disc(925.5, 83, 3.5), { n: EVER, t: 1.25, c: ICE, o: 1 });
      // Kararlar: [ad, cebin alanı, kumaş rengi, ipin vardığı yer]
      const PICK = [['paketler', [1189, 118, 43, 73], [1211, 166]], ['servisler', [1261, 120, 42, 71], [1282, 166]], ['araçlar', [1182, 207, 48, 98], [1205, 276]], ['arayüz', [1264, 211, 47, 94], [1288, 276]]];
      const coat = PICK.map(([name, [x, y, w, h], [px, py]], i) => {
        const t = .3 + i * 2.35, on = t + 1.35;
        return show([[0, on], [END, 10]], `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#8eb7bb"/>`) +
          show([[t, t + 2.3]], mid(882, 38, 28, YEL, (i + 1) + '. karar: ' + name, 'font-weight="700"')) +
          pulses(k, `M925 318C1000 300 1060 ${py - 60} ${px} ${py}`, YEL, 5, 14, [[t + .5, on, -14, 100]]) +
          show([[on, on + .6]], `<rect x="${x + 2}" y="${y + (i < 2 ? 25 : 38)}" width="${w - 4}" height="${h - (i < 2 ? 27 : 40)}" rx="8" fill="none" stroke="${YEL}" stroke-width="4"/>`);
      }).join('');
      const done = [[1247.5, 161.5], [1247.5, 199.5], [1247.5, 238.5], [1247.5, 277]].map(([x, y], i) => show([[1.65 + i * 2.35, END]], `<g fill="${YEL}">${disc(x, y, 4)}</g>`)).join('');
      return same + wheel + needle + seam + face + coat + done;
    }),

    // Ofis: evdeki terminal penceresine yazılan komut kabloyla sunucu odasına iner, shell orada çalışır, cevap geri gelir. Konsol sunucunun yanında bekler
    ofis: scene('ofis', 1520, 580, k => {
      const { rect, disc, poly, show, lit } = k, CMD = [...'hostname'], at = i => .5 + i * .2, SENT = 2.2, IN = 4.4, BACK = 7.6, END = 9.6, PALE = '#e4e1d4';
      // Gökyüzünde büyütülmüş pencere: laptop ekranında olanın aynısı
      const X = 592, CH = 14.4, block = (x, y, spans) => show(spans, `<rect x="${x}" y="${y - 19}" width="12" height="23" fill="${YEL}"/>`);
      const win = `<rect x="572" y="22" width="272" height="118" rx="8" fill="#2b2e33" stroke="#8d9699" stroke-width="2.5"/><path d="M572 50H844" stroke="#8d9699" stroke-width="2"/>` + '<g fill="#f7dc7e">' + disc(588, 36, 4) + '</g>' + label(604, 42, 17, '#b9bdb8', 'terminal penceresi') +
        label(X, 84, 24, YEL, '$') + CMD.map((c, i) => show([[at(i), END]], label(X + (i + 2) * CH, 84, 24, PALE, c))).join('') + show([[BACK, END]], label(X, 120, 24, ICE, 'web01')) +
        block(X + 2 * CH, 84, [[0, at(0)], [END, CYCLE]]) + CMD.map((c, i) => block(X + (i + 3) * CH, 84, [[at(i), i < 7 ? at(i + 1) : SENT]])).join('');
      const laptop = CMD.map((c, i) => show([[at(i), END]], `<g fill="${PALE}">${rect(292 + i * 3, 292, 2, 4)}</g>`)).join('') + show([[BACK, END]], `<g fill="${ICE}">${rect(291, 301, 15, 4)}</g>`) + lit(0, poly('290,285 324,285.5 317,311.5 285,310.5'), { n: EVER, t: 2.5, c: ICE, o: .22 });
      // Kablo ve sunucu odası
      const WIRE = 'M402 392V430Q402 454 425 455C465 458 500 450 525 451C570 453 590 459 625 459C665 459 690 450 725 450C760 450 780 460 815 460C850 460 870 451 900 451C925 451 935 454 952 454.5', ROOM = 'M980 454.5C998 454 1000 440 1001 420C1002 402 1008 397.500 1022 397.500H1180';
      const wire = pulses(k, WIRE, YEL, 6, 12, [[SENT, 3.7, -13, 101]]) + pulses(k, ROOM, YEL, 6, 14, [[3.7, IN, -15, 101]]) + pulses(k, ROOM, ICE, 6, 14, [[5.5, 6.1, 101, -15]]) + pulses(k, WIRE, ICE, 6, 12, [[6.1, BACK, 101, -13]]);
      const racks = [0, 1, 2, 3, 4, 5, 6].flatMap(r => [424.5, 432.5, 440.5].filter((y, j) => r !== 5 || j < 1).map((y, j) => [1045 + r * 35.8, y, r * 3 + j]));
      const room = racks.map(([x, y, n]) => lit(n * .37 % 2.5, disc(x, y, 1.8) + disc(x + 5, y, 1.8), { n: EVER, t: n % 2 ? 1.25 : 2.5, c: n % 3 ? '#4f9db0' : '#c99a2e', o: 1 })).join('') +
        show([[IN, 5.5]], `<g fill="#4f9db0">${racks.map(([x, y]) => rect(x - 18, y - 2.5, 26, 5, 2)).join('')}</g>`);
      const console_ = lit(0, rect(1210, 450, 4, 8), { n: EVER, t: 1, c: YEL, o: 1 });
      // Sokak ve ev: robot göz kırpar, kedi uyur, lambalar yanar
      const street = lit(0, poly('594,182 617,182 613,204 598,204'), { n: EVER, t: 5, c: '#fff0b0', o: .8 }) + lit(.6, disc(241.5, 251.5, 3), { n: EVER, t: 1.25, c: YEL, o: 1 }) +
        show([[1.9, 2.05], [5, 5.15], [8.8, 8.95]], `<g fill="#b9b3a2">${disc(241, 274.3, 4) + disc(251.7, 274.6, 4)}</g>`) +
        [0, 1].map(i => k.loop([[0, 'opacity:0;transform:translate(0px,0px)'], [1.5, 'opacity:.9;transform:translate(5px,-9px)'], [4, 'opacity:0;transform:translate(12px,-24px)'], [5, 'opacity:0;transform:translate(12px,-24px)']], label(364, 334, 15, '#4b4a48', 'z'), 'g', '', { p: 5, d: i * 1.6 })).join('');
      return win + laptop + wire + room + console_ + street;
    }),

    // Dört araç, tek motor: amaç değişir, içindeki çekirdek aynı kalır
    garaj: scene('garaj', 1520, 340, k => {
      const { rect, lit, disc, poly, loop } = k, E = 'ease-in-out';
      const spin = (x, y, r, t, a = '360deg') => k.move('s-turn', 0, t, [x, y], k.cut(disc(x, y, r)), { a }, EVER);
      const bob = (p, d, body) => { const s = v => `transform:translateY(${v}px);animation-timing-function:${E}`; return loop([[0, s(0)], [p / 2, s(-2.5)], [p, s(0)]], body, 'g', '', { p, d }); };
      const lamp = (x, y, r, len) => `<g fill="#fff3b8"><g opacity=".22">${poly(`${x + 4},${y - r + 2} ${x + len},${y - 4} ${x + len},${y + 34} ${x + 4},${y + r - 2}`)}</g><ellipse cx="${x}" cy="${y}" rx="4" ry="${r}" opacity=".85"/></g>`;
      const badge = (x, y, r, eye) => spin(x, y, r, 5) + lit(0, disc(x, y, eye), { n: EVER, t: 2.5, c: YEL, o: .95 });
      const roll = (y, sw, dash, col, o, p) => { const [a, b] = dash.split(' ').map(Number), q = a + b; return loop([[0, 'transform:translateX(0)'], [p, `transform:translateX(${-q}px)`]], `<path d="M0 ${y}H${1520 + q}" stroke="${col}" stroke-width="${sw}" stroke-dasharray="${dash}" opacity="${o}"/>`, 'g', '', { p }); };
      const road = roll(312, 7, '70 90', '#e9dfae', .9, 1) + roll(20, 3, '46 334', ICE, .3, 2.5) + roll(52, 2, '30 477', ICE, .25, 2.5);

      // Güvenlik aracının anteni döner ve çevreyi tarar
      const X = 1003, turn = v => `transform:translate(${X}px,0) scaleX(${v}) translate(${-X}px,0);animation-timing-function:${E}`;
      const dish = '<rect x="960" y="38" width="88" height="54.5" fill="#212227"/>' + loop([[0, turn(1)], [2, turn(1)], [2.5, turn(-1)], [4.5, turn(-1)], [5, turn(1)]], k.cut(poly('994,38 1048,38 1048,93 1012,93 1004,78 994,72')), 'g', '', { p: 5 }) + k.cut(poly('994,77 1003,76 1009,90 1009,97 994,97'));
      const scan = [0, 1, 2].map(i => { const r = 22 + i * 15, arc = (x, s) => `<path d="M${x + s * r * .87} ${58 - r * .5}A${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${x + s * r * .87} ${58 + r * .3}" stroke="${YEL}" stroke-width="3.5" stroke-linecap="round"/>`; return k.show([[.2 + i * .25, 1.8], [5.2 + i * .25, 6.8]], arc(1038, 1)) + k.show([[2.7 + i * .25, 4.3], [7.7 + i * .25, 9.3]], arc(968, -1)); }).join('');

      const truck = bob(1.25, 0, k.cut(rect(46, 66, 334, 146) + poly('384,108 452,108 470,158 522,168 522,200 384,200')) + badge(216, 140.5, 24, 7));
      const car = bob(1, .3, k.cut(poly('600,192 640,140 690,132 760,140 795,178 850,190 868,200 600,200')));
      const van = bob(1.25, .6, k.cut(poly('934,170 946,118 1215,118 1240,170 1244,200 932,200')) + badge(1098.5, 157, 18, 5) + [[987, 140, 35], [993, 150, 30], [984, 159, 36]].map(([x, y, w], i) => lit(i * .5, rect(x, y - 2, w, 4), { n: EVER, t: 2.5, o: .7 })).join(''));
      const moped = bob(.625, 0, k.cut(rect(1284, 148, 62, 57)) + badge(1315, 180, 13, 4.5));
      const wheels = [[141.5, 247.5, 20], [207, 247.5, 20], [463, 247.5, 20], [629.5, 250.5, 18], [840, 250, 18], [996, 250, 18], [1177, 250, 18]].map(([x, y, r]) => spin(x, y, r, 1.25) + k.move('s-turn', 0, 1.25, [x, y], `<g fill="#fff" opacity=".5">${rect(x - 2, y - r + 2, 4, 7)}${rect(x - 2, y + r - 9, 4, 7)}</g>`, { a: '360deg' }, EVER)).join('');
      const lamps = lamp(504, 214, 9, 66) + lamp(878, 220, 8, 60) + lamp(1242, 215, 10, 60) + lamp(1429, 175, 7, 96);
      return road + dish + scan + truck + car + badge(751.5, 219.5, 17.5, 5) + van + moped + wheels + lamps;
    }),

    // Kulübe: lo borusu mektubu eve geri getirir, eth0 kapısından çıkan mektup sokağa ulaşır.
    posta: scene('posta', 1520, 330, k => {
      const INK = '#3a2d28', GO = 'ease-in-out', mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const at = (x, y, o = 1) => `transform:translate(${x}px,${y}px);opacity:${o};animation-timing-function:linear`;
      const letter = '<rect x="-13" y="-9" width="26" height="18" rx="1.500" fill="#fff8e6" stroke="#3a2d28" stroke-width="2"/><path d="M-12 -8L0 2L12 -8" stroke="#3a2d28" stroke-width="1.600"/><circle cx="0" cy="3" r="3" fill="#c5443c"/>';
      // lo: masadan çıkar, borunun içinde dolanıp aynı masaya döner
      const LOOP = [[.6, 408, 205], [1, 408, 120], [1.3, 385, 80], [2.3, 165, 76], [2.6, 130, 100], [3.4, 128, 245], [3.7, 150, 280], [4.500, 330, 284], [4.8, 400, 262]];
      const home = k.loop([[0, at(408, 205, 0)], [.59, at(408, 205, 0)], ...LOOP.map(([t, x, y]) => [t, at(x, y)]), [4.95, at(404, 235)], [5, at(404, 235, 0)], [CYCLE, at(408, 205, 0)]], letter);
      // eth0: kapıdan çıkar, posta kutusuna uğrar, sokağa açılır
      const OUT = [[5.6, 490, 230], [6.300, 560, 214], [6.9, 627, 180], [7.3, 700, 150], [9.4, 1000, 214]];
      const away = k.loop([[0, at(490, 230, 0)], [5.59, at(490, 230, 0)], ...OUT.map(([t, x, y]) => [t, at(x, y)]), [9.6, at(1000, 214, 0)], [CYCLE, at(490, 230, 0)]], letter);
      const pop = v => `transform-origin:627px 218px;transform:scale(${v});animation-timing-function:${GO}`, box = k.loop([[0, pop(1)], [6.7, pop(1)], [6.95, pop(1.12)], [7.2, pop(1)], [CYCLE, pop(1)]], k.cut('<rect x="601" y="196" width="54" height="46"/>'));
      const ROW = [[72, 'lo', '127.0.0.1', .6, 5], [148, 'eth0', '172.16.8.5', 5.6, 9.600]];
      const rows = ROW.map(([y, n, ip, a, b]) => {
        const t = c => label(890, y, 30, c, n, 'font-weight="700"') + label(990, y, 30, c, ip, 'font-weight="700"') + label(1200, y, 22, c, n === 'lo' ? 'yine bu makine' : 'ağdaki herkes', 'font-weight="700"');
        return `<g opacity=".55">${t('#6b7f78')}</g>` + k.show([[a, b]], `<rect x="872" y="${y - 38}" width="560" height="56" rx="6" fill="#fff8e6" stroke="${INK}" stroke-width="2.500"/>` + t(INK));
      }).join('');
      const pc = `<rect x="985" y="196" width="104" height="66" rx="5" fill="#4d6f8c" stroke="${INK}" stroke-width="3"/><rect x="993" y="204" width="88" height="50" rx="2" fill="#23323f"/><path d="M1037 262V282M1010 284H1064" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` + label(1003, 236, 22, '#a8c6b9', '&gt;', 'font-weight="700"') + k.lit(0, '<rect x="1020" y="220" width="11" height="18"/>', { n: EVER, t: 1, c: '#a8c6b9', o: 1 }) + k.show([[9, 9.900]], '<rect x="993" y="204" width="88" height="50" rx="2" fill="#5f8f6a"/>' + mid(1037, 236, 20, '#fff8e6', 'geldi'));
      return k.lit(0, '<circle cx="243" cy="171" r="26"/>', { n: EVER, t: 2.5, c: '#ffd98a', o: .35 }) + k.show([[5.500, 9.600]], '<path d="M471 160H511V302L471 307Z" style="fill:#ffe0a0" opacity=".88"/>') + mid(555, 198, 19, INK, 'eth0') + mid(325, 82, 17, INK, 'lo') + box + rows + pc + home + away;
    }),

    // Gece pazarı: her tezgâh bir port. Müşteri kepenkliyi çalar, cevap alamaz; dinleyen tezgâh cevap verir.
    pazar: scene('pazar', 1520, 330, k => {
      const INK = '#3a2d28', PALE = '#fff3d6', X = [175, 467.500, 760, 1052, 1345], PORT = ['21', '25', '110', '143', '443'], OPEN = [1, 3], T = 1.85, mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const body = X.map((x, i) => {
        const a = .3 + i * T, b = a + T - .1, open = OPEN.includes(i), side = i === 1 ? 1 : -1, hx = i === 1 ? 552 : 966, hy = i === 1 ? 199 : 202;
        const knock = v => `transform:translate(${v}px,0);animation-timing-function:ease-in-out`;
        const door = open ? '' : k.loop([[0, knock(0)], [a + .5, knock(0)], [a + .58, knock(-3)], [a + .68, knock(3)], [a + .78, knock(-2)], [a + .88, knock(0)], [CYCLE, knock(0)]], k.cut(`<rect x="${x - 99}" y="158" width="200" height="84"/>`));
        const waves = !open ? '' : [0, 1, 2].map(n => k.show([[a + .5 + n * .15, b - .1]], `<path d="M${hx + side * (8 + n * 13)} ${hy - 12 - n * 7}Q${hx + side * (18 + n * 15)} ${hy} ${hx + side * (8 + n * 13)} ${hy + 12 + n * 7}" stroke="${YEL}" stroke-width="4" stroke-linecap="round"/>`)).join('');
        const coin = k.loop([[0, 'transform:translate(0,46px);opacity:0'], [a - .01, 'transform:translate(0,46px);opacity:0'], [a, 'transform:translate(0,46px);opacity:1;animation-timing-function:ease-out'], [a + .45, 'transform:translate(0,0);opacity:1'], [b, 'transform:translate(0,0);opacity:0'], [CYCLE, 'transform:translate(0,46px);opacity:0']], `<circle cx="${x}" cy="278" r="15" fill="${YEL}" stroke="${INK}" stroke-width="2.500"/>` + mid(x, 284, 19, INK, '?'));
        return door + waves + coin + mid(x, 103, 31, INK, PORT[i]) + k.show([[a + .55, b]], `<rect x="${x - 66}" y="256" width="132" height="42" rx="5" fill="${open ? '#5f8f6a' : '#4b4f55'}" stroke="${INK}" stroke-width="2.500"/>` + mid(x, 284, 21, PALE, open ? 'LISTEN' : 'kapalı'));
      }).join('');
      const lamps = X.map((x, i) => k.lit(i * .5, `<circle cx="${x}" cy="41" r="24"/>`, { n: EVER, t: 2.5, c: '#ffd98a', o: .4 })).join('');
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="${INK}" stroke-width="1.200"/>`);
      return lamps + k.lit(.3, '<rect x="368" y="160" width="196" height="80"/><rect x="954" y="160" width="196" height="80"/>', { n: EVER, t: 5, c: '#ffd98a', o: .14 }) + body + lid(462, 192, 5, '#8d5c3a', [1.4, 4.6, 8.4]) + lid(481, 191.500, 4.600, '#8d5c3a', [1.4, 4.6, 8.4]);
    }),

    // İskele: şamandıra portu, ucundaki balıkçı process'i gösterir. Fener (sudo) yanmadan balıkçının adı okunmaz.
    iskele: scene('iskele', 1520, 330, k => {
      const INK = '#3a2d28', PALE = '#fff3d6', RED = '#b5483f', SUDO = 4.8, mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const ROD = [[745, 296, 'M745 296V52L680 107L635 155', 25, 'postfix', 1140, 610, 1.6], [981, 296, 'M981 296V76L923 121L890 153', 21, 'vsftpd', 870, 861, 2.5], [1231.500, 298, 'M1231 298V84L1172 127L1142 158', 53, 'named', 1312, 1112, 3.4]];
      const lines = ROD.map(([x, y, path, port, name, pid, nx, t], i) => {
        const dip = v => `transform:translate(0,${v}px);animation-timing-function:ease-in-out`, again = SUDO + .5 + i * .5;
        const float = k.loop([[0, dip(0)], [.62, dip(3)], [1.25, dip(0)], [1.87, dip(-2)], [2.5, dip(0)]], k.cut(`<circle cx="${x}" cy="${y + 20}" r="19"/><rect x="${x - 5}" y="${y - 2}" width="10" height="12"/>`), 'g', '', { p: 2.5, d: i * .8 });
        const tag = (c, a) => `<rect x="${nx - 62}" y="4" width="124" height="${a ? 50 : 32}" rx="5" fill="${c}" stroke="${INK}" stroke-width="2.500"/>`;
        return float + `<rect x="${x + 22}" y="292" width="50" height="28" rx="5" fill="${PALE}" stroke="${INK}" stroke-width="2"/>` + mid(x + 47, 313, 21, INK, String(port)) +
          pulses(k, path, RED, 4, 14, [[t, t + .8, 0, 86], [again, again + .7, 0, 86]]) + k.show([[t + .8, again + .7]], tag('#8c8578') + mid(nx, 27, 21, PALE, '?')) +
          k.show([[again + .7, 9.700]], tag(PALE, true) + mid(nx, 25, 19, INK, name) + mid(nx, 47, 19, RED, 'pid ' + pid));
      }).join('');
      const type = (x, y, from, to, cmd) => [...cmd].map((c, i) => c === ' ' ? '' : k.show([[from + i * .06, to]], label(x + i * 13.8, y, 23, INK, c, 'font-weight="700"'))).join('');
      const lamp = k.show([[SUDO, 9.700]], k.lit(0, '<circle cx="1284" cy="164" r="40"/>', { n: EVER, t: 1.25, c: '#ffd35c', o: .5 }) + '<circle cx="1284" cy="164" r="26" fill="#ffd35c" opacity=".35"/>') + k.lit(.4, '<circle cx="1284" cy="164" r="12"/>', { n: EVER, t: 2, c: '#fff3b8', o: .7 });
      const water = k.lit(0, '<rect x="180" y="288" width="60" height="2.500" rx="1"/><rect x="430" y="308" width="80" height="2.500" rx="1"/><rect x="1080" y="312" width="60" height="2.500" rx="1"/>', { n: EVER, t: 2.5, c: '#fff', o: .8 }) + k.lit(1.2, '<rect x="60" y="312" width="70" height="2.500" rx="1"/><rect x="600" y="296" width="70" height="2.500" rx="1"/><rect x="1380" y="306" width="80" height="2.500" rx="1"/>', { n: EVER, t: 2.5, c: '#fff', o: .8 });
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="${INK}" stroke-width="1.200"/>`);
      return water + lamp + lines + type(28, 62, .3, SUDO, 'normal kullanıcı') + type(28, 62, SUDO, 9.700, 'root yetkisi') + k.show([[1.6, SUDO]], label(28, 100, 21, RED, 'sahibi görünmüyor', 'font-weight="700"')) + k.show([[SUDO + 1.2, 9.700]], label(28, 100, 21, '#4f7a58', 'port, program, pid', 'font-weight="700"')) +
        lid(477.500, 196, 5, '#e2953f', [1.3, 5.2, 8.1]) + lid(495.500, 197, 4.600, '#e2953f', [1.3, 5.2, 8.1]) + lid(610.500, 93.500, 5, '#8d5c3a', [2.7, 6.9]) + lid(633, 92, 4.600, '#8d5c3a', [2.7, 6.9]);
    }),

    // Teleferik: SSH, kapalı kabinde şifreli taşır. Vadideki rakun yalnızca karışık harf görür; karşı istasyon mührüyle kimliğini gösterir.
    teleferik: scene('teleferik', 1520, 330, k => {
      const INK = '#3a2d28', PALE = '#fff3d6', GO = 'ease-in-out', mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const x = v => `transform:translate(${v}px,0);animation-timing-function:${GO}`;
      // 0: kabin görseldeki yerinde (ortada); soldan yola çıkar, sağda bekler, geri döner
      const way = body => k.loop([[0, x(-352)], [2.8, x(-352)], [5.8, x(330)], [7, x(330)], [9.8, x(-352)], [CYCLE, x(-352)]], body);
      const CAR = '<path d="M730 48H790V72H768V96H800V112L828 128Q838 178 822 232Q760 240 698 232Q682 178 692 128L720 112V96H752V72H730Z"/>';
      const mix = ['x7#k', 'Qz!4', '9@fW', 'p&amp;2J'], cipher = k.show([[3, 9.600]], '<rect x="708" y="130" width="104" height="30" rx="4" fill="#23372f" stroke="#8fae9f" stroke-width="2"/>' + mix.map((t, i) => k.loop([[0, `opacity:${i ? 0 : 1};animation-timing-function:step-end`], ...(i ? [[i * .5, 'opacity:1;animation-timing-function:step-end']] : []), [(i + 1) * .5, 'opacity:0;animation-timing-function:step-end'], [2, `opacity:${i ? 0 : 1}`]].filter((f, n, l) => !l[n + 1] || l[n + 1][0] !== f[0]), mid(760, 152, 21, '#a8d6bf', t), 'g', '', { p: 2 })).join(''));
      const board = (bx, w, y, h) => `<rect x="${bx - w / 2}" y="${y}" width="${w}" height="${h}" rx="5" fill="${PALE}" stroke="${INK}" stroke-width="2.500"/>`;
      const seal = k.lit(0, '<circle cx="1233" cy="127" r="17"/>', { n: EVER, t: 2.5, c: '#fff8d0', o: .6 }) + k.show([[1.2, 2.700]], '<circle cx="1233" cy="127" r="26" fill="none" stroke="#c5443c" stroke-width="4"/>');
      const lines = k.show([[.3, 9.900]], board(400, 300, 8, 34) + mid(400, 32, 21, INK, 'ssh yedek@10.0.8.4')) + k.show([[1.2, 2.700]], board(1160, 236, 8, 34) + mid(1160, 32, 20, '#4f7a58', 'parmak izi doğru')) + k.show([[5.9, 7]], board(1160, 236, 8, 34) + mid(1160, 32, 20, '#4f7a58', 'yedek@arsiv:~$'));
      const spy = k.show([[3.700, 5.500], [7.500, 9]], board(980, 96, 270, 34) + mid(980, 294, 20, '#b5483f', '???'));
      const lid = (cx, cy, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/><path d="M${cx - r} ${cy}Q${cx} ${cy + r} ${cx + r} ${cy}" stroke="${INK}" stroke-width="1.200"/>`);
      return k.cut('<rect x="674" y="46" width="172" height="192"/>', '-zemin') + lines + way(k.cut(CAR) + cipher) + seal + spy + lid(236.500, 140, 4.500, '#e2953f', [1, 4.4, 8.2]) + lid(1270.500, 141, 5.500, '#8c857d', [2.900, 6.1, 9]) + lid(1286, 140.500, 5.500, '#8c857d', [2.900, 6.1, 9]);
    }),

    // Halkalar: ağacın yaşı kesitinden, kernel'ın yaşı sürümünden okunur. Büyüteç halkaları dıştan içe sayar.
    halka: scene('halka', 1520, 330, k => {
      const INK = '#3a2d28', C = [737, 165], mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"'), PALE = '#fff3d6';
      const RINGS = [[118, '6.12', 2024], [92, '6.1', 2022], [68, '5.10', 2020], [45, '4.19', 2018], [24, '4.4', 2016]], T = 1.8;
      const rings = RINGS.map(([r, v, y], i) => {
        const a = .4 + i * T, b = a + T;
        return k.show([[a, b]], `<circle cx="${C[0]}" cy="${C[1]}" r="${r}" stroke="#c5443c" stroke-width="5" fill="none"/>`) +
          k.show([[a + .2, 9.700]], `<g opacity="${1 - i * .02}">` + label(318, 46 + i * 30, 23, INK, v, 'font-weight="700"') + label(390, 46 + i * 30, 23, '#9a6a3c', String(y), 'font-weight="700"') + '</g>') +
          k.show([[a, b]], `<rect x="309" y="${25 + i * 30}" width="146" height="29" rx="4" fill="none" stroke="#c5443c" stroke-width="3"/>`);
      }).join('');
      const fall = (x, d, c) => { const at = (dx, y, r, o) => `transform:translate(${x + dx}px,${y}px) rotate(${r}deg);opacity:${o};animation-timing-function:ease-in-out`; return k.loop([[0, at(0, -12, 0, 1)], [1.6, at(26, 80, 80, 1)], [3.2, at(-8, 170, 30, 1)], [4.6, at(16, 288, 130, 1)], [5, at(16, 290, 130, 0)]], `<path d="M0 -9Q9 -3 0 11Q-9 -3 0 -9Z" style="fill:${c}" stroke="${INK}" stroke-width="1.400"/><path d="M0 -7V14" stroke="${INK}" stroke-width="1.200"/>`, 'g', '', { p: 5, d }); };
      const lens = k.lit(0, '<ellipse cx="616" cy="171" rx="17" ry="26" transform="rotate(18 616 171)"/>', { n: EVER, t: 1.8, c: '#fff', o: .55 });
      const pen = k.loop([[0, 'transform:translate(0,0)'], [.25, 'transform:translate(3px,2px)'], [.5, 'transform:translate(0,0)']], k.cut('<path d="M938 160H962V186L954 198L940 192Z"/>'), 'g', '', { p: .5 });
      const lamp = k.lit(0, '<circle cx="985" cy="113" r="9"/>', { n: EVER, t: 2.5, c: '#fff8d0', o: .9 });
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="${INK}" stroke-width="1.200"/>`);
      return rings + lens + pen + lamp + fall(330, 0, '#c9843c') + fall(1160, 1.7, '#b5583a') + fall(1200, 3.4, '#d0a040') + fall(500, 2.500, '#b5583a') +
        k.show([[.6, 5]], mid(1170, 70, 21, '#4f7a58', 'dış halka') + mid(1170, 98, 21, '#4f7a58', 'yeni')) + k.show([[5, 9.700]], mid(1170, 70, 21, '#b5483f', 'iç halka') + mid(1170, 98, 21, '#b5483f', 'eski')) + lid(549.500, 170, 5.500, '#e2953f', [1.6, 5.3, 8.4]) + lid(571, 167, 5, '#e2953f', [1.6, 5.3, 8.4]);
    }),

    // Fırın: sokağa bakan iki pencere dış taramada görünür, içerideki servis gözü (127.0.0.1) yalnızca dükkândan görünür.
    firin: scene('firin', 1520, 330, k => {
      const INK = '#3a2d28', PALE = '#fff3d6', GREEN = '#4f7a58', RED = '#b5483f', IN = 5, mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const tag = (x, y, t, c = PALE, w = 74) => `<rect x="${x - w / 2}" y="${y - 21}" width="${w}" height="29" rx="4" fill="${c}" stroke="${INK}" stroke-width="2.500"/>` + mid(x, y + 1, 21, INK, t);
      const ray = (path, a, b, c) => k.show([[a, b]], k.loop([[0, 'stroke-dashoffset:0'], [.5, 'stroke-dashoffset:-24']], '', 'path', `d="${path}" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-dasharray="12 12"`, { p: .5 }));
      const out = [[.5, 1.8, 'M412 176L468 156', 487, '25'], [1.8, 3.1, 'M412 176Q500 128 578 150', 600, '443']];
      const scan = out.map(([a, b, path, x, p]) => ray(path, a, b, RED) + k.show([[a + .5, 9.7]], tag(x, 78 - (x > 500 ? 8 : 0), p))).join('');
      // Üçüncü ışın dış duvarda kalır, servis gözüne ulaşmaz
      const stop = ray('M412 180Q540 262 668 214', 3.1, 4.6, RED) + k.show([[3.5, 4.6]], `<path d="M668 202L690 226M690 202L668 226" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>`);
      const inside = ray('M934 186L990 166', IN + .5, 9.7, GREEN) + k.show([[IN + 1, 9.7]], '<path d="M989 219V146Q992 112 1012 111Q1031 113 1033 148V225Z" fill="none" style="fill:none" stroke="#4f7a58" stroke-width="5"/>' + tag(1012, 84, '127.0.0.1', PALE, 134));
      const row = (y, p, from, c, note) => k.show([[from, 9.7]], label(30, y, 24, INK, p, 'font-weight="700"') + label(104, y, 24, c, note, 'font-weight="700"'));
      const list = k.show([[.3, IN]], label(30, 44, 22, RED, 'dış tarama', 'font-weight="700"')) + k.show([[IN, 9.7]], label(30, 44, 22, GREEN, 'içeriden bakınca', 'font-weight="700"')) + row(86, '25', 1, '#8a6f68', 'açık') + row(122, '443', 2.3, '#8a6f68', 'açık') + row(158, '6379', IN + 1, GREEN, 'yerel');
      const flame = v => `transform-origin:1153px 190px;transform:scale(1,${v});animation-timing-function:ease-in-out`;
      const fire = k.loop([[0, flame(1)], [.3, flame(1.1)], [.6, flame(.96)], [.8, flame(1.060)], [1, flame(1)]], k.cut('<path d="M1134 190Q1130 168 1146 160Q1150 148 1154 150Q1172 160 1172 190Z"/>'), 'g', '', { p: 1 }) + k.lit(0, '<circle cx="1153" cy="176" r="34"/>', { n: EVER, t: 1.25, c: '#ffb04a', o: .35 });
      const steam = [0, 1, 2].map(i => { const at = (y, o) => `transform:translate(0,${y}px);opacity:${o}`; return k.loop([[0, at(8, 0)], [.8, at(-4, .8)], [2.5, at(-26, 0)]], `<path d="M${1202 + i * 22} 180q-5 -7 0 -13t0 -13" stroke="#fffdf4" stroke-width="3" stroke-linecap="round"/>`, 'g', '', { p: 2.5, d: i * .8 }); }).join('');
      const lens = k.lit(0, '<ellipse cx="388" cy="183.500" rx="4" ry="6"/><ellipse cx="401" cy="180" rx="4" ry="7"/>', { n: EVER, t: 2, c: '#fff', o: .8 });
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="${INK}" stroke-width="1.200"/>`);
      return fire + steam + lens + list + scan + stop + inside + lid(911, 192.500, 5, '#e2953f', [1.5, 5.2, 8.3]) + lid(926.500, 190, 4.600, '#e2953f', [1.5, 5.2, 8.3]) + lid(1234, 136, 4.500, '#8d5c3a', [2.900, 6.600, 9]) + lid(1258, 135, 4.500, '#8d5c3a', [2.900, 6.600, 9]);
    }),

    // Kanyon: raporun dört bulgusu sırayla tartılır. Hepsi aynı ağırlıkta görünür, sıralama okuyana kalır.
    kanyon: scene('kanyon', 1520, 330, k => {
      const INK = '#3a2d28', T = 2.350, GO = 'ease-in-out', mid = (x, y, s, c, t) => label(x, y, s, c, t, 'text-anchor="middle" font-weight="700"');
      const ROCK = [['hesap', 289, '252,183 262,161 289,148 304,150 314,160 326,184 322,196 304,205 299,198 250,198'], ['grup', 382, '344,185 354,166 386,149 402,150 414,164 421,186 418,197 404,204 401,198 351,198'], ['kernel', 480, '441,187 452,163 484,147 498,152 512,164 518,187 514,198 446,198'], ['veritabanı', 573, '536,184 548,165 590,148 604,152 610,184 608,198 541,198']];
      const CARD = [246, 351, 459, 563].map(x => `<rect x="${x}" y="198.500" width="54" height="19"/>`).join('');
      const pan = v => `transform-origin:736px 76px;transform:scale(1,${v});animation-timing-function:${GO}`, dips = [[0, 1]];
      const drop = v => `transform:translate(0,${v}px);animation-timing-function:${GO}`, front = [[0, drop(0)]];
      ROCK.forEach((r, i) => { const a = .3 + i * T; [[.7, 1, 0], [.95, 1.07, 9.8], [1.15, 1.045, 6.3], [1.35, 1.055, 7.700], [1.700, 1.055, 7.700], [1.95, 1, 0]].forEach(([t, v, d]) => { dips.push([a + t, v]); front.push([a + t, drop(d)]); }); });
      const hang = k.loop([...dips.map(([t, v]) => [t, pan(v)]), [CYCLE, pan(1)]], k.cut('<path d="M729 74H743L792 200Q788 230 736 230Q686 230 682 200Z"/>'));
      const lip = k.loop([...front, [CYCLE, drop(0)]], k.cut('<path d="M684 203Q736 212 789 203Q786 230 736 230Q688 230 684 203Z"/>'));
      const rocks = ROCK.map(([name, x, shape], i) => {
        const a = .3 + i * T, at = (dx, dy) => `transform:translate(${dx}px,${dy}px);animation-timing-function:${GO}`, go = 736 - x;
        const stone = k.loop([[0, at(0, 0)], [a, at(0, 0)], [a + .35, at(go * .5, -88)], [a + .7, at(go, 6)], [a + .95, at(go, 14)], [a + 1.15, at(go, 11)], [a + 1.35, at(go, 12)], [a + 1.700, at(go, 12)], [a + 2, at(go * .5, -88)], [a + 2.3, at(0, 0)], [CYCLE, at(0, 0)]], k.cut(k.poly(shape)));
        return stone + mid(x + (i === 3 ? 13 : 3), 139, 18, INK, name) + k.show([[a, a + 2.3]], mid(470, 48, 24, INK, name + ': ne kadar yetki verir?'));
      }).join('');
      const quill = v => `transform:translate(${v}px,${v / 2}px)`, write = k.loop([[0, quill(0)], [.25, quill(3)], [.5, quill(0)]], k.cut('<path d="M1146 118L1160 120L1184 166L1186 194H1178L1156 170Z"/>'), 'g', '', { p: .5 });
      const notes = ROCK.map((r, i) => k.show([[.3 + i * T + 1.2, 9.800]], `<path d="M1108 ${198 + i * 10}h${[34, 28, 36, 24][i]}" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/>`)).join('');
      const glint = [[284, 165], [384, 164], [486, 166], [592, 163]].map(([x, y], i) => k.lit(i * .6, `<path d="M${x} ${y - 9}L${x + 2.5} ${y - 2.5}L${x + 9} ${y}L${x + 2.5} ${y + 2.5}L${x} ${y + 9}L${x - 2.5} ${y + 2.5}L${x - 9} ${y}L${x - 2.5} ${y - 2.5}Z"/>`, { n: EVER, t: 2.5, c: '#fff', o: .9 })).join('');
      const dust = [0, 1].map(i => { const at = (x, o) => `transform:translate(${x}px,0);opacity:${o}`; return k.loop([[0, at(-40, 0)], [2, at(300, .6)], [5, at(900, 0)]], `<path d="M${i * 420} ${296 + i * 16}q14 -8 26 0t30 -2t34 2" stroke="#fbe0c0" stroke-width="3" stroke-linecap="round"/>`, 'g', '', { p: 5, d: i * 2.5 }); }).join('');
      const lid = (x, y, r, c, times) => k.show(times.map(t => [t, t + .16]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}" stroke="${INK}" stroke-width="1.200"/>`);
      return k.cut('<rect x="248" y="144" width="373" height="64"/><rect x="681" y="77" width="112" height="159"/>', '-zemin') + dust + hang + rocks + lip + k.cut(CARD) + glint + write + notes + lid(209.500, 129, 6, '#e2953f', [1.4, 4.7, 8.1]) + lid(230, 125, 5.500, '#e2953f', [1.4, 4.7, 8.1]) + lid(1203.500, 125, 6.500, '#8c857d', [2.900, 6.2, 9]) + lid(1231.500, 125, 6.500, '#8c857d', [2.900, 6.2, 9]);
    }),

    // Komut geçmişi bir kazı alanıdır: oturumun komutları yüzeyde durur, exit ile dosyanın katmanlarına iner. En eski komut en alttadır.
    history: scene('history', 1520, 330, k => {
      const { rect } = k, DARK = '#24242a', PALE = '#f8eed6', END = 9.5, S = 25, CH = 15, OUT = 5.2, E = 'animation-timing-function:ease-in-out';
      const CMD = [['pwd', .6, 1.6, 620], ['whoami', 2, 3.2, 850], ['exit', 3.7, OUT, 1130]], LAYER = [192, 151, 112];
      const surface = label(620, 28, 18, '#7d6a48', 'bu oturum', 'font-weight="600"') + CMD.map(([cmd, type, enter, x], i) => { const ink = i === 2 ? DARK : PALE, from = i ? CMD[i - 1][2] : 0, go = OUT + .3 + i * .8, land = go + .7, dy = LAYER[i] - 60, y = v => `transform:translate(${v ? 660 - x : 0}px,${v}px);${E}`;
        const word = k.show([[from, land]], label(x, 68, S, '#b4472f', '$', 'font-weight="700"')) + [...cmd].map((c, n) => k.show([[type + n * .13, land]], label(x + (n + 2) * CH, 68, S, DARK, c, 'font-weight="700"'))).join('') + k.show([[land, END]], label(x + 2 * CH, 68, S, ink, cmd, 'font-weight="700"'));
        return k.show([[land, END]], label(620, LAYER[i] + 8, S, ink, String(i + 3), 'font-weight="700"')) + k.loop([[0, y(0)], [go, y(0)], [land, y(dy)], [END, y(dy)], [END + .01, y(0)], [CYCLE, y(0)]], k.show([[enter, land + .5]], `<g fill="${YEL}">${rect(x - 6, 46, (cmd.length + 2) * CH + 12, 30, 0, 4)}</g>`) + word); }).join('');
      const old = [['1', 'ls', 281], ['2', 'cd /var/log', 235]].map(([n, t, y]) => label(620, y + 8, S, PALE, n, 'font-weight="700"') + label(690, y + 8, S, PALE, t, 'font-weight="700"')).join('');
      const file = `<rect x="52" y="172" width="240" height="44" rx="5" fill="${PALE}" stroke="${DARK}" stroke-width="3"/>` + label(172, 202, 24, DARK, '~/.bash_history', 'text-anchor="middle" font-weight="700"') + k.show([[OUT, OUT + 3]], `<rect x="52" y="172" width="240" height="44" rx="5" fill="none" stroke="${YEL}" stroke-width="6"/>`);
      // Köstebeğin baretindeki ışık katmanları tarar
      const beam = k.loop([[0, `transform-origin:488px 184px;transform:rotate(-14deg);${E}`], [2.5, `transform-origin:488px 184px;transform:rotate(16deg);${E}`], [5, `transform-origin:488px 184px;transform:rotate(-14deg)`]], `<polygon points="492,180 610,150 610,216 492,189" fill="#fff6c4" opacity=".28"/>`, 'g', '', { p: 5 });
      const fossils = [[1236, 191], [1294, 189], [1176, 281], [1293, 277]].map(([x, y], i) => k.lit(i * 1.1, `<path d="M${x + 22} ${y - 14}l3 -8l3 8l8 3l-8 3l-3 8l-3 -8l-8 -3Z" style="fill:inherit"/>`, { n: EVER, t: 5, c: '#fff6c4', o: .9 })).join('');
      return beam + old + surface + file + fossils + blink(k, [[341.5, 38.8, 5], [357, 38.5, 4.5]], CAT, [1.2, 4.4, 7, 9]) + blink(k, [[480.5, 201, 3]], '#5b5861', [2.4, 5.7, 8.3]);
    }),

    // Film seti: kamera ekrandaki her şeyi (komut ve çıktı) filme alır, defter yalnızca komutları tutar
    film: scene('film', 1520, 330, k => {
      const { rect, disc, poly, show, lit, cut } = k, PALE = '#e4e1d4', DARK = '#24242a', SZ = 19, CH = 11.4, END = 9.6;
      const RUNS = [['whoami', 'www-data', .5, 1.7], ['hostname', 'web01', 4.3, 5.7]], STEP = .13;
      const type = (x, y, [cmd, , from]) => show([[from, END]], label(x, y, SZ, YEL, '$')) + [...cmd].map((c, i) => show([[from + i * STEP, END]], label(x + (i + 2) * CH, y, SZ, PALE, c))).join('');
      // Oyuncunun ekranı: komut yazılır, çıktı gelir
      const screen = '<rect x="352" y="14" width="190" height="106" rx="7" fill="#24282d" stroke="#8d9699" stroke-width="2.5"/>' + RUNS.map((r, i) => type(366, 40 + i * 48, r) + show([[r[3], END]], label(366, 63 + i * 48, SZ, ICE, r[1]))).join('') +
        show([[0, .5], [END, CYCLE]], '<rect x="366" y="24" width="11" height="20" fill="' + YEL + '"/>') + show([[2.2, 2.7], [3.2, 3.7]], '<rect x="366" y="72" width="11" height="20" fill="' + YEL + '"/>');
      const keys = RUNS.flatMap(([cmd, , from]) => [...cmd].map((c, i) => show([[from + i * STEP, from + i * STEP + .1]], '<g fill="' + YEL + '">' + disc([334, 372, 345, 380, 338, 366, 350, 376][i], [208, 194, 206, 193, 207, 196, 205, 194][i], 4) + '</g>'))).join('');
      // Kamera: makaralar döner, objektif ekranı görür
      const reel = (x, y, r) => k.move('s-turn', 0, 5, [x, y], cut(disc(x, y, r)), { a: '-360deg' }, EVER);
      const camera = reel(641, 78, 29) + reel(699.5, 79, 28) + lit(0, poly('578,126 578,146 542,120 542,14'), { n: EVER, t: 2.5, c: ICE, o: .14 }) + lit(0, disc(688.5, 149.5, 4), { n: EVER, t: 1, c: '#e58a6a', o: 1 });
      // Film: komut ve çıktı birlikte; defter: yalnızca komut
      const holes = Array.from({ length: 10 }, (_, i) => rect(1268, 26 + i * 21, 9, 11, 0, 2) + rect(1491, 26 + i * 21, 9, 11, 0, 2)).join('');
      const strip = '<rect x="1262" y="18" width="244" height="222" fill="#1d1f23" stroke="#8d9699" stroke-width="2"/><g fill="#8d9699">' + holes + '</g>' + label(1384, 48, 19, YEL, 'komut + çıktı', 'text-anchor="middle" font-weight="700"') + '<path d="M1290 62H1478" stroke="#555c62" stroke-width="2"/>' +
        RUNS.map((r, i) => show([[r[3] + .5, END]], label(1296, 96 + i * 72, 20, YEL, '$') + label(1320, 96 + i * 72, 20, PALE, r[0]) + label(1296, 122 + i * 72, 20, ICE, r[1]))).join('');
      const feed = pulses(k, 'M720 104C790 30 900 14 1010 14H1262', ICE, 4, 8, RUNS.map(r => [r[3] - .3, r[3] + .5, -9, 101]));
      const note = '<rect x="876" y="58" width="170" height="104" rx="4" fill="#f6efdc" stroke="' + DARK + '" stroke-width="2.5"/><path d="M984 162L996 184L1004 162" style="fill:#f6efdc" stroke="' + DARK + '" stroke-width="2.5" stroke-linejoin="round"/>' + label(961, 82, 18, '#6f6a5e', 'yalnızca komut', 'text-anchor="middle" font-weight="700"') +
        RUNS.map((r, i) => show([[r[2] + r[0].length * STEP + .2, END]], label(961, 114 + i * 28, 20, DARK, r[0], 'text-anchor="middle" font-weight="700"') + '<path d="M' + (978 + i * 6) + ' ' + (197 + i * 5) + 'L' + (1004 + i * 6) + ' ' + (190 + i * 4) + '" stroke="' + DARK + '" stroke-width="2"/>')).join('');
      const alive = lit(0, disc(177, 49, 17), { n: EVER, t: 5, c: '#fffbe0', o: .7 }) + lit(.3, disc(287, 71, 4), { n: EVER, t: 1.25, c: YEL, o: 1 }) + show([[2.4, 2.55], [6.8, 6.95]], '<g fill="#8f918c">' + disc(290, 119, 7.5) + disc(314, 118, 7.5) + '</g>') +
        show([[3.4, 3.55], [8.2, 8.35]], '<g fill="#e08f3c">' + disc(738, 144, 5.5) + disc(760, 147, 5.5) + '</g>');
      return camera + screen + keys + feed + strip + note + alive;
    }),

    '01-introduction': scene('01-introduction', 1520, 515, k => {
      const { rect, lit, run } = k;
      const tool = (cls, d, t, o, points, more, n) => k.floor(k.poly(points), 7.6) + k.move(cls, d, t, o, k.cut(k.poly(points)), more, n);
      return core(k, .4, 759.6, 236.4, 126, 93.4, 20) +
        lit(.6, rect(857, 119, 30, 16, 47, 2), { n: EVER, t: 2.6, o: .9 }) + lit(1, rect(870, 355, 42, 7, -46), { n: EVER, t: 2.6, o: .9 }) +
        run(.8, 'M902 265L909 268C903 312 877 349 842 368L832 361', { n: EVER, t: 2.4, sw: 4, c: '#fff3b8', len: 20 }) +
        // Aletler soldan sağa sırayla: cımbız, çekiç, kumpas, anahtar, büyüteç, tornavida
        tool('s-nudge', 1, .8, [126, 474], '118,462 236,384 250,382 270,386 270,420 222,445 150,486 120,486', { a: '-3deg' }, 2) +
        tool('s-tap', 2, .55, [234, 484], '304,380 350,376 412,386 412,428 372,426 330,454 250,504 222,504 217,472 298,422 316,408 304,407', { a: '5deg' }, 3) +
        tool('s-slide', 3.4, 1, [0, 0], '452,381 538,381 558,395 558,404 544,418 514,432 484,448 416,500 386,505 380,498 384,480 436,440 442,438 442,418 460,417 436,405 436,395', { x: '-11px', y: '8px' }) +
        tool('s-nudge', 4.2, .8, [1078, 442], '1010,398 1034,387 1060,393 1066,412 1110,454 1136,460 1149,476 1147,498 1118,501 1090,492 1083,472 1040,430 1012,420', { a: '9deg' }, 2) +
        tool('s-slide', 5.4, .7, [0, 0], '1152,381 1206,381 1208,420 1225,440 1218,457 1180,463 1150,455 1142,440 1152,420', { x: '0px', y: '-12px' }) +
        `<g clip-path="${k.clip('<ellipse cx="1179.5" cy="396.5" rx="17" ry="6"/>')}">` + k.move('s-sweep', 6.1, .8, [0, 0], '<rect x="1148" y="388" width="8" height="18" fill="#fff"/>') + '</g>' +
        tool('s-slide', 6.2, .6, [0, 0], '1232,402 1244,402 1284,422 1300,424 1322,434 1368,456 1373,476 1360,493 1346,493 1304,469 1284,454 1236,424 1231,412', { x: '-12px', y: '-7px' }, 2);
    })
  };
})(typeof window !== 'undefined' ? window : globalThis);
