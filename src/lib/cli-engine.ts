/**
 * CLI Engine for the 404 Easter Egg Terminal
 * Simulates a realistic Unix shell with virtual filesystem, system info,
 * and sudo-gated destructive commands persisted in sessionStorage.
 */
import { addChaosFlags, clearChaos, getChaosFlags, hasSudo } from './chaos';

export interface CommandContext {
  history: string[];
}

export interface ProcessResult {
  output: string;
  isClearCommand: boolean;
  shouldApplyChaos?: boolean;
  shouldReload?: boolean;
}

export type CommandHandler = (
  args: string[],
  ctx: CommandContext,
  elevated: boolean
) => string | ProcessResult;

export type CommandRegister = Record<string, CommandHandler>;

const VIRTUAL_FILES: Record<string, { content: string; requiresSudo?: boolean }> = {
  'readme.txt': {
    content:
      'Bagi-sh OS v0.404\nHint: Konami code unlocks root privileges for this session.\nOnce unlocked, try `sudo rm -rf /*` (or `sudo reboot` to recover).',
  },
  '/etc/hostname': {
    content: 'bagi-sh.com',
  },
  '/etc/passwd': {
    content:
      'root:x:0:0:root:/root:/bin/bash\nvisitor:x:1000:1000:curious visitor:/home/visitor:/bin/bash\nlastfm:x:101:101:scrobbler daemon:/var/run/lastfm:/usr/sbin/nologin',
  },
  'secrets.db': {
    requiresSudo: true,
    content:
      '[DECRYPTED SECRETS.DB]\n- konami_easteregg: grants sudo\n- lastfm_5clicks: opens meme\n- bereguejoson: untouched in HTML comments\n- destruct_targets: /fonts, /images, /styles/global.css, lastfm, /*',
  },
};

