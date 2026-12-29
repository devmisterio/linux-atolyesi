(function () {
  const { Shell } = LabShell, R = LAB.review, KEY = 'linux-atolyesi.v1';
  const $ = s => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };

  /* ---------- İlerleme ---------- */
  let store = { done: {}, review: {}, plan: {}, last: null }, canSave = true;
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) store = { done: v.done || {}, review: v.review || {}, plan: v.plan || {}, last: v.last || null }; } catch (e) { /* bozuk veya kapalı depo: sıfırdan başla */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { canSave = false; } };

  const lessons = LAB.chapters.flatMap(c => c.lessons.map(l => ({ ...l, chapter: c })));
  const steps = new Map(lessons.flatMap(l => l.steps.map(s => [s.id, { ...s, lesson: l }])));
  const doneIn = l => l.steps.filter(s => store.done[s.id]).length;
  R.adopt(store, [...steps.keys()], R.today()); save();
  const reviewIds = () => R.list(store, [...steps.keys()], R.today());
  const upcoming = () => { const n = R.next(store, [...steps.keys()], R.today()); return n && `Sıradaki tekrar: ${n.days === 1 ? 'yarın' : n.days + ' gün sonra'}, ${n.count} adım`; };

  /* ---------- Durum ---------- */
  let view = null;      // { title, ids, idx, review, lesson }
  let step = null;      // ekrandaki adım; tekrarda alternatifi olabilir
  let shell = null, slipped = false, solved = false, showHint = false, showSol = false, resetArmed = false, openCh = 0, onAlt = false;
  const no = c => String(c.no).padStart(2, '0');

  function openLesson(id, idx) {
    const l = lessons.find(x => x.id === id);
    if (idx === undefined) { idx = l.steps.findIndex(s => !store.done[s.id]); if (idx < 0) idx = 0; }
    openCh = l.chapter.no;
    view = { title: l.title, ids: l.steps.map(s => s.id), idx, lesson: l };
    go(idx, true);
  }
  function openReview() { view = { title: 'Tekrar et', ids: shuffle(reviewIds().slice(0, R.ROUND)), idx: 0, review: true }; go(0, true); }

  function go(idx, fresh) {
    view.idx = idx; slipped = solved = showHint = showSol = false;
    if (view.lesson) { store.last = [view.lesson.id, Math.min(idx, view.ids.length - 1)]; save(); }
    const base = steps.get(view.ids[idx]);
    onAlt = !!(view.review && base && base.alt && R.useAlt(store, base.id));
    const st = step = onAlt ? { id: base.id, lesson: base.lesson, teach: base.teach, badge: base.badge, ...base.alt } : base;
    const needsTerm = st && (!st.question || (!view.review && !st.practice && view.lesson.kind === 'interactive'));
    $('#term').hidden = !needsTerm;
    $('#main').classList.toggle('quiz', !!(st && st.question));
    if (needsTerm) {
      const machine = st.machine || 'atolye';
      // Sırayla ilerlerken oturum sürer, yalnızca ekran temizlenir; atlayınca, tekrarda, clean adımlarda veya makine değişince yenisi açılır.
      if (fresh || view.review || (st.practice && st.setup) || st.clean || !shell || shell.machineId !== machine) {
        shell = new Shell(machine); (st.setup || []).forEach(l => shell.run(l)); shell.history = [];
        Term.reset(shell);
      } else Term.clear();
    } else shell = null;
    closeNav(); renderNav(); renderStep(); $('#lesson').scrollTop = 0;
    if (needsTerm && !st.question && matchMedia('(pointer: fine)').matches) Term.focus();
  }

  function solve(st) {
    solved = true; store.done[st.id] = true;
    if (!slipped) R.pass(store, st.id, R.today(), !!view.review);
    save(); renderNav();
  }
  // 1: tekrarda alternatif soru gelir, 2: sıra yine asıl soruda
  function slip(st) { slipped = true; R.slip(store, st.id, onAlt); save(); renderNav(); }

  /* ---------- Menü ---------- */
  function closeNav() { document.body.classList.remove('nav-open'); $('#menu').setAttribute('aria-expanded', 'false'); }
  $('#menu').onclick = () => { const o = document.body.classList.toggle('nav-open'); $('#menu').setAttribute('aria-expanded', o); };

  function renderNav() {
    const nav = $('#nav'); nav.replaceChildren();
    const rv = reviewIds();
    const r = btn('Tekrar et', 'nav-item review' + (view && view.review ? ' on' : ''), openReview);
    r.append(el('span', 'n', String(rv.length))); if (rv.length || (view && view.review)) nav.append(r); else if (upcoming()) nav.append(el('p', 'soon later', upcoming()));
    // Yalnızca bir bölüm açık durur; ders değişince o dersin bölümü açılır.
    LAB.chapters.filter(c => !c.soon).forEach(c => {
      const open = openCh === c.no, h = el('h2');
      const t = btn('', 'chap', () => { openCh = open ? 0 : c.no; renderNav(); document.getElementById('ch' + c.no).focus(); });
      t.id = 'ch' + c.no; t.setAttribute('aria-expanded', open);
      t.append(el('span', 'n', no(c)), document.createTextNode(c.title)); h.append(t); nav.append(h);
      if (!open) return;
      c.lessons.forEach(l => {
        const d = doneIn(l), all = d === l.steps.length, on = view && view.lesson && view.lesson.id === l.id;
        const b = btn(l.title, 'nav-item' + (on ? ' on' : ''), () => openLesson(l.id));
        if (on) b.setAttribute('aria-current', 'page');
        if (d) b.append(el('span', 'n', all ? '✓' : `${d}/${l.steps.length}`));
        nav.append(b);
      });
    });
    const soon = LAB.chapters.filter(c => c.soon);
    if (soon.length) { const p = el('p', 'soon', `${soon.length} bölüm daha yakında`); p.title = soon.map(c => `${c.no}. ${c.title}`).join('\n'); nav.append(p); }
    // Onay, karar verilene kadar açık kalır. Silme düğmesi ilk düğmenin yerine gelmez ki çift tıklama ilerlemeyi silmesin.
    const arm = on => { resetArmed = on; renderNav(); $(on ? '.confirm .keep' : '.reset').focus(); };
    if (resetArmed) {
      const box = el('div', 'confirm'), row = el('div', 'row');
      box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'İlerlemeyi sıfırla');
      row.append(btn('Vazgeç', 'keep', () => arm(false)), btn('Evet, sıfırla', 'wipe', () => {
        resetArmed = false; store = { done: {}, review: {}, plan: {}, last: null }; save(); openLesson(lessons[0].id, 0);
      }));
      box.append(el('p', '', 'Tüm ilerlemen ve tekrar listen silinecek. Emin misin?'), row);
      box.onkeydown = e => { if (e.key === 'Escape') arm(false); };
      nav.append(box);
    } else nav.append(btn('İlerlemeyi sıfırla', 'reset', () => arm(true)));
    if (!canSave) nav.append(el('p', 'warn', 'Tarayıcı kaydetmeye izin vermiyor. İlerlemen sekme kapanınca silinir.'));
    const total = steps.size, done = [...steps.keys()].filter(id => store.done[id]).length;
    $('#total').textContent = `${done} / ${total} adım`;
  }

  /* ---------- Ders ---------- */
  const next = () => { if (view.idx < view.ids.length) go(view.idx + 1, false); };

  function renderStep() {
    const box = $('#lesson'); box.replaceChildren();
    const wrap = el('div', 'col'); box.append(wrap);
    if (view.idx >= view.ids.length) return renderEnd(wrap);
    const st = step;

    const pic = view.lesson && (st.banner || (view.idx === 0 && view.lesson.id === view.lesson.chapter.lessons[0].id && view.lesson.chapter.banner));
    if (pic) {
      const cls = 'banner' + (view.lesson.kind === 'interactive' ? ' strip' : ''), sc = LAB.scenes[pic.replace(/^.*\/|\.jpg$/g, '')];
      const i = el('img', sc ? '' : cls); i.src = pic; i.alt = '';
      if (sc) { const f = el('div', cls); f.innerHTML = sc; f.prepend(i); wrap.append(f); } else wrap.append(i);
    }
    const top = el('div', 'top');
    const head = el('div'), ch = st.lesson.chapter;
    head.append(el('p', 'tag', `${no(ch)} / ${ch.title}`), el('h1', '', view.title)); top.append(head);
    if (view.review) head.append(el('p', 'sub', `${st.lesson.title} dersinden`));
    const dots = el('div', 'dots');
    view.ids.forEach((id, i) => {
      const b = btn('', 'dot' + (i === view.idx ? ' on' : '') + ((view.review ? R.due(store, id, R.today()) : store.review[id]) ? ' rev' : store.done[id] ? ' ok' : '') + (i && steps.get(id).practice && !steps.get(view.ids[i - 1]).practice ? ' first' : ''), () => go(i, true));
      b.setAttribute('aria-label', `Adım ${i + 1}`); b.title = `Adım ${i + 1}`;
      if (i === view.idx) b.setAttribute('aria-current', 'step');
      dots.append(b);
    });
    dots.append(el('span', 'n', `${view.idx + 1} / ${view.ids.length}`));
    top.append(dots); wrap.append(top);

    const badge = st.badge || (st.practice && 'Pekiştirme');
    if (badge) wrap.append(el('p', 'badge', badge + (st.machine ? `: ${LabShell.MACHINES[st.machine].host}` : '')));
    if (st.teach) {
      const teach = el('div', 'teach'); teach.innerHTML = st.teach;
      // Tekrarda önce hatırlamayı dene: anlatım kapalı gelir.
      if (view.review) { const d = el('details'); d.append(el('summary', '', 'Anlatımı göster'), teach); wrap.append(d); }
      else wrap.append(teach);
    }
    const card = el('div', 'task'); card.id = 'task'; wrap.append(card);
    if (st.pairs) renderMatch(card, st); else if (st.order) renderOrder(card, st); else if (st.question) renderQuiz(card, st); else renderTask(card, st);
  }

  const showOut = (card, st) => { if (st.output) card.append(el('pre', 'output', st.output)); };
  function feedback(card, kind, text) {
    const old = card.querySelector('.fb'); if (old) old.remove();
    if (!text) return;
    const f = el('div', 'fb ' + kind); f.append(el('b', '', kind === 'good' ? 'Doğru. ' : kind === 'bad' ? 'Bu değil. ' : 'Henüz değil. '), document.createTextNode(text));
    card.append(f); f.scrollIntoView({ block: 'nearest' });
  }
  function nextButton(focus) {
    const b = btn(view.idx === view.ids.length - 1 ? 'Bitir' : 'Sonraki adım', 'primary', next);
    b.title = 'Ctrl+Enter'; if (focus) setTimeout(() => b.focus({ preventScroll: true })); return b;
  }

  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  function finish(card, st, why) {
    solve(st); feedback(card, 'good', why);
    const row = el('div', 'row'); row.append(nextButton(true)); card.append(row); row.scrollIntoView({ block: 'nearest' });
  }

  // Fare ve dokunmayla sürükleme. on.move(x, y) sürüklerken, on.drop(x, y) bırakınca çağrılır; iptalde x tanımsızdır.
  function draggable(node, on) {
    let from = null, x = 0, y = 0, live = false, raf = 0;
    const box = $('#lesson');
    const tick = () => {
      const r = box.getBoundingClientRect(), d = y < r.top + 45 ? -7 : y > r.bottom - 45 ? 7 : 0;
      if (d) { box.scrollTop += d; on.move(x, y); }
      raf = requestAnimationFrame(tick);
    };
    const end = ok => {
      if (!from) return;
      from = null; cancelAnimationFrame(raf);
      if (!live) return;
      live = false; node.classList.remove('drag'); node.wasDragged = true; setTimeout(() => { node.wasDragged = false; });
      if (ok) on.drop(x, y); else on.drop();
    };
    node.classList.add('grab');
    node.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary || node.disabled) return; from = [e.clientX, e.clientY]; node.setPointerCapture(e.pointerId); });
    node.addEventListener('pointermove', e => {
      if (!from) return;
      x = e.clientX; y = e.clientY;
      if (!live) {
        if (Math.hypot(x - from[0], y - from[1]) < 5) return;
        live = true; on.start(...from); node.classList.add('drag'); raf = requestAnimationFrame(tick);
      }
      on.move(x, y);
    });
    node.addEventListener('pointerup', () => end(true));
    ['pointercancel', 'lostpointercapture'].forEach(t => node.addEventListener(t, () => end(false)));
  }
  // Yer değiştiren öğeyi eski yerinden yenisine kaydırır.
  const glide = (node, dx, dy) => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); };

  function renderMatch(card, st) {
    card.append(el('p', 'ask', st.question), el('p', 'hint', 'Soldakileri sürükleyip sağdaki karşılığının üzerine bırak.'));
    const grid = el('div', 'match'), L = el('div', 'opts'), R = el('div', 'opts'); let cur = null, left = st.pairs.length;
    // Klavyeyle de çözülebilsin diye seçip Enter'a basmak da çalışır.
    const pick = b => { cur = b; L.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
    const place = (k, b) => {
      const p = b.pair;
      if (k.pair !== p) { slip(st); feedback(card, 'bad', `Bu açıklama ${k.pair[0]} için uymuyor. ${p[0]} için doğru olurdu.`); return false; }
      b.prepend(el('b', '', p[0] + ' ')); [b, k].forEach(x => { x.classList.add('good'); x.disabled = true; });
      feedback(card, '', ''); pick(null);
      if (!--left) finish(card, st, st.why);
      return true;
    };
    shuffle(st.pairs).forEach(p => {
      const b = btn(p[0], 'opt key', () => { if (!b.wasDragged) pick(b); }); b.pair = p; L.append(b);
      let gx = 0, gy = 0, dx = 0, dy = 0, over = null;
      const aim = t => { if (over) over.classList.remove('over'); over = t; if (t) t.classList.add('over'); };
      draggable(b, {
        start(x, y) { const r = b.getBoundingClientRect(); gx = x - r.left; gy = y - r.top; dx = dy = 0; pick(null); feedback(card, '', ''); },
        move(x, y) {
          const r = b.getBoundingClientRect(); dx += x - gx - r.left; dy += y - gy - r.top;
          b.style.transform = `translate(${dx}px, ${dy}px)`;
          const t = document.elementFromPoint(x, y), o = t && t.closest('.opt');
          aim(o && R.contains(o) && !o.disabled ? o : null);
        },
        drop(x) { const t = over; aim(null); b.style.transform = ''; if (x === undefined || !t || !place(b, t)) glide(b, dx, dy); }
      });
    });
    shuffle(st.pairs).forEach(p => {
      const b = btn(p[1], 'opt', () => {
        if (!cur || !place(cur, b)) return;
        const nx = L.querySelector('button:not(:disabled)'); if (nx) nx.focus({ preventScroll: true });
      });
      b.pair = p; R.append(b);
    });
    grid.append(L, R); card.append(grid);
  }

  function renderOrder(card, st) {
    card.append(el('p', 'ask', st.question), el('p', 'hint', 'Satırları sürükleyip doğru sıraya koy, sonra kontrol et.'));
    const list = el('div', 'opts sort'), top = n => n.offsetTop - list.offsetTop;
    // Sürüklenen satır yerinde kalır, komşusu öbür yanına geçer: böylece imleç de odak da kaybolmaz.
    const swap = (b, down) => {
      const n = down ? b.nextElementSibling : b.previousElementSibling; if (!n) return false;
      const was = top(n); if (down) b.before(n); else b.after(n);
      glide(n, 0, was - top(n)); return true;
    };
    let mix; do mix = shuffle(st.order); while (mix.every((t, i) => t === st.order[i]));
    mix.forEach(t => {
      const b = btn(t, 'opt'); b.text = t; b.title = 'Klavyede yukarı ve aşağı ok tuşlarıyla da taşınır'; list.append(b);
      let gy = 0, at = 0;
      draggable(b, {
        start(x, y) { gy = y - b.getBoundingClientRect().top; feedback(card, '', ''); },
        move(x, y) {
          at = Math.max(-10, Math.min(list.offsetHeight - b.offsetHeight + 10, y - gy - list.getBoundingClientRect().top));
          for (let n; (n = b.nextElementSibling) && at + b.offsetHeight > top(n) + n.offsetHeight / 2;) swap(b, true);
          for (let n; (n = b.previousElementSibling) && at < top(n) + n.offsetHeight / 2;) swap(b, false);
          b.style.transform = `translateY(${at - top(b)}px)`;
        },
        drop() { b.style.transform = ''; glide(b, 0, at - top(b)); }
      });
      b.addEventListener('keydown', e => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault(); if (swap(b, e.key === 'ArrowDown')) feedback(card, '', '');
      });
    });
    const row = el('div', 'row');
    row.append(btn('Kontrol et', 'primary', () => {
      const rows = [...list.children];
      if (rows.some((b, i) => b.text !== st.order[i])) { slip(st); feedback(card, 'bad', st.orderHint); return; }
      rows.forEach(b => { b.classList.add('good'); b.disabled = true; }); row.remove(); finish(card, st, st.why);
    }));
    card.append(list, row);
  }

  function renderQuiz(card, st) {
    showOut(card, st); card.append(el('p', 'ask', st.question));
    const list = el('div', 'opts' + (st.terminal ? ' shells' : '')), order = shuffle(st.options);
    order.forEach(o => {
      const b = btn(o.t, 'opt', () => {
        if (solved) return;
        if (o.ok) {
          b.classList.add('good');
          list.querySelectorAll('button').forEach(x => { x.disabled = true; });
          finish(card, st, o.why);
        } else { b.classList.add('bad'); b.disabled = true; slip(st); feedback(card, 'bad', o.why); }
      });
      list.append(b);
    });
    card.append(list);
  }

  function renderTask(card, st, note) {
    const away = !solved && LAB.away(shell, st.machine); if (away) note = ['hmm', away];
    card.replaceChildren(el('p', 'ask', st.task));
    if (showHint && !solved) card.append(el('p', 'hint', st.hint));
    if (showSol && !solved) { const p = el('p', 'hint', 'Çözüm: '); p.append(el('code', '', st.solution), document.createTextNode(' Terminale kendin yaz.')); card.append(p); }
    if (note) feedback(card, note[0], note[1]);
    const row = el('div', 'row');
    if (solved) row.append(nextButton(false));
    else {
      if (!showHint) row.append(btn('İpucu', '', () => { showHint = true; renderTask(card, st); Term.focus(); }));
      if (!showSol) row.append(btn('Çözüm', '', () => { showSol = true; slip(st); renderTask(card, st); Term.focus(); }));
    }
    card.append(row);
    if (note || showHint || showSol) row.scrollIntoView({ block: 'nearest' });
  }

  function onCommand(r) {
    const st = view && step;
    if (!st || st.question || solved || !r.line.trim()) return;
    const c = LAB.context(shell, r), card = $('#task');
    if (st.check(c)) { solve(st); renderTask(card, st, ['good', st.why]); return; }
    const w = st.wrong && st.wrong(c);
    renderTask(card, st, w ? ['hmm', w] : r.err ? ['hmm', 'Komut hata verdi. Terminaldeki mesajı oku, çoğu zaman nedeni yazar.'] : null);
  }

  function renderEnd(wrap) {
    const rv = reviewIds();
    if (view.lesson || !rv.length) { const f = el('div'); f.innerHTML = view.lesson && view.lesson.end || LAB.fig('son', 1520, 515, { gears: [[777, 265, 99]] }); wrap.append(f); }
    if (view.review) {
      wrap.append(el('h1', '', rv.length ? 'Tur bitti' : 'Bugünlük tekrar bitti'), el('p', '', rv.length ? `Bugün için ${rv.length} adım daha var.` : upcoming() ? upcoming() + '.' : 'Planlanmış tekrar kalmadı.'));
    } else {
      const mine = view.ids.filter(id => store.review[id]).length, left = view.ids.filter(id => !store.done[id]).length;
      wrap.append(el('h1', '', left ? 'Dersin sonuna geldin' : `${view.title} tamam`));
      wrap.append(el('p', '', (left ? `${left} adımı atladın. ` : '') + (mine ? `${mine} adımda zorlandın, tekrar listene eklendi.` : left ? '' : 'Bütün adımları yardımsız çözdün.')));
      if (!left) wrap.append(el('p', '', 'Unutmaman için bu adımlar 1, 3, 7 ve 21 gün arayla yeniden sorulur.'));
    }
    const row = el('div', 'row'), i = view.lesson ? lessons.findIndex(l => l.id === view.lesson.id) : -1;
    const nx = view.lesson ? lessons[i + 1] : lessons.find(l => doneIn(l) < l.steps.length);
    if (nx) row.append(btn(`Sıradaki ders: ${nx.title}`, 'primary', () => openLesson(nx.id)));
    if (rv.length) row.append(btn(`Tekrar et (${rv.length})`, nx ? '' : 'primary', openReview));
    if (!nx && !rv.length) wrap.append(el('p', '', 'Hazır derslerin hepsini bitirdin. Sırada 3. bölüm var: Dosyalarla Çalışmak.'));
    wrap.append(row);
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.ctrlKey && solved) { e.preventDefault(); next(); }
    if (e.key === 'Escape') closeNav();
  });

  /* ---------- Terminal ---------- */
  const Term = (() => {
    const root = $('#term'), log = el('div', 'log'), form = el('form', 'line'), ps = el('span', 'ps'), input = el('input'), pager = el('div', 'pager');
    input.setAttribute('aria-label', 'Komut'); input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('autocapitalize', 'off'); input.setAttribute('autocorrect', 'off');
    log.setAttribute('role', 'log');
    const scroll = el('div', 'scroll'); form.append(ps, input); scroll.append(log, form); root.append(scroll, pager); pager.hidden = true;
    let sh = null, hist = 0, draft = '';
    // Prompt çok satırlıysa son satır girişin yanında, öncekiler üstte durur.
    let above = null;
    const prompt = () => {
      const p = sh.prompt().split('\n'), last = p.pop();
      if (above) above.remove(); above = null;
      if (p.length) { above = el('pre', 'ps', p.join('\n')); log.append(above); }
      ps.textContent = last; ps.classList.toggle('rootps', sh.user === 'root');
    };
    const down = () => { scroll.scrollTop = scroll.scrollHeight; };
    const echo = text => { const l = el('pre'); l.append(el('span', ps.className, ps.textContent), document.createTextNode(text)); above = null; log.append(l); };
    const print = (text, cls) => log.append(el('pre', cls, text.replace(/\n$/, '')));

    form.onsubmit = e => {
      e.preventDefault();
      const line = input.value; input.value = ''; draft = ''; echo(line);
      const r = sh.run(line);
      if (r.clear) log.replaceChildren();
      r.chunks.forEach(([k, t]) => print(t, k === 'err' ? 'err' : ''));
      hist = sh.past().length; prompt(); down();
      if (r.pager) openPager(r.pager);
      onCommand(r); down();
    };
    // Ctrl+R: yazdıkça geçmişte geriye doğru arar. Enter çalıştırır, Ctrl+C vazgeçer, diğer tuşlar satırı düzenlemeye bırakır.
    let seek = null;
    const look = from => {
      const past = sh.past(); let i = Math.min(from, past.length - 1);
      while (i >= 0 && !past[i].includes(seek.q)) i--;
      seek.fail = !!seek.q && i < 0; if (seek.q && i >= 0) { seek.at = i; input.value = past[i]; }
      ps.textContent = `(${seek.fail ? 'failed ' : ''}reverse-i-search)'${seek.q}': `;
    };
    const endSeek = () => { seek = null; prompt(); };
    const seeking = e => {
      const k = e.key;
      if (e.ctrlKey && k === 'r') { e.preventDefault(); if (seek.q) look(seek.at - 1); }
      else if (e.ctrlKey && (k === 'c' || k === 'g')) { e.preventDefault(); input.value = seek.was; endSeek(); }
      else if (k === 'Backspace') { e.preventDefault(); seek.q = seek.q.slice(0, -1); look(Infinity); }
      else if (k.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); seek.q += k; look(seek.at); }
      else if (!['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Dead'].includes(k)) { if (k !== 'Enter') e.preventDefault(); endSeek(); }
    };
    input.onblur = () => { if (seek) endSeek(); };
    input.onkeydown = e => {
      if (seek) return seeking(e);
      if (e.ctrlKey && e.key === 'r') { e.preventDefault(); seek = { q: '', at: Infinity, was: input.value }; look(Infinity); return; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault(); const past = sh.past(); if (hist === past.length) draft = input.value;
        hist = Math.max(0, Math.min(past.length, hist + (e.key === 'ArrowUp' ? -1 : 1)));
        input.value = hist === past.length ? draft : past[hist];
      } else if (e.key === 'Tab' && !e.shiftKey && input.value.trim()) {
        e.preventDefault(); const c = sh.complete(input.value);
        if (c.list.length) { echo(input.value); print(c.list.join('  ')); prompt(); down(); }
        input.value = c.line;
      } else if (e.ctrlKey && e.key === 'd') { e.preventDefault(); if (!input.value) { input.value = 'exit'; form.requestSubmit(); } }
      else if (e.ctrlKey && e.key === 'l') { e.preventDefault(); log.replaceChildren(); prompt(); }
      else if (e.ctrlKey && e.key === 'c' && input.selectionStart === input.selectionEnd) { e.preventDefault(); echo(input.value + '^C'); input.value = ''; prompt(); down(); }
    };
    scroll.onclick = () => { if (!String(getSelection())) input.focus({ preventScroll: true }); };

    function openPager({ title, text }) {
      const body = el('pre', 'page'); body.tabIndex = 0; body.setAttribute('aria-label', `${title} kılavuz sayfası`);
      const foot = el('div', 'foot'), info = el('span', '', `Manual page ${title}`), find = el('input'); find.hidden = true; find.setAttribute('aria-label', 'Sayfada ara'); find.spellcheck = false;
      const close = () => { pager.hidden = true; pager.replaceChildren(); scroll.inert = false; input.focus({ preventScroll: true }); };
      let term = '', at = -1;
      const paint = () => {
        body.replaceChildren(); if (!term) { body.textContent = text; return []; }
        const low = text.toLowerCase(), t = term.toLowerCase(), marks = []; let i = 0, j;
        while ((j = low.indexOf(t, i)) >= 0) { const m = el('mark', '', text.slice(j, j + t.length)); body.append(text.slice(i, j), m); marks.push(m); i = j + t.length; }
        body.append(text.slice(i)); return marks;
      };
      const jump = d => {
        const m = paint(); if (!term) return;
        if (!m.length) { info.textContent = `Bulunamadı: ${term}`; return; }
        at = (at + d + m.length) % m.length; m[at].classList.add('cur'); body.scrollTop = m[at].offsetTop - body.clientHeight / 3; info.textContent = `${term}: ${at + 1} / ${m.length}`;
      };
      const ask = () => { find.hidden = false; info.textContent = '/'; find.value = ''; find.focus(); };
      find.onkeydown = e => {
        e.stopPropagation();
        if (e.key === 'Enter' && !e.ctrlKey) { term = find.value; at = -1; find.hidden = true; info.textContent = `Manual page ${title}`; body.focus(); jump(1); }
        if (e.key === 'Escape') { find.hidden = true; info.textContent = `Manual page ${title}`; body.focus(); }
      };
      body.onkeydown = e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key, line = 22;
        if (k === 'q' || k === 'Q') close(); else if (k === '/') ask(); else if (k === 'n') jump(1); else if (k === 'N') jump(-1);
        else if (k === 'j' || k === 'Enter' || k === 'ArrowDown') body.scrollTop += line; else if (k === 'k' || k === 'ArrowUp') body.scrollTop -= line;
        else if (k === ' ' || k === 'PageDown') body.scrollTop += body.clientHeight - line; else if (k === 'b' || k === 'PageUp') body.scrollTop -= body.clientHeight - line;
        else if (k === 'g') body.scrollTop = 0; else if (k === 'G') body.scrollTop = body.scrollHeight; else return;
        e.preventDefault();
      };
      foot.append(info, find, btn('/ ara', '', ask), btn('q çık', '', close));
      body.textContent = text; pager.replaceChildren(body, foot); pager.hidden = false; scroll.inert = true; setTimeout(() => body.focus());
    }
    return {
      reset(s) { sh = s; seek = null; hist = s.past().length; draft = ''; above = null; input.value = ''; log.replaceChildren(); pager.hidden = true; pager.replaceChildren(); scroll.inert = false; print(`${s.m.host} (simülasyon). Komut listesi için: help`, 'dim'); prompt(); },
      // clear komutu gibi: görüntü silinir; dizin, kullanıcı ve geçmiş kalır
      clear() { seek = null; draft = ''; hist = sh.past().length; input.value = ''; log.replaceChildren(); pager.hidden = true; pager.replaceChildren(); scroll.inert = false; prompt(); },
      focus() { if (pager.hidden) input.focus({ preventScroll: true }); }
    };
  })();

  const last = store.last && lessons.find(l => l.id === store.last[0]);
  if (last && steps.has(last.steps[store.last[1]]?.id)) openLesson(last.id, store.last[1]); else openLesson(lessons[0].id);
})();
