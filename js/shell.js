// Simüle Linux: makineler, dosya sistemi, bash benzeri ayrıştırıcı ve komutlar.
(function (root) {
  const { MAN, EXTRA, page, help, apropos, sections } = root.LabMan;
  const T = s => new Date(s).getTime();
  const D0 = T('2026-11-03T09:12:00');

  /* ---------- Makineler ---------- */
  const proc = (user, pid, tty, cmd, cpu = '0.0', mem = '0.1') => ({ user, pid, tty, cmd, cpu, mem });
  const MACHINES = {
    atolye: {
      host: 'atolye', ip: '10.10.14.23', ip6: 'fe80::250:56ff:feb9:1c7e', mac: '00:50:56:b9:1c:7e', dhcp: true, key: 'q3Vd8sYb1mKx0RzT7uPnE5hLw2CfJ9aGtN4iOoXvBk6', os: 'Debian GNU/Linux 12 (bookworm)', osId: 'debian', kernel: '6.1.0-18-amd64',
      version: '#1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)', disk: '40G',
      others: [{ name: 'ayse', uid: 1001, tty: 'pts/1', at: '09:11', from: '10.10.14.9' }],
      past: ['ls', 'cd /var/log', 'uname -a', 'ssh svc-web@10.10.20.7'],
      user: { name: 'ogrenci', uid: 1000, sudo: true, groups: [[1000, 'ogrenci'], [4, 'adm'], [27, 'sudo'], [1337, 'yedekleme']] },
      procs: [proc('root', 1, '?', '/sbin/init', '0.0', '0.6'), proc('root', 412, '?', '/lib/systemd/systemd-journald', '0.0', '0.8'), proc('root', 540, '?', 'dhclient eth0'), proc('root', 688, '?', 'sshd: /usr/sbin/sshd -D'), proc('root', 731, '?', '/usr/sbin/cron -f'), proc('root', 901, '?', 'nginx: master process', '0.0', '0.1'), proc('www-data', 902, '?', 'nginx: worker process', '0.1', '0.4'), proc('ayse', 1288, 'pts/1', '-bash', '0.0', '0.5')],
      socks: [['tcp', '0.0.0.0', 22, 'sshd', 688], ['tcp', '0.0.0.0', 80, 'nginx', 902, 6, [[901, 6]]], ['udp', '0.0.0.0', 68, 'dhclient', 540, 7]]
    },
    depo: {
      host: 'depo-02', ip: '10.10.20.7', ip6: 'fe80::250:56ff:feb9:4f21', mac: '00:50:56:b9:4f:21', key: 'hW6Tz0pLr9cQy3NfUe2BvXk8mJd5GaS1iOoRt7KqYb4', os: 'Ubuntu 20.04.6 LTS', osId: 'ubuntu', kernel: '5.4.0-42-generic',
      version: '#46-Ubuntu SMP Fri Jul 10 00:24:02 UTC 2020', disk: '80G',
      others: [], services: [['mysql', 113, '/nonexistent', '/bin/false']],
      past: ['ls /srv/app', 'mysql -u app -pYaz2024 depo', 'docker ps'],
      user: { name: 'svc-web', uid: 1001, sudo: false, groups: [[1001, 'svc-web'], [998, 'docker']] },
      procs: [proc('root', 1, '?', '/sbin/init', '0.0', '0.5'), proc('root', 655, '?', 'sshd: /usr/sbin/sshd -D'), proc('root', 803, '?', '/usr/bin/dockerd', '0.3', '3.9'), proc('mysql', 911, '?', '/usr/sbin/mysqld', '0.7', '9.2'), proc('svc-web', 1204, '?', 'node /srv/app/server.js', '0.4', '4.1')],
      socks: [['tcp', '0.0.0.0', 22, 'sshd', 655], ['tcp', '0.0.0.0', 8080, 'node', 1204, 18], ['tcp', '127.0.0.1', 3306, 'mysqld', 911, 22]]
    }
  };
  const SERVICE = { 22: 'ssh', 80: 'http', 68: 'bootpc', 3306: 'mysql', 8080: 'http-alt', 51544: '51544' };
  const PEER = '10.10.14.5';

  // Yalnızca bash'in içinde bulunan komutlar: /usr/bin altında dosyaları yoktur
  const NOT_FILE = ['cd', 'exit', 'export', 'help', 'history', 'logout', 'source', 'type', 'unset'];

  // Kılavuzu 8. bölümde olan araçların çoğu (ip, ss, sudo) yine de /usr/bin altındadır
  const home = c => `/usr/${c === 'ifconfig' ? 's' : ''}bin/${c}`;

  /* ---------- Dosya sistemi ---------- */
  function buildFs(m) {
    const top = { dir: true, kids: {}, owner: 'root', group: 'root', mode: 0o755, mtime: D0 };
    const u = m.user.name;
    const add = (path, content, o = {}) => {
      const parts = path.split('/').filter(Boolean); let n = top;
      parts.forEach((p, i) => {
        if (!n.kids[p]) {
          const last = i === parts.length - 1, dir = !last || content === null;
          n.kids[p] = { dir, owner: n.owner, group: n.group, mode: dir ? 0o755 : 0o644, mtime: D0 };
          if (dir) n.kids[p].kids = {}; else n.kids[p].text = content;
          if (last) Object.assign(n.kids[p], o);
        }
        n = n.kids[p];
      });
    };
    ['boot', 'dev/pts', 'etc', 'home', 'media', 'mnt', 'opt', 'run', 'srv', 'usr/bin', 'usr/lib/systemd', 'usr/local/bin', 'usr/sbin', 'usr/share/man', 'boot/grub', 'var/cache', 'var/lib', 'var/log', 'var/mail', 'var/spool/cron', 'var/www'].forEach(d => add('/' + d, null));
    // Yeni sistemlerde /bin, /sbin ve /lib, /usr altındaki eşine bağlantıdır
    ['bin', 'lib', 'sbin'].forEach(d => add('/' + d, '', { link: 'usr/' + d, mode: 0o777, size: 4 + d.length }));
    const exe = { mode: 0o755, size: 68496 };
    ['bash', 'dash', 'man', ...Object.keys(commands).filter(c => MAN[c] && !NOT_FILE.includes(c)), ...(m.osId === 'debian' ? ['zsh'] : ['docker', 'node'])].forEach(c => add(home(c), '', exe));
    add('/usr/bin/sh', '', { link: 'dash', mode: 0o777, size: 4 }); add('/usr/bin/rbash', '', { link: 'bash', mode: 0o777, size: 4 });
    ['cron', 'sshd', ...(m.socks.some(x => x[3] === 'nginx') ? ['nginx'] : []), ...(m.services ? ['mysqld'] : [])].forEach(c => add('/usr/sbin/' + c, '', exe));
    // Aygıtlar: ls -l boyut yerine sürücü numaralarını gösterir
    [['null', 'c', 1, 3], ['zero', 'c', 1, 5], ['random', 'c', 1, 8], ['urandom', 'c', 1, 9], ['tty', 'c', 5, 0, 'tty'], ['sda', 'b', 8, 0, 'disk'], ['sda1', 'b', 8, 1, 'disk']].forEach(([n, dev, a, b, group = 'root']) => add('/dev/' + n, '', { dev, nums: `${a}, ${b}`, size: 0, group, mode: dev === 'b' ? 0o660 : 0o666 }));
    // /proc ve /sys diskte yer kaplamaz, kernel anında üretir
    ['proc', 'sys'].forEach(d => add('/' + d, null, { mode: 0o555, size: 0 }));
    m.procs.forEach(p => { const own = { owner: p.user, group: p.user, size: 0 }, name = p.cmd.split(/[ :]/)[0].split('/').pop(); add('/proc/' + p.pid, null, { ...own, mode: 0o555 }); add(`/proc/${p.pid}/comm`, name + '\n', own); add(`/proc/${p.pid}/status`, `Name:\t${name}\nState:\tS (sleeping)\nPid:\t${p.pid}\n`, { ...own, mode: 0o444 }); });
    add('/etc/ssh/sshd_config', 'Include /etc/ssh/sshd_config.d/*.conf\nUsePAM yes\nX11Forwarding yes\nSubsystem sftp /usr/lib/openssh/sftp-server\n');
    if (m.socks.some(x => x[3] === 'nginx')) add('/etc/nginx/nginx.conf', 'user www-data;\nworker_processes 1;\npid /run/nginx.pid;\n');
    ['initrd.img', 'System.map', 'config'].forEach((x, i) => add(`/boot/${x}-${m.kernel}`, '', { size: [39845888, 4702208, 259072][i] }));
    add('/tmp', null, { mode: 0o1777 });
    add('/root', null, { mode: 0o700 });
    add('/root/not.txt', 'root kullanıcısının home dizini /home altında değil, /root dizinindedir.\n');
    add('/etc/hostname', m.host + '\n');
    add('/boot/vmlinuz-' + m.kernel, '', { size: 8192000 });
    add('/etc/hosts', `127.0.0.1\tlocalhost\n127.0.1.1\t${m.host}\n` + Object.values(MACHINES).filter(x => x !== m).map(x => `${x.ip}\t${x.host}\n`).join(''));
    // Gerçekte olduğu gibi asıl dosya /usr/lib altındadır, /etc'deki ona bağlantıdır
    add('/usr/lib/os-release', m.osId === 'debian'
      ? 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nNAME="Debian GNU/Linux"\nVERSION_ID="12"\nVERSION="12 (bookworm)"\nVERSION_CODENAME=bookworm\nID=debian\nHOME_URL="https://www.debian.org/"\nSUPPORT_URL="https://www.debian.org/support"\nBUG_REPORT_URL="https://bugs.debian.org/"\n'
      : 'NAME="Ubuntu"\nVERSION="20.04.6 LTS (Focal Fossa)"\nID=ubuntu\nID_LIKE=debian\nPRETTY_NAME="Ubuntu 20.04.6 LTS"\nVERSION_ID="20.04"\nHOME_URL="https://www.ubuntu.com/"\nSUPPORT_URL="https://help.ubuntu.com/"\nBUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"\nPRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"\nVERSION_CODENAME=focal\nUBUNTU_CODENAME=focal\n');
    add('/etc/os-release', '', { link: '../usr/lib/os-release', mode: 0o777, size: 21 });
    add('/etc/debian_version', m.osId === 'debian' ? '12.5\n' : 'bullseye/sid\n');
    add('/etc/issue', (m.osId === 'debian' ? 'Debian GNU/Linux 12' : m.os) + ' \\n \\l\n\n');
    add('/etc/shells', '# /etc/shells: valid login shells\n' + ['sh', 'bash', 'rbash', 'dash', ...(m.osId === 'debian' ? ['zsh'] : [])].map(x => `/bin/${x}\n/usr/bin/${x}\n`).join(''));
    const passwd = `root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nsshd:x:105:65534::/run/sshd:/usr/sbin/nologin\n` + (m.services || []).map(([n, id, home, sh]) => `${n}:x:${id}:${id}::${home}:${sh}\n`).join('') + [m.user, ...m.others].map(x => `${x.name}:x:${x.uid}:${x.uid}::/home/${x.name}:/bin/bash\n`).join('');
    m.accounts = new Map(passwd.trim().split('\n').map(l => l.split(':')).map(([name, , uid, gid, , home, shell]) => [name, { uid: +uid, gid: +gid, home, shell }]));
    add('/etc/passwd', passwd);
    add('/etc/sudoers', 'root\tALL=(ALL:ALL) ALL\n%sudo\tALL=(ALL:ALL) NOPASSWD: ALL\n', { mode: 0o440 });
    // Üyelik satır sonunda yazar; kendi ana grubunda kullanıcı ayrıca yazılmaz
    const groups = new Map([[0, 'root'], [1, 'daemon'], [4, 'adm'], [27, 'sudo'], [33, 'www-data'], [65534, 'nogroup'], ...(m.services || []).map(([n, id]) => [id, n]), ...m.user.groups, ...m.others.map(x => [x.uid, x.name])]);
    add('/etc/group', [...groups].sort((a, b) => a[0] - b[0]).map(([id, n]) => `${n}:x:${id}:${n !== u && m.user.groups.some(g => g[0] === id) ? u : ''}\n`).join(''));
    m.others.forEach(x => add('/home/' + x.name, null, { owner: x.name, group: x.name, mode: 0o700 }));
    add('/etc/shadow', 'root:*:20000:0:99999:7:::\n', { mode: 0o640, group: 'shadow' });
    if (m.socks.some(x => x[3] === 'nginx')) add('/var/www/html/index.nginx-debian.html', '<!DOCTYPE html>\n<title>Welcome to nginx!</title>\n<h1>Welcome to nginx!</h1>\n');
    add('/proc/version', `Linux version ${m.kernel} ${m.version}\n`, { mode: 0o444, size: 0 });
    add('/var/log/auth.log', `Nov  3 09:12:01 ${m.host} sshd[1311]: Accepted publickey for ${u} from ${PEER} port 51544 ssh2\n`, { mode: 0o640, group: 'adm' });
    add('/var/log/syslog', `Nov  3 09:10:22 ${m.host} kernel: Linux version ${m.kernel}\nNov  3 09:10:31 ${m.host} systemd[1]: Started OpenBSD Secure Shell server.\n`, { mode: 0o640, group: 'adm' });
    const H = '/home/' + u, own = { owner: u, group: u };
    add(H, null, own);
    add(H + '/.bashrc', "# Etkileşimli bash oturumlarında okunur.\nHISTSIZE=1000\nPS1='\\u@\\h:\\w\\$ '\n", own);
    add(H + '/.profile', '# Login shell tarafından okunur.\n', own);
    add(H + '/.bash_history', m.past.join('\n') + '\n', { ...own, mode: 0o600 });
    if (u === 'ogrenci') {
      ['Belgeler', 'Indirilenler', 'Resimler'].forEach((d, i) => add(`${H}/${d}`, null, { ...own, mtime: T(`2026-10-1${i}T14:20:00`) }));
      add(H + '/Belgeler/komutlar.txt', 'man     -> ayrintili kilavuz\n--help  -> kisa yardim\napropos -> aciklamalarda arama\n', own);
      add(H + '/notlar.txt', 'Linux Fundamentals calisma notlari\n', { ...own, mtime: T('2026-11-02T18:40:00') });
      add(H + '/rapor.txt', 'Haftalik rapor\n'.repeat(40), { ...own, mtime: T('2026-10-21T11:05:00') });
      add(H + '/yedek.tar', '', { ...own, size: 5242880, mtime: T('2026-09-30T23:00:00') });
    } else {
      add('/srv/app', null, own);
      add('/srv/app/server.js', "require('http').createServer().listen(8080);\n", own);
    }
    return top;
  }

  /* ---------- Ayrıştırma ---------- */
  class ShellError extends Error {}
  function lex(line) {
    const toks = []; let i = 0;
    while (i < line.length) {
      const ch = line[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '#') break;
      const op = ['2>&1', '2>>', '2>', '&&', '||', '>>', '|', ';', '>', '<', '&'].find(o => line.startsWith(o, i));
      if (op) { toks.push({ op }); i += op.length; continue; }
      let raw = '', q = null;
      while (i < line.length) {
        const c = line[i];
        if (q) {
          if (c === '\\' && q === '"' && i + 1 < line.length) { raw += c + line[i + 1]; i += 2; continue; }
          if (c === q) q = null;
          raw += c; i++; continue;
        }
        if (/[\s|;&<>]/.test(c)) break;
        if (c === '\\' && i + 1 < line.length) { raw += c + line[i + 1]; i += 2; continue; }
        if (c === '"' || c === "'") q = c;
        raw += c; i++;
      }
      if (q) throw new ShellError(`bash: unexpected EOF while looking for matching \`${q}'`);
      toks.push({ raw });
    }
    return toks;
  }

  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hms = d => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const DEFAULT_PS1 = '\\u@\\h:\\w\\$ ';

  // "-la --all x" -> { f:Set, rest:[] }; bilinmeyen seçenekte gerçek hata metni
  function opts(name, args, short, long = {}) {
    const f = new Set(), rest = []; let end = false;
    for (const a of args) {
      if (end || a === '-' || a[0] !== '-') rest.push(a);
      else if (a === '--') end = true;
      else if (a.startsWith('--')) {
        // GNU araçları uzun seçeneğin tek anlama gelen kısaltmasını kabul eder
        const w = a.slice(2), near = w && !Object.hasOwn(long, w) ? Object.keys(long).filter(x => x.startsWith(w)) : [];
        if (new Set(near.map(x => long[x])).size > 1) throw new ShellError(`${name}: option '${a}' is ambiguous; possibilities: ${near.map(x => `'--${x}'`).join(' ')}\nTry '${name} --help' for more information.`);
        const k = Object.hasOwn(long, w) ? long[w] : long[near[0]];
        if (!k) throw new ShellError(`${name}: unrecognized option '${a}'\nTry '${name} --help' for more information.`);
        f.add(k);
      } else for (const c of a.slice(1)) {
        if (!short.includes(c)) throw new ShellError(`${name}: invalid option -- '${c}'\nTry '${name} --help' for more information.`);
        f.add(c);
      }
    }
    return { f, rest };
  }

  // grep desenini JavaScript'e çevirir. -E yoksa + ? | ( ) { } düz karakterdir, önüne \ gelince özel olur.
  const CLASSES = { alpha: 'a-zA-Z', digit: '0-9', alnum: 'a-zA-Z0-9', upper: 'A-Z', lower: 'a-z', space: '\\s', blank: ' \\t', punct: '!-\\/:-@\\[-`{-~', xdigit: '0-9A-Fa-f' };
  function grepPattern(src, ext) {
    const plain = c => c.replace(/[.*+?^${}()|[\]\\\/]/, '\\$&');
    let out = '', start = true;
    for (let i = 0; i < src.length; i++) {
      let c = src[i], op = ext;
      if (c === '[') {
        let j = i + 1; if (src[j] === '^') j++; if (src[j] === ']') j++;
        while (j < src.length && src[j] !== ']') { const k = src.startsWith('[:', j) ? src.indexOf(':]', j) : -1; j = k < 0 ? j + 1 : k + 2; }
        if (j >= src.length) throw new ShellError('grep: Unmatched [, [^, [:, [., or [=');
        const not = src[i + 1] === '^', body = src.slice(i + (not ? 2 : 1), j);
        out += (not ? '[^' : '[') + body.replace(/\[:(\w+):\]|[\\[\]^]/g, (x, k) => (k ? CLASSES[k] || '' : '\\' + x)) + ']';
        i = j; start = false; continue;
      }
      if (c === '\\') {
        c = src[++i];
        if (c === undefined) throw new ShellError('grep: Trailing backslash');
        if (ext || !'+?|(){}'.includes(c)) { out += '<>'.includes(c) ? '\\b' : /[wWsSbB1-9]/.test(c) ? '\\' + c : plain(c); start = false; continue; }
        op = true;
      }
      if ('*+?'.includes(c) && start) { out += ext ? '' : plain(c); start = false; continue; }
      if ('+?|(){}'.includes(c)) { out += op ? c : plain(c); start = op && '|('.includes(c); continue; }
      if (c === '^' && !ext && !start) { out += '\\^'; continue; }
      if (c === '$' && !ext && i < src.length - 1 && !/^\\[|)]/.test(src.slice(i + 1))) { out += '\\$'; start = false; continue; }
      out += '.*^$'.includes(c) ? c : plain(c); start = c === '^';
    }
    return out;
  }

  // Tırnaksız * ve ? genişletme bitene kadar bu işaretlerle taşınır, böylece tırnak içindekilerle karışmaz
  const STAR = '\uE000', ANY = '\uE001';
  const GAP = '\uE002';

  class Shell {
    constructor(machine = 'atolye') {
      this.machineId = machine; this.m = MACHINES[machine]; this.fs = buildFs(this.m);
      this.history = []; this.sessions = []; this.code = 0; this.outer = null; this.peer = PEER;
      this.login(this.m.user.name);
    }
    get s() { return this.sessions[this.sessions.length - 1]; }
    get user() { return this.s.user; }
    get cwd() { return this.s.cwd; }
    get vars() { return this.s.vars; }
    login(user, cwd) {
      const { home, shell } = this.account(user);
      this.sessions.push({ user, login: !cwd, home, cwd: cwd || home, prev: null, exported: new Set(['SHELL', 'PWD', 'LOGNAME', 'HOME', 'LANG', 'TERM', 'USER', 'PATH']),
        vars: { SHELL: shell, PWD: cwd || home, LOGNAME: user, HOME: home, LANG: 'en_US.UTF-8', TERM: 'xterm-256color', USER: user, PATH: '/usr/local/bin:/usr/bin:/bin' + (user === 'root' ? ':/usr/sbin:/sbin' : ''), PS1: DEFAULT_PS1, HISTSIZE: '1000', HISTFILE: home + '/.bash_history', HOSTNAME: this.m.host } });
    }
    // ssh: uzak makinenin durumu öne geçer, disconnect ile önceki makineye dönülür
    connect(id) {
      const { machineId, m, fs, history, sessions, outer, peer } = this;
      this.outer = { machineId, m, fs, history, sessions, outer, peer };
      this.machineId = id; this.m = MACHINES[id]; this.fs = buildFs(this.m); this.history = []; this.sessions = []; this.peer = m.ip;
      this.login(this.m.user.name);
    }
    // history, ↑ ve Ctrl+R aynı listeyi kullanır
    past() {
      let old = []; if (!this.s.cleared) try { old = lines(this.node(this.s.home + '/.bash_history').text); } catch (e) { /* dosya yoksa yalnızca bu oturum */ }
      return old.concat(this.history);
    }
    // Dosyadaki satırları bu shell'de çalıştırır: bash açılışı ve source kullanır
    source(path, text) {
      if ((this.nested = (this.nested || 0) + 1) > 20) { this.nested = 0; throw new ShellError('Simülasyon: dosya kendini yeniden çağırıyor, okuma durduruldu.'); }
      const history = this.history, r = { out: '', err: '', code: 0 };
      try {
        lines(text).forEach((l, i) => {
          this.history = []; const x = this.run(l);
          r.out += x.out; r.err += x.err.replace(/^bash: /, `${path}: line ${i + 1}: `); if (l.trim() && l.trim()[0] !== '#') r.code = x.code;
        });
      } finally { this.history = history; this.nested = Math.max(0, this.nested - 1); }
      return r;
    }
    // bash -c ve su -c: komutu ayrı bir shell'de çalıştırır, oturum açık kalmaz
    sub(user, cwd, line) {
      const history = this.history, depth = this.sessions.length; this.history = []; this.login(user, cwd); delete this.vars.PS1;
      try { const { out, err, code, ran } = this.run(line); return { out, err, code, ran }; } finally { this.sessions.length = depth; this.history = history; }
    }
    // !! son komutun yerine geçer; tek tırnak içinde ve \ ile kaçırılınca olduğu gibi kalır
    bang(line) {
      let q = false, out = '';
      for (let i = 0; i < line.length; i++) {
        if (line[i] === "'") q = !q;
        if (!q && line[i] === '\\') { out += line[i] + (line[++i] || ''); continue; }
        if (q || !line.startsWith('!!', i)) { out += line[i]; continue; }
        const last = this.past().pop(); if (!last) throw new ShellError('bash: !!: event not found');
        out += last; i++;
      }
      return out;
    }
    disconnect() { Object.assign(this, this.outer); }
    account(name) { return this.m.accounts.get(name); }
    groups(user = this.user) { const a = this.account(user); return user === this.m.user.name ? this.m.user.groups : [[a.gid, a.gid === 65534 ? 'nogroup' : user]]; }
    uid(user = this.user) { return this.account(user).uid; }
    tilde(p) { const h = this.s.home; return p === h ? '~' : p.startsWith(h + '/') ? '~' + p.slice(h.length) : p; }

    prompt() {
      const d = new Date(), h12 = pad(d.getHours() % 12 || 12);
      const map = { u: this.user, h: this.m.host.split('.')[0], H: this.m.host, w: this.tilde(this.cwd), W: this.cwd === this.s.home ? '~' : this.cwd.split('/').pop() || '/', $: this.user === 'root' ? '#' : '$', d: `${DAY[d.getDay()]} ${MON[d.getMonth()]} ${pad(d.getDate())}`, t: hms(d), T: h12 + hms(d).slice(2), '@': `${h12}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`, A: hms(d).slice(0, 5), n: '\n', r: '', s: 'bash', j: '0', '\\': '\\', '[': '', ']': '', e: '' };
      return (this.vars.PS1 || '')
        .replace(/\\D\{([^}]*)\}/g, (_, f) => (f || '%H:%M:%S').replace(/%F/g, '%Y-%m-%d').replace(/%T/g, '%H:%M:%S').replace(/%([YmdHMS])/g, (x, c) => ({ Y: d.getFullYear(), m: pad(d.getMonth() + 1), d: pad(d.getDate()), H: pad(d.getHours()), M: pad(d.getMinutes()), S: pad(d.getSeconds()) })[c]))
        .replace(/\\(.)/g, (x, c) => (c in map ? map[c] : x));
    }

    /* yol ve izin */
    abs(p) {
      const out = [];
      ((p[0] === '/' ? '' : this.cwd) + '/' + p).split('/').forEach(x => { if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); });
      return '/' + out.join('/');
    }
    can(n, bit) {
      if (this.user === 'root') return true;
      const sh = n.owner === this.user ? 6 : this.groups().some(g => g[1] === n.group) ? 3 : 0;
      return !!((n.mode >> sh) & bit);
    }
    // keep: son parça bağlantıysa hedefine gitmez, bağlantının kendisini verir (ls -l /bin)
    node(p, keep) {
      let n = this.fs; const path = this.abs(p).split('/').filter(Boolean);
      for (const [i, x] of path.entries()) {
        if (!n.dir) throw new ShellError('Not a directory');
        if (!this.can(n, 1)) throw new ShellError('Permission denied');
        n = Object.hasOwn(n.kids, x) ? n.kids[x] : null;
        if (!n) throw new ShellError('No such file or directory');
        if (n.link && !(keep && i === path.length - 1)) n = this.node('/' + n.link);
      }
      return n;
    }
    read(name, p) {
      let n; try { n = this.node(p); } catch (e) { throw new ShellError(`${name}: ${p}: ${e.message}`); }
      if (n.dir) throw new ShellError(`${name}: ${p}: Is a directory`);
      if (!this.can(n, 4)) throw new ShellError(`${name}: ${p}: Permission denied`);
      return n.text;
    }
    write(p, text, append) {
      if (p === '/dev/null') return;
      const full = this.abs(p), cut = full.lastIndexOf('/'), base = full.slice(cut + 1);
      let parent, cur;
      try { parent = this.node(full.slice(0, cut) || '/'); } catch (e) { throw new ShellError(`bash: ${p}: ${e.message}`); }
      if (!parent.dir) throw new ShellError(`bash: ${p}: Not a directory`);
      cur = base && Object.hasOwn(parent.kids, base) ? parent.kids[base] : null;
      if (cur && cur.link) cur = this.node(full);
      if (!base || (cur && cur.dir)) throw new ShellError(`bash: ${p}: Is a directory`);
      if (!this.can(cur || parent, 2)) throw new ShellError(`bash: ${p}: Permission denied`);
      if (cur) { cur.text = append ? cur.text + text : text; delete cur.size; cur.mtime = Date.now(); }
      else parent.kids[base] = { dir: false, text, owner: this.user, group: this.groups()[0][1], mode: 0o644, mtime: Date.now() };
    }

    /* kelime genişletme. split: tırnaksız değişkenin değeri boşluklardan ayrı kelimelere bölünür */
    expand(raw, split) {
      let out = '', q = null, quoted = false, glob = false;
      if (raw === '~' || raw.startsWith('~/')) { out = this.s.home; raw = raw.slice(1); }
      const who = /^~([a-z_][\w-]*)(?=\/|$)/.exec(raw), acc = who && this.account(who[1]);
      if (acc) { out = acc.home; raw = raw.slice(who[0].length); }
      for (let i = 0; i < raw.length; i++) {
        const c = raw[i];
        if (q === "'") { if (c === "'") q = null; else out += c; continue; }
        if (c === '\\') {
          const n = raw[++i];
          if (n === undefined) out += '\\';
          else out += q === '"' && !'$"\\`'.includes(n) ? '\\' + n : n;
          continue;
        }
        if (c === '"') { q = q ? null : '"'; quoted = true; continue; }
        if (c === "'" && !q) { q = "'"; quoted = true; continue; }
        if (c === '`' || (c === '$' && raw[i + 1] === '(')) throw new ShellError('Simülasyon: komut yerine koyma ($(...) ve `...`) henüz desteklenmiyor.');
        if (c === '$') {
          const m = /^\$(?:\{(\w+)\}|(\w+)|(\?))/.exec(raw.slice(i));
          if (m) { const k = m[1] || m[2]; const v = m[3] ? String(this.code) : Object.hasOwn(this.vars, k) ? this.vars[k] : ''; out += split && !q ? v.replace(/[ \t\n]+/g, GAP) : v; i += m[0].length - 1; continue; }
        }
        if (!q && (c === '*' || c === '?')) { glob = true; out += c === '*' ? STAR : ANY; continue; }
        out += c;
      }
      if (!out && !quoted) return [];
      if (out.includes(GAP)) return out.replaceAll(STAR, '*').replaceAll(ANY, '?').split(GAP).filter(Boolean);
      if (glob) {
        const cut = out.lastIndexOf('/') + 1, dir = out.slice(0, cut), pat = out.slice(cut);
        const re = new RegExp('^' + pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll(STAR, '.*').replaceAll(ANY, '.') + '$', 'u');
        try {
          const hit = Object.keys(this.node(dir || '.').kids || {}).filter(k => re.test(k) && (pat[0] === '.' || k[0] !== '.')).sort((a, b) => a.localeCompare(b));
          if (hit.length) return hit.map(k => dir + k);
        } catch (e) { /* eşleşme yoksa bash deseni olduğu gibi bırakır */ }
        out = out.replaceAll(STAR, '*').replaceAll(ANY, '?');
      }
      return [out];
    }

    /* çalıştırma */
    run(line) {
      const res = { line, out: '', err: '', chunks: [], code: 0, ran: [], clear: false, pager: null };
      const emit = (kind, t) => { if (t) { res[kind] += t; res.chunks.push([kind, t]); } };
      if (!line.trim()) return res;
      try { const full = this.bang(line); if (full !== line) { res.line = line = full; res.chunks.push(['out', full + '\n']); } }
      catch (e) { if (!(e instanceof ShellError)) throw e; emit('err', e.message + '\n'); res.code = this.code = 1; return res; }
      this.history.push(line);
      try {
        const toks = lex(line); let i = 0, skip = false;
        while (i < toks.length) {
          const pipe = [{ words: [], redir: [] }]; let sep = null;
          for (; i < toks.length; i++) {
            const t = toks[i], cur = pipe[pipe.length - 1];
            if (t.raw !== undefined) {
              // Tırnaksız parantez bash'in kendi söz dizimidir
              const bare = t.raw.replace(/'[^']*'|"(?:\\.|[^"\\])*"|\\./g, '').match(/[()]/);
              if (bare && !/\$\(|=\(/.test(t.raw)) throw new ShellError(`bash: syntax error near unexpected token \`${bare[0]}'`);
              cur.words.push(t.raw); continue;
            }
            if (t.op === '|') { pipe.push({ words: [], redir: [] }); continue; }
            if (t.op === '2>&1') { cur.redir.push([t.op]); continue; }
            if (['>', '>>', '2>', '2>>', '<'].includes(t.op)) {
              if (!toks[i + 1] || toks[i + 1].raw === undefined) throw new ShellError("bash: syntax error near unexpected token `newline'");
              cur.redir.push([t.op, toks[++i].raw]); continue;
            }
            if (t.op === '&') throw new ShellError('Simülasyon: arka planda çalıştırma (&) henüz desteklenmiyor.');
            sep = t.op; i++; break;
          }
          if (pipe.some(c => !c.words.length && !c.redir.length)) throw new ShellError(`bash: syntax error near unexpected token \`${sep || '|'}'`);
          if (!skip) this.pipeline(pipe, res, emit);
          skip = (sep === '&&' && this.code !== 0) || (sep === '||' && this.code === 0);
        }
      } catch (e) {
        if (!(e instanceof ShellError)) throw e;
        emit('err', e.message + '\n'); this.code = 2;
      }
      res.code = this.code;
      return res;
    }
    pipeline(pipe, res, emit) {
      let stdin = null;
      pipe.forEach((c, idx) => {
        const last = idx === pipe.length - 1; let r;
        try {
          const redir = c.redir.map(([op, w]) => [op, w && this.expand(w)[0]]);
          const outTo = redir.filter(x => x[0][0] === '>').pop(), errTo = redir.filter(x => x[0] === '2>' || x[0] === '2>>').pop(), inFrom = redir.filter(x => x[0] === '<').pop();
          if (outTo) this.write(outTo[1], '', outTo[0] === '>>');
          if (inFrom) stdin = this.read('bash', inFrom[1]);
          r = this.simple(c.words, stdin, last && !outTo, res);
          if (redir.some(x => x[0] === '2>&1')) { r.out += r.err; r.err = ''; }
          if (errTo) { this.write(errTo[1], r.err, errTo[0] === '2>>'); r.err = ''; }
          if (outTo) { this.write(outTo[1], r.out, true); r.out = ''; }
        } catch (e) {
          if (!(e instanceof ShellError)) throw e;
          r = { out: '', err: e.message + '\n', code: 1 };
        }
        emit('err', r.err);
        if (last) { emit('out', r.out); this.code = r.code; }
        stdin = r.out;
      });
    }
    simple(raws, stdin, tty, res) {
      const words = []; let assign = [], i = 0;
      while (i < raws.length && /^[A-Za-z_]\w*=/.test(raws[i])) {
        const eq = raws[i].indexOf('=');
        assign.push([raws[i].slice(0, eq), this.expand(raws[i].slice(eq + 1)).join(' ')]); i++;
      }
      for (; i < raws.length; i++) {
        const isExport = words[0] === 'export' && /^\w+=/.test(raws[i]), eq = raws[i].indexOf('=');
        if (isExport) words.push(raws[i].slice(0, eq + 1) + this.expand(raws[i].slice(eq + 1)).join(' '));
        else words.push(...this.expand(raws[i], true));
      }
      if (!words.length) { assign.forEach(([k, v]) => { this.vars[k] = v; }); return { out: '', err: '', code: 0 }; }
      return this.exec(words, stdin, tty, res);
    }
    exec([name, ...args], stdin, tty, res) {
      let r = { out: '', err: '', code: 0 };
      try {
        const bin = /^(?:\/usr)?\/s?bin\/([^/]+)$/.exec(name);
        if (bin && Object.hasOwn(commands, bin[1]) && !MAN[bin[1]].builtin) name = bin[1];
        const fn = Object.hasOwn(commands, name) ? commands[name] : null;
        if (!fn && name.includes('/')) {
          const fail = (t, code) => { throw Object.assign(new ShellError(`bash: ${name}: ${t}`), { code }); };
          let n; try { n = this.node(name); } catch (e) { fail(e.message, e.message.startsWith('No such') ? 127 : 126); }
          fail(n.dir ? 'Is a directory' : n.mode & 0o111 ? 'Simülasyon: dosya çalıştırma henüz desteklenmiyor.' : 'Permission denied', 126);
        }
        if (!fn && ['sh', 'dash', 'zsh'].includes(name) && this.sub(this.user, '/', 'which ' + name).out) throw new ShellError(`Simülasyon: ${name} bu makinede kurulu, ama burada yalnızca Bash çalışır.`);
        if (!fn && /^!./.test(name)) throw new ShellError('Simülasyon: ! ile geçmişten komut çağırma henüz yok. ↑ veya Ctrl+R kullan.');
        if (!fn) {
          const known = EXTRA.some(e => e[0] === name && e[1] !== 5) || REAL.includes(name);
          throw Object.assign(new ShellError(`bash: ${name}: command not found` + (known ? '\n(Simülasyon: bu komut gerçek Linux\'ta var, burada henüz yok.)' : '')), { code: 127 });
        }
        let v;
        if (name !== 'echo' && name !== 'sudo' && (args[0] === '--help' || (args.includes('--help') && !args.includes('--')) || (MAN[name].shortHelp && args[0] === '-h'))) v = help(name);
        else v = fn(this, args, { stdin, tty, res });
        if (typeof v === 'string') r.out = v; else if (v) r = { ...r, ...v };
      } catch (e) {
        if (!(e instanceof ShellError)) throw e;
        // ls, grep ve sort hatada 2 ile çıkar; grep'te 1 "eşleşme yok" demektir
        r = { out: '', err: e.message + '\n', code: e.code || (['ls', 'grep', 'sort'].includes(name) ? 2 : 1) };
      }
      if (r.ran) { res.ran.push(...r.ran); delete r.ran; }
      res.ran.push({ name, args, ...r });
      return r;
    }

    complete(line) {
      const m = /(^|.*[\s|;&])([^\s|;&]*)$/.exec(line), head = m[1], word = m[2];
      let list;
      if (/^\s*$|[|;&]\s*$/.test(head) && !word.includes('/')) list = Object.keys(commands).filter(c => c.startsWith(word)).map(c => c + ' ');
      else {
        const cut = word.lastIndexOf('/') + 1, dir = word.slice(0, cut), base = word.slice(cut);
        try {
          const n = this.node(dir.replace(/^~(?=\/)/, this.s.home) || '.');
          if (!this.can(n, 4)) return { line, list: [] };
          list = Object.keys(n.kids || {}).filter(k => k.startsWith(base) && (base[0] === '.' || k[0] !== '.')).sort().map(k => dir + k + (n.kids[k].dir || n.kids[k].link ? '/' : ' '));
        } catch (e) { list = []; }
      }
      if (!list.length) return { line, list: [] };
      if (list.length === 1) return { line: head + list[0], list: [] };
      let p = list[0]; for (const x of list) while (!x.startsWith(p)) p = p.slice(0, -1);
      return { line: head + p, list: p.length > word.length ? [] : list.map(x => x.trim()) };
    }
  }

  /* ---------- Komutlar ---------- */
  const REAL = ['info', 'dir', 'script', 'touch', 'nano', 'vim', 'vi', 'less', 'more', 'awk', 'sed', 'tar', 'top', 'htop', 'pgrep', 'set', 'free', 'uptime', 'apt', 'dpkg', 'lsb_release', 'hostnamectl', 'wget', 'ping', 'tree', 'locate', 'tmux', 'alias', 'script', 'docker', 'file', 'stat', 'less', 'cut', 'uniq', 'tr', 'w', 'last'];
  const size = n => n.size ?? (n.dir ? 4096 : new TextEncoder().encode(n.text).length);
  // GNU ls gibi hep yukarı yuvarlar: 5140K -> 5.1M
  const human = b => { let u = 0; while (b >= 1024 && u < 4) { b /= 1024; u++; } return !u ? String(b) : (b <= 9.9 ? (Math.ceil(b * 10) / 10).toFixed(1) : Math.ceil(b)) + ' KMGT'[u]; };
  const perms = n => (n.dir ? 'd' : n.link ? 'l' : n.dev || '-') + [6, 3, 0].map(s => 'rwx'.split('').map((c, i) => (n.mode >> s) & (4 >> i) ? c : '-').join('')).join('').replace(/.$/, c => n.mode & 0o1000 ? 't' : c);
  const when = t => { const d = new Date(t); return `${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const lines = t => { const a = t.split('\n'); if (a[a.length - 1] === '') a.pop(); return a; };
  // head, tail ve sort dosyayı açamayınca ne yapmaya çalıştıklarını da yazar
  const readAs = (sh, name, p) => {
    try { return sh.read(name, p); } catch (e) {
      const msg = e instanceof ShellError && e.message.startsWith(`${name}: ${p}: `) ? e.message.slice(name.length + p.length + 4) : null, dir = msg === 'Is a directory';
      if (!msg || !['head', 'tail', 'sort'].includes(name)) throw e;
      throw new ShellError(name === 'sort' ? `sort: ${dir ? 'read failed' : 'cannot read'}: ${p}: ${msg}` : `${name}: ${dir ? `error reading '${p}'` : `cannot open '${p}' for reading`}: ${msg}`);
    }
  };
  const inputs = (sh, name, files, stdin) => files.length ? files.map(f => f === '-' ? stdin || '' : readAs(sh, name, f)) : stdin !== null ? [stdin] : (() => { throw new ShellError(`${name}: bir dosya adı ver veya pipe (|) ile girdi gönder. (Simülasyon klavyeden girdi beklemez.)`); })();
  const procs = sh => {
    const l = [...sh.m.procs, proc(sh.m.user.name, 1311, 'pts/0', '-bash', '0.0', '0.5')];
    sh.sessions.slice(1).forEach((s, i) => l.push(proc(s.user, 1402 + i, 'pts/0', s.login ? '-bash' : 'bash', '0.0', '0.5')));
    return l;
  };
  const socketRows = (sh, f) => {
    // held: soketi açık tutan process'ler ([pid, fd]). nginx'te worker, soketi master'dan devralır.
    const rows = sh.m.socks.map(([p, a, port, name, pid, fd = 3, more = []]) => ({ p, state: p === 'udp' ? 'UNCONN' : 'LISTEN', a, port, pa: '0.0.0.0', pp: '*', name, pid, held: [[pid, fd], ...more], queue: p === 'udp' ? 0 : { sshd: 128, mysqld: 151 }[name] || 511 }));
    rows.push({ p: 'tcp', state: 'ESTAB', a: sh.m.ip, port: 22, pa: sh.peer, pp: 51544, name: 'sshd', pid: 1309, held: [[1309, 4]], queue: 0 });
    rows.sort((a, b) => (b.p === 'udp') - (a.p === 'udp'));
    const both = !f.has('t') && !f.has('u');
    return rows.filter(r => (both || f.has(r.p[0])) && (f.has('a') || (f.has('l') ? r.state !== 'ESTAB' : r.state === 'ESTAB')))
      .map(r => { const o = sh.m.procs.find(x => x.pid === r.pid); return { ...r, see: sh.user === 'root' || (o && o.user === sh.user) }; });
  };
  const port = (f, p) => f.has('n') ? p : SERVICE[p] || p;
  const SOCK_LONG = { listening: 'l', all: 'a', tcp: 't', udp: 'u', numeric: 'n', processes: 'p', program: 'p' };
  const headTail = (name, pick) => (sh, args, { stdin }) => {
    let n = 10; const files = [];
    for (let i = 0; i < args.length; i++) {
      const m = /^-(?:n)?(\d+)$/.exec(args[i]);
      if (m) n = +m[1];
      else if (args[i] === '-n') { n = Number(args[++i]); if (!Number.isInteger(n) || n < 0) throw new ShellError(`${name}: invalid number of lines: '${args[i] ?? ''}'`); }
      else if (args[i][0] === '-' && args[i] !== '-') throw new ShellError(`${name}: invalid option -- '${args[i].slice(1)}'\nTry '${name} --help' for more information.`);
      else files.push(args[i]);
    }
    return inputs(sh, name, files, stdin).map(t => pick(lines(t), n).map(l => l + '\n').join('')).join('');
  };

  const commands = {
    ls(sh, args, { tty }) {
      // Gerçek ls'te olan ama burada bulunmayan seçenek "invalid option" sayılmaz
      const odd = args.filter(a => /^-\w+$/.test(a)).join('').match(/[^-aAdhlrRSt1]/);
      if (odd && /[bBcCDfFgGHiIkLmnNopqQsTuUvwxXZ]/.test(odd[0])) throw new ShellError(`Simülasyon: ls -${odd[0]} gerçek Linux'ta var, burada henüz yok.`);
      // --sort=KELİME: size ve time çalışır, diğer geçerli kelimeler yalnızca gerçek sistemde
      for (const a of args) {
        if (a === '--sort') throw new ShellError("ls: option '--sort' requires an argument\nTry 'ls --help' for more information.");
        const w = (a.match(/^--sort=(.*)/) || [])[1];
        if (['none', 'version', 'extension', 'width', 'name'].includes(w)) throw new ShellError(`Simülasyon: ls --sort=${w} gerçek Linux'ta var, burada henüz yok.`);
        if (w !== undefined && w !== 'size' && w !== 'time') throw new ShellError(`ls: invalid argument '${w}' for '--sort'\nValid arguments are:\n${['none', 'time', 'size', 'extension', 'version', 'width'].map(x => `  - '${x}'\n`).join('')}Try 'ls --help' for more information.`);
      }
      const { f, rest } = opts('ls', args.map(a => a === '--sort=size' ? '-S' : a === '--sort=time' ? '-t' : a), 'aAdhlrRSt1', { all: 'a', 'almost-all': 'A', directory: 'd', 'human-readable': 'h', reverse: 'r', recursive: 'R' });
      // -S ve -t birlikte verilirse sonuncusu geçerlidir
      const by = (args.map(a => a === '--sort=size' ? '-S' : a === '--sort=time' ? '-t' : a).filter(a => /^-\w/.test(a)).join('').match(/[St]/g) || []).pop();
      let out = '', err = '';
      const order = es => { es.sort((a, b) => by === 'S' ? size(b[1]) - size(a[1]) || a[0].localeCompare(b[0]) : by === 't' ? b[1].mtime - a[1].mtime || a[0].localeCompare(b[0]) : a[0].replace(/^\.+/, '').localeCompare(b[0].replace(/^\.+/, ''))); if (f.has('r')) es.reverse(); return es; };
      const show = es => {
        if (f.has('l')) {
          const rows = es.map(([k, n]) => [perms(n), n.dir ? '2' : '1', n.owner, n.group, n.nums || (f.has('h') ? human(size(n)) : String(size(n))), when(n.mtime), n.link ? `${k} -> ${n.link}` : k]);
          const w = i => Math.max(0, ...rows.map(r => r[i].length));
          return rows.map(r => `${r[0]} ${r[1]} ${r[2].padEnd(w(2))} ${r[3].padEnd(w(3))} ${r[4].padStart(w(4))} ${r[5]} ${r[6]}\n`).join('');
        }
        const ns = es.map(e => e[0]);
        return !ns.length ? '' : tty && !f.has('1') ? ns.join('  ') + '\n' : ns.join('\n') + '\n';
      };
      const dir = (label, n, title) => {
        if (!sh.can(n, 4)) { err += `ls: cannot open directory '${label}': Permission denied\n`; return; }
        let es = Object.entries(n.kids).filter(([k]) => f.has('a') || f.has('A') || k[0] !== '.');
        const kids = order(es.slice());
        if (f.has('a')) es = [['.', n], ['..', sh.fs], ...es];
        out += (title ? `${out ? '\n' : ''}${label}:\n` : '') + (f.has('l') ? `total ${(n => f.has('h') ? human(n * 1024) : n)(es.reduce((t, e) => t + (e[1].link ? 0 : Math.ceil(size(e[1]) / 4096) * 4), 0))}\n` : '') + show(order(es));
        if (f.has('R')) kids.filter(e => e[1].dir).forEach(([k, c]) => dir(label.replace(/\/$/, '') + '/' + k, c, true));
      };
      const files = [], dirs = [];
      (rest.length ? rest : ['.']).forEach(p => {
        try { const n = sh.node(p, (f.has('l') || f.has('d')) && !p.endsWith('/')); (n.dir && !f.has('d') ? dirs : files).push([p, n]); } catch (e) { if (!(e instanceof ShellError)) throw e; err += `ls: cannot access '${p}': ${e.message}\n`; }
      });
      out += show(order(files));
      dirs.forEach(([p, n]) => dir(p, n, rest.length > 1 || f.has('R')));
      return { out, err, code: err ? 2 : 0 };
    },
    cd(sh, args) {
      if (/^-[^-LPe@]/.test(args[0] || '')) throw new ShellError(`bash: cd: ${args[0].slice(0, 2)}: invalid option\ncd: usage: cd [-L|[-P [-e]] [-@]] [dir]`);
      if (args.length > 1) throw new ShellError('bash: cd: too many arguments');
      let p = args[0] ?? sh.s.home, out = '';
      if (p === '-') { if (!sh.s.prev) throw new ShellError('bash: cd: OLDPWD not set'); p = sh.s.prev; out = p + '\n'; }
      let n; try { n = sh.node(p); } catch (e) { throw new ShellError(`bash: cd: ${p}: ${e.message}`); }
      if (!n.dir) throw new ShellError(`bash: cd: ${p}: Not a directory`);
      if (!sh.can(n, 1)) throw new ShellError(`bash: cd: ${p}: Permission denied`);
      sh.s.prev = sh.cwd; sh.s.cwd = sh.abs(p); sh.vars.OLDPWD = sh.s.prev; sh.vars.PWD = sh.cwd;
      return out;
    },
    // bash yerleşiği: fazladan kelimeyi yok sayar, yalnızca -L ve -P tanır
    pwd(sh, args) {
      const bad = args.find(a => /^-./.test(a) && a !== '--' && a !== '--help' && !/^-[LP]+$/.test(a));
      if (bad) throw new ShellError(`bash: pwd: ${bad.startsWith('--') ? '--' : '-' + bad.replace(/^-[LP]*/, '')[0]}: invalid option\npwd: usage: pwd [-LP]`);
      return sh.cwd + '\n';
    },
    cat(sh, args, { stdin }) {
      const { f, rest } = opts('cat', args, 'n', { number: 'n' });
      let out = '', err = '';
      if (!rest.length) out = inputs(sh, 'cat', [], stdin)[0];
      rest.forEach(p => { try { out += sh.read('cat', p); } catch (e) { if (!(e instanceof ShellError)) throw e; err += e.message + '\n'; } });
      if (f.has('n')) out = lines(out).map((l, i) => `${String(i + 1).padStart(6)}  ${l}\n`).join('');
      return { out, err, code: err ? 1 : 0 };
    },
    echo: (sh, args) => args[0] === '-n' ? args.slice(1).join(' ') : args.join(' ') + '\n',
    whoami(sh, args) {
      const { rest } = opts('whoami', args, '', {});
      if (rest.length) throw new ShellError(`whoami: extra operand '${rest[0]}'\nTry 'whoami --help' for more information.`);
      return sh.user + '\n';
    },
    id(sh, args) {
      const { f, rest } = opts('id', args, 'agGnu', { group: 'g', groups: 'G', name: 'n', user: 'u' });
      if (rest.length > 1) { const all = rest.map(u => sh.account(u) ? { out: commands.id(sh, [...args.filter(a => a[0] === '-'), u]) } : { err: `id: '${u}': no such user\n` }), bad = all.some(x => x.err); return { out: all.map(x => x.out || '').join(''), err: all.map(x => x.err || '').join(''), code: bad ? 1 : 0 }; }
      const u = rest[0] || sh.user;
      if (!sh.account(u)) throw new ShellError(`id: '${u}': no such user`);
      const g = sh.groups(u), nm = f.has('n') ? 1 : 0;
      if (f.has('u')) return (nm ? u : sh.uid(u)) + '\n';
      if (f.has('g')) return g[0][nm] + '\n';
      if (f.has('G')) return g.map(x => x[nm]).join(' ') + '\n';
      if (nm) throw new ShellError('id: cannot print only names or real IDs in default format');
      return `uid=${sh.uid(u)}(${u}) gid=${g[0][0]}(${g[0][1]}) groups=${g.map(x => `${x[0]}(${x[1]})`).join(',')}\n`;
    },
    groups(sh, args) {
      const { rest } = opts('groups', args, '', {}), list = u => sh.groups(u).map(g => g[1]).join(' ');
      if (!rest.length) return list(sh.user) + '\n';
      const no = rest.filter(u => !sh.account(u));
      return { out: rest.filter(u => sh.account(u)).map(u => `${u} : ${list(u)}\n`).join(''), err: no.map(u => `groups: '${u}': no such user\n`).join(''), code: no.length ? 1 : 0 };
    },
    hostname(sh, args) {
      const { f, rest } = opts('hostname', args, 'Isfi', { 'all-ip-addresses': 'I', short: 's', fqdn: 'f', long: 'f', 'ip-address': 'i' });
      if (rest.length) throw new ShellError(sh.user === 'root' ? 'Simülasyon: hostname değiştirme desteklenmiyor.' : 'hostname: you must be root to change the host name');
      return f.has('I') ? sh.m.ip + ' \n' : f.has('i') ? '127.0.1.1\n' : sh.m.host + '\n';
    },
    uname(sh, args) {
      const { f, rest } = opts('uname', args, 'asnrvmpio', { processor: 'p', 'hardware-platform': 'i', all: 'a', 'kernel-name': 's', nodename: 'n', 'kernel-release': 'r', 'kernel-version': 'v', machine: 'm', 'operating-system': 'o' });
      if (rest.length) throw new ShellError(`uname: extra operand '${rest[0]}'\nTry 'uname --help' for more information.`);
      const v = { s: 'Linux', n: sh.m.host, r: sh.m.kernel, v: sh.m.version, m: 'x86_64', p: 'unknown', i: 'unknown', o: 'GNU/Linux' };
      // -a, bilinmeyen -p ve -i alanlarını atlar
      return Object.keys(v).filter(k => (f.has('a') ? v[k] !== 'unknown' : f.has(k)) || (!f.size && k === 's')).map(k => v[k]).join(' ') + '\n';
    },
    man(sh, args, { tty, res }) {
      if (args[0] === '-k' || args[0] === '--apropos') return commands.apropos(sh, args.slice(1));
      if (args[0] === '-f' || args[0] === '--whatis') return commands.whatis(sh, args.slice(1));
      let sec = null, all = false; const names = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i], m = /^(?:-[sS]|--sections?=)(.+)$/.exec(a);
        if (m) sec = m[1];
        else if (a === '-s' || a === '-S') { if (!args[i + 1]) throw new ShellError(`man: option requires an argument -- '${a[1]}'\nTry 'man --help' or 'man --usage' for more information.`); sec = args[++i]; }
        else if (a === '-a' || a === '--all') all = true;
        else if (/^--./.test(a)) throw new ShellError(`man: unrecognized option '${a}'\nTry 'man --help' or 'man --usage' for more information.`);
        else if (/^-./.test(a)) throw new ShellError(`man: invalid option -- '${a[1]}'\nTry 'man --help' or 'man --usage' for more information.`);
        else if (!sec && !names.length && /^[1-9]$/.test(a)) sec = a;
        else names.push(a);
      }
      if (!names.length) throw new ShellError(sec ? `What manual page do you want from section ${sec}?` : "What manual page do you want?\nFor example, try 'man man'.");
      // passwd.5 ve "passwd(5)" yazımları da bölüm seçer
      const pages = [], err = names.map(w => {
        const m = sec ? null : /^(.+?)(?:\.([1-9])|\(([1-9])\))$/.exec(w), name = m ? m[1] : w, s = sec || (m && (m[2] || m[3]));
        const found = (s ? s.split(/[:,]/).map(Number) : all ? sections(name) : [null]).map(n => page(name, n)).filter(Boolean);
        pages.push(...(all ? found : found.slice(0, 1)).map(p => ({ name, ...p })));
        return found.length ? '' : `No manual entry for ${name}${s ? ` in section ${s}` : ''}` + (MAN[name] && MAN[name].builtin ? `\n(${name} bash'in içinde yerleşik bir komut. "${name} --help" dene.)` : REAL.includes(name) ? '\n(Simülasyon: bu sayfa gerçek Linux\'ta var, burada henüz yok.)' : '') + '\n';
      }).join('');
      const text = pages.map(p => p.text).join('\n\n\n'), code = err ? 16 : 0;
      if (tty && text) { res.pager = { title: pages.map(p => `${p.name}(${p.sec})`).join(', '), text }; return { out: '', err, code, page: text }; }
      return { out: text && text + '\n', err, code };
    },
    apropos(sh, args) {
      let sections = null; const left = [];
      for (let i = 0; i < args.length; i++) {
        const m = /^(?:-s|--sections?=)(.+)$/.exec(args[i]);
        if (m) sections = m[1].split(/[:,]/);
        else if (args[i] === '-s') { if (!args[i + 1]) throw new ShellError("apropos: option requires an argument -- 's'\nTry 'apropos --help' for more information."); sections = args[++i].split(/[:,]/); }
        else left.push(args[i]);
      }
      const { f, rest } = opts('apropos', left, 'ae', { and: 'a', exact: 'e' });
      if (!rest.length) throw new ShellError('apropos what?');
      const t = apropos(rest, { and: f.has('a'), exact: f.has('e'), sections });
      if (!t) throw Object.assign(new ShellError(rest.map(w => `${w}: nothing appropriate.`).join('\n')), { code: 16 });
      return t + '\n';
    },
    whatis(sh, args) {
      const { rest } = opts('whatis', args, '', {});
      if (!rest.length) throw new ShellError('whatis what?');
      const miss = rest.filter(w => !apropos([w], { name: true })), t = apropos(rest, { name: true });
      return { out: t ? t + '\n' : '', err: miss.map(w => `${w}: nothing appropriate.\n`).join(''), code: miss.length ? 16 : 0 };
    },
    env(sh, args) {
      // env ADI bir komut arar, değişken göstermez
      if (args.length && !/^-|=/.test(args[0]) && !commands[args[0]]) throw Object.assign(new ShellError(`env: '${args[0]}': No such file or directory`), { code: 127 });
      if (args.length) throw new ShellError('Simülasyon: env burada yalnızca değişkenleri listeler.');
      return [...sh.s.exported].filter(k => k in sh.vars).map(k => `${k}=${sh.vars[k]}\n`).join('');
    },
    printenv(sh, args) {
      if (!args.length) return commands.env(sh, []);
      const v = args.filter(k => sh.s.exported.has(k) && k in sh.vars);
      return { out: v.map(k => sh.vars[k] + '\n').join(''), code: v.length === args.length ? 0 : 1 };
    },
    unset(sh, args) {
      args.filter(a => !/^-[vf]$/.test(a)).forEach(k => { if (!/^[A-Za-z_]\w*$/.test(k)) throw new ShellError(`bash: unset: \`${k}': not a valid identifier`); delete sh.vars[k]; sh.s.exported.delete(k); });
    },
    export(sh, args) {
      if (!args.length) return [...sh.s.exported].sort().map(k => `declare -x ${k}="${sh.vars[k] ?? ''}"\n`).join('');
      args.forEach(a => { const eq = a.indexOf('='), k = eq < 0 ? a : a.slice(0, eq); if (!/^[A-Za-z_]\w*$/.test(k)) throw new ShellError(`bash: export: \`${a}': not a valid identifier`); if (eq >= 0) sh.vars[k] = a.slice(eq + 1); sh.s.exported.add(k); });
    },
    ps(sh, args) {
      // -u root / -U root: yalnızca o kullanıcının process'leri
      const who = [];
      args = args.flatMap((x, i) => /^-[a-zA-Z]*[uU]$/.test(x) && args[i + 1] && args[i + 1][0] !== '-' ? (who.push(args[i + 1]), x.length > 2 ? [x.slice(0, -1)] : []) : /^-[a-zA-Z]*[uU]$/.test(args[i - 1] || '') && x[0] !== '-' ? [] : [x]);
      const real = n => n === 'root' || procs(sh).some(p => p.user === n) || [sh.m.user, ...sh.m.others].some(x => x.name === n) || (sh.m.services || []).some(x => x[0] === n);
      if (who.length && !who.every(real)) throw new ShellError('error: user name does not exist');
      const a = args.join('').replace(/-/g, ''), bad = a.replace(/[auxefA]/g, '');
      if (bad) throw new ShellError(`error: unsupported option '${bad}' (Simülasyon: ps, ps aux ve ps -ef çalışır.)`);
      // ps -aux da ps aux gibi okunur. x tek başına yalnızca kendi process'lerini ekler, a ile birlikte hepsini
      const dash = args.some(x => x[0] === '-') && !/^[aux]*x[aux]*$/.test(a), full = a.includes('u') && !dash, every = dash ? /[eA]/.test(a) : /a/.test(a) && /x/.test(a);
      const me = procs(sh).concat(proc(sh.user, 1477, 'pts/0', ['ps', ...args].join(' ')));
      const list = me.filter(p => who.length ? who.includes(p.user) : every || (a.includes('a') ? p.tty !== '?' : p.user === sh.user && (a.includes('x') || p.tty === 'pts/0')));
      // VSZ ve RSS sütunları yok: satırlar dar terminalde kırılmasın
      if (full) return 'USER         PID %CPU %MEM TTY      STAT START   TIME COMMAND\n' + list.map(p => {
        const stat = p.cmd.startsWith('ps') ? 'R+' : /worker/.test(p.cmd) ? 'S' : 'Ss';
        return `${p.user.padEnd(8)} ${String(p.pid).padStart(7)} ${p.cpu.padStart(4)} ${p.mem.padStart(4)} ${p.tty.padEnd(8)} ${stat.padEnd(4)} 09:10   0:00 ${p.cmd}\n`;
      }).join('');
      if ((dash || who.length) && a.includes('f')) return 'UID          PID    PPID  C STIME TTY          TIME CMD\n' + list.map(p => `${p.user.padEnd(9)} ${String(p.pid).padStart(6)} ${String(p.pid === 1 ? 0 : p.cmd.startsWith('ps') ? 1311 : p.pid === 902 ? 901 : 1).padStart(7)}  0 09:10 ${p.tty.padEnd(8)} 00:00:00 ${p.cmd}\n`).join('');
      return '    PID TTY          TIME CMD\n' + list.map(p => `${String(p.pid).padStart(7)} ${p.tty.padEnd(8)} 00:00:00 ${p.cmd.replace(/^-/, '').split(' ')[0].split('/').pop().replace(':', '')}\n`).join('');
    },
    who(sh, args) {
      const { f, rest } = opts('who', args, 'mHqubs', { heading: 'H', count: 'q', users: 'u', boot: 'b', short: 's' });
      if (rest.length > 2) throw new ShellError(`who: extra operand '${rest[2]}'\nTry 'who --help' for more information.`);
      if (rest.length === 1) throw new ShellError(`who: ${rest[0]}: No such file or directory`);
      // İki sözcük (who am i) -m demektir: yalnızca bu terminalin oturumu
      const me = { name: sh.m.user.name, tty: 'pts/0', at: '09:12', from: sh.peer }, all = f.has('m') || rest.length === 2 ? [me] : sh.m.others.concat(me);
      if (f.has('q')) return all.map(x => x.name).join(' ') + `\n# users=${all.length}\n`;
      const row = (n, t, d, u, c) => `${n.padEnd(8)} ${t.padEnd(12)} ${d.padEnd(16)}${f.has('u') ? u : ''} ${c}`.trimEnd() + '\n';
      return (f.has('H') ? row('NAME', 'LINE', 'TIME', ' IDLE          PID', 'COMMENT') : '') + (f.has('b') ? row('', 'system boot', '2026-11-03 09:10', '', '') : '') +
        (f.has('b') && !f.has('u') ? '' : all.map((x, i) => row(x.name, x.tty, '2026-11-03 ' + x.at, '   .   ' + String(1290 + i * 21).padStart(11), `(${x.from})`)).join(''));
    },
    ip(sh, args) {
      const m = sh.m, flags = args.filter(x => x[0] === '-').map(x => x.replace(/^-+/, '')), a = args.filter(x => x[0] !== '-'), o = a[0];
      const bad = flags.find(x => !/^(4|6|c|color|br|brief|o|oneline)$/.test(x));
      if (bad === 'o' || bad === 'oneline') throw new ShellError('Simülasyon: ip -o gerçek Linux\'ta var, burada henüz yok.');
      if (bad) throw Object.assign(new ShellError(`Option "-${bad}" is unknown, try "ip -help".`), { code: 255 });
      if (!o) return { out: '', err: help('ip'), code: 255 };
      const is = w => w.startsWith(o), verb = a[1], brief = flags.some(x => x.startsWith('br')), v4 = !flags.includes('6'), v6 = !flags.includes('4');
      if (verb && !['show', 'list', 'sh', 's', 'ls', 'l', 'lst'].includes(verb)) throw new ShellError('Simülasyon: ip burada yalnızca gösterir, ayar değiştirmez.');
      if (is('address') || o === 'addr' || is('link')) {
        const dev = a.slice(2).filter(x => x !== 'dev')[0], addr = !is('link');
        if (dev && dev !== 'lo' && dev !== 'eth0') throw new ShellError(`Device "${dev}" does not exist.`);
        const life = t => `       valid_lft ${t} preferred_lft ${t}\n`, ever = life('forever');
        const lease = m.dhcp ? ' dynamic' : '', bcast = m.ip.replace(/\d+$/, '255');
        const devs = [
          { n: 'lo', state: 'UNKNOWN', mac: '00:00:00:00:00:00', flags: '<LOOPBACK,UP,LOWER_UP>', v4: '127.0.0.1/8', v6: '::1/128',
            head: '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n', link: '    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n',
            i4: '    inet 127.0.0.1/8 scope host lo\n' + ever, i6: '    inet6 ::1/128 scope host\n' + ever },
          { n: 'eth0', state: 'UP', mac: m.mac, flags: '<BROADCAST,MULTICAST,UP,LOWER_UP>', v4: m.ip + '/24', v6: m.ip6 + '/64',
            head: '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000\n', link: `    link/ether ${m.mac} brd ff:ff:ff:ff:ff:ff\n`,
            i4: `    inet ${m.ip}/24 brd ${bcast} scope global${lease} eth0\n` + (m.dhcp ? life('85274sec') : ever), i6: `    inet6 ${m.ip6}/64 scope link\n` + ever }
        ].filter(d => !dev || d.n === dev);
        if (brief) return devs.map(d => `${d.n.padEnd(16)} ${d.state.padEnd(14)} ${addr ? [v4 && d.v4, v6 && d.v6].filter(Boolean).join(' ') : `${d.mac} ${d.flags}`}\n`).join('');
        // -4 ve -6 yalnızca o ailenin adreslerini gösterir, MAC satırı da düşer
        return devs.map(d => d.head + (!addr || v4 && v6 ? d.link : '') + (addr ? (v4 ? d.i4 : '') + (v6 ? d.i6 : '') : '')).join('');
      }
      if (is('route')) { const n = m.ip.replace(/\d+$/, ''); return `default via ${n}1 dev eth0\n${n}0/24 dev eth0 proto kernel scope link src ${m.ip}\n`; }
      throw new ShellError(`Object "${o}" is unknown, try "ip help".`);
    },
    ifconfig(sh, args) {
      const m = sh.m, x = args[0];
      if (args.length > 1) throw new ShellError('Simülasyon: ifconfig burada yalnızca gösterir, ayar değiştirmez.');
      if (x && x !== 'lo' && x !== 'eth0' && x !== '-a') throw new ShellError(`${x}: error fetching interface information: Device not found`);
      return (x !== 'lo' ? `eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n        inet ${m.ip}  netmask 255.255.255.0  broadcast ${m.ip.replace(/\d+$/, '255')}\n        inet6 ${m.ip6}  prefixlen 64  scopeid 0x20<link>\n        ether ${m.mac}  txqueuelen 1000  (Ethernet)\n` : '') + (x !== 'eth0' ? `${x === 'lo' ? '' : '\n'}lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0\n        inet6 ::1  prefixlen 128  scopeid 0x10<host>\n        loop  txqueuelen 1000  (Local Loopback)\n` : '');
    },
    ss(sh, args) {
      const later = args.filter(a => /^-\w+$/.test(a)).join('').match(/[HeimoOrsxw06Zz]/);
      if (later) throw new ShellError(`Simülasyon: ss -${later[0]} gerçek Linux'ta var, burada henüz yok.`);
      const { f, rest } = opts('ss', args, 'latunp4', SOCK_LONG);
      if (rest.length) throw new ShellError('Simülasyon: ss süzgeçleri burada henüz yok. Çıktıyı grep ile süzebilirsin.');
      // Tek protokol istenince gerçek ss gibi Netid sütunu düşer
      const pair = (v, l, r) => { const i = v.lastIndexOf(':'); return v.slice(0, i).padStart(l) + ':' + v.slice(i + 1).padEnd(r); };
      const rows = socketRows(sh, f), net = f.has('t') === f.has('u'), row = (n, st, r, q, a, p, x) => `${net ? n.padEnd(6) : ''}${st.padEnd(7)} ${r.padEnd(6)} ${q.padEnd(6)} ${pair(a, 15, 6)}${pair(p, 14, 6)}${x ? ' ' + x : ''}`.trimEnd() + '\n';
      return row('Netid', 'State', 'Recv-Q', 'Send-Q', 'Local Address:Port', 'Peer Address:Port', f.has('p') ? 'Process' : '') +
        rows.map(r => row(r.p, r.state, '0', String(r.queue), `${r.a}:${port(f, r.port)}`, `${r.pa}:${port(f, r.pp)}`, f.has('p') && r.see ? `users:(${r.held.map(([pid, fd]) => `("${r.name}",pid=${pid},fd=${fd})`).join(',')})` : '')).join('');
    },
    netstat(sh, args) {
      const later = args.filter(a => /^-\w+$/.test(a)).join('').match(/[reisgcW]/);
      if (later) throw new ShellError(`Simülasyon: netstat -${later[0]} gerçek Linux'ta var, burada henüz yok.`);
      const { f } = opts('netstat', args, 'latunp4', SOCK_LONG), rows = socketRows(sh, f);
      const note = f.has('p') && sh.user !== 'root' ? '(Not all processes could be identified, non-owned process info\n will not be shown, you would have to be root to see it all.)\n' : '';
      return `${note}Active Internet connections (${f.has('a') ? 'servers and established' : f.has('l') ? 'only servers' : 'w/o servers'})\nProto Recv-Q Send-Q Local Address           Foreign Address         State${f.has('p') ? '       PID/Program name' : ''}\n` + rows.map(r => `${r.p}        0      0 ${`${r.a}:${port(f, r.port)}`.padEnd(23)} ${`${r.pa}:${port(f, r.pp)}`.padEnd(23)} ${(r.state === 'ESTAB' ? 'ESTABLISHED' : r.state === 'LISTEN' ? 'LISTEN' : '').padEnd(11)}${f.has('p') ? ` ${r.see ? `${r.held[r.held.length - 1][0]}/${r.name}` : '-'}` : ''}`.trimEnd() + '\n').join('');
    },
    lsblk: sh => `NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS\nsda      8:0    0  ${sh.m.disk}  0 disk\n├─sda1   8:1    0  ${parseInt(sh.m.disk) - 1}G  0 part /\n└─sda2   8:2    0    1G  0 part [SWAP]\nsr0     11:0    1 1024M  0 rom\n`,
    lsusb: () => 'Bus 001 Device 001: ID 1d6b:0002 Linux Foundation 2.0 root hub\nBus 002 Device 001: ID 1d6b:0001 Linux Foundation 1.1 root hub\nBus 002 Device 002: ID 0e0f:0003 VMware, Inc. Virtual Mouse\n',
    lspci: () => '00:00.0 Host bridge: Intel Corporation 440BX/ZX/DX - 82443BX/ZX/DX Host bridge (rev 01)\n00:0f.0 VGA compatible controller: VMware SVGA II Adapter\n02:01.0 Ethernet controller: Intel Corporation 82545EM Gigabit Ethernet Controller (Copper) (rev 01)\n',
    lsof(sh, args) {
      // -i isteğe bağlı bir adres alır: -i :80, -i TCP, -i TCP:22
      const at = args.findIndex(a => /^-[nP]*i/.test(a)); let want = '';
      if (at >= 0) { want = args[at].replace(/^-[nP]*i[nP]*/, ''); if (!want && args[at + 1] && args[at + 1][0] !== '-') { want = args[at + 1]; args = args.filter((_, i) => i !== at + 1); } else if (want) args = args.map((a, i) => i === at ? '-i' : a); }
      const { f } = opts('lsof', args, 'inP');
      if (f.has('i')) {
        const [, proto, num] = want.match(/^(tcp|udp)?(?::(\w+))?$/i) || [];
        if (want && !proto && !num) throw new ShellError(`lsof: unacceptable Internet address in: -i ${want}`);
        const list = socketRows(sh, new Set(['a'])).filter(x => x.see && (!proto || x.p === proto.toLowerCase()) && (!num || String(x.port) === num || SERVICE[x.port] === num)).flatMap(x => x.held.map(([pid, fd]) => ({ ...x, pid, fd, node: 20000 + x.pid * 7 }))).sort((a, b) => a.pid - b.pid);
        const name = x => f.has('P') ? x : SERVICE[x] || x, host = a => a === '0.0.0.0' ? '*' : a === '127.0.0.1' && !f.has('n') ? 'localhost' : a;
        return list.length ? 'COMMAND   PID     USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\n' + list.map(x => `${x.name.padEnd(8)} ${String(x.pid).padStart(4)} ${((sh.m.procs.find(p => p.pid === x.pid) || {}).user || 'root').padStart(8)} ${(x.fd + 'u').padStart(4)}   IPv4  ${x.node}      0t0  ${x.p.toUpperCase()} ${host(x.a)}:${name(x.port)}${x.state === 'ESTAB' ? `->${x.pa}:${x.pp} (ESTABLISHED)` : x.state === 'LISTEN' ? ' (LISTEN)' : ''}\n`).join('') : { out: '', code: 1 };
      }
      return `COMMAND    PID USER     FD   TYPE NAME\nbash      1311 ${sh.m.user.name.padEnd(8)} cwd  DIR  ${sh.cwd}\nbash      1311 ${sh.m.user.name.padEnd(8)} txt  REG  /usr/bin/bash\nbash      1311 ${sh.m.user.name.padEnd(8)} 0u   CHR  /dev/pts/0\n`;
    },
    grep(sh, args, { stdin }) {
      const odd = args.filter(a => /^-\w+$/.test(a)).join('').match(/[^-ivncEhw]/);
      if (odd && /[abdefoqrsuxyzABCDFGHILmPRTUVZl]/.test(odd[0])) throw new ShellError(`Simülasyon: grep -${odd[0]} gerçek Linux'ta var, burada henüz yok.`);
      const { f, rest } = opts('grep', args, 'ivncEhw', { 'word-regexp': 'w', 'no-filename': 'h', 'ignore-case': 'i', 'invert-match': 'v', 'line-number': 'n', count: 'c' });
      if (!rest.length) throw new ShellError("Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.");
      let re; try { re = new RegExp((p => f.has('w') ? `(?<!\\w)(?:${p})(?!\\w)` : p)(grepPattern(rest[0], f.has('E'))), f.has('i') ? 'i' : ''); } catch (e) { throw e instanceof ShellError ? e : new ShellError('grep: Invalid regular expression'); }
      const files = rest.slice(1); let hits = 0, out = '';
      inputs(sh, 'grep', files, stdin).forEach((t, k) => {
        const pre = files.length > 1 && !f.has('h') ? files[k] + ':' : '', m = lines(t).map((l, i) => [l, i + 1]).filter(([l]) => re.test(l) !== f.has('v'));
        hits += m.length; out += f.has('c') ? `${pre}${m.length}\n` : m.map(([l, i]) => `${pre}${f.has('n') ? i + ':' : ''}${l}\n`).join('');
      });
      return { out, code: hits ? 0 : 1 };
    },
    head: headTail('head', (l, n) => l.slice(0, n)),
    tail: headTail('tail', (l, n) => n ? l.slice(-n) : []),
    sort(sh, args, { stdin }) {
      const { f, rest } = opts('sort', args, 'r', { reverse: 'r' });
      const l = inputs(sh, 'sort', rest, stdin).flatMap(lines).sort((a, b) => a.localeCompare(b));
      return (f.has('r') ? l.reverse() : l).map(x => x + '\n').join('');
    },
    wc(sh, args, { stdin }) {
      const { f, rest } = opts('wc', args, 'lwc', { lines: 'l', words: 'w', bytes: 'c' });
      return inputs(sh, 'wc', rest, stdin).map((t, i) => {
        const v = { l: (t.match(/\n/g) || []).length, w: (t.match(/\S+/g) || []).length, c: new TextEncoder().encode(t).length };
        return Object.keys(v).filter(k => !f.size || f.has(k)).map(k => v[k]).join(' ') + (rest[i] ? ' ' + rest[i] : '') + '\n';
      }).join('');
    },
    which(sh, args) {
      const bin = sh.node('/usr/bin').kids, v = args.map(a => Object.hasOwn(commands, a) && !MAN[a].builtin ? home(a) + '\n' : Object.hasOwn(bin, a) ? `/usr/bin/${a}\n` : '');
      return { out: v.join(''), code: v.every(Boolean) ? 0 : 1 };
    },
    ssh(sh, args) {
      let port = '22', user = null, i = 0;
      for (; i < args.length && args[i][0] === '-'; i++) {
        if (args[i] === '-p') port = args[++i]; else if (args[i] === '-l') user = args[++i]; else if (args[i] === '-i') i++;
        else throw new ShellError(`Simülasyon: ssh burada yalnızca -p, -l ve -i seçeneklerini tanır.`);
      }
      const target = args[i], cmd = args.slice(i + 1).join(' ').split(/\s+/).filter(Boolean);
      if (!target) throw Object.assign(new ShellError('usage: ssh [-i identity_file] [-l login_name] [-p port] destination [command [argument ...]]'), { code: 255 });
      const cut = target.lastIndexOf('@'), host = target.slice(cut + 1), fail = t => { throw Object.assign(new ShellError(t), { code: 255 }); };
      if (cut >= 0) user = target.slice(0, cut);
      const id = Object.keys(MACHINES).find(k => MACHINES[k].ip === host || MACHINES[k].host === host || (host === 'localhost' || host === '127.0.0.1') && k === sh.machineId);
      if (!id) fail(/^[\d.]+$/.test(host) ? `ssh: connect to host ${host} port ${port}: Connection timed out` : `ssh: Could not resolve hostname ${host}: Name or service not known`);
      if (port !== '22') fail(`ssh: connect to host ${host} port ${port}: Connection refused`);
      user = user || sh.user;
      if (user !== MACHINES[id].user.name) fail(`${user}@${host}: Permission denied (publickey,password).`);
      const known = sh.known || (sh.known = new Set()), first = !known.has(host); known.add(host);
      sh.connect(id);
      if (cmd.length) { const at = sh.outer; try { return sh.exec(cmd, null, false, { ran: [] }); } finally { while (sh.outer && sh.outer !== at) sh.disconnect(); sh.disconnect(); } }
      return (first ? `The authenticity of host '${host} (${sh.m.ip})' can't be established.\nED25519 key fingerprint is SHA256:${sh.m.key}.\nAre you sure you want to continue connecting (yes/no/[fingerprint])? yes\nWarning: Permanently added '${host}' (ED25519) to the list of known hosts.\n` : '') + `(Simülasyon: ${first ? 'yes senin yerine yazıldı, ' : ''}parola sorulmadı.)\nWelcome to ${sh.m.os} (GNU/Linux ${sh.m.kernel} x86_64)\n`;
    },
    curl: () => { throw new ShellError('curl: Simülasyonda ağ yok. "curl -h" ve "man curl" çalışır.'); },
    sudo(sh, args, ctx) {
      const u = sh.user, ok = u === 'root' || sh.m.user.sudo;
      let user = 'root', mode = '', i = 0, of = '', quiet = false;
      for (; i < args.length && args[i][0] === '-'; i++) {
        const a = args[i], long = { '--login': 'i', '--shell': 's', '--list': 'l', '--help': 'h' }[a];
        if (a === '--') { i++; break; }
        if (long) { mode = long; continue; }
        if (a.startsWith('--user=')) { user = a.slice(7); continue; }
        if (a.startsWith('--') && a !== '--user') throw new ShellError(`sudo: unrecognized option '${a}'`);
        for (let k = 1; k < a.length; k++) {
          if (a[k] === 'u' || a === '--user') { user = a !== '--user' && a.slice(k + 1) || args[++i]; if (!user) throw new ShellError("sudo: option requires an argument -- 'u'"); break; }
          if (a[k] === 'U') { of = a.slice(k + 1) || args[++i]; if (!of) throw new ShellError("sudo: option requires an argument -- 'U'"); break; }
          if ('nkv'.includes(a[k])) { quiet = quiet || a[k] !== 'n'; continue; }
          if (!'islh'.includes(a[k])) throw new ShellError(`sudo: invalid option -- '${a[k]}'`);
          mode = a[k];
        }
      }
      const cmd = args.slice(i);
      if (of && mode !== 'l') throw new ShellError('sudo: the -U option may only be used with the -l option');
      if (quiet && ok && !mode && !cmd.length) return '';
      if (mode === 'h' || (!mode && !cmd.length && !quiet)) return help('sudo');
      if (!ok) throw new ShellError(mode === 'l' ? `Sorry, user ${u} may not run sudo on ${sh.m.host}.` : `${u} is not in the sudoers file.`);
      if (of && !sh.account(of)) throw new ShellError(`sudo: unknown user ${of}`);
      if (of && of !== 'root' && of !== sh.m.user.name) return `User ${of} is not allowed to run sudo on ${sh.m.host}.\n`;
      // Komut adı verilirse yalnızca o komutun izinli olup olmadığına bakar
      if (mode === 'l' && cmd.length) { const n = cmd[0].replace(/^\/usr\/bin\//, ''); return MAN[n] ? `/usr/bin/${[n, ...cmd.slice(1)].join(' ')}\n` : { out: '', err: '', code: 1 }; }
      if (mode === 'l') return `User ${of || u} may run the following commands on ${sh.m.host}:\n    (ALL : ALL) NOPASSWD: ALL\n`;
      const acc = sh.account(user);
      if (!acc) throw new ShellError(`sudo: unknown user ${user}`);
      if (mode && !/bash$/.test(acc.shell)) throw new ShellError('This account is currently not available.');
      if (!cmd.length) { sh.login(user, mode === 'i' ? undefined : sh.cwd); return; }
      if (cmd[0] === 'bash' && cmd.length === 1) { sh.login(user, sh.cwd); return; }
      if (cmd[0] === 'su' && user === 'root' && !cmd.includes('-c')) { sh.login('root', cmd[1] ? undefined : sh.cwd); return; }
      if (['ssh', 'sudo'].includes(cmd[0])) throw new ShellError(`Simülasyon: ${cmd[0]} komutunu sudo olmadan çalıştır.`);
      if (['cd', 'exit', 'logout', 'export', 'history', 'help', 'source', '.'].includes(cmd[0])) throw new ShellError(`sudo: ${cmd[0]}: command not found`);
      sh.login(user, mode === 'i' ? undefined : sh.cwd);
      const depth = sh.sessions.length;
      try {
        const r = sh.exec(cmd, ctx.stdin, ctx.tty, ctx.res);
        if (cmd[0].includes('/') && r.code >= 126 && !r.err.includes('Simülasyon')) return { out: '', err: `sudo: ${cmd[0]}: command not found\n`, code: 1 };
        if (r.code === 127 && r.err.startsWith('bash: ')) { r.err = r.err.replace('bash', 'sudo'); r.code = 1; }
        return r;
      } finally { sh.sessions.splice(depth - 1, 1); }
    },
    su(sh, args) {
      const ci = args.indexOf('-c'), line = ci < 0 ? null : args[ci + 1];
      if (ci >= 0) { if (!line) throw new ShellError("su: option requires an argument -- 'c'"); args = args.filter((a, i) => i !== ci && i !== ci + 1); }
      const u = args.filter(a => a !== '-')[0] || 'root';
      if (sh.m.others.some(x => x.name === u)) throw new ShellError('Password: \nsu: Authentication failure\n(Simülasyon: bu hesaba geçilemiyor.)');
      if (u !== 'root' && u !== sh.m.user.name) throw new ShellError(`su: user ${u} does not exist or the user entry does not contain all the required fields`);
      if (sh.user !== 'root') throw new ShellError('Password: \nsu: Authentication failure\n(Simülasyon: su hedef kullanıcının parolasını ister. sudo -i ise kendi yetkinle çalışır.)');
      if (line) return sh.sub(u, args.includes('-') ? undefined : sh.cwd, line);
      sh.login(u, args.includes('-') ? undefined : sh.cwd);
    },
    // Yeni shell yalnızca export edilmiş değişkenleri devralır, gerisini ~/.bashrc kurar
    bash(sh, args) {
      if (args[0] === '-c') {
        if (!args[1]) throw Object.assign(new ShellError('bash: -c: option requires an argument'), { code: 2 });
        return sh.sub(sh.user, sh.cwd, args[1]);
      }
      if (args[0] === '--version') return `GNU bash, version ${sh.m.osId === 'debian' ? '5.2.15(1)' : '5.0.17(1)'}-release (x86_64-pc-linux-gnu)\n`;
      if (args.length) throw new ShellError('Simülasyon: bash burada yalnızca -c seçeneğini tanır ya da tek başına yazılınca yeni bir shell açar.');
      const old = sh.s; sh.login(sh.user, sh.cwd);
      old.exported.forEach(k => { if (k in old.vars) sh.vars[k] = old.vars[k]; sh.s.exported.add(k); });
      sh.s.home = old.home;
      const rc = sh.vars.HOME + '/.bashrc'; let text; try { text = sh.read('bash', rc); } catch (e) { return; }
      return sh.source(rc, text);
    },
    source(sh, [file]) {
      if (!file) throw Object.assign(new ShellError('bash: source: filename argument required\nsource: usage: source filename [arguments]'), { code: 2 });
      return sh.source(file, sh.read('bash', file));
    },
    '.'(sh, args) { return commands.source(sh, args); },
    logout(sh) {
      if (!sh.s.login) throw new ShellError("bash: logout: not login shell: use `exit'");
      return commands.exit(sh);
    },
    exit(sh) {
      if (sh.sessions.length === 1 && sh.outer) { const ip = sh.m.ip; sh.disconnect(); return `logout\nConnection to ${ip} closed.\n`; }
      if (sh.sessions.length === 1) return '(Simülasyon: ilk oturum açık kalır, terminal kapanmaz.)\n';
      return sh.sessions.pop().login ? 'logout\n' : 'exit\n';
    },
    date() { const d = new Date(); return `${DAY[d.getDay()]} ${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${hms(d)} ${d.getFullYear()}\n`; },
    clear(sh, a, { res }) { res.clear = true; },
    // Önceki oturumlar ~/.bash_history dosyasından, bu oturum bellekten gelir
    history(sh, args) {
      if (args[0] === '-c') { sh.history = []; sh.s.cleared = true; return; }
      if (args[0] && args[0][0] === '-') throw new ShellError('Simülasyon: history burada yalnızca -c seçeneğini ve satır sayısını tanıyor.');
      if (args[0] && !/^\d+$/.test(args[0])) throw new ShellError(`bash: history: ${args[0]}: numeric argument required`);
      const all = sh.past().map((h, i) => `${String(i + 1).padStart(5)}  ${h}\n`);
      return all.slice(args[0] ? Math.max(0, all.length - args[0]) : 0).join('');
    },
    // Komut bash'in içinde mi, ayrı bir program mı: yardımı help'te mi man'de mi aranacağını söyler
    type(sh, args) {
      const { f, rest } = opts('type', args, 'at', {}); let out = '', err = '', miss = false;
      rest.forEach(n => {
        const cmd = Object.hasOwn(commands, n), extra = EXTRA.find(x => x[0] === n && x[1] !== 5 && x[1] !== 3), inside = n === 'alias' || (cmd && MAN[n].builtin), both = n === 'echo' || n === 'pwd', kinds = [];
        if (inside || both) kinds.push(['builtin', `${n} is a shell builtin`]);
        if (!inside && (cmd || extra || REAL.includes(n))) { const p = cmd ? home(n) : `/usr/${extra && extra[1] === 8 ? 's' : ''}bin/${n}`; kinds.push(['file', `${n} is ${p}`]); }
        if (!kinds.length) { if (!f.has('t')) err += `bash: type: ${n}: not found\n`; miss = true; return; }
        out += (f.has('a') ? kinds : kinds.slice(0, 1)).map(x => x[f.has('t') ? 0 : 1] + '\n').join('');
      });
      return { out, err, code: miss ? 1 : 0 };
    },
    help: (sh, [name]) => {
      if (name && !(Object.hasOwn(MAN, name) && MAN[name].builtin)) throw new ShellError("bash: help: no help topics match `" + name + "'.  Try `help help' or `man -k " + name + "' or `info " + name + "'.");
      return name ? help(name) : 'Bu simülasyonda çalışan komutlar:\n' + Object.keys(commands).sort().join('  ') + '\n\nAyrıca: |  >  >>  &&  ||  ;  *  ?  $DEGISKEN  Tab ile tamamlama, yukarı/aşağı ok ile geçmiş.\n';
    }
  };

  root.LabShell = { Shell, MACHINES, commands, DEFAULT_PS1 };
})(typeof window !== 'undefined' ? window : globalThis);
