// Bölüm kaydı ve görev kontrolünde kullanılan yardımcılar.
(function (root) {
  const chapters = [];
  root.LAB = {
    chapters,
    addChapter(c) {
      const i = chapters.findIndex(x => x.no === c.no);
      if (i < 0) chapters.push(c); else chapters[i] = c;
      chapters.sort((a, b) => a.no - b.no);
    },
    // Anlatım görseli: images/<ad>.jpg. Konumlar görselin kendi pikselleriyle verilir.
    // flow: soldan sağa akış. labels: [ad, açıklama] ya da [ad, açıklama, merkez x]. gears: dönen dişli [merkez x, merkez y, yarıçap]. blinks: yanıp sönen imleç [x, y, en, boy].
    fig(name, w, h, { flow, labels = [], gears = [], blinks = [] } = {}) {
      const pc = (a, b) => +(a / b * 100).toFixed(3) + '%', src = `images/${name}.jpg`;
      const g = gears.map(([x, y, r]) => `<i class="gear" style="left:${pc(x - r, w)};top:${pc(y - r, h)};width:${pc(2 * r, w)};background:url(${src}) ${pc(x - r, w - 2 * r)} ${pc(y - r, h - 2 * r)} / ${pc(w, 2 * r)} auto"></i>`).join('');
      const b = blinks.map(([x, y, bw, bh]) => `<i class="blink" style="left:${pc(x, w)};top:${pc(y, h)};width:${pc(bw, w)};height:${pc(bh, h)}"></i>`).join('');
      const l = labels.map(([t, d, x], i) => `<li style="--i:${i}${x ? `;--x:${pc(x, w)}` : ''}"><b>${t}</b>${d}</li>`).join('');
      return `<figure class="fig${flow ? ' flow' : ''}"><span class="pic"><img src="${src}" alt="" width="${w}" height="${h}">${LAB.scenes[name] || g + b}</span>${l && `<ol>${l}</ol>`}</figure>`;
    },
    // Terminal görevin makinesinde değilse yol gösterir: ssh ile başka sunucuya geçmek kolay fark edilmez
    away(shell, machine = 'atolye') {
      if (!shell || shell.machineId === machine) return '';
      const to = LabShell.MACHINES[machine], back = o => o && (o.machineId === machine || back(o.outer));
      return `Şu an ${shell.m.host} sunucusundasın, bu görev ise ${to.host} makinesinde. ` + (back(shell.outer) ? `Terminale exit yazıp ${to.host} makinesine dön.` : `Dönmek için ssh ${to.user.name}@${to.ip} yaz.`);
    },
    // Kontrol bağlamı: r = Shell.run sonucu
    context(shell, r) {
      const text = r.out + r.ran.map(x => x.page || '').join('');
      return {
        line: r.line, out: r.out, err: r.err, code: r.code, ran: r.ran, shell, text,
        used: (...names) => r.ran.some(x => names.includes(x.name)),
        arg: (name, a) => r.ran.some(x => x.name === name && x.args.includes(a)),
        flag: (name, f) => r.ran.some(x => x.name === name && x.args.some(a => /^-[^-]/.test(a) && a.includes(f))),
        // Çıktıda görünmeli ama komut satırına elle yazılmış olmamalı (echo ile geçilmesin)
        shows: t => text.includes(t) && !r.line.includes(t)
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
