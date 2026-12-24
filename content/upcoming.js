// Henüz yazılmamış bölümler. Aynı numarayla addChapter çağrılınca yerini gerçek bölüm alır.
[
  [3, 'Workflow', 8], [4, 'System Management', 9], [5, 'Linux Networking', 2],
  [6, 'Linux Hardening', 3], [7, 'Linux Distributions vs Solaris', 1], [8, 'Tips & Tricks', 1]
].forEach(([no, title, count]) => LAB.addChapter({ no, title, count, soon: true, lessons: [] }));
