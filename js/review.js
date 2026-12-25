// Tekrar planı: yardımsız çözülen adım artan aralıklarla yeniden sorulur, zorlanılan adım hemen listeye girer.
// store.review[id]: 1 = sırada alternatif, 2 = sırada asıl soru. store.plan[id] = [geçilen tekrar sayısı, gün]; gün null ise tekrarlar bitti.
(function (root) {
  const GAPS = [1, 3, 7, 21], ROUND = 12;
  const R = root.LAB.review = {
    GAPS, ROUND,
    // Yerel takvim günü; gece yarısı değişir.
    today: (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5),
    due: (store, id, day) => !!store.review[id] || (!!store.plan[id] && store.plan[id][1] !== null && store.plan[id][1] <= day),
    // Zorlanılanlar önce, sonra en çok gecikenler.
    list: (store, ids, day) => ids.filter(id => R.due(store, id, day)).sort((a, b) => !!store.review[b] - !!store.review[a] || (store.review[a] ? 0 : store.plan[a][1] - store.plan[b][1])),
    slip(store, id, onAlt) { store.review[id] = onAlt ? 2 : 1; delete store.plan[id]; },
    // Ders içinde yeniden çözmek aralığı uzatmaz, çünkü anlatım açıktır.
    pass(store, id, day, inReview) {
      const p = store.plan[id];
      if (store.review[id] || !p) { delete store.review[id]; store.plan[id] = [0, day + GAPS[0]]; }
      else if (inReview && R.due(store, id, day)) { const n = p[0] + 1; store.plan[id] = [n, n < GAPS.length ? day + GAPS[n] : null]; }
    },
    useAlt: (store, id) => store.review[id] ? store.review[id] !== 2 : !store.plan[id] || store.plan[id][0] % 2 === 0,
    // Plan özelliğinden önce çözülen adımlar günde 10 tane olacak şekilde dağıtılır.
    adopt(store, ids, day) { ids.filter(id => store.done[id] && !store.review[id] && !store.plan[id]).forEach((id, i) => { store.plan[id] = [0, day + 1 + Math.floor(i / 10)]; }); },
    next(store, ids, day) {
      const days = ids.filter(id => store.plan[id] && store.plan[id][1] > day).map(id => store.plan[id][1]);
      if (!days.length) return null;
      const at = Math.min(...days); return { days: at - day, count: days.filter(d => d === at).length };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
