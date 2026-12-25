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
