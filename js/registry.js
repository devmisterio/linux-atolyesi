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
