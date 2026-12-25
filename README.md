<img src="images/logo.png" alt="Linux Atölyesi logosu" width="112">

# Linux Atölyesi

Linux temellerini okuyarak değil, komut yazarak pekiştirmek için tarayıcıda çalışan bir uygulama. Kurulum, hesap ve internet gerektirmez.

![Linux Atölyesi: ders anlatımı ve simüle terminal](images/ekran.png)

## Başlamak

```bash
git clone https://github.com/devmisterio/linux-atolyesi.git
```

Klasördeki `index.html` dosyasını Chrome, Edge veya Firefox ile aç.

## Neler var

- **Simüle terminal:** Komutlar gerçek sisteme dokunmaz. Yalnızca uygulamaya eklenmiş komutları tanır, listesi için terminale `help` yaz.
- **Görevler ve sorular:** Terminal görevlerinde yazdığın metne değil, sonuca bakılır.
- **Tekrar listesi:** Yanlış cevapladığın veya çözümüne baktığın adımlar hemen listeye girer. Yardımsız çözdüklerin 1, 3, 7 ve 21 gün arayla, çoğu zaman farklı bir soruyla yeniden sorulur.
- **İlerleme:** Kullandığın tarayıcıda saklanır, başka bilgisayara taşınmaz.

## Bölümler

| No | Bölüm | Durum |
|---|---|---|
| 1 | Linux'a Giriş | Hazır |
| 2 | Shell Kullanımı | Hazır |
| 3 | Dosyalarla Çalışmak | Yakında |
| 4 | Sistem Yönetimi | Yakında |
| 5 | Ağ Ayarları | Yakında |
| 6 | Linux Güvenliği | Yakında |
| 7 | Linux ve Solaris Farkları | Yakında |
| 8 | Püf Noktaları | Yakında |

## Geliştirmek

Derleme adımı ve bağımlılık yok. Testler için Node.js yeterli:

```bash
node tests/run.js
```

Dosya yapısı ve yeni bölüm ekleme adımları [docs/tasarim.md](docs/tasarim.md) içinde.