export const commands: CommandRegister = {
  help: () => `Available commands:
  help              show this message
  whoami / id       print current user & privileges
  ls [-la]          list directory contents
  cat <file>        print file contents (try README.txt, secrets.db)
  pwd               print working directory
  uname [-a]        print kernel / OS info
  neofetch          display system summary
  ps                list running processes
  env               print environment variables
  ping <host>       send ICMP echo request
  echo <text>       print arguments
  date              print system date/time
  history           show command history
  sudo <cmd>        execute command as superuser
  rm <target>       remove files (destructive with sudo!)
  reboot / fsck     restore corrupted system state
  clear             clean terminal screen`,

  whoami: (_args, _ctx, elevated) => (elevated || hasSudo() ? 'root' : 'visitor'),

  id: (_args, _ctx, elevated) =>
    elevated || hasSudo()
      ? 'uid=0(root) gid=0(root) groups=0(root),10(wheel)'
      : 'uid=1000(visitor) gid=1000(visitor) groups=1000(visitor)',

  pwd: (_args, _ctx, elevated) => (elevated || hasSudo() ? '/root' : '/home/visitor'),

  uname: (args) =>
    args.includes('-a')
      ? 'Linux bagi-sh 6.12.0-arch1-1 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux'
      : 'Linux',

  date: () => new Date().toString(),

  echo: (args) => args.join(' '),

  ls: (args) => {
    const showAll = args.some((a) => a.includes('a') || a.includes('l'));
    if (showAll) {
      return [
        'drwxr-xr-x  2 root    root    4096 Nov 28 18:00 .',
        'drwxr-xr-x  3 root    root    4096 Nov 28 18:00 ..',
        '-rw-------  1 root    root     256 Nov 28 18:00 .bash_history',
        '-rw-r--r--  1 visitor visitor  184 Nov 28 18:00 README.txt',
        '-rw-------  1 root    root     512 Nov 28 18:00 secrets.db',
        'drwxr-xr-x  2 root    root    4096 Nov 28 18:00 etc/',
        'drwxr-xr-x  2 root    root    4096 Nov 28 18:00 styles/',
        'drwxr-xr-x  2 root    root    4096 Nov 28 18:00 usr/',
        'drwxr-xr-x  2 root    root    4096 Nov 28 18:00 var/',
      ].join('\n');
    }
    return 'README.txt  secrets.db  etc/  styles/  usr/  var/';
  },

  cat: (args, _ctx, elevated) => {
    const target = args[0];
    if (!target) return 'cat: missing file operand';

    const key = target.toLowerCase().replace(/^\.\//, '');
    const file = VIRTUAL_FILES[key];

    if (!file) {
      return `cat: ${target}: No such file or directory`;
    }
    if (file.requiresSudo && !elevated && !hasSudo()) {
      return `cat: ${target}: Permission denied (unlock sudo first)`;
    }
    return file.content;
  },

  neofetch: (_args, _ctx, elevated) => {
    const user = elevated || hasSudo() ? 'root' : 'visitor';
    const chaos = getChaosFlags();
    return [
      `   /\\_/\\     ${user}@bagi-sh.com`,
      `  ( o.o )    -------------------`,
      `   > ^ <     OS: Arch Linux (Static SSG)`,
      `             Shell: bagi-bash 5.2`,
      `             Theme: Pragmatic TUI [#00ff66]`,
      `             Sudo: ${hasSudo() ? 'UNLOCKED' : 'LOCKED'}`,
      `             Chaos: ${chaos.length > 0 ? chaos.join(', ') : 'none (healthy)'}`,
    ].join('\n');
  },

  ps: () =>
    [
      '  PID TTY          TIME CMD',
      '    1 ?        00:00:01 init',
      '   42 ?        00:00:04 astro-ssg',
      '  108 ?        00:00:02 lastfm-scrobbler',
      '  256 ?        00:00:09 cmatrix-bg',
      '  404 pts/0    00:00:00 bash',
    ].join('\n'),

  env: () =>
    [
      `USER=${hasSudo() ? 'root' : 'visitor'}`,
      'SHELL=/bin/bash',
      'TERM=xterm-256color',
      `SUDO_SESSION=${hasSudo() ? '1' : '0'}`,
      `CHAOS_FLAGS=${getChaosFlags().join(',') || 'none'}`,
    ].join('\n'),

  ping: (args) => {
    const host = args[0] || 'bagi-sh.com';
    return [
      `PING ${host} (127.0.0.1) 56(84) bytes of data.`,
      `64 bytes from ${host}: icmp_seq=1 ttl=64 time=0.042 ms`,
      `64 bytes from ${host}: icmp_seq=2 ttl=64 time=0.038 ms`,
      `--- ${host} ping statistics ---`,
      `2 packets transmitted, 2 received, 0% packet loss`,
    ].join('\n');
  },

  history: (_args, ctx) =>
    ctx.history.map((cmd, i) => `  ${String(i + 1).padStart(3, ' ')}  ${cmd}`).join('\n') ||
    '  (empty)',

  reboot: (_args, _ctx, elevated) => {
    if (!elevated && !hasSudo() && getChaosFlags().length === 0) {
      return 'reboot: Need to be root (or have something broken to fix).';
    }
    clearChaos();
    return {
      output: '[*] Running fsck... restoring system files and rebooting...',
      isClearCommand: false,
      shouldReload: true,
    };
  },

  fsck: () => {
    clearChaos();
    return {
      output: '[*] fsck.ext4: repaired corrupted CSS, fonts, images, and API sockets. Rebooting...',
      isClearCommand: false,
      shouldReload: true,
    };
  },

  killall: (args, _ctx, elevated) => {
    const target = (args[0] || '').toLowerCase();
    if (!target) return 'killall: missing process name';
    if (!elevated) return `killall: ${target}: Operation not permitted (try sudo)`;

    if (target === 'css' || target === 'layout' || target === 'astro-ssg') {
      addChaosFlags(['layout']);
      return {
        output: `[!] killed ${target}: stylesheet alignment lost.`,
        isClearCommand: false,
        shouldApplyChaos: true,
      };
    }
    return `killall: ${target}: no process found`;
  },

  systemctl: (args, _ctx, elevated) => {
    if (!elevated) return 'systemctl: Interactive authentication required (try sudo).';
    const action = (args[0] || '').toLowerCase();
    const service = (args[1] || '').toLowerCase();

    if (action === 'stop' && (service === 'lastfm' || service === 'api' || service === 'lastfm-scrobbler')) {
      addChaosFlags(['api']);
      return {
        output: `[!] Stopped ${service}.service — upstream API telemetry severed.`,
        isClearCommand: false,
        shouldApplyChaos: true,
      };
    }
    return `systemctl: unknown operation '${args.join(' ')}'`;
  },

  rm: (args, _ctx, elevated) => {
    if (args.length === 0) return 'rm: missing operand';

    const joined = args.join(' ').toLowerCase();
    const isRecursiveRoot =
      joined.includes('-rf') && (joined.includes('/*') || /\s\/(\s|$)/.test(` ${joined} `));

    if (!elevated) {
      if (isRecursiveRoot) {
        return "rm: cannot remove '/': Permission denied. (Nice try. Hint: Konami code)";
      }
      return `rm: cannot remove '${args[args.length - 1]}': Permission denied`;
    }

    // Elevated sudo rm executions:
    if (isRecursiveRoot) {
      addChaosFlags(['fonts', 'images', 'layout', 'api']);
      return {
        output: [
          "rm: descending into '/'...",
          "removed '/usr/share/fonts/jetbrains-mono.woff2'",
          "removed '/public/icons/avatar.png'",
          "removed '/src/styles/global.css'",
          "removed '/var/run/lastfm.sock'",
          "rm: cannot remove '/proc/kcore': Device or resource busy",
          '[!] PARTIAL WIPE COMPLETE (78% destroyed). Layout integrity compromised.',
          "    (Run 'sudo reboot' or close this tab to restore)",
        ].join('\n'),
        isClearCommand: false,
        shouldApplyChaos: true,
      };
    }

    if (joined.includes('font')) {
      addChaosFlags(['fonts']);
      return {
        output: "removed '/usr/share/fonts/*' — falling back to emergency system fonts.",
        isClearCommand: false,
        shouldApplyChaos: true,
      };
    }

    if (joined.includes('image') || joined.includes('public') || joined.includes('icon')) {
      addChaosFlags(['images']);
      return {
        output: "removed '/public/icons/*' — image buffers corrupted.",
        isClearCommand: false,
        shouldApplyChaos: true,
      };
    }

    if (joined.includes('css') || joined.includes('style')) {
      addChaosFlags(['layout']);
      return {
        output: "removed '/styles/global.css' — grid alignment collapsed.",
        isClearCommand: false,
        shouldApplyChaos: true,
      };
    }

    return `rm: removed '${args[args.length - 1]}' (no visible system impact)`;
  },

  sudo: (args, ctx) => {
    if (!hasSudo()) {
      return 'visitor is not in the sudoers file. This incident will be reported.';
    }
    if (args.length === 0) {
      return 'usage: sudo <command> [args]';
    }
    const subCmd = args[0].toLowerCase();
    const subArgs = args.slice(1);

    if (subCmd === 'su') {
      return 'Already running with root sudo privileges for this tab.';
    }

    const handler = commands[subCmd];
    if (!handler) {
      return `sudo: ${subCmd}: command not found`;
    }

    const result = handler(subArgs, ctx, true);
    if (typeof result === 'string') {
      return { output: result, isClearCommand: false };
    }
    return result;
  },
};

export function executeCommand(
  rawInput: string,
  registry: CommandRegister,
  ctx: CommandContext = { history: [] }
): ProcessResult {
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return { output: '', isClearCommand: false };
  }

  const parts = trimmed.split(/\s+/);
  const commandName = parts[0].toLowerCase();
  const args = parts.slice(1);

  if (commandName === 'clear') {
    return { output: '', isClearCommand: true };
  }

  const handler = registry[commandName];
  if (handler) {
    const result = handler(args, ctx, false);
    if (typeof result === 'string') {
      return { output: result, isClearCommand: false };
    }
    return result;
  }

  return {
    output: `bagi-sh: command not found: ${commandName}. Type 'help' for available commands.`,
    isClearCommand: false,
  };
}
