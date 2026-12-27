<img src="images/logo.png" alt="Linux Atölyesi logosu" width="112">

# Linux Atölyesi

Linux temellerini okuyarak değil, komut yazarak öğrenmek için tarayıcıda çalışan Türkçe bir uygulama. Network veya güvenlik alanında çalışacaklar için hazırlandı. Kurulum, hesap ve internet gerektirmez.

![Linux Atölyesi: ders anlatımı ve simüle terminal](images/ekran.png)

## Başlamak

```bash
git clone https://github.com/devmisterio/linux-atolyesi.git
```

Klasördeki `index.html` dosyasına çift tıkla. Chrome, Edge ve Firefox'ta çalışır, telefon ekranına da uyar.

## Neler var

- **Kısa adımlar:** 2 bölüm, 7 ders ve 107 adım. Önce kısa bir anlatım, ardından bir terminal görevi veya soru gelir. Her dersin sonunda pekiştirme soruları var.
- **Simüle terminal:** Komutlar gerçek sisteme dokunmaz, gönül rahatlığıyla dene. 40'tan fazla komut tanır, listesi için terminale `help` yaz.
- **Canlı görseller:** Konular hareketli sahnelerle anlatılır. İkinci bölümde kedi sıradan kullanıcı, aslan root, rakun saldırgandır.
- **Görevler ve sorular:** Terminal görevlerinde yazdığın metne değil, sonuca bakılır. Takılırsan ipucu ve çözüm var.
- **Tekrar listesi:** Yanlış cevapladığın veya çözümüne baktığın adımlar hemen listeye girer. Yardımsız çözdüklerin 1, 3, 7 ve 21 gün arayla, çoğu zaman farklı bir soruyla yeniden sorulur.
- **İlerleme:** Kullandığın tarayıcıda saklanır, başka bilgisayara taşınmaz.

## Bölümler

| No | Bölüm | Dersler |
|---|---|---|
| 1 | Linux'a Giriş | Linux'un Yapısı, Linux Dağıtımları, Shell'e Giriş |
| 2 | Shell Kullanımı | Prompt'u Okumak, Yardım Almak, Sistemi Tanımak, Ağ ve Uzak Bağlantı |

**Yakında:** Dosyalarla Çalışmak, Sistem Yönetimi, Ağ Ayarları, Linux Güvenliği, Linux ve Solaris Farkları, Püf Noktaları.

## Geliştirmek

Derleme adımı ve bağımlılık yok. Testler için Node.js yeterli:

```bash
node tests/run.js
```

Dosya yapısı, görsel kuralları ve yeni bölüm ekleme adımları [docs/tasarim.md](docs/tasarim.md) içinde.
