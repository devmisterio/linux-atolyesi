(function () {
  const hasLine = (c, v) => c.out.split('\n').some(l => l.trim() === v);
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
        end: LAB.fig('prompt-son', 1520, 520, { labels: [['Kullanıcı', 'Kim olduğun', 360], ['Hostname', 'Hangi makine', 660], ['Dizin', 'Nerede olduğun', 926], ['Yetki', '$ ya da #', 1180]] }),
        steps: [
          { id: 'pro-parts',
            alt: { question: '"root@yedek:~#" prompt\'unda ~ hangi dizini gösterir?', options: [
              { t: '/home/yedek', why: 'yedek burada kullanıcı değil, makinenin adı.' },
              { t: '/root', ok: true, why: '~ o anki kullanıcının home dizinidir. Kullanıcı root olduğu için /root.' },
              { t: '/', why: 'Kök dizinde olsaydın prompt\'ta ~ yerine / yazardı.' }] },
            teach: '<p><b>Prompt</b>, shell\'in "hazırım" deme biçimidir. Bash\'te genellikle şu bilgileri verir:</p><pre>ogrenci@atolye:~$\n│       │      ││\n│       │      │└ yetki:  $ normal kullanıcı, # root\n│       │      └─ dizin:  ~ home dizini\n│       └──────── hostname\n└──────────────── kullanıcı</pre>',
            question: '"ayse@web01:/etc$" prompt\'u ne söylüyor?',
            options: [
              { t: 'ayse adlı makinede, web01 kullanıcısıyla, /etc dizininde', why: 'Sıra tersine döndü: @ işaretinden önce kullanıcı, sonra makine gelir.' },
              { t: 'web01 makinesinde, /etc dizininde, normal kullanıcı', ok: true, why: 'Kullanıcı ayse, makine web01, dizin /etc. Sondaki $ root olmadığını söyler.' },
              { t: 'web01 makinesinde, /etc dizininde, root yetkisiyle', why: 'root olsaydı sonda $ yerine # olurdu.' }] },
          { id: 'pro-cd', banner: 'images/cd.jpg',
            alt: { task: '/var/log dizinine geç. Prompt\'taki dizin değişmeli.', hint: 'cd ve ardından tam yol.', solution: 'cd /var/log',
            why: 'Prompt artık /var/log gösteriyor. Yol / ile başladığı için nerede olduğundan bağımsız çalışır.',
            check: c => c.shell.cwd === '/var/log',
            wrong: cdHint },
            teach: '<p>Shell\'de her zaman bir dizinin içindesin. <code>cd &lt;dizin&gt;</code> seni başka bir dizine taşır, prompt da yeni yerini gösterir.</p><p><code>/</code> ile başlayan yol <b>tam yoldur</b>: nerede olursan ol aynı yere gider. <code>/</code> ile başlamayan yol <b>görelidir</b>: bulunduğun dizinden aranır.</p><p>Sunucu incelerken önce buna bak: <code>/etc</code> ayarları, <code>/var/log</code> kayıtları tutar.</p>',
            task: '/etc dizinine geç ve prompt\'un nasıl değiştiğine bak.',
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
            task: 'root shell aç ve prompt\'ta nelerin değiştiğine bak.',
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
            task: 'root shell\'i kapat ve kendi kullanıcına dön.',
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
            teach: '<p>PS1\'i değiştirirsen prompt da değişir. Bash, <b>kaçış dizilerinin</b> yerine bilgiyi koyar:</p><table><tr><td><code>\\u</code></td><td>Kullanıcı</td><td><code>\\h</code></td><td>Hostname</td></tr><tr><td><code>\\w</code></td><td>Çalışma dizini</td><td><code>\\t</code></td><td>Saat, 24 saatlik</td></tr><tr><td><code>\\d</code></td><td>Tarih</td><td><code>\\$</code></td><td>$ veya #</td></tr></table><p>Örnek: <code>PS1=\'\\u:\\w\\$ \'</code>. Tek tırnağı unutursan shell <code>\\</code> işaretlerini siler.</p>',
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
          { id: 'pra-sudocat', practice: true, setup: ['cd'], task: '/root/not.txt dosyasını root shell açmadan, tek komutla oku.',
            hint: 'Önce cat ile dene ve hatayı oku. Sonra aynı komutun başına bir kelime ekle.', solution: 'sudo cat /root/not.txt',
            why: 'Yalnızca cat root olarak çalıştı, prompt $ olarak kaldı. sudo\'yu unuttuğunda sudo !! son komutu root olarak yineler.',
            check: c => c.used('sudo') && c.shell.user !== 'root' && c.shows('altında değil'),
            wrong: sudoHint }
        ]
      },
      {
        id: 'getting-help', title: 'Yardım Almak', kind: 'interactive',
        end: LAB.fig('yardim-son', 1520, 550, { labels: [['apropos', 'Adını bilmediğin komutu bulur', 204], ['--help', 'Seçenekleri kısaca hatırlatır', 545], ['man', 'Bütün ayrıntıyı anlatır', 922], ['explain<wbr>shell', 'Uzun komutu parçalara ayırır', 1314]] }),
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
        steps: [
          { id: 'sys-whoami', banner: 'images/kesif.jpg',
            alt: { machine: 'depo', task: 'Başka bir sunucuda shell açtın. Burada hangi kullanıcısın?', hint: 'Önceki makinede de ilk bunu sormuştun.', solution: 'whoami',
            why: 'svc-web. Ad bir servis hesabını düşündürüyor, gerçek bir kişiyi değil.',
            check: c => c.used('whoami', 'id', 'echo', 'printenv', 'env') && c.shows('svc-web') },
            teach: '<p>Yeni bir sisteme girdiğinde ilk soru "kimim?" olur. Hangi kullanıcı olduğun neye erişebileceğini belirler.</p>',
            task: 'Hangi kullanıcıyla çalıştığını öğren.',
            hint: 'İngilizce "who am I" sorusunu boşluksuz yaz.', solution: 'whoami',
            why: 'Prompt da kullanıcıyı gösterir ama değiştirilebilir. whoami sistemin gerçek cevabıdır.',
            check: c => hasLine(c, 'ogrenci') || c.shows('uid=1000(ogrenci)'),
            wrong: c => c.used('who') && 'who oturum açmış kullanıcıları listeler. Senin kim olduğunu tek kelimeyle söyleyen başka bir komut var.' },
          { id: 'sys-id',
            alt: { question: 'Bu kullanıcı hakkında hangisi doğru?', output: 'uid=1004(mert) gid=1004(mert) groups=1004(mert),4(adm)', options: [
              { t: 'sudo ile root komutu çalıştırabilir', why: 'Bunun için genellikle sudo grubu gerekir, listede yok.' },
              { t: 'root kullanıcısıdır', why: 'root\'un uid değeri 0\'dır.' },
              { t: '/var/log altındaki birçok log\'u okuyabilir', ok: true, why: 'adm grubu Debian ailesinde log okumak için kullanılır.' }] },
            teach: '<p><code>id</code> kullanıcı kimliğini (uid) ve üye olduğun grupları gösterir. Gruplar çoğu zaman addan daha çok şey söyler:</p><ul><li><code>sudo</code>: root yetkisiyle komut çalıştırabilir.</li><li><code>adm</code>: <code>/var/log</code> altındaki birçok log\'u okuyabilir.</li></ul>',
            task: 'Grup üyeliklerini göster ve standart olmayan grubu bul.',
            hint: 'İki harfli komut. Alışılmadık numarası olan gruba bak.', solution: 'id',
            why: '1337(yedekleme) standart bir grup değil, biri özellikle oluşturmuş. İncelemede "bu grup neye erişebiliyor?" diye sorarsın.',
            check: c => c.shows('yedekleme'),
            wrong: c => c.used('whoami') && 'Bu yalnızca adını verdi. Grupları da gösteren komutu dene.' },
          { id: 'sys-who',
            alt: { question: 'Saat 03:20 ve bakım planlanmamış. Bu çıktıda önce neyi araştırırsın?', output: '$ who\nogrenci  pts/0        2026-11-04 03:18 (10.10.14.5)\nyedek    pts/1        2026-11-04 03:02 (185.220.101.7)', options: [
              { t: 'ogrenci hesabının pts/0 üzerinden bağlı olmasını', why: 'Bu sensin. pts, ağdan ya da pencereden açılan her terminal için olağandır.' },
              { t: 'yedek hesabının dış bir adresten bağlanmasını', ok: true, why: 'Beklenmeyen saat, iç ağdan olmayan bir adres. Hesabın sahibine sorulur ve log\'lara bakılır.' },
              { t: 'İki hesabın aynı anda bağlı olmasını', why: 'Linux çok kullanıcılıdır, bu tek başına sorun değil.' }] },
            teach: '<p>Bir sunucuda yalnız olmayabilirsin. <code>who</code> o an oturumu açık olan kullanıcıları, ne zaman ve hangi adresten bağlandıklarını gösterir.</p>',
            task: 'Makinede senden başka kim var? Hangi adresten bağlanmış?',
            hint: 'İngilizce "kim". whoami\'nin ilk üç harfi.', solution: 'who',
            why: 'ayse, 10.10.14.9 adresinden bağlı. Sunucuyu yeniden başlatmadan önce buna bakılır, tanımadığın bir oturum ise araştırılır.',
            check: c => c.used('who') && c.shows('10.10.14.9'),
            wrong: c => c.used('whoami') && 'Bu yalnızca seni gösterdi. Oturum açmış herkesi listeleyen daha kısa bir komut var.' },
          { id: 'sys-sudol',
            alt: { question: 'Bu kullanıcı neyi root olarak yapabilir?', output: '$ sudo -l\nUser mert may run the following commands on web01:\n    (root) NOPASSWD: /usr/bin/systemctl restart nginx', options: [
              { t: 'Yalnızca nginx\'i yeniden başlatabilir', ok: true, why: 'Listede tek bir komut var, seçenekleriyle birlikte yazılmış. Gereken kadar yetki vermenin doğru yolu bu.' },
              { t: 'Bütün servisleri yeniden başlatabilir', why: 'Kural restart nginx ile bitiyor. Başka servis adı kabul edilmez.' },
              { t: 'Parolasını yazarak her komutu çalıştırabilir', why: 'Bunun için (ALL : ALL) ALL yazması gerekirdi. NOPASSWD ise parola sorulmayacağını söyler.' }] },
            teach: '<p>Grup adı ipucu verir, <code>sudo -l</code> ise kesin listeyi: bu kullanıcı <code>sudo</code> ile neleri çalıştırabilir?</p><ul><li><code>(ALL : ALL)</code>: herhangi bir kullanıcı ve grup olarak, root dahil.</li><li><code>NOPASSWD</code>: parola sorulmadan.</li><li>En sondaki <code>ALL</code>: her komutu. Orada tek bir program da yazabilir.</li></ul>',
            task: 'Bu hesap neleri root olarak çalıştırabiliyor? Listele.',
            hint: 'sudo komutuna "list" kelimesinin ilk harfini seçenek olarak ver.', solution: 'sudo -l',
            why: '(ALL : ALL) NOPASSWD: ALL, yani her şeyi parolasız çalıştırabiliyor. Bu hesabı ele geçiren kişi root olmuş sayılır. Yetki incelemesinde ilk bakılan yerlerden biridir.',
            check: c => c.used('sudo') && c.shows('may run the following'),
            wrong: c => c.used('id', 'groups') ? 'Grupları gördün. Şimdi sudo\'nun kendisine sor.' : c.shell.user === 'root' && 'root shell açtın. Bu adımda yalnızca yetkileri listelemen yeterli.' },
          { id: 'sys-host',
            teach: '<p>Birden çok sunucuda çalışırken yanlış makinede komut çalıştırmak kolaydır. <code>hostname</code> makinenin adını verir.</p>',
            task: 'Makinenin adını öğren.',
            hint: 'Komutun adı, aradığın bilginin İngilizcesi.', solution: 'hostname',
            why: 'Adlar ipucu da verir: web01, db-prod gibi isimler makinenin görevini anlatır.',
            check: c => c.shows('atolye') },
          { id: 'sys-uname',
            alt: { task: 'Makinenin işlemci mimarisini öğren. Hangi seçenek gerektiğini --help ile bul.', hint: '"machine hardware name" geçen satıra bak.', solution: 'uname -m',
            why: 'x86_64, yani 64 bit Intel/AMD. Bir program indirirken doğru sürümü seçmek için gerekir.',
            check: c => c.used('uname') && c.shows('x86_64'),
            wrong: c => c.arg('uname', '--help') ? 'Doğru yerdesin. "machine" geçen satırdaki seçeneği kullan.' : c.used('uname') && c.code === 0 && 'Çıktıda mimari yok. uname --help listesine bak.' },
            teach: '<p><code>uname</code> kernel ve sistem bilgisi verir. Seçeneksiz çalışınca yalnızca <code>Linux</code> yazar.</p>',
            task: 'Kernel release bilgisini öğren. Hangi seçenek gerektiğini --help ile bul.',
            hint: '"kernel release" geçen satıra bak.', solution: 'uname -r',
            why: '6.1.0-18-amd64. uname -a hepsini tek satırda verir, -r yalnızca release\'i. Eski bir release, bilinen açıkları araştırmak için başlangıç noktasıdır.',
            check: c => c.shows('6.1.0-18-amd64'),
            wrong: c => c.arg('uname', '--help') ? 'Doğru yerdesin. "print the kernel release" satırındaki seçeneği kullan.' : c.flag('uname', 'v') ? '-v derleme bilgisini verir (version). Sana release gerekiyor.' : c.used('uname') && c.code === 0 && 'Çıktıda release yok. uname --help listesine bak.' },
          { id: 'sys-kernelver',
            alt: { question: 'Bu satırda hangi bilgi yok?', output: '$ uname -a\nLinux web01 5.15.0-91-generic #101-Ubuntu SMP Tue Nov 14 13:30:08 UTC 2023 x86_64 GNU/Linux', options: [
              { t: 'Kernel release', why: 'Var: 5.15.0-91-generic.' },
              { t: 'Makinenin adı', why: 'Var: web01, ikinci sırada.' },
              { t: 'IP adresi', ok: true, why: 'uname ağ bilgisi vermez, onun için ip a gerekir. Satırda ad, release, derleme tarihi ve mimari var.' }] },
            teach: '<p>Az önceki <code>6.1.0-18-amd64</code> üç parçadır:</p><table><tr><td><code>6.1.0</code></td><td>Kernel sürümü</td></tr><tr><td><code>18</code></td><td>Dağıtımın kendi derleme numarası, düzeltmelerle artar</td></tr><tr><td><code>amd64</code></td><td>Mimari</td></tr></table><p>Bilinen açıklar (CVE) bu bilgiyle aranır. Ama sürüm numarası tek başına kanıt değildir: dağıtımlar düzeltmeyi çoğu zaman eski sürüme taşır (<b>backport</b>), baştaki numara aynı kalır.</p>',
            question: 'Sunucunun kernel\'ı 5.4.0-42-generic. İnternette "Linux 5.4" için bir açık buldun. Sıradaki doğru adım ne?',
            options: [
              { t: 'Numara tuttuğu için rapora kesin açık olarak yazmak', why: 'Düzeltme bu derlemeye taşınmış olabilir. Doğrulamadan kesin yazılmaz.' },
              { t: 'Dağıtımın duyurusunda bu derlemeyi aramak', ok: true, why: 'Ubuntu ve Debian, düzeltmenin hangi derlemeyle geldiğini yazar. 42 ondan eskiyse sistem büyük olasılıkla etkilenir.' },
              { t: 'Bulduğun exploit\'i sunucuda hemen denemek', why: 'Kernel exploit\'leri sistemi çökertebilir. İzin ve kapsam olmadan denenmez.' }] },
          { id: 'sys-pwd',
            teach: '<p><code>pwd</code> (print working directory) bulunduğun dizinin tam yolunu verir. Prompt sadeyse yerini böyle anlarsın.</p>',
            task: '/var/log dizinine geç ve orada olduğunu pwd ile doğrula.',
            hint: 'İki komut gerekiyor. Ayrı ayrı yazabilir veya && ile bağlayabilirsin.', solution: 'cd /var/log && pwd',
            why: '&& ikinci komutu yalnızca ilki başarılıysa çalıştırır. cd başarısız olsaydı pwd hiç çalışmazdı.',
            check: c => c.used('pwd') && c.shell.cwd === '/var/log',
            wrong: c => c.shell.cwd === '/var/log' ? 'Doğru dizindesin. Şimdi pwd ile doğrula.' : c.used('pwd') && `Şu an ${c.shell.cwd} dizinindesin. Önce /var/log dizinine geç.` },
          { id: 'sys-ps',
            alt: { task: 'Web sunucusu nginx hangi kullanıcıyla çalışıyor? Bütün process\'lerin listesinde bul.', hint: 'Listenin ilk sütunu kullanıcıdır.', solution: 'ps aux | grep nginx',
            why: 'www-data. Servisler çoğu zaman kendi düşük yetkili kullanıcısıyla çalışır, böylece ele geçirilirse zarar sınırlı kalır.',
            check: c => c.used('ps') && c.out.includes('www-data'),
            wrong: c => c.used('ps') && (c.out.includes('nginx') ? 'nginx\'i buldun ama kullanıcı görünmüyor. Kullanıcı sütununu da gösteren seçenekleri kullan.' : 'nginx bu listede yok. Terminale bağlı olmayan process\'leri de listele.') },
            teach: '<p><code>ps</code> çalışan process\'leri gösterir, ama seçeneksiz hali yalnızca bu terminaldekileri listeler. Tüm sistemi görmek için <code>ps aux</code> kullanılır:</p><ul><li><code>a</code>: başka kullanıcıların process\'leri</li><li><code>u</code>: kullanıcı ve kaynak bilgisi</li><li><code>x</code>: terminale bağlı olmayanlar, yani servisler</li></ul>',
            task: 'Sistemdeki bütün process\'leri listele ve sshd\'yi bul.',
            hint: 'Üç harfi tire koymadan ps\'ten sonra yaz.', solution: 'ps aux',
            why: 'sshd root olarak çalışıyor, TTY sütununda ? var: terminale bağlı değil, yani bir daemon. ps aux | grep sshd ile süzebilirsin.',
            check: c => c.used('ps') && /sshd: |\bsshd\n/.test(c.out),
            wrong: c => c.used('ps') && 'Bu listede sshd yok, çünkü terminale bağlı değil. x harfi böyle process\'leri de ekler.' },
          { id: 'sys-env',
            alt: { task: 'Ortam değişkenlerinden sistemin dil ayarını (LANG) öğren.', hint: 'env çıktısını grep ile süzebilirsin.', solution: 'env | grep LANG',
            why: 'en_US.UTF-8: dil İngilizce, karakter kodlaması UTF-8.',
            check: c => c.used('env', 'printenv', 'echo', 'export') && c.shows('en_US.UTF-8'),
            wrong: c => /echo\s+LANG/.test(c.line) && 'Değişkenin değerini görmek için adının başına $ koy.' },
            teach: '<p><code>env</code> ortam değişkenlerini listeler: home dizini, dil ve komutların arandığı dizinler (<code>PATH</code>) gibi. Bazen içine parola veya API anahtarı da yazılmış olur, bu yüzden incelemede bakılır.</p>',
            task: 'Ortam değişkenlerinden varsayılan shell\'ini öğren.',
            hint: 'env çıktısında SHELL satırını bul.', solution: 'env',
            why: 'SHELL=/bin/bash. Yalnızca onu görmek için echo $SHELL veya env | grep SHELL de yeter.',
            check: c => c.used('env', 'printenv', 'echo', 'export') && c.shows('/bin/bash'),
            wrong: c => /echo\s+SHELL/.test(c.line) && 'Değişkenin değerini görmek için adının başına $ koy.' },
          { id: 'sys-passwd',
            alt: { question: 'Bu satırlarda güvenlik açısından en dikkat çekici olan ne?', output: 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\ndestek:x:0:1005::/home/destek:/bin/bash', options: [
              { t: 'www-data hesabının shell açamaması', why: 'Bu beklenen ayardır. Servis hesabının terminale ihtiyacı yoktur.' },
              { t: 'destek hesabının uid değerinin 0 olması', ok: true, why: 'Linux yetkiye ada göre değil uid\'ye göre karar verir. uid 0 olan her hesap root\'tur.' },
              { t: 'Parola yerinde x yazması', why: 'x, parola özetinin /etc/shadow dosyasında olduğunu söyler. Her sistemde böyledir.' }] },
            teach: '<p><code>/etc/passwd</code> makinedeki bütün hesapları tutar, herkes okuyabilir. Her satır <code>:</code> ile ayrılmış yedi alandır:</p><pre>ogrenci:x:1000:1000::/home/ogrenci:/bin/bash\n│       │ │    │   │ │             └ shell\n│       │ │    │   │ └ home dizini\n│       │ │    │   └ açıklama (burada boş)\n│       │ │    └ gid\n│       │ └ uid (0 = root)\n│       └ parola özeti /etc/shadow içinde\n└ kullanıcı</pre><p>Son alan <code>/usr/sbin/nologin</code> veya <code>/bin/false</code> ise o hesapla terminal açılamaz. Servis hesapları böyledir.</p>',
            task: 'Bu makinede hangi hesaplar terminal açabilir? Yalnızca shell\'i bash olan satırları göster.',
            hint: 'grep\'e önce aradığın kelimeyi, sonra dosyanın yolunu ver.', solution: 'grep bash /etc/passwd',
            why: 'root, ogrenci ve ayse. Geri kalanı servis hesabı. Tanımadığın bir hesap burada bash ile duruyorsa sorulur.',
            check: c => c.shows('root:x:0:0') && c.out.includes('ayse:x:') && !c.out.includes('nologin'),
            wrong: c => c.out.includes('nologin') ? 'Bütün hesaplar geldi. Yalnızca bash geçen satırları bırak.' : c.arg('cat', '/etc/shadow') && 'shadow parola özetlerini tutar ve yalnızca yetkililer okuyabilir. Shell bilgisi passwd dosyasında.' },
          { id: 'sys-lsblk',
            alt: { question: 'sdb hakkında ne söylersin?', output: 'NAME   SIZE TYPE MOUNTPOINTS\nsda     80G disk\n├─sda1  79G part /\n└─sda2   1G part [SWAP]\nsdb    500G disk', options: [
              { t: 'Takılı ama hiçbir dizine bağlı değil', ok: true, why: 'Bölümü ve mount noktası yok. Kullanmak için bölümlenip bir dizine bağlanması gerekir.' },
              { t: 'Kök dizin bu diskin üzerinde duruyor', why: '/ satırı sda1\'de, yani öteki diskte.' },
              { t: 'Bozuk olduğu için listelenmiyor', why: 'Listede görünüyor, yani sistem diski tanımış.' }] },
            teach: '<p>Donanımı tanımak için <code>ls</code> ile başlayan bir aile var:</p><table><tr><td><code>lsblk</code></td><td>Diskler ve bölümler</td></tr><tr><td><code>lsusb</code></td><td>USB aygıtları</td></tr><tr><td><code>lspci</code></td><td>PCI aygıtları</td></tr><tr><td><code>lsof</code></td><td>Açık dosyalar</td></tr></table>',
            task: 'Diskleri listele ve / dizininin hangi bölümde olduğunu bul.',
            hint: 'Block device kısaltması: blk.', solution: 'lsblk',
            why: 'MOUNTPOINTS sütununda / yazan satır sda1. sda diskin kendisi, sda1 ve sda2 bölümleri.',
            check: c => c.shows('sda1') },
          { id: 'pra-envpath', practice: true, task: 'Ortam değişkenlerinden yalnızca PATH\'i göster, geri kalanı ekrana gelmesin.',
            hint: 'env çıktısını süz veya değişkeni tek başına yazdır.', solution: 'env | grep PATH',
            why: 'Shell komutları soldan sağa bu dizinlerde arar. echo $PATH ve printenv PATH da olurdu.',
            check: c => c.shows('/usr/local/bin') && c.out.trim().split('\n').length === 1,
            wrong: c => /echo\s+PATH/.test(c.line) ? 'Değişkenin değerini görmek için adının başına $ koy.' : c.used('env', 'printenv') && 'PATH listede ama diğerleri de var. Çıktıyı grep ile süz.' },
          { id: 'pra-rootprocs', practice: true, task: 'Bütün process\'ler arasından yalnızca root\'a ait olanları göster.',
            hint: 'Tam listeyi pipe ile grep\'e gönder.', solution: 'ps aux | grep root',
            why: 'root olarak çalışan servisler önce incelenir, çünkü birinde açık varsa sonucu en ağır olanlardır.',
            check: c => c.used('ps') && c.out.includes('sshd') && c.out.trim().split('\n').every(l => /^root\s/.test(l)),
            wrong: c => c.used('ps') && (c.out.includes('sshd') ? 'Liste tam ama root olmayan satırlar da var. grep ile süz.' : 'Bu listede servisler yok. Önce bütün process\'leri al.') }
        ]
      },
      {
        id: 'network-and-remote', title: 'Ağ ve Uzak Bağlantı', kind: 'interactive',
        steps: [
          { id: 'sys-ip',
            alt: { question: 'Başka bir bilgisayar bu makineye hangi adresten ulaşır?', output: '1: lo: <LOOPBACK,UP,LOWER_UP>\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP>\n    link/ether 00:50:56:b9:1c:7e\n    inet 192.168.1.40/24 scope global eth0', options: [
              { t: '127.0.0.1', why: 'Bu loopback adresi. Her makinede kendisini gösterir, dışarıdan ulaşılmaz.' },
              { t: '192.168.1.40', ok: true, why: 'Ağ kartı eth0 üzerindeki inet satırı IPv4 adresidir.' },
              { t: '00:50:56:b9:1c:7e', why: 'Bu ağ kartının MAC adresi, IP adresi değil.' }] },
            teach: '<p><code>ip</code> ağ arayüzlerini gösterir. Eski sistemlerde aynı iş için <code>ifconfig</code> görürsün.</p><ul><li><code>lo</code>: makinenin kendisi, 127.0.0.1</li><li><code>eth0</code>: ağ kartı</li></ul>',
            task: 'Makinenin eth0 üzerindeki IPv4 adresini bul.',
            hint: 'ip komutuna "address" nesnesini ver. Kısaltması tek harf.', solution: 'ip a',
            why: '10.10.14.23/24. /24 ağın büyüklüğünü anlatır. inet IPv4, inet6 ise IPv6 adresi demektir.',
            check: c => c.shows('10.10.14.23'),
            wrong: c => c.used('ip') && c.code === 0 && 'Bu çıktıda IPv4 adresi yok. inet satırını arıyorsun.' },
          { id: 'sys-ss',
            alt: { task: 'Bu kez dinleyen UDP soketlerini numaralarıyla listele.', hint: 'TCP için kullandığın harfi UDP\'ninkiyle değiştir.', solution: 'ss -uln',
            why: '68 numaralı port DHCP istemcisi. UDP\'de bağlantı kurulmadığı için durum LISTEN değil, UNCONN yazar.',
            check: c => c.used('ss', 'netstat') && /udp/.test(c.out) && /:68\s/.test(c.out),
            wrong: c => c.used('ss', 'netstat') && c.code === 0 && (/udp/.test(c.out) ? 'UDP görünüyor ama port adla yazıyor. Numara seçeneğini ekle.' : 'Burada dinleyen UDP soketi görünmüyor. UDP ve dinleyenler seçeneklerini birlikte kullan.') },
            teach: '<p><code>ss</code> ağ soketlerini gösterir, <code>netstat</code>\'ın yenisidir. Seçenekler birleştirilebilir:</p><table><tr><td><code>-t</code></td><td>TCP</td><td><code>-l</code></td><td>Dinleyenler</td></tr><tr><td><code>-n</code></td><td>Numarayla göster</td><td><code>-p</code></td><td>Process\'i göster</td></tr></table>',
            task: 'Dinlemede (LISTEN) olan TCP portlarını numaralarıyla listele.',
            hint: 'Üç seçenek gerekiyor: TCP, dinleyenler, numara.', solution: 'ss -tln',
            why: '22 SSH, 80 web sunucusu. 0.0.0.0 her arayüzden bağlantı kabul ettiğini söyler. Process adını görmek için çoğu zaman sudo ss -tlnp gerekir.',
            check: c => c.used('ss', 'netstat') && c.out.includes('LISTEN') && /:80\s/.test(c.out),
            wrong: c => c.used('ss', 'netstat') && c.code === 0 && (c.out.includes('LISTEN') ? 'Dinleyenler görünüyor ama portlar adla yazıyor. Numara için bir seçenek ekle.' : 'Burada yalnızca kurulmuş bağlantılar var. Dinleyenleri göstermek için bir seçenek ekle.') },
          { id: 'sys-ssp',
            alt: { question: 'Bu sunucuda yalnızca SSH ve web sunucusu olması gerekiyordu. İlk neyi incelersin?', output: 'Netid State   Local Address:Port      Peer Address:Port  Process\ntcp   LISTEN  0.0.0.0:22              0.0.0.0:*          users:(("sshd",pid=688))\ntcp   LISTEN  0.0.0.0:443             0.0.0.0:*          users:(("nginx",pid=902))\ntcp   LISTEN  0.0.0.0:4444            0.0.0.0:*          users:(("nc",pid=3120))', options: [
              { t: 'pid 688: sshd 22 portunu dinliyor', why: 'SSH için beklenen program ve port.' },
              { t: 'pid 3120: nc 4444 portunu dinliyor', ok: true, why: 'nc (netcat) kalıcı bir servis değildir. Kimin başlattığına ps aux ile bakarsın.' },
              { t: 'pid 902: nginx dış ağdan gelen istekleri kabul ediyor', why: 'Web sunucusunun işi bu, 443 de HTTPS portudur.' }] },
            teach: '<p>Açık portu bulmak yarım cevaptır: onu hangi program açmış? <code>-p</code> process adını ve numarasını (pid) ekler.</p><p>Normal kullanıcı yalnızca kendi process\'lerini görür. Başkalarınınki için <code>sudo</code> gerekir, yoksa sütun boş kalır.</p>',
            task: '80 portunu hangi program açmış? Adını ve pid değerini bul.',
            hint: 'Önceki komuta p harfini ekle. Process sütunu boşsa başına bir kelime daha gerekiyor.', solution: 'sudo ss -tlnp',
            why: 'nginx, pid 902. Tanımadığın bir port gördüğünde yolun budur: port, pid, sonra ps ile programın kendisi.',
            check: c => c.used('ss', 'netstat', 'lsof') && /:80\s.*nginx|nginx.*:80\b/.test(c.out) && c.out.includes('902'),
            wrong: c => c.used('ss', 'netstat') && c.code === 0 && (/Process|PID/.test(c.out) ? 'Program adları görünmüyor, çünkü bu process\'ler başka kullanıcıların. Aynı komutu root yetkisiyle çalıştır.' : 'Çıktıda process bilgisi yok. Onu ekleyen seçenek -p.') },
          { id: 'sys-ssh',
            alt: { question: 'Her gün bağlandığın sunucu bu kez bu uyarıyı verdi. Ne yaparsın?', output: '@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\nIT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY!', options: [
              { t: 'Sunucunun yöneticisine anahtarın neden değiştiğini sorarım', why: 'Sunucu yeniden kurulmuş olabilir ya da biri araya girmiştir. Doğrulamadan parola yazılmaz.', ok: true },
              { t: 'Uyarıyı kapatır, parolamı yazıp devam ederim', why: 'Araya biri girdiyse parolanı ona vermiş olursun.' },
              { t: 'Kendi bilgisayarımdaki kernel sürümünü yükseltip yeniden bağlanırım', why: 'Uyarı senin kernel\'ınla değil, karşı tarafın kimliğiyle ilgili.' }] },
            teach: '<p>Sunucuların çoğunda ekran yoktur, <b>SSH</b> ile bağlanırsın. Trafik şifrelidir, sunucu varsayılan olarak 22 portunu dinler.</p><pre>ssh kullanici@adres\nssh -p 2222 kullanici@adres   # başka port</pre><p>İlk bağlantıda sunucunun anahtar parmak izi gösterilir ve onayın istenir. Bu, doğru makineye bağlandığını doğrulamak içindir. Çıkmak için <code>exit</code> yazarsın.</p>',
            task: '10.10.20.7 adresindeki sunucuya svc-web kullanıcısıyla bağlan. Prompt\'un nasıl değiştiğine bak.',
            hint: 'Önce kullanıcı, sonra @, sonra adres.', solution: 'ssh svc-web@10.10.20.7',
            why: 'Prompt artık svc-web@depo-02 diyor: yazdığın her komut karşı makinede çalışır. exit ile kendi makinene dönersin.',
            check: c => c.used('ssh') && c.shell.machineId === 'depo',
            wrong: c => c.used('ssh') && (/Permission denied/.test(c.err) ? 'Sunucuya ulaştın ama bu kullanıcı kabul edilmedi. Adresin önüne svc-web@ yaz.' : /timed out|resolve/.test(c.err) ? 'Bu adrese ulaşılamadı. Adresi kontrol et: 10.10.20.7' : /refused/.test(c.err) && 'Bu portta SSH yok. -p vermeden dene.') },
          { id: 'sce-who', machine: 'depo', badge: 'Senaryo', banner: 'images/depo-02.jpg',
            teach: '<p>Yetkili bir güvenlik testindesin ve tanımadığın bir sunucuda shell açtın. Bundan sonraki adımlarda komut adı vermiyoruz. Ne öğrenmen gerektiğini biliyorsun, aracı sen seç.</p>',
            task: 'Hangi kullanıcısın ve hangi gruplardasın?',
            hint: 'Kullanıcıyı ve grupları tek satırda veren iki harfli komutu hatırla.', solution: 'id',
            why: 'svc-web bir servis hesabı gibi duruyor ve docker grubunda. Bunu aklında tut.',
            check: c => c.shows('docker') && c.used('id', 'groups'),
            wrong: c => c.used('whoami') && 'Kullanıcıyı buldun. Gruplar hâlâ eksik.' },
          { id: 'sce-kernel', machine: 'depo', badge: 'Senaryo',
            teach: '<p>Sıradaki soru sistemin ne kadar güncel olduğu.</p>',
            task: 'Bu sunucunun kernel release\'i ne?',
            hint: 'Önceki makinede aynısını -r ile yapmıştın.', solution: 'uname -r',
            why: '5.4.0-42-generic, 2020\'den kalma. Not alırsın ama sonuca atlamazsın: açığın gerçekten geçerli olup olmadığı ayrıca doğrulanır.',
            check: c => c.shows('5.4.0-42-generic') },
          { id: 'sce-ports', machine: 'depo', badge: 'Senaryo',
            teach: '<p>Dışarıdan yaptığın taramada yalnızca 22 ve 8080 portlarını görmüştün. İçeriden bakınca tablo değişebilir.</p>',
            task: 'Dinleyen TCP portlarını listele. Yalnızca makinenin içinden erişilen servisi bul.',
            hint: 'ss kullan. 127.0.0.1 adresinde dinleyen satıra bak.', solution: 'ss -tln',
            why: '127.0.0.1:3306 MySQL\'in alışılmış portu. Yalnızca localhost\'ta dinlediği için dış taramada görünmedi.',
            check: c => c.used('ss', 'netstat') && c.out.includes('127.0.0.1:') && c.out.includes('LISTEN'),
            wrong: c => c.used('ss', 'netstat') && c.code === 0 && 'Yalnızca kurulmuş bağlantıları görüyorsun. Dinleyenleri iste.' },
          { id: 'sce-finding', machine: 'depo', badge: 'Senaryo',
            alt: { question: 'docker grubundaki bir servis hesabı neden rapora girer?', options: [
              { t: 'Docker portları dışarı açar', why: 'Grup üyeliği port açmaz. Konu, hesabın neler yapabildiği.' },
              { t: 'Hesap pratikte root yetkisine ulaşabilir', ok: true, why: 'root çalışan bir Docker daemon\'a komut verebilen kişi, sunucunun dosyalarına da erişebilir.' },
              { t: 'Servis hesapları hiçbir gruba üye olamaz', why: 'Olabilir. Sorun, bu grubun verdiği yetkinin büyüklüğü.' }] },
            teach: '<p>Topladıkların: servis hesabı <code>svc-web</code>, <code>docker</code> grubu, eski bir kernel ve yalnızca içeriden erişilen bir veritabanı. Raporunda en önce hangisini yazacağını seç.</p>',
            question: 'Bu hesabın yetkileri açısından en önemli bulgu hangisi?',
            options: [
              { t: 'docker grubunda olması', ok: true, why: 'docker grubu, Docker daemon root olarak çalışıyorsa pratikte root yetkisine denktir: üye, sunucunun dosyalarını içine bağlayan bir container başlatabilir. Servis hesabının buna ihtiyacı olup olmadığı sorgulanmalı.' },
              { t: 'MySQL\'in localhost\'ta dinlemesi', why: 'Bu aslında iyi bir ayardır: veritabanı ağa açılmamış.' },
              { t: '22 numaralı portun açık olması', why: 'SSH\'ın açık olması yönetilen bir sunucuda olağandır ve bu hesabın yetkisi hakkında bir şey söylemez.' }] },
          { id: 'pra-whichtool', practice: true, question: 'Soruyu cevaplayan komutla eşleştir.',
            pairs: [['id', 'Hangi gruplardayım?'], ['uname -r', 'Kernel release\'i ne?'], ['ss -tln', 'Hangi TCP portları dinliyor?'], ['ip a', 'IP adresim ne?'], ['ps aux', 'Hangi programlar çalışıyor?'], ['sudo -l', 'Neyi root olarak çalıştırabilirim?']],
            why: 'Yeni bir sistemi tanırken bu altı soru iyi bir başlangıç listesidir.' },
          { id: 'pra-readss', practice: true, question: 'Güvenlik duvarı olmadığını varsay. Başka bir makineden hangi servislere bağlanılabilir?', output: 'Netid State   Local Address:Port      Peer Address:Port\ntcp   LISTEN  0.0.0.0:22              0.0.0.0:*\ntcp   LISTEN  127.0.0.1:5432          0.0.0.0:*\ntcp   LISTEN  0.0.0.0:443             0.0.0.0:*',
            options: [
              { t: 'Üçüne de: 22, 443 ve 5432', why: '127.0.0.1 yalnızca makinenin kendisinden gelen bağlantıları kabul eder.' },
              { t: 'Yalnızca 5432', why: 'Tam tersi: 5432 yalnızca içeriden erişilebilen tek port.' },
              { t: '22 ve 443', ok: true, why: '0.0.0.0 her arayüzde dinlediğini söyler. 5432 ise 127.0.0.1\'e bağlı, dışarıdan görünmez.' }] },
          { id: 'pra-depoip', practice: true, machine: 'depo', task: 'Şimdi depo-02 sunucusundasın. eth0 üzerindeki IPv4 adresi ne?',
            hint: 'inet satırına bak.', solution: 'ip a',
            why: '10.10.20.7. İlk makineden farklı bir ağda.',
            check: c => c.shows('10.10.20.7'),
            wrong: c => c.used('ip') && c.code === 0 && 'Bu çıktıda IPv4 adresi yok. Adresleri isteyen nesneyi kullan.' },
          { id: 'pra-depodb', practice: true, machine: 'depo', task: 'Bu sunucuda bir veritabanı çalışıyor. Hangi kullanıcıyla çalıştığını bul.',
            hint: 'Process listesinde mysql ara, ilk sütuna bak.', solution: 'ps aux | grep mysql',
            why: 'Kendi kullanıcısı olan mysql ile çalışıyor, root ile değil. Servisler için beklenen ayar budur.',
            check: c => c.used('ps') && /^mysql\s.*mysqld/m.test(c.out),
            wrong: c => c.used('ps') && 'Veritabanının kullanıcısı bu çıktıda görünmüyor. Bütün process\'leri kullanıcı sütunuyla listele.' }
        ]
      }
    ]
  });
})();
