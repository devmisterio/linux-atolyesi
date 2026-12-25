// Henüz yazılmamış bölümler. Aynı numarayla addChapter çağrılınca yerini gerçek bölüm alır.
[
  [3, 'Dosyalarla Çalışmak', 8], [4, 'Sistem Yönetimi', 9], [5, 'Ağ Ayarları', 2],
  [6, 'Linux Güvenliği', 3], [7, 'Linux ve Solaris Farkları', 1], [8, 'Püf Noktaları', 1]
].forEach(([no, title, count]) => LAB.addChapter({ no, title, count, soon: true, lessons: [] }));
