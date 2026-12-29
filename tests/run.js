// Çalıştır: node tests/run.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const dir = path.join(__dirname, '..');
// index.html'deki sırayı kullanır; app.js tarayıcı ister, atlanır.
const srcs = [...fs.readFileSync(path.join(dir, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => !s.endsWith('app.js'));
srcs.forEach(s => require(path.join(dir, s)));
const { Shell, commands } = LabShell;
let n = 0, bad = 0;
const t = (name, fn) => { n++; try { fn(); } catch (e) { bad++; console.log('HATA  ' + name + '\n      ' + e.message); } };
const sh = (...l) => { const s = new Shell(); let r; l.forEach(x => { r = s.run(x); }); return { s, r, ...r }; };

t('bash -c ve su -c oturum bırakmaz', () => {
  const x = sh('sudo bash -c "cat /root/not.txt"'); assert.match(x.out, /altında değil/); assert.equal(x.s.user, 'ogrenci');
  assert.equal(sh('sudo su -c whoami').out, 'root\n'); assert.equal(sh('bash -c "cd /tmp; pwd"').out, '/tmp\n'); assert.equal(sh('bash -c "cd /tmp"', 'pwd').out, '/home/ogrenci\n');
  assert.equal(sh('bash -c yok').code, 127); assert.equal(sh('bash -c "echo a"', 'history 2').out.split('\n').length, 3);
});
t('!! son komutu yineler', () => {
  const x = sh('cat /root/not.txt', 'sudo !!'); assert.match(x.out, /altında değil/); assert.equal(x.r.line, 'sudo cat /root/not.txt'); assert.equal(x.s.history.pop(), 'sudo cat /root/not.txt');
  assert.equal(sh('pwd', "echo '!!'").out, '!!\n'); assert.equal(sh('pwd', 'echo a!').out, 'a!\n');
});
t('~kullanıcı', () => { assert.equal(sh('echo ~root ~ogrenci/x ~yok').out, '/root /home/ogrenci/x ~yok\n'); assert.equal(sh("echo '~root'").out, '~root\n'); });
t('sudo dosya yolu', () => assert.equal(sh('sudo /root/not.txt').err, 'sudo: /root/not.txt: command not found\n'));

t('yanlış makinede uyarı', () => {
  const st = LAB.chapters[1].lessons[0].steps.find(x => x.id === 'pro-history'), s = new Shell(), ok = l => st.check(LAB.context(s, s.run(l)));
  assert.equal(LAB.away(s), ''); s.run(s.past().pop()); assert.equal(s.m.host, 'depo-02');
  assert(!ok('history')); assert.match(LAB.away(s, st.machine), /depo-02.*atolye.*exit/); assert.equal(LAB.away(s, 'depo'), '');
  s.run('exit'); assert.equal(LAB.away(s), ''); assert(ok('history'));
  assert.match(LAB.away(new Shell('atolye'), 'depo'), /ssh svc-web@10\.10\.20\.7/);
});

/* Terminal */
t('komut man kaydı', () => Object.keys(commands).forEach(c => assert(LabMan.MAN[c], c)));
t('pipe', () => assert.equal(sh('ps aux | grep sshd | wc -l').out, '1\n'));
t('tek tırnak genişletmez', () => assert.equal(sh("echo '$USER'").out, '$USER\n'));
t('çift tırnak genişletir', () => assert.equal(sh('echo "$USER"').out, 'ogrenci\n'));
t('&& ve ||', () => { assert.equal(sh('yok && echo a').out, ''); assert.equal(sh('yok || echo b').out, 'b\n'); });
t('çıkış kodu', () => assert.equal(sh('yok', 'echo $?').out, '127\n'));
t('yönlendirme', () => assert.equal(sh('echo a > x', 'echo b >> x', 'cat x').out, 'a\nb\n'));
t('2>/dev/null', () => assert.equal(sh('cat yok 2>/dev/null').err, ''));
t('izinler', () => { assert.match(sh('cat /etc/shadow').err, /Permission denied/); assert.match(sh('cd /root').err, /Permission denied/); assert.equal(sh('cat /var/log/syslog').code, 0); });
t('sudo tek komut', () => { const x = sh('sudo whoami'); assert.equal(x.out, 'root\n'); assert.equal(x.s.user, 'ogrenci'); });
t('sudo cat hata verince oturum kalmaz', () => assert.equal(sh('sudo cat /yok').s.user, 'ogrenci'));
t('sudo -i / exit', () => { const x = sh('sudo -i'); assert.match(x.s.prompt(), /^root@atolye:~# $/); x.s.run('exit'); assert.equal(x.s.prompt(), 'ogrenci@atolye:~$ '); });
t('prototype adları komut değil', () => assert.match(sh('constructor').err, /command not found/));
t('prototype adları dosya değil', () => assert.match(sh('cat toString').err, /No such file/));
t('kapanmamış tırnak', () => assert.match(sh("echo 'a").err, /unexpected EOF/));
t('tamamlama', () => { const s = new Shell(); assert.equal(s.complete('cat not').line, 'cat notlar.txt '); assert.equal(s.complete('unam').line, 'uname '); });
t('env PS1 göstermez', () => assert(!sh('env').out.includes('PS1')));

t('ssh bağlanır, exit geri döner', () => {
  const s = new Shell(); s.run('cd /tmp'); s.run('ssh svc-web@10.10.20.7');
  assert.equal(s.run('hostname').out, 'depo-02\n'); assert.match(s.run('who').out, /svc-web.*10\.10\.14\.23/); assert(!s.run('history').out.includes('cd /tmp'));
  assert.match(s.run('exit').out, /Connection to 10\.10\.20\.7 closed/); assert.equal(s.run('pwd').out, '/tmp\n'); assert.equal(s.machineId, 'atolye');
});
t('ssh ile tek komut', () => { const s = new Shell(); assert.equal(s.run('ssh svc-web@depo-02 uname -r').out, '5.4.0-42-generic\n'); assert.equal(s.m.host, 'atolye'); s.run('ssh svc-web@depo-02 exit'); assert.equal(s.m.host, 'atolye'); assert.equal(s.sessions.length, 1); });
t('ssh hataları', () => { assert.match(sh('ssh 10.10.20.7').err, /Permission denied/); assert.match(sh('ssh a@10.0.0.9').err, /timed out/); assert.match(sh('ssh a@yok').err, /resolve/); assert.match(sh('ssh -p 2222 svc-web@depo-02').err, /refused/); });

t('grep temel ve genişletilmiş desen', () => {
  const g = (text, args) => sh(`echo '${text}' | grep ${args}`).code === 0;
  assert.equal(sh('grep "root\\|ayse" /etc/passwd').out.split('\n').length, 3); assert.equal(sh('grep -E "root|ayse" /etc/passwd').out.split('\n').length, 3); assert.equal(sh('grep "root|ayse" /etc/passwd').code, 1);
  [['aab', "'a+b'", false], ['a+b', "'a+b'", true], ['aab', "'a\\+b'", true], ['aab', "-E 'a+b'", true], ['a+b', "-E 'a\\+b'", true], ['f(x)', "'f(x)'", true], ['aa', "'^a\\{2\\}$'", true], ['aa', "-E '^a{2}$'", true], ['a*b', "'*b'", true], ['abab', "'\\(ab\\)\\1'", true],
    ['x5', "'[[:digit:]]'", true], ['xy', "'[^[:alpha:]]'", false], ['a]b', "'a[]]b'", true], ['a\\b', "'[\\]'", true], ['a.b', "'a\\.b'", true], ['axb', "'a\\.b'", false], ['5$', "'5$'", false], ['a5', "'5$'", true], ['a$b', "'a$b'", true], ['/etc/x', "'^/etc'", true], ['cat', "'\\<cat\\>'", true], ['cats', "'\\<cat\\>'", false]]
    .forEach(([text, args, want]) => assert.equal(g(text, args), want, `${text} ${args}`));
  assert.match(sh("grep '[a' notlar.txt").err, /Unmatched \[/);
});
t('id başka hesapta seçenekleri uygular', () => { assert.equal(sh('id -u ayse').out, '1001\n'); assert.equal(sh('id -un ayse').out, 'ayse\n'); assert.equal(sh('id -Gn ayse').out, 'ayse\n'); assert.equal(sh('id ayse').out, 'uid=1001(ayse) gid=1001(ayse) groups=1001(ayse)\n'); assert.equal(sh('id -u www-data').out, '33\n'); assert.match(sh('id constructor').err, /no such user/); });
t('? tek karakterle eşleşir', () => {
  assert.equal(sh('echo ?elgeler').out, 'Belgeler\n'); assert.equal(sh('echo Belge?').out, 'Belge?\n'); assert.equal(sh('echo *.t?t').out, 'notlar.txt rapor.txt\n'); assert.equal(sh('echo Belgeler/komutlar.tx?').out, 'Belgeler/komutlar.txt\n');
  assert.equal(sh('echo "?elgeler" \\?elgeler').out, '?elgeler ?elgeler\n'); assert.equal(sh('echo "*"?').out, '*?\n'); assert.equal(sh('true; echo $?').out, '127\n'); assert.equal(sh('echo ?bashrc').out, '?bashrc\n');
});
t('yol komut gibi yazılınca bash hatası', () => {
  const e = (l, re, code) => { const r = sh(l); assert.match(r.err, re, l); assert.equal(r.code, code, l); };
  e('/etc', /^bash: \/etc: Is a directory/, 126); e('~', /ogrenci: Is a directory/, 126); e('cd/etc', /^bash: cd\/etc: No such file or directory/, 127); e('/yok', /No such file/, 127); e('./notlar.txt', /Permission denied/, 126); e('/root/x', /Permission denied/, 126); e('yok', /command not found/, 127);
  assert.equal(sh('/usr/bin/whoami').out, 'ogrenci\n'); assert.equal(sh('/bin/ls Belgeler').out, 'komutlar.txt\n');
});
t('history -c geçmişi siler', () => {
  const s = new Shell(); s.run('pwd'); assert.equal(s.run('history -c').out, ''); assert.equal(s.run('history').out, '    1  history\n'); assert.match(s.run('cat ~/.bash_history').out, /uname -a/);
  s.run('ssh svc-web@depo-02'); assert.match(s.run('history').out, /docker ps/); s.run('exit'); assert(!s.run('history').out.includes('uname -a'));
});
t('sudo -u başka kullanıcıyla çalıştırır', () => {
  ['sudo -u ayse whoami', 'sudo -uayse whoami', 'sudo --user=ayse whoami', 'sudo --user ayse whoami', 'sudo -u ayse -- whoami'].forEach(l => { const x = sh(l); assert.equal(x.out, 'ayse\n', l); assert.equal(x.s.user, 'ogrenci'); });
  assert.equal(sh('sudo -u www-data id').out, 'uid=33(www-data) gid=33(www-data) groups=33(www-data)\n'); assert.match(sh('sudo -u ayse cat /etc/shadow').err, /Permission denied/); assert.equal(sh('sudo -u ayse ls /home/ayse').code, 0);
  assert.equal(sh('sudo -u ayse pwd').out, '/home/ogrenci\n'); assert.equal(sh('sudo -i pwd').out, '/root\n'); assert.equal(sh('sudo -iu ayse', 'pwd').out, '/home/ayse\n'); assert.equal(sh('sudo -u ayse -i', 'exit').s.user, 'ogrenci');
  assert.match(sh('sudo -u yok whoami').err, /unknown user yok/); assert.match(sh('sudo -u').err, /requires an argument/); assert.match(sh('sudo -x ls').err, /invalid option/); assert.match(sh('sudo -iu www-data').err, /not available/);
  assert.match(sh('ssh svc-web@depo-02', 'sudo -u mysql id').err, /not in the sudoers/);
});

t('banner dosyaları var', () => LAB.chapters.flatMap(c => [c, ...c.lessons.flatMap(l => l.steps)]).forEach(c => c.banner && assert(fs.existsSync(path.join(dir, c.banner)), c.banner)));
t('anlatım görselleri var', () => LAB.chapters.flatMap(c => c.lessons.flatMap(l => l.steps)).forEach(s => [...(s.teach || '').matchAll(/src="([^"]+)"/g)].forEach(m => assert(fs.existsSync(path.join(dir, m[1])), m[1]))));

t('ders sonu görselleri var', () => LAB.chapters.flatMap(c => c.lessons).forEach(l => [...(l.end || '').matchAll(/<img src="([^"]+)"/g)].forEach(m => assert(fs.existsSync(path.join(dir, m[1])), m[1]))));

t('sahne görselleri ve sınıfları var', () => {
  const css = fs.readFileSync(path.join(dir, 'css/style.css'), 'utf8');
  Object.entries(LAB.scenes).forEach(([k, svg]) => {
    [...svg.matchAll(/href="([^"]+)"/g)].forEach(m => assert(fs.existsSync(path.join(dir, m[1])), m[1]));
    [...svg.matchAll(/class="(s-[a-z]+)"/g)].forEach(m => assert(css.includes('.' + m[1] + ' {'), m[1]));
    [...svg.matchAll(/url\(#([^)]+)\)/g)].forEach(m => assert(svg.includes(`id="${m[1]}"`), m[1]));
    assert(!/undefined|NaN/.test(svg), k);
  });
});

/* İçerik */
const ids = new Set(), start = st => { const s = new Shell(st.machine); (st.setup || []).forEach(l => s.run(l)); return s; };
const lessons = LAB.chapters.flatMap(c => c.lessons);
for (const l of lessons) {
  let seq = null;
  for (const st of l.steps) {
    t(st.id + ' benzersiz', () => { assert(!ids.has(st.id)); ids.add(st.id); });
    t(st.id + ' anlatım veya pekiştirme', () => assert(st.teach || st.practice));
    const quiz = q => { assert(q.question); assert.equal(q.options.filter(o => o.ok).length, 1); assert(q.options.every(o => o.t && o.why)); assert.equal(new Set(q.options.map(o => o.t)).size, q.options.length); };
    if (st.question) {
      t(st.id + ' soru', () => {
        if (st.pairs) { assert(st.pairs.length > 2 && st.why); [0, 1].forEach(k => assert.equal(new Set(st.pairs.map(p => p[k])).size, st.pairs.length)); }
        else if (st.order) assert(st.order.length > 2 && new Set(st.order).size === st.order.length && st.why && st.orderHint);
        else quiz(st);
      });
      if (!st.practice) t(st.id + ' alternatif', () => { quiz(st.alt); assert.notEqual(st.alt.question, st.question); });
      continue;
    }
    if (st.alt) t(st.id + ' alternatif', () => {
      if (st.alt.question) { quiz(st.alt); return; }
      const a = { ...st.alt, id: st.id }, go = line => { const s = start(a); return !!a.check(LAB.context(s, s.run(line))); };
      ['task', 'hint', 'solution', 'why'].forEach(k => assert(a[k], k)); assert.notEqual(a.task, st.task);
      assert(go(a.solution), 'çözüm geçmiyor');
      ['help', 'yokboyle', 'echo ' + a.solution.replace(/[&|;$]/g, '')].forEach(w => assert(!go(w), w));
      if (a.wrong) ['ls', 'ps', 'ss', 'uname', 'cd /', 'man id'].forEach(w => { const s = start(a); a.wrong(LAB.context(s, s.run(w))); });
    });
    const tryIt = (s, line) => !!st.check(LAB.context(s, s.run(line)));
    t(st.id + ' alanlar', () => ['task', 'hint', 'solution', 'why'].forEach(k => assert(st[k], k)));
    t(st.id + ' çözüm tek başına geçer', () => assert(tryIt(start(st), st.solution)));
    t(st.id + ' çözüm sırayla geçer', () => { if (st.clean || st.practice && st.setup) seq = start(st); else if (!seq || seq.machineId !== (st.machine || 'atolye')) seq = new Shell(st.machine); assert(tryIt(seq, st.solution)); });
    for (const w of ['help', 'yokboyle', 'echo merhaba', 'echo ' + st.solution.replace(/[&|;$]/g, '')])
      t(st.id + ' "' + w + '" geçmez', () => assert(!tryIt(start(st), w)));
    if (st.wrong) t(st.id + ' wrong çökmez', () => ['ls', 'who', 'ps', 'ss', 'uname', 'cd /', 'man id', 'PS1=x'].forEach(w => { const s = start(st); st.wrong(LAB.context(s, s.run(w))); }));
  }
}
/* Farklı doğru çözümler ve sık hatalar */
const step = id => lessons.flatMap(l => l.steps).find(s => s.id === id);
const passes = (id, line) => { const s = start(step(id)); return !!step(id).check(LAB.context(s, s.run(line))); };
[['pro-cd', 'cd ../../etc'], ['pro-relative', 'cd ./log'], ['pro-relative', 'cd log/'], ['pro-relative', 'cd /var; cd log'], ['pro-root', 'sudo su'], ['pro-ps1', 'echo "$PS1"'], ['pro-custom', "export PS1='\\t \\$ '"], ['hel-hidden', 'ls -lA'], ['hel-hidden', 'ls --all ~'], ['hel-size', 'ls --sort=size'], ['hel-size', 'ls -lhS'], ['hel-apropos', 'man -k password'], ['hel-section', 'man 5 passwd | cat'], ['sys-whoami', 'id -un'], ['sys-whoami', 'echo $USER'], ['sys-id', 'groups'], ['sys-host', 'uname -n'], ['sys-host', 'cat /etc/hostname'], ['sys-uname', 'uname -a'], ['sys-uname', 'cat /proc/version'], ['sys-ps', 'ps -ef'], ['sys-ps', 'ps -ef'], ['sys-ps', 'ps aux | grep worker'], ['sys-ip', 'ip addr show eth0'], ['sys-ip', 'ifconfig'], ['sys-ip', 'hostname -I'], ['sys-ss', 'netstat -tln'], ['sys-ss', 'sudo ss -tlnp'], ['sys-env', 'echo $DB_PASSWORD'], ['sys-env', 'env | grep PASS'], ['sys-passwd', 'cat /etc/passwd | grep "/bin/bash"'], ['sce-who', 'groups'], ['pro-history', 'cat ~/.bash_history'], ['sys-passwd', 'cat /etc/passwd | grep bash'], ['sys-passwd', 'grep -v nologin /etc/passwd'], ['sys-ssp', 'sudo netstat -tlnp'], ['sys-ssp', 'sudo lsof -i -P'], ['sys-ssh', 'ssh -p 22 svc-web@depo-02'], ['sys-ssh', 'ssh -l svc-web 10.10.20.7'], ['sys-sudol', 'sudo --list'], ['pra-ls-root', 'cd / && ls -l'], ['pra-daemon', 'ps -ef'], ['pra-myshell', 'env'], ['pra-osrelease', 'grep PRETTY /etc/os-release'], ['pra-home', 'cd ~'], ['pra-home', 'cd ~ogrenci'], ['pra-sudocat', 'sudo head /root/not.txt'], ['pra-sudocat', 'sudo bash -c "cat /root/not.txt"'], ['pra-grephelp', 'ls --help | grep -i rev'], ['pra-newest', 'ls -l --sort=time'], ['pra-newest', 'ls -lat | grep -v bash'], ['pra-envpath', 'echo $PATH'], ['pra-envpath', 'printenv PATH'], ['pra-rootprocs', 'ps aux | grep ^root'], ['pra-rootprocs', 'ps -ef | grep root'], ['pra-depoip', 'hostname -I'], ['pra-depodb', 'ps aux']]
  .forEach(([id, l]) => t(`${id} "${l}" geçer`, () => assert(passes(id, l))));
[['pro-relative', 'cd /var/log'], ['pro-relative', 'cd ~/../../var/log'], ['hel-size', 'ls -l'], ['hel-size', 'ls -lSr'], ['hel-section', 'man passwd'], ['sys-passwd', 'cat /etc/passwd'], ['sys-ssp', 'ss -tlnp'], ['sys-ssp', 'sudo ss -tln'], ['sys-ssh', 'ssh 10.10.20.7'], ['sys-ssh', 'ssh svc-web@10.10.20.7 uname -r'], ['sys-who', 'whoami'], ['sys-ps', 'ps'], ['sys-ss', 'ss -t'], ['sys-ss', 'ss -tl'], ['sys-uname', 'uname'], ['pro-custom', 'PS1=\\t'], ['sys-uname', 'echo 6.1.0-18-amd64'], ['pro-ps1', 'echo PS1'], ['pra-ls-root', 'ls'], ['pra-ls-root', 'ls /etc'], ['pra-daemon', 'ps'], ['pra-myshell', 'cat /etc/shells'], ['pra-osrelease', 'uname -a'], ['pra-lts', 'uname -a'], ['pra-home', 'cd /'], ['pra-sudocat', 'cat /root/not.txt'], ['pra-sudocat', 'sudo -i'], ['pra-sudocat', 'sudo ls /root'], ['pra-grephelp', 'ls --help'], ['pra-newest', 'ls -ltr'], ['pra-newest', 'ls -l'], ['pra-envpath', 'env'], ['pra-rootprocs', 'ps aux'], ['pra-depodb', 'ps']]
  .forEach(([id, l]) => t(`${id} "${l}" geçmez`, () => assert(!passes(id, l))));
t('tırnaksız değişken kelimelere bölünür', () => {
  assert.equal(sh('echo $PS1').out, '\\u@\\h:\\w\\$\n'); assert.equal(sh('echo "$PS1"').out, '\\u@\\h:\\w\\$ \n');
  assert.equal(sh("X='a   b'; echo $X").out, 'a b\n'); assert.equal(sh("X='a   b'; echo \"$X\"").out, 'a   b\n'); assert.equal(sh("X='a  b'; Y=$X; echo \"$Y\"").out, 'a  b\n');
  assert.equal(sh("X='-l /etc'; ls $X").code, 0); assert.equal(sh("X=' '; echo [$X]").out, '[ ]\n');
});
t('PS1 ipuçları hataya göre değişir', () => {
  const st = step('pro-ps1'), w = l => { const s = start(st), r = s.run(l), c = LAB.context(s, r); assert(!st.check(c), l); return st.wrong(c) || ''; };
  [['echo$PS1', /boşluk/], ['Echo $PS1', /küçük harfle/], ['$PS1', /komut sanıp/], ['$USER', /komut sanıp/], ['PS1', /değişken adı/], ['echo $ PS1', /bitişik/], ["echo '$PS1'", /tırnak/], ['echo \\$PS1', /tırnak/], ['echo PS1', /düz "PS1"/], ['echo $ps1', /büyük ve küçük/], ['env', /export/], ['cat ~/.bashrc', /dosyada/], ['echo $USER', /başka bir değişken/]].forEach(([l, re]) => assert.match(w(l), re, l)); assert(!w('ls'));
  ['echo "$PS1"', 'echo ${PS1}'].forEach(l => { const s = start(st); assert(st.check(LAB.context(s, s.run(l))), l); });
});
t('hel-error örnekleri simülasyonla aynı', () => {
  const st = step('hel-error');
  [st, st.alt].forEach(q => { const [cmd, ...out] = q.output.split('\n'); assert.equal(sh(cmd.slice(2)).err.trim(), out.join('\n'), cmd); });
  assert(st.teach.includes(sh('merhaba').err.trim())); assert(st.options.find(o => o.ok).why.includes(sh('ls /root').err.trim()));
  assert.equal(sh('grep x Belgeler').err.trim(), 'grep: Belgeler: Is a directory');
});
t('PS1 atama ipuçları hataya göre değişir', () => {
  const st = step('pro-custom'), w = l => { const s = start(st), c = LAB.context(s, s.run(l)); assert(!st.check(c), l); return st.wrong(c) || ''; };
  [["PS1='\\t", /kapatmayı/], ["$PS1='\\t '", /başına \$ konmaz/], ["ps1='\\t '", /Ad PS1/], ["PS1 = '\\t'", /boşluk kabul/], ["PS1= '\\t'", /boşluk kabul/], ["set PS1='\\t'", /set gerekmez/], ["PS1='$(date) '", /simülasyon/], ["PS1='/t \\$ '", /ters bölü/], ['PS1=\\t', /yuttu/], ['\\t', /komut değil/], ["echo '\\t'", /komut değil/], ['date', /bir kez/], ['PS1', /= koyup/], ['echo $PS1', /= koyup/], ["PS1='\\u '", /saat yok/]].forEach(([l, re]) => assert.match(w(l), re, l)); assert(!w('ls'));
  ["PS1=\"\\t \\$ \"", "export PS1='\\A '", "PS1='\\D{%H:%M} '"].forEach(l => { const s = start(st); assert(st.check(LAB.context(s, s.run(l))), l); });
  const s = sh("PS1='\\u:\\w\\$ '").s; assert.equal(s.prompt(), 'ogrenci:~$ '); s.run("PS1='[\\h] \\w\\$ '"); assert.equal(s.prompt(), '[atolye] ~$ ');
});
t('bash yeni shell açar, PS1 dosyadan kurulur', () => {
  const x = sh("PS1='deneme> '", 'X=1', 'export Y=2', 'cd /etc', 'bash'); assert.equal(x.s.prompt(), 'ogrenci@atolye:/etc$ ');
  assert.equal(x.s.run('echo "[$X][$Y]"').out, '[][2]\n'); assert.equal(x.s.run('exit').out, 'exit\n'); assert.equal(x.s.prompt(), 'deneme> ');
  assert.equal(sh("export PS1='X> '", 'bash').s.prompt(), 'ogrenci@atolye:~$ ');
  assert.equal(sh("echo \"PS1='kalici> '\" >> ~/.bashrc", 'bash').s.prompt(), 'kalici> ');
  assert.equal(sh('sudo -s', 'bash').s.user, 'root'); assert.equal(sh('which bash').out, '/usr/bin/bash\n');
  assert.match(sh('bash', 'ps aux').out, /ogrenci .* bash\n/);
});
t('source dosyayı bu shell içinde çalıştırır', () => {
  ['source', '.'].forEach(c => assert.equal(sh("echo \"PS1='yeni> '\" >> ~/.bashrc", c + ' ~/.bashrc').s.prompt(), 'yeni> '));
  assert.match(sh('source').err, /filename argument required/); assert.equal(sh('source yok').err, 'bash: yok: No such file or directory\n');
  assert.match(sh('source rapor.txt').err, /^rapor\.txt: line 1: Haftalik: command not found\n/); assert.match(sh('sudo source ~/.bashrc').err, /sudo: source: command not found/);
  assert.doesNotMatch(sh('source ~/.bashrc', 'history').out, /HISTSIZE/);
  assert.match(sh('echo bash >> ~/.bashrc', 'bash').err, /kendini yeniden/);
});
t('history sayı alır, bilmediği seçeneği yok saymaz', () => {
  assert.equal(sh('pwd', 'history 2').out, '    5  pwd\n    6  history 2\n'); assert.match(sh('history -w').err, /yalnızca -c/); assert.match(sh('history x').err, /numeric argument required/);
  assert.deepEqual(sh('pwd').s.past().slice(-2), ['ssh svc-web@10.10.20.7', 'pwd']); assert.equal(sh('echo $HISTFILE').out, '/home/ogrenci/.bash_history\n'); assert.match(sh('!4').err, /Ctrl\+R/);
});
t('ls ipuçları hataya göre değişir', () => {
  const st = step('hel-ls'), w = (x, l) => { const s = start(x), c = LAB.context(s, s.run(l)); assert(!x.check(c), l); return x.wrong(c) || ''; };
  [['ls-l', /boşluk/], ['ls/etc', /boşluk/], ['LS', /küçük harf/], ['sl', /yakın/], ['ll', /Bazı/], ['dir', /Bazı/], ['ls --help', /listeyi iste/], ['pwd', /göstermez/], ['cat notlar.txt', /dosyanın içini/], ['ls yok', /Yazımı/], ['ls /etc', /başka bir dizinin/]].forEach(([l, r]) => assert.match(w(st, l), r, l));
  [['cd /var', /geri dön/], ['ls', /sonuna \/var/], ['ls var', /Yazımı/]].forEach(([l, r]) => assert.match(w({ ...st, ...st.alt }, l), r, l));
  ['ls -l', 'ls .', 'ls ~', 'ls -la /home/ogrenci', 'cd /etc; ls'].forEach(l => { const s = start(st); assert(st.check(LAB.context(s, s.run(l))), l); });
});
t('gizli dosya ipuçları hataya göre değişir', () => {
  const st = step('hel-hidden'), w = l => { const s = start(st), c = LAB.context(s, s.run(l)); assert(!st.check(c), l); return st.wrong(c) || ''; };
  [['ls −a', /uzun çizgi/], ['ls - a', /boşluk olmaz/], ['ls a', /Tiresiz/], ['ls --a', /tek tire/], ['ls --help', /starting/], ['man ls', /starting/], ['ls -a /etc', /yol yazma/], ['cd /etc; ls -a', /önce cd/], ['ls .*', /kendin verdin/], ['ls .bashrc', /kendin verdin/],
    ['ls -a | grep bashrc', /bir kısmı/], ['cat .bashrc', /adları/], ['ls --hidden', /--help/], ['ls -h', /nokta ile/], ['ls', /nokta ile/], ['ls-a', /boşluk/]].forEach(([l, r]) => assert.match(w(l), r, l));
  ['ls -A', 'ls --all', 'ls -la ~', 'ls -a -l', 'ls -a | grep bash', 'cd /etc; ls -a ~'].forEach(l => { const s = start(st); assert(st.check(LAB.context(s, s.run(l))), l); });
});
t('uzun seçenek kısaltması', () => { assert.match(sh('ls --al').err, /ambiguous; possibilities: '--all' '--almost-all'/); assert.match(sh('ls --rev').out, /^yedek/); assert.match(sh('ls --yok').err, /unrecognized/); });
t('boyut sıralama ipuçları hataya göre değişir', () => {
  const st = step('hel-size'), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
  [['ls', /ada göre/], ['ls -l', /Boyutları görüyorsun/], ['ls -lh', /yazılışını/], ['ls -lSr', /en büyük sona/], ['ls -s', /Küçük s/], ['ls -lt', /zamana göre/], ['ls -St', /zamana göre/], ['ls -r', /hâlâ ada/], ['ls S', /Tiresiz/], ['ls -l S', /Tiresiz/], ['ls −S', /uzun çizgi/], ['ls - S', /boşluk olmaz/],
    ['ls --sort size', /bitişik/], ['ls --size', /tahmin etme/], ['ls --sort=Size', /tahmin etme/], ['ls -l | sort', /metin olarak/], ['du', /disk/], ['ls -S /etc', /yol yazma/], ['cd /etc; ls -S', /önce cd/], ['ls --help', /"size"/], ['man ls', /size/], ['ls-S', /boşluk/]
  ].forEach(([l, r]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', r, l); });
  ['ls -S', 'ls -lhS ~', 'ls -l --sort=size', 'ls -tS', 'ls -lS | head -2', 'cd /etc; ls -S ~'].forEach(l => assert(st.check(run(l)), l));
  const al = st.alt; ['ls -Sr', 'ls -lS --reverse', 'ls -rS ~'].forEach(l => assert(al.check(run(l)), l));
  [['ls -S', /ters çevir/], ['ls -r', /hâlâ ada/], ['ls --help', /reverse/]].forEach(([l, r]) => { const c = run(l); assert(!al.check(c), l); assert.match(al.wrong(c) || '', r, l); });
});
t('ls --sort ve derste verilen yardım örneği', () => {
  assert.match(sh('ls --sort=Size').err, /invalid argument 'Size' for '--sort'/); assert.match(sh('ls --sort').err, /requires an argument/); assert.match(sh('ls --sort=none').err, /Simülasyon/);
  assert.match(sh('ls -St').out, /^notlar/); assert.match(sh('ls -tS').out, /^yedek/); assert.match(sh('ls --help | grep recursive').out, /^\s+-R, --recursive.*\n$/);
});
t('head, tail ve sort hata mesajları gerçekle aynı', () => {
  [['head yok', "head: cannot open 'yok' for reading: No such file or directory"], ['tail /etc/shadow', "tail: cannot open '/etc/shadow' for reading: Permission denied"], ['head Belgeler', "head: error reading 'Belgeler': Is a directory"], ['sort yok', 'sort: cannot read: yok: No such file or directory'], ['sort Belgeler', 'sort: read failed: Belgeler: Is a directory'], ['wc yok', 'wc: yok: No such file or directory']].forEach(([l, e]) => assert.equal(sh(l).err.trim(), e));
});
t('--help ipuçları hataya göre değişir', () => {
  const st = step('hel-unameh');
  [[st, 'uname'], [st.alt, 'id']].forEach(([q, n]) => {
    [['N -h', /ikinci satır/], ['N -help', /her harf/], ['N help', /iki tire/], ['N -- help', /boşluk olmaz/], ['N –help', /uzun çizgi/], ['N --HELP', /küçük harf/], ['N --yok', /ikinci satır/], ['N--help', /boşluk koy/], ['man N', /kısa yardım/], ['help N', /yerleşik/], ['N', /işini yaptı/], ['curl -h', /başka bir komut/], ['ls --help', /başka bir komut/]].forEach(([l0, r]) => {
      const l = l0.replace('N', n), s = start(q), c = LAB.context(s, s.run(l)); assert(!q.check(c), l); assert.match(q.wrong(c) || '', r, l); });
    const s = start(q); assert(q.check(LAB.context(s, s.run(n + ' --help | head -3'))));
  });
  const s = start(st), c = LAB.context(s, s.run('Uname --help')); assert.match(st.wrong(c), /büyük ve küçük/);
});
t('-h her araçta gerçekteki gibi davranır', () => {
  assert.equal(sh('curl -h').out, sh('curl --help').out); assert.match(sh('hostname -h').out, /^Usage/); assert.match(sh('whoami -h').err, /invalid option -- 'h'/); assert.match(sh('whoami x').err, /extra operand/); assert.equal(sh('whoami').out, 'ogrenci\n');
  assert.match(sh('grep o /etc/hostname /etc/hosts').out, /^\/etc\/host/); assert.doesNotMatch(sh('grep -h o /etc/hostname /etc/hosts').out, /\/etc/);
  assert.match(sh('cd -h').err, /^bash: cd: -h: invalid option/); assert.equal(sh('cd /etc', 'cd -').s.cwd, '/home/ogrenci');
});
t('kök dizin gerçek sistemdeki gibi: bağlantılar, aygıtlar, /proc', () => {
  assert.match(sh('ls -l /').out, /^lrwxrwxrwx 1 root root +7 .* bin -> usr\/bin$/m); assert.match(sh('ls -l /').out, /^dr-xr-xr-x 2 root root +0 .* proc$/m);
  assert.match(sh('ls -l /bin').out, /^lrwxrwxrwx .* \/bin -> usr\/bin\n$/); assert.equal(sh('ls /bin').out, sh('ls /usr/bin').out); assert.equal(sh('ls -l /bin/').out, sh('ls -l /usr/bin').out);
  assert(sh('ls /bin').out.split(/\s+/).includes('bash')); assert(!sh('ls /bin').out.split(/\s+/).includes('cd')); assert.equal(sh('cd /bin', 'pwd').out, '/bin\n');
  sh('ls /bin').out.trim().split(/\s+/).forEach(c => assert.equal(sh('which ' + c).out, `/usr/bin/${c}\n`)); assert.equal(new Shell('depo').run('which docker').out, '/usr/bin/docker\n'); assert.equal(sh('which docker cd').code, 1);
  assert.match(sh('ls -l /dev').out, /^crw-rw-rw- 1 root root 1, 3 .* null$/m); assert.match(sh('ls -l /dev/sda').out, /^brw-rw---- 1 root disk 8, 0 /); assert.match(sh('cat /dev/sda').err, /Permission denied/); assert.equal(sh('cat /dev/null').out, '');
  assert.match(sh('cat /proc/688/status').out, /^Name:\tsshd\n/); assert.equal(sh('cat /proc/688/comm').out, 'sshd\n'); assert.match(sh('ls /etc/nginx').out, /nginx\.conf/); assert.match(new Shell('depo').run('ls /etc/nginx').err, /No such file/);
  assert.equal(new Shell('atolye').complete('ls /bi').line, 'ls /bin/');
});
t('dağıtım bilgisi dosyaları', () => {
  assert.match(sh('ls -l /etc/os-release').out, /^lrwxrwxrwx .* \/etc\/os-release -> \.\.\/usr\/lib\/os-release$/m); assert.equal(sh('cat /etc/os-release').out, sh('cat /usr/lib/os-release').out);
  assert.match(sh('cat /etc/os-release').out, /^VERSION_CODENAME=bookworm$/m); assert.match(new Shell('depo').run('cat /etc/os-release').out, /^ID=ubuntu\nID_LIKE=debian$/m); assert.equal(sh('cat /etc/debian_version').out, '12.5\n');
  assert.match(sh('echo x > /etc/os-release').err, /Permission denied/); assert.match(sh('echo x > /bin').err, /Is a directory/); assert.match(sh('lsb_release -a').err, /burada henüz yok/);
  const st = step('pra-osrelease'), go = l => { const x = start(st); return LAB.context(x, x.run(l)); };
  ['cat /etc/os-release', 'cat /usr/lib/os-release', 'grep PRETTY /etc/os-release', 'cat /etc/issue'].forEach(l => assert(st.check(go(l)), l));
  [['cat os-release', /\/etc ile başlat/], ['cat /etc/debian_version', /yalnızca Debian/], ['uname -r', /kernel/], ['ls /etc/os-release', /cat kullan/]].forEach(([l, re]) => { const c = go(l); assert(!st.check(c), l); assert.match(st.wrong(c), re, l); });
});
t('kurulu shell\'ler tutarlı', () => {
  const at = (m, l) => new Shell(m).run(l);
  assert.match(sh('cat /etc/shells').out, /^# .*\n\/bin\/sh\n[^]*\/usr\/bin\/zsh$/m); assert(!/zsh/.test(at('depo', 'cat /etc/shells').out));
  assert.match(sh('ls -l /bin/sh').out, / \/bin\/sh -> dash$/m); assert.match(sh('bash --version').out, /5\.2\.15/); assert.match(at('depo', 'bash --version').out, /5\.0\.17/);
  ['sh', 'zsh'].forEach(l => assert.match(sh(l).err, /bu makinede kurulu/, l)); assert.match(at('depo', 'zsh').err, /command not found/); assert.match(sh('fish').err, /command not found/);
});
t('prompt: unset, etkileşimsiz shell ve rapor görevi', () => {
  const s = new Shell(); s.run('unset PS1'); assert.equal(s.prompt(), ''); assert.equal(sh("bash -c 'echo [$PS1]'").out, '[]\n'); assert.match(sh('unset 1a').err, /not a valid identifier/); assert.match(sh('script').err, /burada henüz yok/);
  const f = new Shell(); f.run("PS1='\\D{%F}|\\D{%Y-%m-%d}'"); assert.match(f.prompt(), /^(\d{4}-\d\d-\d\d)\|\1$/);
  const st = step('pra-stamp'), go = l => { const x = start(st); return LAB.context(x, x.run(l)); };
  ["PS1='\\D{%Y-%m-%d} \\H\\$ '", "export PS1='\\H \\D{%F}> '"].forEach(l => assert(st.check(go(l)), l));
  [["PS1='\\d \\H '", /yılı yazmaz/], ["PS1='\\D \\H '", /süslü parantezle/], ["PS1='\\D{%d-%m-%Y} \\H '", /istenenden farklı/], ["PS1='\\D{%Y-%m-%d} \\h '", /kısa adı/], ["PS1='\\u '", /tarih ve tam hostname yok/], ['PS1=\\D{%Y-%m-%d}\\H', /tırnak/i], ['date', /bir kez yazar/]].forEach(([l, re]) => { const c = go(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
});
t('Linux\'un Yapısı: hesap listesi görevi', () => {
  const st = step('pra-accounts'), run = (q, l) => { const x = start(q); let c; l.split('; ').forEach(p => { c = LAB.context(x, x.run(p)); }); return c; };
  ['cat /etc/passwd', 'cd /etc; cat passwd', 'head /etc/passwd', 'sudo cat /etc/passwd'].forEach(l => assert(st.check(run(st, l)), l));
  [['cat /etc/shadow', /parola bilgisini/], ['passwd', /parola değiştirir/], ['cat passwd', /\/etc ile başlat/], ['ls /etc', /adını gösterir/], ['cat /etc/hosts', /başka bir dosya/]].forEach(([l, re]) => { const c = run(st, l); assert(!st.check(c), l); assert.match(st.wrong(c), re, l); });
});
t('ls -lh boyutları ve total satırını kısaltır', () => {
  assert.match(sh('ls -l').out, /^total 5140\n/); const o = sh('ls -lh').out; assert.match(o, /^total 5\.1M\n/); assert.match(o, / 5\.0M .*yedek\.tar/); assert.match(o, / 4\.0K .*Belgeler/); assert.match(o, / 600 .*rapor/);
  assert.match(sh('ls -lh /etc').out, /^total 44K\n/); assert.equal(sh('ls -h').out, sh('ls').out);
});
t('apropos ipuçları hataya göre değişir', () => {
  const st = step('hel-apropos'), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
  [['apropos', /yazmadın/], ['man -k', /yazmadın/], ['appropos password', /yazılışı/], ['Apropos password', /küçük harfle/], ['apropos --help', /yardımı/], ['whatis passwd', /adını bildiğin/], ['man password', /adını ister/], ['help password', /help yalnızca/], ['password', /Adını bilmediğin/], ['apropos parola', /İngilizce/], ['apropos şifre', /İngilizce/], ['apropos "change my password"', /Tırnak/], ['apropos -a password banana', /birlikte/], ['apropos pasword', /Yazımı/], ['apropos expiry', /doğrudan/], ['apropos copy', /doğrudan/]
  ].forEach(([l, r]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', r, l); });
  ['apropos password', 'man -k password', 'apropos -a change password', 'apropos -s 1 password', 'apropos password | grep change'].forEach(l => assert(st.check(run(l)), l));
  assert(st.alt.check(run('apropos copy'))); assert.match(st.alt.wrong(run('apropos move')), /fiili dene/);
});
t('apropos ve whatis seçenekleri', () => {
  const n = l => sh(l).out.split('\n').filter(Boolean).map(x => x.split(' - ')[0].trim()).join(', ');
  assert.equal(n('apropos -a change password'), 'chage (1), passwd (1)'); assert.equal(n('apropos -s 5 password'), 'passwd (5), shadow (5)'); assert.equal(n('apropos ^passwd'), 'passwd (1), passwd (5)'); assert.equal(n('apropos -e copy'), 'cp (1)');
  assert.equal(n('apropos process'), 'kill (1), ps (1)'); assert.equal(n('whatis passwd'), 'passwd (1), passwd (5)'); assert.equal(sh('man -f ls').out, sh('whatis ls').out); assert.match(sh('whatis yok').err, /nothing appropriate/); assert.match(sh('apropos -s').err, /requires an argument/); assert.match(sh('apropos -z a').err, /invalid option/);
});
t('man bölümü ipuçları hataya göre değişir', () => {
  const st = step('hel-section');
  [[st, 'passwd'], [st.alt, 'crontab']].forEach(([q, n]) => {
    const run = l => { const s = start(q); return LAB.context(s, s.run(l.replace(/N/g, n))); };
    [['man N(5)', /özel bir işaret/], ['man N 5', /Sıra ters/], ['man 5', /adını yazmadın/], ['man 5N', /boşluk koy/], ['man -5 N', /tiresiz/], ['man 5 /etc/N', /yolunu değil/], ['5 man N', /Önce komut/], ['man N', /komutunun sayfası/], ['man 8 N', /başka bir bölüm/], ['man 1 N', /başka bir bölüm/], ['man 5 shadow', /ad farklı/], ['whatis N', /Bölümleri gördün/], ['apropos N', /Bölümleri gördün/]
    ].forEach(([l, r]) => { const c = run(l); assert(!q.check(c), l); assert.match(q.wrong(c) || '', r, l); });
    ['man 5 N', 'man -s 5 N', 'man -s5 N', 'man N.5', 'man "N(5)"', 'man 5 N | cat'].forEach(l => assert(q.check(run(l)), l));
  });
  const s = start(st), c = LAB.context(s, s.run('cat /etc/passwd')); assert.match(st.wrong(c), /Alanların/);
  assert.match(st.wrong(LAB.context(s, s.run('man 5 Passwd'))), /küçük harfle/);
});
t('man seçenekleri ve bölümleri', () => {
  assert.match(sh('man 5').err, /from section 5\?/); assert.match(sh('man -5 passwd').err, /invalid option -- '5'/); assert.match(sh('man 9 passwd').err, /in section 9/); assert.match(sh('man passwd 5').err, /No manual entry for 5/);
  assert.match(sh('man passwd | cat').out, /^PASSWD\(1\)/); assert.match(sh('man -a passwd | cat').out, /PASSWD\(1\)[\s\S]*PASSWD\(5\)/); assert.match(sh('man 3 printf | cat').out, /formatted output/); assert.match(sh('man man | cat').out, /3 {2}Library calls/);
  assert.match(sh('echo (a)').err, /unexpected token `\('/); assert.equal(sh('echo "(a)"').out, '(a)\n'); assert.equal(sh("echo '(a)' \\(b\\)").out, '(a) (b)\n');
});
t('type yerleşik komutu ayırır, apropos sıkıştırma araçlarını bulur', () => {
  assert.equal(sh('type cd').out, 'cd is a shell builtin\n'); assert.equal(sh('type ls').out, 'ls is /usr/bin/ls\n'); assert.equal(sh('type -a echo').out, 'echo is a shell builtin\necho is /usr/bin/echo\n');
  assert.equal(sh('type -t cd ls').out, 'builtin\nfile\n'); assert.equal(sh('type yok').err, 'bash: type: yok: not found\n'); assert.equal(sh('type yok').code, 1); assert.equal(sh('type tar visudo').out, 'tar is /usr/bin/tar\nvisudo is /usr/sbin/visudo\n');
  const a = sh('apropos compress').out; ['gzip (1)', 'unzip (1)', 'zip (1)'].forEach(x => assert(a.includes(x), x));
  assert.match(sh('grep -i -n started /var/log/syslog').out, /^2:.*Started/); // 10/15 animasyonundaki komut
});
t('Yardım Almak pekiştirme adımları', () => {
  const w = (id, rows) => rows.forEach(([l, r]) => { const st = step(id), s = start(st), c = LAB.context(s, s.run(l)); assert(!st.check(c), l); assert.match(st.wrong(c) || '', r, l); });
  w('pra-grephelp', [['ls --help > grep reverse', /dosyaya yazar/], ['ls --help || grep reverse', /tek çizgi/], ['grep reverse ls --help', /Sıra ters/], ['man ls | grep reverse', /Kılavuzda/], ['help ls', /yerleşik/], ['ls -h | grep reverse', /okunur/], ['sort --help | grep reverse', /başka bir komutun/], ['ls | grep reverse', /dosya adlarında/], ['ls --help grep reverse', /ayrı bir komut olmaz/], ['ls --help', /süz/], ['ls --help | grep', /neyi arayacağını/], ['ls --help | grep "-r"', /kendi seçeneği/], ['ls --help | grep --reverse', /kendi seçeneği/], ['ls --help | grep -c reverse', /kaç satır/], ['ls --help | grep reverse order', /Tek kelime/], ['ls --help | grep Reverse', /küçük harfle/], ['ls --help | grep reverce', /yazımını/], ['ls --help | grep sort', /Fazladan/], ['apropos reverse', /İki adım/]]);
  w('pra-newest', [['ls --help', /Doğru yerdesin/], ['man ls', /Doğru yerdesin/], ['ls -l | sort', /harf sırasına/], ['ls -ltr', /ters çevirdi/], ['ls -lt | head -1', /toplamı/], ['ls -lt /etc', /başka bir dizini/], ['ls --sort=time', /-l ekle/], ['ls lt', /Tire olmadan/], ['ls -l t', /Tire olmadan/], ['ls -l --sort time', /eşittir/], ['ls -l --sort=newest', /geçerli kelimeleri/], ['ls -l --time', /sort by time/], ['ls -lT', /Küçük harflisini/], ['ls -lS', /boyuta göre/], ['ls -l', /zamana göre değil/], ['ls', /iki seçeneğine/]]);
  w('pra-mkdir', [['mkdir', /zaten biliyormuşsun/], ['man mkdir', /adını ister/], ['man -f mkdir', /adını bildiğin/], ['whatis mkdir', /adını bildiğin/], ['apropos folder', /directory/], ['apropos directory', /çoğulu/], ['apropos dizin', /İngilizce/], ['apropos "create directory"', /Tırnak/], ['apropos', /yazmadın/], ['apropos create', /Sonuçlarda/]]);
  [['pra-grephelp', 'ls --help | grep -i Reverse'], ['pra-newest', 'ls -l --sort=time ~'], ['pra-newest', 'ls -lt | head -3'], ['pra-mkdir', 'apropos -a make directories'], ['pra-mkdir', 'apropos "make directories"'], ['pra-mkdir', 'man -k make']].forEach(([id, l]) => assert(passes(id, l), l));
  assert(!passes('hel-apropos', 'man -f passwd'));
});
t('ls, grep ve sort hatada 2 ile çıkar', () => {
  ['ls -y', 'ls yok', 'grep a yok', 'sort yok', 'ls -help'].forEach(l => assert.equal(sh(l).code, 2, l));
  assert.equal(sh('echo a | grep b').code, 1); assert.equal(sh('cat yok').code, 1); assert.match(sh('ls -help').err, /invalid option -- 'e'/); assert.match(sh('grep -r a').err, /Simülasyon/); assert.match(sh('apropos disk').out, /^fdisk \(8\)/);
});
t('who am i yalnızca kendi oturumunu gösterir', () => {
  assert.match(sh('who am i').out, /^ogrenci .*\n$/); assert.equal(sh('who -m').out, sh('who am i').out); assert.equal(sh('who').out.trim().split('\n').length, 2);
  assert.match(sh('who ami').err, /No such file/); assert.match(sh('who a b c').err, /extra operand 'c'/); assert.match(sh('who -x').err, /invalid option/);
});
t('whoami ipuçları hataya göre değişir', () => {
  const st = step('sys-whoami'), run = (q, l) => { const s = start(q); return LAB.context(s, s.run(l)); };
  ['whoami', 'id', 'id -un', 'echo $USER', 'printenv USER', '/usr/bin/whoami'].forEach(l => { assert(st.check(run(st, l)), l); assert(st.alt.check(run(st.alt, l)), l); });
  ['echo ogrenci', 'echo svc-web', 'sudo whoami', 'who', 'who am i', 'id -u', 'whoami --help', 'groups'].forEach(l => { assert(!st.check(run(st, l)), l); assert(!st.alt.check(run(st.alt, l)), l); });
  [['who am i', /bitişik/], ['WhoAmI', /küçük harfle/], ['whoiam', /sırası/], ['sudo whoami', /sudo olmadan/], ['sudo -i', /exit/], ['who', /oturum açmış/], ['man whoami', /seçeneksiz/], ['whoami x', /tek başına/], ['echo ogrenci', /geri verir/], ['id -u', /numarayı/], ['hostname', /makineyi/]].forEach(([l, re]) => assert.match(st.wrong(run(st, l)) || '', re, l));
  assert(!st.wrong(run(st, 'ls')));
});
t('id, groups ve /etc/group birbiriyle uyumlu', () => {
  assert.equal(sh('groups ayse').out, 'ayse : ayse\n'); assert.equal(sh('groups ogrenci').out, 'ogrenci : ogrenci adm sudo yedekleme\n'); assert.equal(sh('groups').out, 'ogrenci adm sudo yedekleme\n'); assert.match(sh('groups yok').err, /no such user/);
  assert.equal(sh('id -a').out, sh('id').out); assert.equal(sh('id ogrenci ayse').out.trim().split('\n').length, 2); const x = sh('id yok ayse'); assert.equal(x.code, 1); assert.match(x.out, /ayse/);
  assert.equal(sh('grep yedekleme /etc/group').out, 'yedekleme:x:1337:ogrenci\n'); assert.match(sh('cat /etc/group').out, /^ogrenci:x:1000:$/m); assert.match(new Shell('depo').run('cat /etc/group').out, /^docker:x:998:svc-web$/m);
});
t('id ipuçları hataya göre değişir', () => {
  const st = step('sys-id'), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
  ['id', 'groups', 'id -Gn', 'id ogrenci', 'cat /etc/group', 'id | grep yedekleme', 'grep yedekleme /etc/group'].forEach(l => assert(st.check(run(l)), l));
  [['whoami', /yalnızca adını/], ['ID', /küçük harfle/], ['sudo id', /sudo olmadan/], ['sudo -i', /exit/], ['id -G', /numaraları/], ['id -u', /tek bilgiye/], ['id ayse', /Başka bir hesabın/], ['groups ayse', /Başka bir hesabın/], ['id -x', /iki harfi/], ['man id', /seçeneksiz/], ['cat /etc/passwd', /ana grubun/], ['group', /identity/], ['sudo -l', /birazdan/]].forEach(([l, re]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
  assert(!st.wrong(run('ls'))); assert(!st.check(run('echo 1337 yedekleme')));
});
t('who seçenekleri ve ipuçları', () => {
  assert.match(sh('who').out, /^ayse     pts\/1        2026-11-03 09:11 \(10\.10\.14\.9\)\nogrenci  pts\/0        2026-11-03 09:12 \(10\.10\.14\.5\)\n$/);
  assert.equal(sh('who -s').out, sh('who').out); assert.match(sh('who -H').out, /^NAME     LINE         TIME             COMMENT\nayse/); assert.equal(sh('who -q').out, 'ayse ogrenci\n# users=2\n'); assert.equal(sh('who -b').out, '         system boot  2026-11-03 09:10\n'); assert.match(sh('who -u').out, /09:11   \. +1290 \(10/);
  const st = step('sys-who'), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
  ['who', 'who -H', 'who -u', 'who | grep ayse', 'sudo who'].forEach(l => assert(st.check(run(l)), l));
  [['who am i', /senin oturumunu/], ['who -m', /senin oturumunu/], ['WHO', /küçük harfle/], ['woh', /yakın/], ['man who', /seçeneksiz/], ['who ayse', /adı almaz/], ['who -x', /Seçenek gerekmez/], ['who -q', /adres yok/], ['whoami', /yalnızca seni/], ['id ayse', /bağlı olduğunu/], ['cat /etc/passwd', /bütün hesapları/], ['ls /home', /bütün hesapları/], ['w', /üç harfi/], ['ps aux', /sonra/]].forEach(([l, re]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
  assert(!st.wrong(run('date')));
});
t('sudo -l seçenekleri ve ipuçları', () => {
  assert.equal(sh('sudo -nl').out, sh('sudo -l').out); assert.equal(sh('sudo -l ls -a').out, '/usr/bin/ls -a\n'); assert.equal(sh('sudo -l yok').code, 1); assert.equal(sh('sudo -l -U ayse').out, 'User ayse is not allowed to run sudo on atolye.\n'); assert.match(sh('sudo -lU yok').err, /unknown user yok/);
  assert.equal(sh('sudo -v').out, ''); assert.equal(sh('sudo -k').code, 0); assert.match(sh('cat /etc/sudoers').err, /Permission denied/); assert.match(sh('sudo cat /etc/sudoers').out, /^%sudo\tALL=\(ALL:ALL\) NOPASSWD: ALL$/m); assert.match(new Shell('depo').run('sudo -l').err, /may not run sudo/);
  const st = step('sys-sudol'), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
  ['sudo -l', 'sudo --list', 'sudo -ll', 'sudo -n -l', 'sudo -l | grep NOPASSWD'].forEach(l => assert(st.check(run(l)), l));
  [['sudo –l', /uzun çizgi/], ['sudo-l', /boşluk koy/], ['SUDO -l', /küçük harfle/], ['sudo - l', /boşluk olmaz/], ['sudo l', /- ile başlar/], ['sudo -L', /küçük l/], ['sudo -1', /küçük l/], ['sudo -list', /iki tire/], ['sudo -l ls', /tek bir komutun/], ['sudo -l -U ayse', /başka bir hesabın/], ['man sudo', /privileges/], ['sudo', /tek başına/], ['id', /kendisine sor/], ['cat /etc/sudoers', /bu dosyada/], ['su -', /geçer/], ['sudo -i', /exit/], ['sudo -x', /list/], ['sudo whoami', /root yetkisiyle/]].forEach(([l, re]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
  assert(!st.wrong(run('date')));
});
t('hostname seçenekleri ve ipuçları', () => {
  ['hostname', 'hostname -s', 'hostname -f', 'hostname --short'].forEach(l => assert.equal(sh(l).out, 'atolye\n', l)); assert.equal(sh('hostname -i').out, '127.0.1.1\n'); assert.match(sh('hostname web02').err, /must be root/);
  const st = step('sys-host'), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
  ['hostname', 'uname -n', 'cat /etc/hostname', 'echo $HOSTNAME', 'hostname; whoami'].forEach(l => assert(st.check(run(l)), l));
  [['Hostname', /küçük harfle/], ['host name', /bitişik/], ['hostnme', /yakın/], ['man hostname', /seçeneksiz/], ['hostname web02', /değiştirmeye/], ['sudo hostname web02', /değiştirmeye/], ['hostname -I', /adresini/], ['whoami', /kullanıcıları/], ['uname', /adı yok/], ['pwd', /dizini/], ['echo atolye', /geri verir/], ['sudo -l', /gerekmez/]].forEach(([l, re]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
  assert(!st.wrong(run('date')));
});
t('uname seçenekleri ve ipuçları', () => {
  assert.equal(sh('uname -a').out, 'Linux atolye 6.1.0-18-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01) x86_64 GNU/Linux\n'); assert.equal(sh('uname -pi').out, 'unknown unknown\n'); assert.equal(sh('uname').out, 'Linux\n'); assert.equal(sh('uname -mr').out, '6.1.0-18-amd64 x86_64\n');
  const st = step('sys-uname'), run = (q, l) => { const s = start(q); return LAB.context(s, s.run(l)); }, alt = { ...st, ...st.alt };
  ['uname -r', 'uname -a', 'uname -sr', 'uname --kernel-release', 'cat /proc/version'].forEach(l => assert(st.check(run(st, l)), l)); ['uname -m', 'uname -a'].forEach(l => assert(alt.check(run(alt, l)), l));
  [['Uname -r', /küçük harfle/], ['uname –r', /uzun çizgi/], ['uname-r', /boşluk koy/], ['uname - r', /boşluk olmaz/], ['uname r', /- ile başlar/], ['unmae -r', /yakın/], ['man uname', /kernel release/], ['uname --help', /kernel release/], ['uname -h', /--help/], ['uname -R', /farklıdır/], ['uname -x', /seçenek yok/], ['uname -v', /release gerekiyor/], ['uname', /kernel'ın adını/], ['uname -m', /başka bir parçası/], ['cat /etc/os-release', /dağıtımın/], ['ls /boot', /kurulu/], ['hostname', /makinenin adı/], ['lscpu', /kurulu değil/], ['echo 6.1.0-18-amd64', /geri verir/]].forEach(([l, re]) => { const c = run(st, l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
  assert.match(alt.wrong(run(alt, 'uname --help')), /machine hardware name/); assert.match(alt.wrong(run(alt, 'uname -r')), /machine hardware name/); assert(!st.wrong(run(st, 'date')));
});
t('pwd davranışı ve ipuçları', () => {
  assert.equal(sh('pwd -P').out, '/home/ogrenci\n'); assert.equal(sh('pwd x').out, '/home/ogrenci\n'); assert.match(sh('pwd -x').err, /pwd: -x: invalid option\npwd: usage: pwd \[-LP\]/); assert.equal(sh('ls /var/www').out, 'html\n');
  const st = step('sys-pwd'), alt = { ...st, ...st.alt }, run = (q, ...l) => { const s = start(q); let r; l.forEach(x => { r = LAB.context(s, s.run(x)); }); return r; };
  assert.equal(start(st).prompt(), '$ '); assert.equal(start(st).user, 'www-data'); assert.equal(start(alt).prompt(), '$ ');
  ['pwd', 'pwd -P', 'echo $PWD', 'whoami; pwd'].forEach(l => assert(st.check(run(st, l)), l)); assert(alt.check(run(alt, 'cd /var/log', 'pwd'))); assert(alt.check(run(alt, 'cd ../../var/log; pwd')));
  [['PWD', /küçük harfle/], ['pdw', /yakın/], ['cwd', /yakın/], ['man pwd', /seçeneksiz/], ['pwd -x', /tek başına/], ['cd', /götürür/], ['cd /var/www/html && pwd', /götürür/], ['ls', /içindekileri/], ['whoami', /ilk adım/], ['hostname', /makineyi/], ['exit', /kapandı/], ['echo /var/www/html', /geri verir/]].forEach(([l, re]) => { const c = run(st, l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
  [['cd /var/log', /doğrula/], ['pwd && cd /var/log', /önce çalıştı/], ['pwd', /Önce/], ['cd var/log', /başına \//], ['cd /var/logs && pwd', /diye bir dizin yok/], ['ls /var/log', /yolunu yazmaz/]].forEach(([l, re]) => { const c = run(alt, l); assert(!alt.check(c), l); assert.match(alt.wrong(c) || '', re, l); });
});
t('ps seçenekleri ve ipuçları', () => {
  assert.equal(sh('ps -aux').out.replace(/-aux/, 'aux'), sh('ps aux').out); assert.match(sh('ps aux').out, /^USER +PID %CPU %MEM TTY +STAT START +TIME COMMAND\n/); assert.match(sh('ps -A').out, /sshd/);
  assert(!/sshd|ayse/.test(sh('ps x').out)); assert.match(sh('ps a').out, /-bash|bash/); assert(!/sshd/.test(sh('ps a').out)); assert.equal(sh('ps').out.split('\n').length, 4); assert.match(sh('ps -ef').out, /www-data +902 +901/);
  const st = step('sys-ps'), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
  ['ps aux', 'ps -aux', 'ps aux | grep nginx', 'ps -ef', 'ps -ef | grep nginx', 'ps aux | grep www-data'].forEach(l => assert(st.check(run(l)), l));
  [['ps', /senin terminalin/], ['ps a', /x harfini/], ['ps x', /a harfini/], ['ps ux', /a harfini/], ['ps ax', /kullanıcısı görünmüyor/], ['ps -e', /kullanıcısı görünmüyor/], ['ps aux | grep Nginx', /küçük harfle ara/], ['ps aux | grep ngnix', /yazımını/], ['ps aux | grep ssh', /kelimeyi değiştir/], ['ps auy', /tanımadı/], ['PS aux', /küçük harfle yaz/], ['psaux', /boşluk koy/], ['sp aux', /yakın/], ['man ps', /birlikte/], ['systemctl status nginx', /henüz/], ['top', /burada yok/], ['ss -tln', /birazdan/], ['grep nginx', /süzecek/]].forEach(([l, re]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
});
t('env, passwd ve lsblk ipuçları', () => {
  const look = (id, isAlt, ok, bad) => {
    const st = step(id), q = isAlt ? { ...st, ...st.alt } : st, run = l => { const s = start(q); return LAB.context(s, s.run(l)); };
    ok.forEach(l => assert(q.check(run(l)), l)); bad.forEach(([l, re]) => { const c = run(l); assert(!q.check(c), l); assert.match(q.wrong(c) || '', re, l); });
  };
  assert.equal(start(step('sys-env')).user, 'www-data');
  look('sys-env', false, ['env', 'printenv', 'printenv DB_PASSWORD', 'export', 'env | grep -i pass'], [['ENV', /küçük harfle/], ['echo DB_PASSWORD', /başına \$/], ["echo '$DB_PASSWORD'", /Tek tırnak/], ['$DB_PASSWORD', /echo koy/], ['evn', /üç harfli/], ['man env', /seçeneksiz/], ['env | grep pass', /büyük harfle/], ['env | grep USER', /tamamına/], ['echo $PATH', /başka bir değer/], ['cat /etc/passwd', /dosyada değil/], ['ps aux', /çalışan programları/], ['echo Kis-2026', /başka bir değer/]]);
  look('sys-env', true, ['env', 'env | grep LANG', 'echo $LANG'], [['echo LANG', /başına \$/], ['env | grep lang', /büyük harfle/]]);
  look('sys-passwd', false, ['grep bash /etc/passwd', 'cat /etc/passwd | grep "/bin/bash"', 'grep -v "false\\|nologin" /etc/passwd'], [['cat /etc/passwd', /Servis hesapları/], ['cat /etc/shadow', /özetlerini/], ['passwd', /parola değiştirir/], ['grep bash /etc/password', /kısa yazılır/], ['grep bash passwd', /Tam yolunu/], ['grep /etc/passwd bash', /ters/], ['cat /etc/shells', /kurulu shell/], ['grep Bash /etc/passwd', /küçük harfle/], ['grep -c bash /etc/passwd', /Sayıyı/], ['grep -v bash /etc/passwd', /-v eşleşenleri/], ['grep root /etc/passwd', /bazı hesaplar/], ['id', /bütün hesaplar/]]);
  look('sys-lsblk', false, ['lsblk'], [['LSBLK', /küçük harfle/], ['ls blk', /bitişik/], ['lsblock', /yakın/], ['man lsblk', /seçeneksiz/], ['df -h', /kurulu değil/], ['sudo fdisk -l', /kurulu değil/], ['lsusb', /Aynı aileden/], ['ls /', /hangi diskte/]]);
});
t('PATH ve root process pekiştirme ipuçları', () => {
  const look = (id, ok, bad) => {
    const st = step(id), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
    ok.forEach(l => assert(st.check(run(l)), l)); bad.forEach(([l, re]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
  };
  look('pra-envpath', ['env | grep PATH', 'echo $PATH', 'printenv PATH', 'export | grep PATH', 'env | grep -i path'], [['env', /diğerleri/], ['env PATH', /komut sayılır/], ['env $PATH', /komut sayılır/], ['printenv $PATH', /\$ koyma/], ['printenv path', /büyük harfle/], ['echo $path', /büyük harfle/], ['env | grep path', /büyük harfle/], ['echo PATH', /başına \$/], ["echo '$PATH'", /Tek tırnak/], ['$PATH', /echo koy/], ['which ls', /tek bir komutun/], ['grep PATH', /liste bekliyor/], ['ENV', /küçük harfle/]]);
  look('pra-rootprocs', ['ps aux | grep root', 'ps -ef | grep root', 'ps aux | grep ^root', 'ps aux | grep -w root', 'ps -u root', 'ps -U root', 'ps -fu root'], [['ps aux', /root olmayan/], ['ps', /servisler yok/], ['ps | grep root', /servisler yok/], ['ps aux | grep ROOT', /küçük harfle/], ['ps aux | grep -v root', /-v eşleşenleri/], ['ps aux grep root', /arasına \|/], ['ps aux > root', /dosyaya/], ['ps aux | grep sshd', /bazı process/], ['ps -e', /kullanıcı sütunu/], ['ps -e | grep root', /hiçbir satır/], ['grep root', /liste bekliyor/], ['PS aux', /küçük harfle/], ['top', /burada yok/], ['sudo ps aux', /root olmayan/]]);
});
t('yeni pekiştirme ipuçları: göreli yol, ilk bakış, diğer kullanıcı', () => {
  const look = (id, ok, bad) => {
    const st = step(id), run = l => { const s = start(st); return LAB.context(s, s.run(l)); };
    ok.forEach(l => assert(st.check(run(l)), l)); bad.forEach(([l, re]) => { const c = run(l); assert(!st.check(c), l); assert.match(st.wrong(c) || '', re, l); });
  };
  look('pra-relup', ['cd ../../log', 'cd ../../log/', 'cd ../../../var/log', 'cd ..; cd ../log'], [['cd /var/log', /göreli yol kullanmadın/], ['cd ../log', /Bir \.\. daha/], ['cd log', /yukarı çık/], ['cd..', /boşluk koy/], ['cd .... ', /Üç ya da dört/], ['cd .. .. log', /boşluk değil/], ['cd ../../../log', /Fazla çıktın/], ['cd ../..', /Şu an \/var /]]);
  look('pra-firstlook', ['uname -nr', 'uname -a', 'uname -rn', 'hostname; uname -r'], [['uname', /çıktıda yok/], ['uname -r', /adı eksik/], ['uname -n', /release eksik/], ['hostname', /release eksik/], ['uname --help', /network node/], ['UNAME -a', /küçük harfle/], ['cat /etc/os-release', /distro/]]);
  look('pra-otheruser', ['grep ayse /etc/passwd', 'cat /etc/passwd | grep ayse', 'who; grep ayse /etc/passwd'], [['who', /Adı buldun/], ['whoami', /yalnızca seni/], ['id ayse', /shell/], ['cat /etc/passwd', /Başka hesaplar/], ['grep bash /etc/passwd', /Başka hesaplar/], ['grep root /etc/passwd', /başka bir hesap/], ['grep ayse', /nerede/], ['grep /etc/passwd ayse', /ters/], ['grep Ayse /etc/passwd', /küçük harfle/], ['grep ayse passwd', /tam yolunu/]]);
});
t('ps -u, grep -w ve env ADI', () => {
  assert(!/bash/.test(sh('ps -u root').out)); assert.match(sh('ps -u root').out, /sshd/); assert.match(sh('ps -u www-data').out, /nginx/); assert.match(sh('ps -fu root').out, /^UID/);
  assert.match(sh('ps -u yok').err, /user name does not exist/); assert.match(sh('ps -aux').out, /www-data/); assert.match(sh('ps -u').out, /USER|PID/);
  assert.equal(sh('echo roots | grep -w root').out, ''); assert.equal(sh('echo a root b | grep -w root').out, 'a root b\n');
  const r = sh('env PATH'); assert.match(r.err, /env: 'PATH': No such file or directory/); assert.equal(r.code, 127);
});
t('man ipuçları hataya göre değişir', () => {
  const st = step('hel-man'), w = (x, l) => { const s = start(x), c = LAB.context(s, s.run(l)); assert(!x.check(c), l); return x.wrong(c) || ''; };
  [['ls --help', /kısa yardım/], ['manls', /boşluk/], ['man', /adını ver/], ['man -ls', /tire/], ['ls man', /Sıra ters/], ['Man ls', /küçük harf/], ['man LS', /küçük harf/], ['men ls', /manual/], ['info ls', /manual/], ['help ls', /kendi komut/], ['man 2 ls', /Rakam/], ['man cat', /ls komutunun/], ['ls', /başına man/]].forEach(([l, r]) => assert.match(w(st, l), r, l));
  assert.match(w({ ...st, ...st.alt }, 'man ls'), /uname komutunun/);
});
t('man ve help gerçeği gibi', () => {
  assert(!sh('man ls | cat').out.includes('OPTIONS\n')); assert(sh('man grep | cat').out.includes('OPTIONS\n')); assert.match(sh('man ip | cat').out, /System Administration/); assert.match(sh('man nano').err, /Simülasyon/);
  assert.match(sh('help cd').out, /Usage: cd/); assert.match(sh('help ls').err, /no help topics match/); assert.match(sh('help').out, /çalışan komutlar/);
});
t('ls bilinen ama eksik seçenek', () => { assert.match(sh('ls -F').err, /Simülasyon/); assert.match(sh('ls -y').err, /invalid option/); assert.equal(sh('echo *').out, 'Belgeler Indirilenler notlar.txt rapor.txt Resimler yedek.tar\n'); });
t('home ve sudo görevlerinde hataya göre ipucu', () => {
  const w = (id, l) => { const st = step(id), s = start(st), c = LAB.context(s, s.run(l)); assert(!st.check(c), l); return st.wrong(c) || ''; };
  [['cd /home', /altında/], ['cd home', /altında/], ['cd ogrenci', /ad yazman/], ['~', /başına cd/], ['cd "~"', /Tırnak/], ['cd ..', /\/var dizinindesin/], ['CD', /küçük harf/], ['pwd', /nerede/]].forEach(([l, r]) => assert.match(w('pra-home', l), r, l));
  [['cat /root/not.txt', /Yetkin/], ['sudo -i', /exit/], ['sudo su', /exit/], ['sudo cd /root', /program değil/], ['cd /root', /girmen gerekmez/], ['sudo /root/not.txt', /cat koy/], ['cat sudo /root/not.txt', /Sıra ters/], ['sudocat /root/not.txt', /boşluk/],
    ['sudo ls /root', /cat/], ['sudo less /root/not.txt', /simülasyonda/], ['sudo cat not.txt', /tam yol/], ['sudo cat ~/not.txt', /senin home/], ['sudo cat /root/Not.txt', /küçük harf/], ['sudo cat /root', /adını ekle/], ['su', /parola/]].forEach(([l, r]) => assert.match(w('pra-sudocat', l), r, l));
});
t('geçmiş ipuçları hataya göre değişir', () => {
  const st = step('pro-history'), w = l => { const s = start(st), c = LAB.context(s, s.run(l)); assert(!st.check(c), l); return st.wrong(c) || ''; };
  [['ls', /gizli/], ['ls -a', /buldun/], ['sudo history', /yerleşik/], ['.bash_history', /komut değil/], ['~/.bash_history', /komut değil/], ['cat bash_history', /nokta ile/], ['histroy', /tam adı/], ['History', /tam adı/], ['history -c', /temizledi/], ['cat ~/.bashrc', /ayar dosyası/], ['less ~/.bash_history', /cat ile oku/], ['grep mysql ~/.bash_history', /tamamına bak/], ['history 1', /tamamına bak/]].forEach(([l, re]) => assert.match(w(l), re, l)); assert(!w('pwd'));
});
t('sudo hatası ve exit gerçeği gibi', () => {
  const r = sh('sudo i'); assert.match(r.err, /^sudo: i: command not found/); assert.equal(r.code, 1);
  [['sudo -i', 'logout\n'], ['sudo su -', 'logout\n'], ['sudo -s', 'exit\n'], ['sudo su', 'exit\n'], ['sudo bash', 'exit\n']].forEach(([l, out]) => { const x = sh(l, 'exit'); assert.equal(x.out, out, l); assert.equal(x.s.user, 'ogrenci', l); });
});
t('logout yalnızca login shell kapatır', () => {
  assert.equal(sh('sudo -i', 'logout').s.user, 'ogrenci'); const x = sh('sudo -s', 'logout'); assert.match(x.err, /not login shell/); assert.equal(x.s.user, 'root');
});
t('exit ipuçları hataya göre değişir', () => {
  const st = step('pro-exit'), run = (...l) => { const s = start(st); let r; l.forEach(x => { r = s.run(x); }); return LAB.context(s, r); }, w = (...l) => st.wrong(run(...l)) || '';
  [[['Exit'], /küçük harfle/], [['quit'], /başka bir kelimeyle/], [['çıkış'], /başka bir kelimeyle/], [['su - ogrenci'], /üstüne/], [['sudo -u ogrenci -i'], /üstüne/], [['cd'], /hâlâ root/], [['sudo -i', 'exit'], /Bir kez daha/]].forEach(([l, re]) => assert.match(w(...l), re, l.join()));
  assert(!st.check(run('su - ogrenci'))); assert(!st.check(run('su ogrenci', 'su ogrenci', 'exit'))); assert(st.check(run('sudo -i', 'exit', 'exit'))); assert(st.check(run('logout'))); assert(!w('ls'));
});
t('sudo -i ipuçları hataya göre değişir', () => {
  const st = step('pro-root'), w = l => { const s = start(st), r = s.run(l); return st.wrong(LAB.context(s, r)) || ''; };
  [['sudo-i', /boşluk/], ['Sudo -i', /küçük harfle/], ['sudo i', /- ile başlar/], ['root', /kullanıcı adı/], ['cd /root', /home dizini/], ['su', /parolasını/], ['sudo -l', /listeler/], ['sudo', /tek başına/], ['sudo whoami', /çalıştı ve bitti/], ['sudo yokboyle', /çalıştıramadı/]].forEach(([l, re]) => assert.match(w(l), re, l)); assert(!w('ls'));
});
t('cd ipuçları hataya göre değişir', () => {
  const w = (id, ...l) => { const st = step(id), s = start(st); let r; l.forEach(x => { r = s.run(x); }); return st.wrong(LAB.context(s, r)); };
  [['cd /ETC', /büyük ve küçük/], ['CD /etc', /küçük harfle cd/], ['cd etc', /ile başlamadığı için \/home\/ogrenci/], ['cd/etc', /boşluk/], ['/etc', /başına cd/], ['cd /yok', /Yazımı/], ['cd /etc/passwd', /dizin değil/], ['cd /root', /yetkin yok/], ['cd ..', /Şu an \/home /]].forEach(([l, re]) => assert.match(w('pro-cd', l) || '', re, l));
  assert(!/başına \//.test(w('pro-cd', 'cd /ETC'))); assert(!w('pro-cd', 'ls /etc'));
  [['cd /var/log', /tam yol/], ['cd /log', /kök dizinde/], ['cd', /cd \/var ile/], ['cd www', /cd \.\. ile/]].forEach(([l, re]) => assert.match(w('pro-relative', l) || '', re, l)); assert(!w('pro-relative', 'cd /var/log', 'cd ..')); assert(!w('pro-relative', 'ls'));
});
t('01 pekiştirmeleri yaygın yanlışları karşılar', () => {
  const run = (id, l) => { const st = step(id), s = start(st), c = LAB.context(s, s.run(l)); return [!!st.check(c), st.wrong && st.wrong(c) || '']; };
  [['pra-ls-root', 'ls /'], ['pra-daemon', 'ps aux'], ['pra-daemon', 'ps -ef | grep cron'], ['pra-osrelease', 'cat /etc/os-release'], ['pra-lts', 'grep PRETTY /etc/os-release'], ['pra-myshell', 'echo $SHELL'], ['pra-shells', 'grep zsh /etc/shells']]
    .forEach(([id, l]) => assert(run(id, l)[0], id + ': ' + l));
  [['pra-ls-root', 'ls', /yalnızca \//], ['pra-ls-root', 'cd /', /ls kullan/], ['pra-daemon', 'ps', /aux ekle/], ['pra-daemon', 'ps aux | grep sshd', /cron yok/], ['pra-osrelease', 'uname -a', /os-release/], ['pra-lts', 'ls /etc/os-release', /cat kullan/], ['pra-myshell', 'echo SHELL', /\$ koymadığın/], ['pra-shells', 'echo $SHELL', /Bütün liste/]]
    .forEach(([id, l, re]) => { const [ok, w] = run(id, l); assert(!ok, id + ' geçmemeli: ' + l); assert.match(w, re, id + ': ' + l); });
});
/* Ağ komutları gerçek çıktıya uyar */
t('ip adresleri: inet6, -4, -br ve bilinmeyen seçenek', () => {
  const a = sh('ip a').out; assert(/inet6 ::1\/128/.test(a) && /inet6 fe80::/.test(a) && /scope global dynamic eth0/.test(a));
  assert(!/inet6|link\/ether/.test(sh('ip -4 a').out)); assert.equal(sh('ip -br a').out.trim().split('\n').length, 2); assert.equal(sh('ip -z a').code, 255);
});
t('iki makinenin MAC adresi ayrıdır', () => { const mac = m => new LabShell.Shell(m).run('ip link').out.match(/ether (\S+)/)[1]; assert.notEqual(mac('atolye'), mac('depo')); });
t('ss tek protokolde Netid yazmaz, ikisinde yazar', () => {
  assert(/^State\s+Recv-Q/.test(sh('ss -tln').out)); assert(/^State/.test(sh('ss -uln').out)); assert(/^Netid/.test(sh('ss -tuln').out)); assert(/^Netid/.test(sh('ss').out));
});
t('ss -p nginx\'in iki process\'ini de gösterir', () => assert(/:80 .*\("nginx",pid=902,fd=6\),\("nginx",pid=901,fd=6\)/.test(sh('sudo ss -tlnp').out)));
t('lsof -i adres süzer', () => {
  const o = sh('sudo lsof -i :80').out; assert(/nginx/.test(o) && !/sshd|dhclient/.test(o)); assert(/UDP \*:68/.test(sh('sudo lsof -nP -iUDP').out)); assert.equal(sh('lsof -i').code, 1);
});
t('dinleyen her soketin process\'i ps listesinde var', () => Object.values(LabShell.MACHINES).forEach(m => m.socks.forEach(x => assert(m.procs.some(p => p.pid === x[4]), x[3]))));
t('ssh parmak izini yalnızca ilk bağlantıda sorar', () => {
  const s = new LabShell.Shell(); assert(/authenticity of host/.test(s.run('ssh svc-web@10.10.20.7').out)); s.run('exit'); assert(!/authenticity/.test(s.run('ssh svc-web@10.10.20.7').out));
});
const says = (id, line, re, alt) => t(id + (alt ? ' (tekrar)' : '') + ' "' + line + '" ipucu', () => { const st = alt ? { ...step(id), ...step(id).alt } : step(id), s = start(st), c = LAB.context(s, s.run(line)); assert(!st.check(c), 'geçti'); assert(re.test(st.wrong(c) || ''), String(st.wrong(c))); });
[['sys-ip', 'ipconfig', /Windows/], ['sys-ip', 'ip link', /MAC/], ['sys-ip', 'ip a show lo', /lo makinenin/], ['sys-ip', 'ip -6 a', /IPv6/], ['sys-ip', 'ipa', /boşluk/],
  ['sys-ss', 'ss tln', /tire/], ['sys-ss', 'ss -uln', /UDP soketleri/], ['sys-ss', 'ss -tl', /Numara/], ['sys-ss', 'ss -tn', /kurulmuş/],
  ['sys-ssp', 'ss -tlnp', /root yetkisi/], ['sys-ssp', 'sudo ss -tln', /-p/], ['sys-ssp', 'ps aux', /hangi portu/], ['sys-ssp', 'sudo ss -tlp', /Numara/],
  ['sys-ssh', 'ssh 10.10.20.7', /kendi adını/], ['sys-ssh', 'ssh svc-web 10.10.20.7', /@ koy/], ['sys-ssh', 'ssh 10.10.20.7@svc-web', /Sıra ters/], ['sys-ssh', 'ssh svc-web@10.10.20.7:22', /-p ile/], ['sys-ssh', 'ssh -p 2222 svc-web@10.10.20.7', /dinleyen/], ['sys-ssh', 'ssh svc-web@10.10.20.7 id', /tek komut/], ['sys-ssh', 'svc-web@10.10.20.7', /programın adı/],
  ['sce-who', 'whoami', /Gruplar/], ['sce-who', 'id -u', /seçeneksiz/], ['sce-kernel', 'cat /etc/os-release', /dağıtımın/], ['sce-kernel', 'uname', /release|Release/], ['sce-ports', 'ss -tn', /kurulmuş/]].forEach(x => says(...x));
says('sys-ss', 'ss -tln', /UDP'ninkini/, true); says('sce-ports', 'ss -tln', /-p/, true); says('sce-ports', 'sudo ss -tlnp', /sudo yetkisi yok/, true);
[['sys-ip', 'ip -br a'], ['sys-ip', 'ip -4 addr'], ['sys-ssp', 'sudo lsof -i :80'], ['sys-ssp', 'sudo ss -tulpn | grep :80']].forEach(([id, l]) => t(id + ' "' + l + '" geçer', () => assert(passes(id, l))));

/* Doğru şık uzunluğundan tahmin edilememeli: rastgele oran üçte birdir */
t('şık dengesi', () => {
  const qs = lessons.flatMap(l => l.steps).flatMap(s => [s, s.alt]).filter(q => q && q.options);
  const long = qs.filter(q => { const ok = q.options.find(o => o.ok); return q.options.every(o => o === ok || o.t.length < ok.t.length); });
  assert(long.length / qs.length <= 0.4, `${long.length}/${qs.length} soruda doğru şık en uzun: ${long.map(q => q.id || q.question).join(' | ')}`);
});

/* Tekrar planı */
const R = LAB.review, empty = () => ({ done: {}, review: {}, plan: {} });
t('tekrar aralıkları 1, 3, 7, 21 gün', () => {
  const s = empty(); let day = 100; const gaps = [];
  R.pass(s, 'a', day, false);
  while (s.plan.a[1] !== null) { gaps.push(s.plan.a[1] - day); assert(!R.due(s, 'a', s.plan.a[1] - 1)); day = s.plan.a[1]; assert(R.due(s, 'a', day)); R.pass(s, 'a', day, true); }
  assert.deepEqual(gaps, R.GAPS); assert(!R.due(s, 'a', day + 1000));
});
t('zorlanılan adım hemen gelir ve baştan başlar', () => {
  const s = empty(); s.plan.a = [3, 200]; R.slip(s, 'a', false); assert(R.due(s, 'a', 100)); assert(R.useAlt(s, 'a'));
  R.slip(s, 'a', true); assert(!R.useAlt(s, 'a')); R.pass(s, 'a', 100, true); assert(!s.review.a); assert.deepEqual(s.plan.a, [0, 101]);
});
t('ders içinde çözmek planı değiştirmez', () => { const s = empty(); s.plan.a = [1, 90]; R.pass(s, 'a', 100, false); assert.deepEqual(s.plan.a, [1, 90]); });
t('erken tekrar aralığı uzatmaz', () => { const s = empty(); s.plan.a = [1, 110]; R.pass(s, 'a', 100, true); assert.deepEqual(s.plan.a, [1, 110]); });
t('liste sırası', () => { const s = empty(); s.plan = { a: [0, 99], b: [0, 90], c: [0, 101] }; s.review.d = 1; assert.deepEqual(R.list(s, ['a', 'b', 'c', 'd'], 100), ['d', 'b', 'a']); });
t('eski ilerleme günlere dağıtılır', () => { const s = empty(), ids2 = [...Array(25).keys()].map(i => 's' + i); ids2.forEach(i => { s.done[i] = true; }); s.review.s0 = 1; R.adopt(s, ids2, 100); assert(!s.plan.s0); assert.equal(R.list(s, ids2, 101).length, 11); assert.deepEqual(R.next(s, ids2, 100), { days: 1, count: 10 }); });
t('gün yerel saatle değişir', () => { const d = new Date(2026, 11, 25, 23, 59), e = new Date(2026, 11, 26, 0, 1); assert.equal(R.today(e) - R.today(d), 1); });

console.log(`${n - bad}/${n} test geçti, ${ids.size} adım`);
process.exit(bad ? 1 : 0);
