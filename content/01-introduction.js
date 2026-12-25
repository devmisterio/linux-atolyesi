LAB.addChapter({
  no: 1, title: 'Linux\'a Giriş', banner: 'images/01-introduction.jpg',
  lessons: [
    {
      id: 'linux-structure', title: 'Linux\'un Yapısı', kind: 'theory',
      end: LAB.fig('yapi-son', 1520, 550, { labels: [['Dizinler', 'Hepsi / altında', 330], ['Katmanlar', 'Hardware, Kernel, Shell, Utilities', 760], ['ls / komutu', 'Shell, ls, kernel, disk', 1180]] }),
      steps: [
        { id: 'str-kernel',
          alt: { question: "İki program aynı anda çalışıyor. İşlemci süresini aralarında kim paylaştırır?", options: [
            {t: "Kernel", ok: true, why: "Process'leri zamanlamak kernel'ın işidir. Bellek ve donanım erişimini de o yönetir."},
            {t: "Shell", why: "Shell programı başlatır ama işlemci süresini dağıtmaz."},
            {t: "Programların kendisi", why: "Programlar yalnızca kendilerine verilen süreyi kullanır."} ] },
          teach: '<p>Günlük dilde "Linux" bütün işletim sistemini anlatır. Dar anlamıyla Linux yalnızca <b>kernel</b>\'dır: donanımla konuşan, belleği ve process\'leri yöneten çekirdek.</p><p>Kullandığın sistem, Linus Torvalds\'ın 1991\'de başlattığı bu kernel ile çoğu GNU projesinden gelen araçların birleşimidir.</p>',
          question: 'Bir program diskten dosya okumak istiyor. Diske gerçekten erişen katman hangisi?',
          options: [
            { t: 'Shell', why: 'Shell yazdığın komutu yorumlar ve programı başlatır. Donanıma kendisi erişmez.' },
            { t: 'Kernel', ok: true, why: 'Programlar donanıma doğrudan dokunmaz. System call ile kernel\'dan ister, kernel da diske erişir.' },
            { t: 'Window manager', why: 'Window manager pencerelerin yerini ve görünümünü yönetir.' }] },
        { id: 'str-layers',
          alt: { question: "Bilgisayarı açtın. Kernel'ı diskten belleğe yükleyen bileşen hangisi?", options: [
            {t: "Daemon", why: "Daemon'lar kernel çalıştıktan sonra başlar."},
            {t: "Bootloader", ok: true, why: "GRUB gibi bir bootloader kernel'ı yükler ve yönetimi ona bırakır."},
            {t: "Graphics server", why: "Bu yalnızca ekrana çizim için gerekir, çok daha sonra başlar."} ] },
          teach: '<p>Sistemi içten dışa dört katman gibi düşünebilirsin:</p>' + LAB.fig('katmanlar', 1520, 376, { flow: true, labels: [['Hardware', 'CPU, RAM, disk'], ['Kernel', 'Donanımı yönetir'], ['Shell', 'Komutunu yorumlar'], ['Utilities', 'ls, grep, ps gibi araçlar']] }) + '<p>Bunların yanında birkaç bileşen daha var:</p><dl><dt>Bootloader</dt><dd>Açılışta kernel\'ı belleğe yükler. Örnek: GRUB.</dd><dt>Daemon</dt><dd>Arka planda çalışan servis. Örnek: <code>sshd</code>, <code>cron</code>.</dd><dt>Graphics server</dt><dd>Grafik programların ekrana çizebilmesini sağlar. Örnek: X server.</dd></dl>',
          question: 'Uzaktan bağlantı bekleyen sshd, kimse terminalde oturum açmamışken de çalışıyor. Bu ne tür bir bileşendir?',
          options: [
            { t: 'Bootloader', why: 'Bootloader yalnızca açılışta görev yapar, sonra yerini kernel\'a bırakır.' },
            { t: 'Shell', why: 'Shell senin komutlarını bekler. sshd ise ağdan gelen bağlantıları bekler.' },
            { t: 'Daemon', ok: true, why: 'Daemon\'lar arka planda çalışır. Adlarının sonundaki "d" çoğu zaman buradan gelir: sshd, systemd, dockerd.' }] },
        { id: 'str-philosophy',
          alt: { question: "Bir servisin ayarını değiştirmek için neden çoğu zaman bir metin editörü yeter?", options: [
            {t: "Editörler root yetkisiyle açılır", why: "Yetkiyi editör vermez. /etc altındaki dosyalar için ayrıca sudo gerekir."},
            {t: "Servisler ayarlarını kernel'da saklar", why: "Servis ayarları kernel'da değil, dosyalarda durur."},
            {t: "Ayarlar düz metin dosyalarında durur", ok: true, why: "Metin olduğu için okumak, karşılaştırmak ve yedeklemek kolaydır."} ] },
          teach: '<p>Linux, Unix\'ten gelen birkaç alışkanlığı sürdürür:</p><ul><li>Hemen her şey bir dosya gibi ele alınır, donanım aygıtları bile.</li><li>Her program küçüktür ve tek işi iyi yapar.</li><li>Programlar birbirine bağlanarak büyük işler yapar.</li><li>Ayarlar düz metin dosyalarında durur.</li></ul>' + LAB.fig('felsefe', 1520, 430, { flow: true, labels: [['1. program', 'Çıktı üretir'], ['2. program', 'Çıktıyı süzer'], ['Sonuç', 'Yalnızca aradığın']] }),
          question: '"ps aux | grep ssh" komutu bu alışkanlıklardan hangisini en iyi gösterir?',
          options: [
            { t: 'Küçük programları birbirine bağlamak', ok: true, why: 'ps process\'leri listeler, grep satır süzer. Pipe (|) birinin çıktısını ötekinin girdisi yapar.' },
            { t: 'Ayarları düz metin dosyalarında tutmak', why: 'Bu komut bir ayar dosyası okumuyor. İki programı birbirine bağlıyor.' },
            { t: 'Her şeyi grafik arayüzle yapmak', why: 'Tam tersi: iş tamamen terminalde, iki küçük araçla yapılıyor.' }] },
        { id: 'str-fhs',
          alt: { question: "Bir servis dün gece çöktü. Ne olduğunu anlamak için ilk nereye bakarsın?", options: [
            {t: "/var/log", ok: true, why: "Log'lar burada birikir. /var sürekli değişen veriler içindir."},
            {t: "/etc", why: "Burada servisin ayarları var, dün gece ne olduğu yazmaz."},
            {t: "/bin", why: "Burada komutlar durur."} ] },
          teach: '<p>Windows\'taki gibi <code>C:</code>, <code>D:</code> yoktur. Tek bir ağaç vardır ve kökü <code>/</code> dizinidir. Diskler bu ağacın bir dalına bağlanır.</p>' + LAB.fig('dizinler', 1520, 371, { labels: [['/etc', 'Sistem ve servis ayarları'], ['/home', 'Kullanıcıların kişisel dizinleri'], ['/var', 'Log gibi sürekli değişen veriler'], ['/tmp', 'Geçici dosyalar, herkes yazabilir']] }) + '<table><tr><td><code>/root</code></td><td>root kullanıcısının home dizini</td></tr><tr><td><code>/bin</code></td><td>Temel komutlar</td></tr><tr><td><code>/dev</code></td><td>Aygıt dosyaları</td></tr></table>',
          question: 'Bir web sunucusunun ayar dosyasını arıyorsun. İlk nereye bakarsın?',
          options: [
            { t: '/var/log', why: 'Burada servisin yazdığı log\'lar olur, ayarları değil.' },
            { t: '/etc', ok: true, why: 'Sistem genelindeki ayarlar /etc altındadır. Örneğin nginx için /etc/nginx.' },
            { t: '/dev', why: '/dev aygıt dosyalarını tutar: diskler, terminaller.' }] },
        { id: 'str-fhs2',
          alt: { question: 'Bir programın process\'i çalışıyor. Kernel onun bilgilerini hangi dizinde dosya gibi gösterir?', options: [
            { t: '/boot', why: 'Burada kernel\'ın kendisi ve açılış dosyaları durur.' },
            { t: '/proc', ok: true, why: 'Her process\'in numarasıyla bir dizini vardır, örneğin /proc/688. ps de bilgisini buradan okur.' },
            { t: '/usr', why: 'Burada kurulu programların dosyaları durur, çalışan process\'lerin bilgisi değil.' }] },
          teach: '<p>Ağacın geri kalanı. Bir sunucuyu incelerken bunlara da bakarsın:</p>' + LAB.fig('dizinler-2', 1520, 280, { labels: [['/usr', 'Kurulu programların çoğu', 209], ['/opt', 'Paket deposu dışından kurulanlar', 500], ['/mnt', 'Elle bağlanan diskler', 785], ['/boot', 'Kernel ve açılış dosyaları', 1052], ['/proc', 'Process bilgisi, kernel anında üretir', 1328]] }) + '<p><code>/sbin</code> yönetim komutlarını, <code>/lib</code> ortak kütüphaneleri tutar. Yeni sistemlerde ikisi de, <code>/bin</code> gibi, <code>/usr</code> altındaki eşine bağlantıdır.</p>',
          question: 'Bir firma, sunucuya kendi izleme yazılımını paket deposu dışından kurmuş. İlk nereye bakarsın?',
          options: [
            { t: '/opt', ok: true, why: 'Ayrı kurulan üçüncü taraf yazılımların alışılmış yeri burasıdır. /usr/local da sık kullanılır.' },
            { t: '/boot', why: 'Burada yalnızca sistemin açılması için gereken dosyalar bulunur.' },
            { t: '/proc', why: 'Çalışıyorsa process bilgisi burada görünür ama kurulu dosyaları burada durmaz.' }] },
        { id: 'str-roothome',
          alt: { question: "ayse kullanıcısı \"cd /\" yazarsa nereye gider?", options: [
            {t: "/home/ayse", why: "Bunun için cd ~ veya yalnızca cd yazardı."},
            {t: "Dosya sisteminin köküne", ok: true, why: "/ kullanıcıya göre değişmez, herkes için aynı kök dizindir."},
            {t: "/root", why: "/root, root kullanıcısının home dizinidir ve ayse oraya giremez."} ] },
          teach: '<p>Her kullanıcının kendine ait bir <b>home dizini</b> vardır, kısaca <code>~</code> ile yazılır. İki kök kavramı ise sık karışır:</p>' + LAB.fig('kokler', 1520, 548, { labels: [['/', 'Bütün dosya sisteminin kökü, "root directory" denir'], ['/root', 'root adlı kullanıcının home dizini']] }),
          question: 'root kullanıcısı "cd ~" yazarsa nereye gider?',
          options: [
            { t: '/', why: 'Bu dosya sisteminin kökü. ~ ise her zaman o anki kullanıcının home dizinidir.' },
            { t: '/home/root', why: 'Mantıklı görünüyor ama root\'un home dizini /home altında değildir.' },
            { t: '/root', ok: true, why: 'root\'un home dizini /root. Böylece /home ayrı bir diskteyse ve bağlanamazsa bile root oturum açabilir.' }] },
        { id: 'pra-dirs', practice: true, question: 'Dizinleri görevleriyle eşleştir.',
          pairs: [['/home', 'Kullanıcıların kişisel dizinleri'], ['/etc', 'Sistem ve servis ayarları'], ['/var', 'Log gibi sürekli değişen veriler'], ['/tmp', 'Herkesin yazabildiği geçici dosyalar'], ['/dev', 'Aygıt dosyaları']],
          why: 'Tanımadığın bir sistemde aradığını bulmanın en kısa yolu bu ayrımı bilmektir: ayar /etc, log /var, aygıt /dev.' },
        { id: 'pra-dirs2', practice: true, question: 'Bu dizinleri de görevleriyle eşleştir.',
          pairs: [['/usr', 'Kurulu programlar ve kütüphaneler'], ['/opt', 'Ayrı kurulan üçüncü taraf yazılımlar'], ['/mnt', 'Elle bağlanan diskler'], ['/boot', 'Kernel ve açılış dosyaları'], ['/proc', 'Process\'ler ve kernel hakkında canlı bilgi']],
          why: 'Bir makineyi incelerken /opt ve /mnt kolay unutulur. Oysa kuruma özel yazılımlar ve yedek diskleri çoğu zaman oradadır.' },
        { id: 'pra-ls-root', practice: true, task: 'Dosya sisteminin kökünde hangi dizinler var? Listele.',
          hint: 'ls komutuna kök dizinin yolunu ver. Yol tek karakterdir.', solution: 'ls /',
          why: 'etc, home, var, tmp: anlatımda gördüğün dizinler. Hepsi tek bir ağacın ilk dalları.',
          check: c => c.used('ls') && ['etc', 'proc', 'var'].every(d => new RegExp('(^|\\s)' + d + '(\\s|$)').test(c.out)),
          wrong: c => c.used('ls') && c.code === 0 && 'Bu, başka bir dizinin içeriği. Kök dizinin yolu yalnızca / işaretidir.' },
        { id: 'pra-daemon', practice: true, task: 'ps aux bütün process\'leri listeler. Listede zamanlanmış işleri çalıştıran cron daemon\'unu bul.',
          hint: 'Listenin tamamına bakabilir veya grep cron ile süzebilirsin.', solution: 'ps aux | grep cron',
          why: 'TTY sütunundaki ? işareti, cron\'un bir terminale bağlı olmadığını gösterir. Daemon\'lar böyle çalışır.',
          check: c => c.used('ps') && /\bcron\b/.test(c.out),
          wrong: c => c.used('ps') && 'Bu yalnızca senin terminalindeki process\'ler. Daemon\'ları görmek için aux ekle.' },
        { id: 'pra-diskfull', practice: true, question: 'Sunucunun diski doldu. Bir servis haftalardır durmadan log yazıyor. Önce hangi dizinin boyutuna bakarsın?',
          options: [
            { t: '/etc', why: 'Ayar dosyaları küçüktür ve kendiliğinden büyümez.' },
            { t: '/var', ok: true, why: 'Log\'lar /var/log altında birikir. Disk dolduğunda ilk şüphelilerden biridir.' },
            { t: '/dev', why: 'Buradaki dosyalar aygıtları temsil eder, log saklamaz.' }] }
      ]
    },
    {
      id: 'linux-distributions', title: 'Linux Dağıtımları', kind: 'theory',
      end: LAB.fig('dagitimlar-son', 1520, 390, { labels: [['Debian', 'Kararlı sunucu', 216], ['Ubuntu', 'Masaüstü, sunucu', 482], ['Linux kernel', 'Hepsinde ortak', 760], ['Kali', 'Güvenlik testi', 1048], ['Parrot', 'Güvenlik testi', 1315]] }),
      steps: [
        { id: 'dis-what',
          alt: { question: "Kali ile Fedora'nın kesin olarak ortak olan parçası hangisi?", options: [
            {t: "Paket yöneticisi", why: "Kali apt, Fedora dnf kullanır."},
            {t: "Varsayılan ayarlar", why: "Her distro kendi varsayılanlarını seçer."},
            {t: "Linux kernel'ı", ok: true, why: "Sürümü farklı olabilir ama ikisi de Linux kernel'ı üzerine kuruludur."} ] },
          teach: '<p><b>Distribution</b> (distro), Linux kernel\'ını araçlar, paket yöneticisi ve varsayılan ayarlarla birleştiren hazır bir işletim sistemidir.</p><p>Ubuntu, Debian, Fedora ve Kali farklı distro\'lardır ama hepsinin altında Linux kernel\'ı çalışır: kasa farklı, çekirdek aynı.</p>' + LAB.fig('distrolar', 1520, 408, { gears: [[187, 246, 87], [573, 257, 87], [940, 215, 87], [1313, 248, 87]], labels: [['Debian', 'Kararlı, apt kullanır'], ['Ubuntu', 'Genel amaçlı, apt kullanır'], ['Fedora', 'Yeni sürümler, dnf kullanır'], ['Kali', 'Güvenlik testi, apt kullanır']] }),
          question: 'Ubuntu\'da öğrendiğin ls, cd ve cat, Fedora\'da da çalışır mı?',
          options: [
            { t: 'Hayır, her distro\'nun kendi komutları var', why: 'Paket yöneticisi gibi araçlar değişir, ama temel komutlar ortaktır.' },
            { t: 'Evet, temel araçlar ortaktır', ok: true, why: 'İkisi de aynı temel araçları kullanır. En belirgin fark paket yönetimindedir: Ubuntu\'da apt, Fedora\'da dnf.' },
            { t: 'Yalnızca kernel sürümleri aynıysa', why: 'Bu komutlar kernel sürümünün birebir aynı olmasını gerektirmez.' }] },
        { id: 'dis-choose',
          alt: { question: "Arkadaşın günlük kullanım için Kali kurmak istiyor. En doğru yorum hangisi?", options: [
            {t: "Kali günlük işlerde de en güvenli seçenektir", why: "Kali test araçlarıyla gelir, bu onu daha güvenli bir masaüstü yapmaz."},
            {t: "Genel amaçlı bir distro daha uygun olur", ok: true, why: "Kali güvenlik testi için hazırlanır. Günlük kullanımda Ubuntu veya Mint daha rahattır."},
            {t: "Kali'de tarayıcı çalışmaz", why: "Çalışır. Sorun çalışmaması değil, amacının farklı olması."} ] },
          teach: '<p>Distro seçimi amaca bağlıdır:</p><table class="uses"><tr><td>' + LAB.icon('sunucu') + '</td><td>Sunucu</td><td>Debian, Ubuntu Server, Red Hat Enterprise Linux</td></tr><tr><td>' + LAB.icon('masaustu') + '</td><td>Masaüstü</td><td>Ubuntu, Fedora, Linux Mint</td></tr><tr><td>' + LAB.icon('guvenlik') + '</td><td>Güvenlik testi</td><td>Kali Linux, Parrot OS</td></tr></table>',
          question: 'Güvenlik testlerinde Kali veya Parrot\'un tercih edilmesinin asıl nedeni ne?',
          options: [
            { t: 'Kernel\'ları başka Linux\'larda bulunmayan özel bir çekirdektir', why: 'Onlar da Linux kernel\'ı kullanır. Aynı araçlar başka distro\'lara da kurulabilir.' },
            { t: 'Güvenlik araçları kurulu veya depolarında hazır gelir', ok: true, why: 'Kazanç zamandır: araçları tek tek bulup ayarlamakla uğraşmazsın.' },
            { t: 'Üzerlerinde açık bulunamaz', why: 'Hiçbir distro için bu söylenemez. Onların da güncellenmesi gerekir.' }] },
        { id: 'dis-debian',
          alt: { question: "Ubuntu'da apt kullanmayı biliyorsun. Kali'ye geçince paket kurmayı yeniden öğrenmen gerekir mi?", options: [
            {t: "Hayır, ikisi de apt kullanır", ok: true, why: "İkisi de Debian tabanlıdır. Ortak köken burada işe yarar: aynı araç, aynı .deb biçimi."},
            {t: "Evet, Kali dnf kullanır", why: "dnf Fedora ve Red Hat ailesindedir."},
            {t: "Evet, Kali'de paket yöneticisi yoktur", why: "Vardır: apt."} ] },
          teach: '<p>Distro\'lar birbirinden türer. Ubuntu, Kali ve Parrot <b>Debian</b> tabanlıdır. Bu yüzden <code>.deb</code> paketleri ve <code>apt</code> hepsinde tanıdık gelir.</p>' + LAB.fig('aile', 1520, 428, { labels: [['Debian', 'Kaynak dağıtım', 245], ['Ubuntu', 'Debian tabanlı', 760], ['Kali', 'Debian tabanlı', 1049], ['Parrot', 'Debian tabanlı', 1330]] }) + '<p>Debian kararlılığıyla bilinir: paketler uzun süre test edilir, bu yüzden en yeni sürümler geç gelebilir.</p>',
          question: 'Yıllarca sorunsuz çalışması gereken bir sunucu kuruyorsun. Debian\'ın yaklaşımı neden uygun?',
          options: [
            { t: 'Her programın en yeni sürümünü ilk gün verir', why: 'Bu rolling release distro\'lara benzer, örneğin Arch. Debian stable bunun tersini yapar.' },
            { t: 'Hiç güncelleme gerektirmez', why: 'Güvenlik güncellemeleri her sunucuda gerekir.' },
            { t: 'Sürümleri sabit tutar, açıkları düzeltir', ok: true, why: 'Davranış beklenmedik biçimde değişmez, ama güvenlik düzeltmeleri gelmeye devam eder.' }] },
        { id: 'dis-lts',
          alt: { question: "Sunucu için iki sürüm var: 9 ay destekli yeni sürüm ve 5 yıl destekli LTS. Neden çoğunlukla LTS seçilir?", options: [
            {t: "LTS her zaman daha hızlıdır", why: "LTS hızla değil, destek süresiyle ilgilidir."},
            {t: "LTS'de açık bulunmaz", why: "Bulunur, ama uzun süre düzeltmesi gelir."},
            {t: "Sık sık sürüm yükseltmeden güvenlik düzeltmesi alırsın", ok: true, why: "Her sürüm yükseltmesi kesinti ve risk demektir. LTS bunu seyrekleştirir."} ] },
          teach: '<p>Bazı sürümlerde <b>LTS</b> (Long Term Support) etiketi görürsün. Bu sürümler normalden uzun süre güvenlik güncellemesi alır. Ubuntu LTS\'te standart destek beş yıldır.</p>' + LAB.fig('destek', 1520, 460, { labels: [['Ara sürüm', '9 ay destek'], ['LTS', '5 yıl destek']] }) + '<p>Ubuntu\'da ara sürümler altı ayda bir, LTS sürümleri iki yılda bir çıkar. Ara sürüm kullanıyorsan 9 ay dolmadan bir sonraki sürüme yükseltmen gerekir.</p>',
          question: 'Destek süresi bitmiş bir sunucu buldun. En önemli risk hangisi?',
          options: [
            { t: 'Yeni bulunan açıklar için düzeltme gelmez', ok: true, why: 'Açık herkesçe bilinir hale gelir ama sistem korunmasız kalır. İncelemelerde işletim sistemi sürümüne bu yüzden bakılır.' },
            { t: 'Sunucu destek bitince kendiliğinden kapanır', why: 'Çalışmaya devam eder. Risk de burada: her şey normal görünür.' },
            { t: 'Terminal komutları silinir', why: 'Hiçbir araç silinmez, yalnızca güncelleme gelmez.' }] },
        { id: 'pra-terms', practice: true, question: 'Terimleri açıklamalarıyla eşleştir.',
          pairs: [['LTS', 'Uzun süre güvenlik güncellemesi alan sürüm'], ['.deb', 'Debian ailesinin paket biçimi'], ['apt', 'Ubuntu ve Kali\'de paket yöneticisi'], ['dnf', 'Fedora\'da paket yöneticisi'], ['kernel', 'Bütün distro\'ların ortak çekirdeği']],
          why: 'Yeni bir distro\'ya geçtiğinde önce iki şeye bak: paket yöneticisi ne ve destek süresi ne kadar?' },
        { id: 'pra-osrelease', practice: true, task: 'Bu makinede hangi distro kurulu? Cevap /etc/os-release dosyasında.',
          hint: 'cat bir dosyanın içeriğini ekrana yazar.', solution: 'cat /etc/os-release',
          why: 'Debian 12, kod adı bookworm. Bu dosya güncel distro\'ların neredeyse hepsinde bulunur.',
          check: c => c.shows('bookworm'),
          wrong: c => c.used('uname') ? 'uname kernel\'ı anlatır. Distro bilgisi /etc/os-release dosyasında.' : c.used('ls') && 'Dosyanın adını gördün. İçeriğini okumak için cat kullan.' },
        { id: 'pra-lts', practice: true, machine: 'depo', task: 'Artık başka bir sunucudasın. Hangi distro kurulu ve bu bir LTS sürümü mü?',
          hint: 'Bir önceki adımdaki dosya burada da var.', solution: 'cat /etc/os-release',
          why: 'Ubuntu 20.04.6 LTS. Aynı yöntem iki farklı distro\'da da çalıştı.',
          check: c => c.shows('LTS'),
          wrong: c => c.used('uname') && 'Kernel satırında Ubuntu geçiyor ama LTS olup olmadığı yazmıyor. /etc/os-release dosyasını oku.' },
        { id: 'pra-support', practice: true, question: 'Az önceki sunucuda Ubuntu 20.04 LTS var. Nisan 2020\'de çıktı ve standart desteği beş yıl. 2026\'nın sonunda ne önerirsin?',
          options: [
            { t: 'LTS olduğu için şimdilik bir şey yapmaya gerek yok', why: 'LTS sonsuz destek demek değildir. Beş yıl 2025\'te doldu.' },
            { t: 'Hemen kapatılmalı, artık çalışamaz', why: 'Çalışmaya devam eder. Doğru adım planlı bir geçiştir.' },
            { t: 'Standart destek bitti, yükseltme planlanmalı', ok: true, why: 'Destek 2025\'te doldu. Yükseltmek veya geçiş bitene kadar Ubuntu\'nun ücretli ya da kişisel kullanımda ücretsiz uzatılmış desteğini almak gerekir.' }] }
      ]
    },
    {
      id: 'introduction-to-shell', title: 'Shell\'e Giriş', kind: 'theory',
      end: LAB.fig('shell-son', 1520, 450, { labels: [['Terminal', 'Komutu yazdığın pencere', 274], ['Shell', 'Komutu yorumlar ve çalıştırır', 760], ['Sunucu', 'SSH ile bağlanırsın, tmux orada çalışır', 1248]] }),
      steps: [
        { id: 'she-what',
          alt: { question: "Terminal penceresinin yazı tipini değiştirdin. Shell'de ne değişir?", options: [
            {t: "Hiçbir şey", ok: true, why: "Görünüm terminalin işi. Shell aynı komutları aynı şekilde çalıştırır."},
            {t: "Komutların çıktısı", why: "Çıktının içeriği aynı kalır, yalnızca başka bir yazı tipiyle görünür."},
            {t: "Varsayılan shell", why: "Varsayılan shell kullanıcı ayarıdır, pencere ayarı değil."} ] },
          teach: '<p><b>Shell</b>, yazdığın metni okuyup çalıştıran programdır. <b>Terminal</b> (terminal emulator) ise shell\'i içinde gördüğün penceredir.</p><p>Terminal tuşlarını shell\'e iletir, shell\'in cevabını ekrana yazar.</p>' + LAB.fig('terminal', 1520, 394, { labels: [['Terminal', 'Tuşları iletir, cevabı gösterir'], ['Shell', 'Yazdığını yorumlar'], ['Kernel', 'Programı çalıştırır']] }),
          question: '"command not found" mesajını kim üretir?',
          options: [
            { t: 'Terminal penceresi', why: 'Terminal yalnızca metni gösterir. Komutun ne olduğunu bilmez.' },
            { t: 'Shell', ok: true, why: 'Shell komutu PATH\'teki dizinlerde arar. Bulamazsa bu mesajı yazar.' },
            { t: 'Kernel', why: 'Kernel program çalıştırır ama komut adını arayan ve bu mesajı yazan shell\'dir.' }] },
        { id: 'she-bash',
          alt: { question: "Bash'ten Zsh'e geçtin. ls komutuna ne olur?", options: [
            {t: "Silinir, Zsh'in kendi listeleme komutu vardır", why: "ls shell'in parçası değil, ayrı bir programdır."},
            {t: "Aynı şekilde çalışır", ok: true, why: "ls ayrı bir programdır. Hangi shell'den çağırdığın onu değiştirmez."},
            {t: "Yalnızca root olarak çalışır", why: "Shell değiştirmek yetkileri etkilemez."} ] },
          teach: '<p>Birden çok shell vardır, en yaygını <b>Bash</b>\'tir (Bourne-Again Shell). <code>ls</code> gibi komutlar hepsinde aynı çalışır. Değişken tanımlamak gibi söz dizimi kuralları ise shell\'e göre değişebilir.</p>' + LAB.fig('kabuklar', 1520, 372, { labels: [['Bash', 'Çoğu dağıtımda varsayılan', 230], ['Zsh', 'macOS\'ta varsayılan', 585], ['Fish', 'Söz dizimi farklı', 937], ['Ksh', 'Ticari Unix\'lerde yaygın', 1291]] }),
          question: 'Birisi "Bash kullanıyorum" derse neyi söylemiş olur?',
          options: [
            { t: 'Komutlarını hangi programın yorumladığını', ok: true, why: 'Bash bir shell\'dir. Hangi distro\'da ve hangi terminalde olduğu ayrı konudur.' },
            { t: 'Hangi Linux dağıtımını kullandığını', why: 'Bash çok sayıda distro\'da, hatta macOS\'ta da bulunur.' },
            { t: 'Terminal penceresini hangi programın açtığını', why: 'Aynı terminal penceresinde Bash de Zsh de çalışabilir.' }] },
        { id: 'she-why',
          alt: { question: "Ekranı ve grafik arayüzü olmayan bir sunucuyu nasıl yönetirsin?", options: [
            {t: "Önce grafik arayüz kurmak gerekir", why: "Gerekmez, hatta sunucularda çoğu zaman özellikle kurulmaz."},
            {t: "Yalnızca sunucunun başına giderek", why: "Uzaktan erişim varken buna gerek yok."},
            {t: "SSH ile bağlanıp shell kullanarak", ok: true, why: "SSH sana uzaktaki makinede bir shell açar. Bunun için ekran gerekmez."} ] },
          teach: '<p>Grafik arayüz varken neden shell? Çünkü bir komut:</p><ul><li>tekrar çalıştırılabilir ve script\'e yazılabilir,</li><li>başka komutlara bağlanabilir,</li><li>SSH üzerinden, ekranı olmayan bir sunucuda da çalışır.</li></ul>' + LAB.fig('neden-shell', 1520, 383),
          question: '200 sunucunun kernel sürümünü öğrenmen gerekiyor. Shell burada ne kazandırır?',
          options: [
            { t: 'Komut daha güzel görünür', why: 'Görünüm burada bir işe yaramaz. Sorun aynı işi 200 kez yapmak.' },
            { t: 'Sunuculara bağlanmak için parola gerekmez', why: 'Shell erişim yetkisinin yerini tutmaz. Her sunucuya yetkin olmalı.' },
            { t: 'İşi bir script ile tekrar ettirebilirsin', ok: true, why: 'Tek sunucuda çalışan komutu döngüye koyarsın. Elle 200 kez tıklamazsın.' }] },
        { id: 'she-mux',
          alt: { question: "Tek SSH bağlantısında hem log izlemek hem komut yazmak istiyorsun. tmux ne sağlar?", options: [
            {t: "Terminali bölmelere ayırır", ok: true, why: "Her bölmede ayrı bir shell çalışır, ikisini yan yana görürsün."},
            {t: "Bağlantıyı hızlandırır", why: "tmux ağ hızını değiştirmez."},
            {t: "Log'ları otomatik yorumlar", why: "tmux yalnızca oturum ve pencereleri yönetir."} ] },
          teach: '<p><b>tmux</b> gibi terminal multiplexer\'lar tek terminalde birden çok pencere ve bölme açar. Oturumdan ayrılıp (detach) sonra geri dönebilirsin (attach).</p>' + LAB.fig('tmux', 1520, 423, { labels: [['Senin bilgisayarın', 'Bağlantı kopabilir'], ['Sunucu', 'tmux oturumu burada çalışır']] }),
          question: 'SSH ile uzun bir işlem başlattın ve bağlantın koptu. İşlem tmux içindeyse ne olur?',
          options: [
            { t: 'İşlem bağlantıyla birlikte durur', why: 'tmux dışında başlatsaydın büyük olasılıkla böyle olurdu.' },
            { t: 'Sunucuda çalışmayı sürdürür', ok: true, why: 'Yeniden bağlanıp tmux oturumuna dönersin. tmux oturumu sunucuda yaşar. Senin bağlantın yalnızca ona bakan bir penceredir.' },
            { t: 'İşlem senin bilgisayarına taşınır', why: 'Process baştan beri sunucuda çalışıyor, yer değiştirmez.' }] },
        { id: 'pra-tools', practice: true, question: 'Kavramları görevleriyle eşleştir.',
          pairs: [['Terminal', 'Shell\'i içinde gördüğün pencere'], ['Bash', 'Yazdığın komutları yorumlayan program'], ['tmux', 'Tek terminalde birden çok pencere ve bölme'], ['SSH', 'Uzaktaki makineye bağlantı']],
          why: 'Hepsi aynı anda kullanılabilir: terminalde SSH ile bağlanır, orada tmux açar, içinde Bash kullanırsın.' },
        { id: 'pra-flow', practice: true, question: '"ls" yazıp Enter\'a bastın. Olanları sırala.',
          order: ['Terminal yazdığını shell\'e iletir', 'Shell, ls programını PATH\'te bulur', 'Kernel programı çalıştırır', 'Çıktı terminalde görünür'], orderHint: 'Tuşlarını ilk alan terminaldir. Program, bulunmadan çalıştırılamaz.',
          why: 'Bir şey ters gittiğinde bu zincir işe yarar: "command not found" ikinci halkada, "Permission denied" genellikle üçüncü halkada ortaya çıkar.' },
        { id: 'pra-myshell', practice: true, task: 'Varsayılan shell\'in SHELL değişkeninde yazıyor. Ekrana yazdır.',
          hint: 'echo kullan ve değişken adının başına $ koy.', solution: 'echo $SHELL',
          why: '/bin/bash. SHELL varsayılan shell\'ini söyler, o an başka bir shell başlattıysan değişmez.',
          check: c => (c.used('echo', 'env', 'printenv') || c.line.includes('/etc/passwd')) && c.shows('/bin/bash'),
          wrong: c => /echo\s+SHELL/.test(c.line) ? 'Başına $ koymadığın için echo düz "SHELL" yazısını bastı.' : c.line.includes('/etc/shells') && 'Bu, kurulu shell\'lerin listesi. Hangisinin senin varsayılanın olduğunu söylemez.' },
        { id: 'pra-shells', practice: true, task: 'Bu makinede başka hangi shell\'ler kullanılabilir? Liste /etc/shells dosyasında.',
          hint: 'Dosya okumak için cat.', solution: 'cat /etc/shells',
          why: 'sh, bash ve zsh. Varsayılan shell\'i değiştirirken bu listeden birini seçersin.',
          check: c => c.shows('/usr/bin/zsh') },
        { id: 'pra-path', practice: true, question: 'Bir aracı /opt/rapor/bin dizinine kurdun. Adını yazınca "command not found" alıyorsun ama dosya yerinde duruyor. En olası neden?',
          options: [
            { t: 'Dizin PATH\'te değil', ok: true, why: 'Shell yalnızca PATH\'teki dizinlere bakar. Tam yolu yazabilir veya dizini PATH\'e ekleyebilirsin.' },
            { t: 'Terminal penceresi çok küçük', why: 'Pencere boyutu komut aramayı etkilemez.' },
            { t: 'Kernel eski', why: 'Kernel sorunu olsaydı farklı bir hata alırdın. Bu mesaj, shell\'in komutu bulamadığını söyler.' }] }
      ]
    }
  ]
});
