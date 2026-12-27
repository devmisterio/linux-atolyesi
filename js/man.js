// Man sayfaları. opts: [seçenek, açıklama]. shortHelp: "-h" yardım demekse true.
(function (root) {
  const MAN = {
    ls: { sec: 1, desc: 'list directory contents', syn: 'ls [OPTION]... [FILE]...',
      long: 'List information about the FILEs (the current directory by default).\nSort entries alphabetically if no sorting option is given.',
      opts: [['-a, --all', 'do not ignore entries starting with .'], ['-A, --almost-all', 'do not list implied . and ..'], ['-d, --directory', 'list directories themselves, not their contents'], ['-h, --human-readable', 'with -l, print sizes like 1K 234M 2G etc.'], ['-l', 'use a long listing format'], ['-r, --reverse', 'reverse order while sorting'], ['-R, --recursive', 'list subdirectories recursively'], ['-S', 'sort by file size, largest first'], ['--sort=WORD', 'sort by WORD instead of name: size (-S), time (-t)'], ['-t', 'sort by time, newest first'], ['-1', 'list one file per line']] },
    cd: { builtin: true, desc: 'change the shell working directory', syn: 'cd [dir]', long: 'Change the current directory to DIR. The default DIR is the value of HOME.\n"cd -" returns to the previous directory.', opts: [] },
    pwd: { sec: 1, desc: 'print name of current/working directory', syn: 'pwd [OPTION]...', long: 'Print the full filename of the current working directory.', opts: [] },
    cat: { sec: 1, desc: 'concatenate files and print on the standard output', syn: 'cat [OPTION]... [FILE]...', long: 'Concatenate FILE(s) to standard output.', opts: [['-n, --number', 'number all output lines']] },
    echo: { sec: 1, desc: 'display a line of text', syn: 'echo [OPTION]... [STRING]...', long: 'Echo the STRING(s) to standard output.', opts: [['-n', 'do not output the trailing newline']] },
    whoami: { sec: 1, desc: 'print effective user name', syn: 'whoami [OPTION]...', long: 'Print the user name associated with the current effective user ID.\nSame as id -un.', opts: [] },
    id: { sec: 1, desc: 'print real and effective user and group IDs', syn: 'id [OPTION]... [USER]...', long: 'Print user and group information for each specified USER, or (when USER omitted)\nfor the current process.', opts: [['-g, --group', 'print only the effective group ID'], ['-G, --groups', 'print all group IDs'], ['-n, --name', 'print a name instead of a number, for -ugG'], ['-u, --user', 'print only the effective user ID']] },
    groups: { sec: 1, desc: 'print the groups a user is in', syn: 'groups [OPTION]... [USERNAME]...', long: 'Print group memberships for each USERNAME or, if no USERNAME is specified, for\nthe current process.', opts: [] },
    hostname: { sec: 1, shortHelp: true, desc: "show or set the system's host name", syn: 'hostname [OPTION] [NAME]', long: 'With no option, print the name of the system. The superuser can set it by giving a NAME.', opts: [['-f, --fqdn', 'long host name'], ['-i, --ip-address', 'addresses for the host name'], ['-I, --all-ip-addresses', 'all addresses for the host'], ['-s, --short', 'short host name']] },
    uname: { sec: 1, desc: 'print system information', syn: 'uname [OPTION]...', long: 'Print certain system information. With no OPTION, same as -s.',
      opts: [['-a, --all', 'print all information, except omit -p and -i if unknown'], ['-s, --kernel-name', 'print the kernel name'], ['-n, --nodename', 'print the network node hostname'], ['-r, --kernel-release', 'print the kernel release'], ['-v, --kernel-version', 'print the kernel version'], ['-m, --machine', 'print the machine hardware name'], ['-p, --processor', 'print the processor type (non-portable)'], ['-i, --hardware-platform', 'print the hardware platform (non-portable)'], ['-o, --operating-system', 'print the operating system']] },
    man: { sec: 1, desc: 'an interface to the system reference manuals', syn: 'man [SECTION] PAGE\nman -k KEYWORD', long: 'Display the manual page named PAGE. If SECTION is given, look only in\nthat section. Otherwise show the first page found.\n\nSections:\n  1  Executable programs or shell commands\n  2  System calls (functions provided by the kernel)\n  3  Library calls (functions within program libraries)\n  4  Special files (usually found in /dev)\n  5  File formats and conventions, e.g. /etc/passwd\n  6  Games\n  7  Miscellaneous (including macro packages and conventions)\n  8  System administration commands (usually only for root)\n  9  Kernel routines [Non standard]', opts: [['-a, --all', 'show all matching pages, not only the first'], ['-s, --sections=LIST', 'look only in these sections'], ['-f, --whatis', 'display the short description of a page; same as whatis'], ['-k, --apropos', 'search the short descriptions; same as apropos']] },
    apropos: { sec: 1, desc: 'search the manual page names and descriptions', syn: 'apropos [OPTION...] KEYWORD...', long: 'Each manual page has a short description. apropos searches the names and descriptions for KEYWORD.', opts: [['-a, --and', 'require all keywords to match'], ['-e, --exact', 'search each keyword for exact match'], ['-s, --sections=LIST', 'search only these sections (colon-separated)']] },
    whatis: { sec: 1, desc: 'display one-line manual page descriptions', syn: 'whatis NAME...', long: 'Print the short description of the manual pages with this NAME. Same as man -f.', opts: [] },
    env: { sec: 1, desc: 'run a program in a modified environment', syn: 'env [OPTION]... [COMMAND]', long: 'With no COMMAND, print the resulting environment.', opts: [] },
    printenv: { sec: 1, desc: 'print all or part of environment', syn: 'printenv [VARIABLE]...', long: 'Print the values of the specified environment VARIABLE(s), or all of them.', opts: [] },
    ps: { sec: 1, desc: 'report a snapshot of the current processes', syn: 'ps [options]', long: 'By default, ps selects processes of the current user on the current terminal.', opts: [['aux', 'see every process, BSD syntax'], ['-e', 'select all processes'], ['-f', 'do full-format listing'], ['-ef', 'see every process, standard syntax'], ['-u USER', 'select by effective user name']] },
    who: { sec: 1, desc: 'show who is logged on', syn: 'who [OPTION]... [ FILE | ARG1 ARG2 ]', long: 'Print information about users who are currently logged in.\nIf ARG1 ARG2 given, -m presumed: \'am i\' or \'mom likes\' are usual.', opts: [['-b, --boot', 'time of last system boot'], ['-H, --heading', 'print line of column headings'], ['-m', 'only hostname and user associated with stdin'], ['-q, --count', 'all login names and number of users logged on'], ['-s, --short', 'print only name, line, and time (default)'], ['-u, --users', 'list users logged in']] },
    ip: { sec: 8, shortHelp: true, desc: 'show / manipulate routing, network devices, interfaces and tunnels', syn: 'ip [OPTIONS] OBJECT { COMMAND }', long: 'OBJECT may be abbreviated: "ip a" is the same as "ip address".', opts: [['address', 'show addresses of the interfaces'], ['link', 'show network devices'], ['route', 'show the routing table']] },
    ifconfig: { sec: 8, shortHelp: true, desc: 'configure a network interface', syn: 'ifconfig [interface]', long: 'Display the status of the active interfaces. Largely replaced by ip.', opts: [] },
    ss: { sec: 8, shortHelp: true, desc: 'another utility to investigate sockets', syn: 'ss [options]', long: 'Dump socket statistics. By default only established connections are shown.', opts: [['-l, --listening', 'display only listening sockets'], ['-a, --all', 'display both listening and non-listening sockets'], ['-t, --tcp', 'display TCP sockets'], ['-u, --udp', 'display UDP sockets'], ['-n, --numeric', 'do not resolve service names'], ['-p, --processes', 'show process using socket']] },
    netstat: { sec: 8, shortHelp: true, desc: 'print network connections and routing tables', syn: 'netstat [options]', long: 'Print information about the networking subsystem. Largely replaced by ss.', opts: [['-l, --listening', 'show only listening sockets'], ['-a, --all', 'show both listening and non-listening sockets'], ['-t, --tcp', 'TCP'], ['-u, --udp', 'UDP'], ['-n, --numeric', 'show numerical addresses'], ['-p, --program', 'show the program']] },
    lsblk: { sec: 8, shortHelp: true, desc: 'list block devices', syn: 'lsblk [options]', long: 'List information about all available block devices.', opts: [] },
    lsusb: { sec: 8, shortHelp: true, desc: 'list USB devices', syn: 'lsusb', long: 'Display information about USB buses and the devices connected to them.', opts: [] },
    lspci: { sec: 8, desc: 'list all PCI devices', syn: 'lspci', long: 'Display information about PCI buses and the devices connected to them.', opts: [] },
    lsof: { sec: 8, shortHelp: true, desc: 'list open files', syn: 'lsof [options]', long: 'List information about files opened by processes.', opts: [['-i', 'select network files'], ['-n', 'do not convert addresses to host names'], ['-P', 'do not convert port numbers to port names']] },
    grep: { sec: 1, desc: 'print lines that match patterns', syn: 'grep [OPTION]... PATTERN [FILE]...', long: 'Search for PATTERN in each FILE, or in standard input.', opts: [['-E', 'PATTERN is an extended regular expression'], ['-h, --no-filename', 'suppress the file name prefix on output'], ['-i, --ignore-case', 'ignore case distinctions'], ['-v, --invert-match', 'select non-matching lines'], ['-w, --word-regexp', 'match only whole words'], ['-n, --line-number', 'print line number with output lines'], ['-c, --count', 'print only a count of matching lines']] },
    head: { sec: 1, desc: 'output the first part of files', syn: 'head [OPTION]... [FILE]...', long: 'Print the first 10 lines of each FILE.', opts: [['-n NUM', 'print the first NUM lines']] },
    tail: { sec: 1, desc: 'output the last part of files', syn: 'tail [OPTION]... [FILE]...', long: 'Print the last 10 lines of each FILE.', opts: [['-n NUM', 'print the last NUM lines']] },
    sort: { sec: 1, desc: 'sort lines of text files', syn: 'sort [OPTION]... [FILE]...', long: 'Write sorted concatenation of all FILE(s) to standard output.', opts: [['-r, --reverse', 'reverse the result']] },
    wc: { sec: 1, desc: 'print newline, word, and byte counts for each file', syn: 'wc [OPTION]... [FILE]...', long: 'Print counts for each FILE.', opts: [['-l, --lines', 'print the newline counts'], ['-w, --words', 'print the word counts'], ['-c, --bytes', 'print the byte counts']] },
    which: { sec: 1, desc: 'locate a command', syn: 'which COMMAND...', long: 'Print the path of the executable that would run.', opts: [] },
    curl: { sec: 1, shortHelp: true, desc: 'transfer a URL', syn: 'curl [options...] <url>', long: 'Transfer data from or to a server.', opts: [['-d, --data <data>', 'HTTP POST data'], ['-i, --include', 'include response headers in output'], ['-o, --output <file>', 'write to file instead of stdout'], ['-s, --silent', 'silent mode'], ['-v, --verbose', 'make the operation more talkative']] },
    sudo: { sec: 8, shortHelp: true, desc: 'execute a command as another user', syn: 'sudo [-i | -l | -s] [-u user] [command]', long: 'Execute a command as the superuser or another user, if the security policy allows it.', opts: [['-i, --login', 'run login shell as the target user'], ['-l, --list', "list user's privileges"], ['-n', 'non-interactive mode, no prompts are used'], ['-s, --shell', 'run shell as the target user'], ['-U user', 'in list mode, display privileges for user'], ['-u, --user=user', 'run command as specified user']] },
    su: { sec: 1, desc: 'run a command with substitute user and group ID', syn: 'su [-] [user]', long: 'Switch to another user, root by default.', opts: [] },
    date: { sec: 1, desc: 'print or set the system date and time', syn: 'date', long: 'Display the current time.', opts: [] },
    clear: { sec: 1, desc: 'clear the terminal screen', syn: 'clear', long: 'Clear your screen if this is possible.', opts: [] },
    ssh: { sec: 1, desc: 'OpenSSH remote login client', syn: 'ssh [-i identity_file] [-l login_name] [-p port] destination [command]', long: 'Log into a remote machine and execute commands on it.\ndestination may be specified as [user@]hostname.', opts: [['-p port', 'port to connect to on the remote host'], ['-l login_name', 'user to log in as on the remote machine'], ['-i identity_file', 'file from which the private key is read']] },
    bash: { sec: 1, desc: 'GNU Bourne-Again SHell', syn: 'bash [-c command]', long: 'An interactive shell that is not a login shell reads and executes commands from ~/.bashrc.', opts: [['-c', 'read commands from the following string']] },
    source: { builtin: true, desc: 'execute commands from a file in the current shell', syn: 'source filename', long: 'Read and execute commands from FILENAME in the current shell.', opts: [] },
    '.': { builtin: true, desc: 'execute commands from a file in the current shell', syn: '. filename', long: 'Read and execute commands from FILENAME in the current shell.', opts: [] },
    type: { builtin: true, desc: 'display information about command type', syn: 'type [-at] name [name ...]', long: 'Show how each NAME would be interpreted if used as a command.', opts: [['-a', 'display all locations containing an executable named NAME'], ['-t', 'output a single word: file or builtin']] },
    history: { builtin: true, desc: 'display the history list', syn: 'history [-c]', long: 'Display the command history with line numbers.', opts: [['-c', 'clear the history list by deleting all of the entries']] },
    unset: { builtin: true, desc: 'unset values and attributes of shell variables and functions', syn: 'unset [-f] [-v] [name ...]', long: 'For each NAME, remove the corresponding variable or function.', opts: [['-f', 'treat each NAME as a shell function'], ['-v', 'treat each NAME as a shell variable']] },
    export: { builtin: true, desc: 'set export attribute for shell variables', syn: 'export [name[=value] ...]', long: 'Mark each NAME for automatic export to the environment.', opts: [] },
    exit: { builtin: true, desc: 'exit the shell', syn: 'exit', long: 'Exit the current shell.', opts: [] },
    logout: { builtin: true, desc: 'exit a login shell', syn: 'logout', long: 'Exit a login shell. Returns an error if not executed in a login shell.', opts: [] },
    help: { builtin: true, desc: 'display information about builtin commands', syn: 'help [name]', long: 'Without NAME, list the commands this simulation knows.', opts: [] }
  };
  // Yalnızca apropos aramalarında görünen, komutu simüle edilmeyen sayfalar.
  const EXTRA = [
    ['passwd', 1, 'change user password'], ['passwd', 5, 'the password file'],
    ['chage', 1, 'change user password expiry information'], ['shadow', 5, 'shadowed password file'],
    ['chpasswd', 8, 'update passwords in batch mode'], ['sudoers', 5, 'default sudo security policy plugin'],
    ['visudo', 8, 'edit the sudoers file'], ['useradd', 8, 'create a new user or update default new user information'],
    ['usermod', 8, 'modify a user account'], ['mkdir', 1, 'make directories'], ['rmdir', 1, 'remove empty directories'],
    ['cp', 1, 'copy files and directories'], ['mv', 1, 'move (rename) files'], ['rm', 1, 'remove files or directories'],
    ['find', 1, 'search for files in a directory hierarchy'], ['chmod', 1, 'change file mode bits'],
    ['chown', 1, 'change file owner and group'], ['systemctl', 1, 'control the systemd system and service manager'],
    ['df', 1, 'report file system space usage'], ['mount', 8, 'mount a filesystem'], ['kill', 1, 'send a signal to a process'],
    ['crontab', 1, 'maintain crontab files for individual users'], ['crontab', 5, 'tables for driving cron'],
    ['printf', 1, 'format and print data'], ['printf', 3, 'formatted output conversion'],
    ['fdisk', 8, 'manipulate disk partition table'], ['gzip', 1, 'compress or expand files'], ['tar', 1, 'an archiving utility'], ['zip', 1, 'package and compress (archive) files'],
    ['unzip', 1, 'list, test and extract compressed files in a ZIP archive'], ['xz', 1, 'Compress or decompress .xz and .lzma files']
  ];
  const PAGES = {
    'passwd.1': 'PASSWD(1)                  User Commands                  PASSWD(1)\n\nNAME\n       passwd - change user password\n\nSYNOPSIS\n       passwd [options] [LOGIN]\n\nDESCRIPTION\n       The passwd command changes passwords for user accounts. A normal\n       user may only change the password for their own account, while the\n       superuser may change the password for any account.\n\nSEE ALSO\n       chpasswd(8), passwd(5), shadow(5)',
    'crontab.5': 'CRONTAB(5)                  File Formats                  CRONTAB(5)\n\nNAME\n       crontab - tables for driving cron\n\nDESCRIPTION\n       Each line of a crontab file has five time and date fields,\n       followed by a command:\n\n       •   minute (0-59)\n       •   hour (0-23)\n       •   day of month (1-31)\n       •   month (1-12)\n       •   day of week (0-7, 0 or 7 is Sunday)\n\n       A field may be an asterisk (*), which means every value.\n\nSEE ALSO\n       crontab(1)',
    'passwd.5': 'PASSWD(5)                  File Formats                  PASSWD(5)\n\nNAME\n       passwd - the password file\n\nDESCRIPTION\n       /etc/passwd contains one line for each user account, with seven\n       fields delimited by colons (":"). These fields are:\n\n       •   login name\n       •   optional encrypted password ("x" means it is in /etc/shadow)\n       •   numerical user ID\n       •   numerical group ID\n       •   user name or comment field\n       •   user home directory\n       •   optional user command interpreter\n\nSEE ALSO\n       passwd(1), shadow(5)'
  };
  const indent = (s, n) => s.split('\n').map(l => l && ' '.repeat(n) + l).join('\n');
  // GNU coreutils sayfaları seçenekleri ayrı başlık yerine DESCRIPTION altında verir
  const CORE = ['ls', 'cat', 'head', 'tail', 'sort', 'wc', 'date', 'echo', 'uname', 'who', 'whoami', 'id', 'groups', 'pwd', 'env', 'printenv'];
  function page(name, sec) {
    if (PAGES[name + '.' + sec]) return { sec, text: PAGES[name + '.' + sec] };
    const m = MAN[name];
    if (m && !m.builtin && (!sec || sec === m.sec)) {
      const tag = `${name.toUpperCase()}(${m.sec})`;
      let t = `${tag}                  ${m.sec === 8 ? 'System Administration' : 'User Commands'}                  ${tag}\n\nNAME\n       ${name} - ${m.desc}\n\nSYNOPSIS\n${indent(m.syn, 7)}\n\nDESCRIPTION\n${indent(m.long, 7)}`;
      if (m.opts.length) t += (CORE.includes(name) ? '\n\n' : '\n\nOPTIONS\n') + m.opts.map(o => `       ${o[0]}\n              ${o[1]}`).join('\n\n');
      return { sec: m.sec, text: t };
    }
    const e = EXTRA.find(x => x[0] === name && (!sec || x[1] === sec));
    if (e) return { sec: e[1], text: PAGES[name + '.' + e[1]] || `${name.toUpperCase()}(${e[1]})\n\nNAME\n       ${name} - ${e[2]}\n\n(Simülasyon: bu sayfanın yalnızca özeti var.)` };
    return null;
  }
  // Adın geçtiği bölümler, man'in arama sırasıyla
  const sections = name => [...new Set([...(MAN[name] && !MAN[name].builtin ? [MAN[name].sec] : []), ...EXTRA.filter(x => x[0] === name).map(x => x[1])])];
  function help(name) {
    const m = MAN[name];
    return `Usage: ${m.syn.split('\n').join('\n   or: ')}\n${m.long}\n` + (m.opts.length ? '\n' + m.opts.map(o => `  ${o[0].padEnd(27)} ${o[1]}`).join('\n') + '\n' : '');
  }
  // and: bütün kelimeler geçmeli, exact: tam kelime, sections: yalnızca bu bölümler, name: açıklamaya bakma (whatis)
  function apropos(words, { and, exact, sections, name } = {}) {
    const rx = words.map(w => { if (name) return x => x.toLowerCase() === w.toLowerCase(); let r; try { r = new RegExp(exact ? `\\b(?:${w})\\b` : w, 'i'); } catch (e) { return x => x.toLowerCase().includes(w.toLowerCase()); } return x => r.test(x); });
    const all = Object.entries(MAN).filter(([, m]) => !m.builtin).map(([n, m]) => [n, m.sec, m.desc]).concat(EXTRA);
    return all.filter(([n, s, d]) => (!sections || sections.includes(String(s))) && rx[and ? 'every' : 'some'](t => t(n) || (!name && t(d))))
      .sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1])
      .map(([n, s, d]) => `${`${n} (${s})`.padEnd(20)} - ${d}`).join('\n');
  }
  root.LabMan = { MAN, EXTRA, page, help, apropos, sections };
})(typeof window !== 'undefined' ? window : globalThis);
