# Linux Atölyesi: tasarım

**Durum:** onaylandı, 2026-12-24

## Amaç
HTB Academy "Linux Fundamentals" modülünde görülen konuları komut yazarak pekiştirmek. İlk sürüm 1. ve 2. bölümü kapsar, 3-8 menüde "yakında" görünür.

## Kapsam dışı
Gerçek Linux çalıştırmak, HTB metinlerini kopyalamak, HTB sorularının cevaplarını vermek, hesap veya sunucu.

## Yaklaşımlar
- **Simüle terminal (seçildi):** kurulum istemez, güvenlidir, görevler otomatik kontrol edilir. Yalnızca eklenen komutları tanır.
- **WSL/Docker:** her komut çalışır, ama kurulum ister ve kontrolü zordur.

## Kurallar
- `index.html` çift tıklayınca açılır; internet ve derleme gerekmez.
- Ders adımlardan oluşur: kısa anlatım, ardından bir terminal görevi veya quiz sorusu.
- Görevler yazılan metne değil sonuca bakar.
- Quizde yanlış cevap veya terminalde "Çözüm"e bakmak adımı tekrar listesine ekler. Terminalde serbest deneme yanlış sayılmaz.
- Listedeki adım, yardımsız ve ilk denemede çözülünce listeden çıkar.
- İlerleme tarayıcının localStorage alanında tutulur.

## Görünüm
Sakin cyberpunk: kömür grisi, soluk sarı, tozlu mavi, kesik köşeler. Neon ve parlama yok. Hareket kısadır, adım açılınca bir kez oynar ve durur; sistemde "hareketi azalt" açıksa hiç oynamaz. Sarı yalnızca sıradaki eylem ve bulunulan yer içindir. Renkler `css/style.css` başındaki değişkenlerdedir. Oyunun logosu ve yazı tipi kullanılmaz.

## Dosyalar
| Dosya | Görevi |
|---|---|
| `js/shell.js` | Simüle Linux: dosya sistemi, komutlar, man sayfaları |
| `js/registry.js` | Bölüm kaydı ve görev kontrol yardımcıları |
| `js/app.js` | Arayüz ve ilerleme |
| `content/*.js` | Her bölüm için bir içerik dosyası |
| `tests/run.js` | `node tests/run.js` |

## Yeni bölüm eklemek
1. `content/03-workflow.js` oluştur, `LAB.addChapter({ no: 3, title, lessons })` çağır.
2. `index.html` içinde diğer içerik dosyalarının altına `<script>` satırını ekle. "Yakında" kaydının yerini kendiliğinden alır.
   İsteğe bağlı `banner: 'images/...jpg'`, bölümün ilk dersinin ilk adımında üstte görünür. Bir adıma da `banner` verilebilir.
   Oran: theory derslerinde 2.95:1, terminalli derslerde ince şerit olarak 5.2:1. Şerit alçak ekranlarda gizlenir.
3. Yeni komut gerekiyorsa `js/shell.js` içindeki `commands` ve `MAN` tablolarına ekle.
4. `tests/run.js` her görevin örnek çözümünü otomatik dener.

Terminal adımı:

```js
{ id: 'benzersiz-id', teach: '<p>Anlatım</p>', task: 'Ne yapılacak?',
  hint: 'İpucu', solution: 'uname -r', why: 'Neden doğru?',
  setup: ['cd /etc'],      // isteğe bağlı: adım tek başına açılınca çalışır
  machine: 'depo',         // isteğe bağlı: başka makine
  check: c => c.shows('6.1.0'),
  wrong: c => c.used('uname') && 'Yanlış cevaba özel açıklama' }
```

Quiz adımı: `{ id, teach, question, options: [{ t: 'Şık', ok: true, why: 'Açıklama' }] }`

- **Anlatım görseli:** `teach` içine `LAB.fig('ad', genişlik, yükseklik, { flow, labels, gears, blinks })` eklenir, `images/ad.jpg` dosyasını kullanır. Yazılar görselin içinde değil, `labels` ile verilir. Seçenekler `js/registry.js` içinde açıklanır.
- **Alternatif soru:** quiz adımına `alt: { question, options }` eklenir. Tekrar listesinde önce bu gelir; o da yanlışsa sonraki turda asıl soru sorulur. Tekrarda anlatım kapalı gelir.
- **Eşleştirme:** `{ id, question, pairs: [['sol', 'sağ']], why }`
- **Sıralama:** `{ id, question, order: ['ilk', 'ikinci'], orderHint: 'Yanlışta gösterilir', why }`
- **Pekiştirme:** ders sonundaki anlatımsız adımlara `practice: true` eklenir. Terminal görevi theory dersinde de kullanılabilir.
