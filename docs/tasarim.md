# Linux Atölyesi: tasarım

**Durum:** onaylandı, 2026-12-24

## Amaç
Network veya güvenlik alanında çalışacak birini pratik Linux kullanımına hazırlamak. HTB Academy "Linux Fundamentals" modülündeki konular burada Türkçe olarak, komut yazarak çalışılır ve tekrar edilir. İlk sürüm 1. ve 2. bölümü kapsar, 3-8 menüde "yakında" görünür.

## İçerik seçimi
- Konu listesi için HTB sayfaları kaynak alınır. Metin kopyalanmaz, konu kendi cümlelerimizle ve görevle anlatılır.
- Ölçü: bu bilgi bir sunucuyu yönetirken veya incelerken işe yarıyor mu? Yaramıyorsa alınmaz (tarih, uzun listeler).
- HTB'de geçmeyen ama işte gereken komutlar eklenebilir.

## Kapsam dışı
Gerçek Linux çalıştırmak, HTB metinlerini kopyalamak, HTB sorularının cevaplarını vermek, hesap veya sunucu.

## Yaklaşımlar
- **Simüle terminal (seçildi):** kurulum istemez, güvenlidir, görevler otomatik kontrol edilir. Yalnızca eklenen komutları tanır.
- **WSL/Docker:** her komut çalışır, ama kurulum ister ve kontrolü zordur.

## Kurallar
- `index.html` çift tıklayınca açılır; internet ve derleme gerekmez.
- Ders adımlardan oluşur: kısa anlatım, ardından bir terminal görevi veya quiz sorusu.
- Görevler yazılan metne değil sonuca bakar.
- Sonraki adıma geçince terminal oturumu sürer (dizin, kullanıcı, geçmiş), yalnızca ekran temizlenir. Terminal görevin makinesinde değilse adım bunu söyler ve dönüş yolunu gösterir.
- Quizde yanlış cevap veya terminalde "Çözüm"e bakmak adımı tekrar listesine ekler. Terminalde serbest deneme yanlış sayılmaz.
- Yardımsız ve ilk denemede çözülen adım 1, 3, 7 ve 21 gün arayla yeniden sorulur, sonra listeden çıkar. Yanlışta sıra baştan başlar. Bir tur en fazla 12 adımdır.
- Yerleşik Linux terimleri zorla çevrilmez: "home dizini" yazılır, "ev dizini" yazılmaz.
- Doğru şık en uzun şık olmamalıdır; test bu oranı bütün sorularda %40 ile sınırlar.
- İlerleme tarayıcının localStorage alanında tutulur.

## Görünüm
Sakin cyberpunk: kömür grisi, soluk sarı, tozlu mavi, kesik köşeler. Neon ve parlama yok. Hareket kısadır, adım açılınca bir kez oynar ve durur; büyük kernel makinesi ve `katmanlar`, `felsefe`, `dizinler`, `dizinler-2`, `terminal`, `kabuklar`, `neden-shell`, `tmux`, `shell-son`, `ofis`, `02-the-shell`, `cd`, `relative`, `root`, `exit`, `bare`, `variable`, `ps1`, `bashrc`, `history`, `film`, `ls`, `man`, `gizli`, `boyut`, `hata`, `yardim`, `sutunlar`, `miknatis`, `radyo`, `ekmek`, `aynalar`, `pasaport`, `han`, `saray`, `istasyon`, `denizalti`, `kilit`, `yuva`, `tiyatro`, `kamp`, `kulube`, `sudeposu`, `posta`, `pazar`, `iskele`, `teleferik`, `halka`, `firin`, `kanyon`, `depo-02`, `prompt-son`, `yardim-son`, `sistem-son`, `ag-son`, `kokler`, `gise`, `basamak`, `fener`, `garaj`, `distrolar`, `aile`, `terzi` ve `destek` görsellerindeki bütün birimler ise sürekli çalışır; sistemde "hareketi azalt" açıksa hiç oynamaz. Sarı yalnızca sıradaki eylem ve bulunulan yer içindir. Renkler `css/style.css` başındaki değişkenlerdedir. Oyunun logosu ve yazı tipi kullanılmaz.

Modül 1'in görsellerinde robotlar, Modül 2'nin görsellerinde ve son ekranlarında kedi ve arkadaşları oynar. Roller hep aynıdır: kedi sıradan kullanıcı, aslan root, fare servis hesabı, kırmızı kepli baykuş görevli, rakun saldırgandır. Ayı, kırmızı atkılı kaz ve sarı baretli köstebek yardımcı arkadaşlardır. Görselde görevin cevabı yazmaz, art arda gelen sayfalar aynı düzeni tekrar etmez.

## Dosyalar
| Dosya | Görevi |
|---|---|
| `js/shell.js` | Simüle Linux: dosya sistemi, komutlar, man sayfaları |
| `js/registry.js` | Bölüm kaydı ve görev kontrol yardımcıları |
| `js/scenes.js` | Parça parça canlanan görseller |
| `js/review.js` | Tekrar planı: aralıklar ve sıra |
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
  clean: true,             // isteğe bağlı: sırayla gelince de yeni oturum açılır ve setup çalışır
  machine: 'depo',         // isteğe bağlı: başka makine
  check: c => c.shows('6.1.0'),
  wrong: c => c.used('uname') && 'Yanlış cevaba özel açıklama' }
```

Quiz adımı: `{ id, teach, question, options: [{ t: 'Şık', ok: true, why: 'Açıklama' }] }`

- **Anlatım görseli:** `teach` içine `LAB.fig('ad', genişlik, yükseklik, { flow, labels, gears, blinks })` eklenir, `images/ad.jpg` dosyasını kullanır. Yazılar görselin içinde değil, `labels` ile verilir. Seçenekler `js/registry.js` içinde açıklanır.
- **Canlanan görsel:** `js/scenes.js` içine görselin adıyla bir sahne eklenirse `LAB.fig` ve banner onu kendiliğinden kullanır. Yer değiştiren parçaların altı için `images/<ad>-zemin.jpg` gerekir. Parçalar bir kez oynar, `EVER` verilenler sürekli çalışır, `loop` ve `show` ile yazılanlar ortak 10 saniyelik döngüyü paylaşır. Tıklamaya tepki vermez.
- **Kompozisyon:** art arda gelen sayfaların görselleri aynı düzeni tekrarlamaz. Renk, çizgi ve malzeme ortaktır; mekân, ana nesne, bakış ve yerleşim değişir. Terminal ekranı yalnızca konu gerektiriyorsa çizilir.
- **Alternatif soru:** adıma `alt: { question, options }` eklenir. Terminal adımının alternatifi başka bir görev de olabilir: `alt: { task, hint, solution, why, check }`. Tekrarda önce bu gelir, sonraki tekrarlarda asıl soruyla dönüşümlü sorulur. Tekrarda anlatım kapalı gelir.
- **Çıktı okuma:** quiz adımına veya alternatife `output: '...'` eklenir, sorunun üstünde komut çıktısı olarak görünür.
- **Terminal görünümlü şıklar:** şıkların hepsi prompt ise adıma `terminal: true` eklenir. Şıklar terminal satırı gibi görünür.
- **Eşleştirme:** `{ id, question, pairs: [['sol', 'sağ']], why }` Sürükle bırak ile çözülür.
- **Sıralama:** `{ id, question, order: ['ilk', 'ikinci'], orderHint: 'Yanlışta gösterilir', why }` Sürükle bırak ile çözülür.
- **Pekiştirme:** ders sonundaki anlatımsız adımlara `practice: true` eklenir. Terminal görevi theory dersinde de kullanılabilir.
