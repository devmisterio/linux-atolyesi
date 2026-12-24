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

t('banner dosyaları var', () => LAB.chapters.flatMap(c => [c, ...c.lessons.flatMap(l => l.steps)]).forEach(c => c.banner && assert(fs.existsSync(path.join(dir, c.banner)), c.banner)));
t('anlatım görselleri var', () => LAB.chapters.flatMap(c => c.lessons.flatMap(l => l.steps)).forEach(s => [...(s.teach || '').matchAll(/src="([^"]+)"/g)].forEach(m => assert(fs.existsSync(path.join(dir, m[1])), m[1]))));

/* İçerik */
const ids = new Set(), start = st => { const s = new Shell(st.machine); (st.setup || []).forEach(l => s.run(l)); return s; };
const lessons = LAB.chapters.flatMap(c => c.lessons);
for (const l of lessons) {
  let seq = null;
  for (const st of l.steps) {
    t(st.id + ' benzersiz', () => { assert(!ids.has(st.id)); ids.add(st.id); });
    t(st.id + ' anlatım veya pekiştirme', () => assert(st.teach || st.practice));
    if (st.question) {
      const quiz = q => { assert(q.question); assert.equal(q.options.filter(o => o.ok).length, 1); assert(q.options.every(o => o.t && o.why)); assert.equal(new Set(q.options.map(o => o.t)).size, q.options.length); };
      t(st.id + ' soru', () => {
        if (st.pairs) { assert(st.pairs.length > 2 && st.why); [0, 1].forEach(k => assert.equal(new Set(st.pairs.map(p => p[k])).size, st.pairs.length)); }
        else if (st.order) assert(st.order.length > 2 && new Set(st.order).size === st.order.length && st.why && st.orderHint);
        else quiz(st);
      });
      if (l.kind === 'theory' && !st.practice) t(st.id + ' alternatif', () => { quiz(st.alt); assert.notEqual(st.alt.question, st.question); });
      continue;
    }
    const tryIt = (s, line) => !!st.check(LAB.context(s, s.run(line)));
    t(st.id + ' alanlar', () => ['task', 'hint', 'solution', 'why'].forEach(k => assert(st[k], k)));
    t(st.id + ' çözüm tek başına geçer', () => assert(tryIt(start(st), st.solution)));
    t(st.id + ' çözüm sırayla geçer', () => { if (!seq || seq.machineId !== (st.machine || 'atolye')) seq = new Shell(st.machine); assert(tryIt(seq, st.solution)); });
    for (const w of ['help', 'yokboyle', 'echo merhaba', 'echo ' + st.solution.replace(/[&|;$]/g, '')])
      t(st.id + ' "' + w + '" geçmez', () => assert(!tryIt(start(st), w)));
    if (st.wrong) t(st.id + ' wrong çökmez', () => ['ls', 'who', 'ps', 'ss', 'uname', 'cd /', 'man id', 'PS1=x'].forEach(w => { const s = start(st); st.wrong(LAB.context(s, s.run(w))); }));
  }
}
/* Farklı doğru çözümler ve sık hatalar */
const step = id => lessons.flatMap(l => l.steps).find(s => s.id === id);
const passes = (id, line) => { const s = start(step(id)); return !!step(id).check(LAB.context(s, s.run(line))); };
[['pro-cd', 'cd ../../etc'], ['pro-root', 'sudo su'], ['pro-ps1', 'echo "$PS1"'], ['pro-custom', "export PS1='\\t \\$ '"], ['hel-hidden', 'ls -lA'], ['hel-hidden', 'ls --all ~'], ['hel-size', 'ls --sort=size'], ['hel-size', 'ls -lhS'], ['hel-apropos', 'man -k password'], ['hel-section', 'man 5 passwd | cat'], ['sys-whoami', 'id -un'], ['sys-whoami', 'echo $USER'], ['sys-id', 'groups'], ['sys-host', 'uname -n'], ['sys-host', 'cat /etc/hostname'], ['sys-uname', 'uname -a'], ['sys-uname', 'cat /proc/version'], ['sys-ps', 'ps -ef'], ['sys-ps', 'ps -e'], ['sys-ps', 'ps aux | grep sshd'], ['sys-ip', 'ip addr show eth0'], ['sys-ip', 'ifconfig'], ['sys-ip', 'hostname -I'], ['sys-ss', 'netstat -tln'], ['sys-ss', 'sudo ss -tlnp'], ['sys-env', 'echo $SHELL'], ['sys-env', 'env | grep SHELL'], ['sce-who', 'groups'], ['pra-ls-root', 'cd / && ls -l'], ['pra-daemon', 'ps -ef'], ['pra-myshell', 'env'], ['pra-osrelease', 'grep PRETTY /etc/os-release']]
  .forEach(([id, l]) => t(`${id} "${l}" geçer`, () => assert(passes(id, l))));
[['hel-size', 'ls -l'], ['hel-size', 'ls -lSr'], ['hel-section', 'man passwd'], ['sys-ps', 'ps'], ['sys-ss', 'ss -t'], ['sys-ss', 'ss -tl'], ['sys-uname', 'uname'], ['pro-custom', 'PS1=\\t'], ['sys-uname', 'echo 6.1.0-18-amd64'], ['pro-ps1', 'echo PS1'], ['pra-ls-root', 'ls'], ['pra-ls-root', 'ls /etc'], ['pra-daemon', 'ps'], ['pra-myshell', 'cat /etc/shells'], ['pra-osrelease', 'uname -a'], ['pra-lts', 'uname -a']]
  .forEach(([id, l]) => t(`${id} "${l}" geçmez`, () => assert(!passes(id, l))));
console.log(`${n - bad}/${n} test geçti, ${ids.size} adım`);
process.exit(bad ? 1 : 0);
