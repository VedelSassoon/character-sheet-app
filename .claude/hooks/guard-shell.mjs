// Before shell commands: blocks destructive or credential-using commands, including wrapped forms.
// This catches mistakes, not a determined bypass. Branch rules, OIDC and CI are the real boundary.
import { basename } from 'node:path';
import { isMain, runHook } from './hook-io.mjs';
import { isRole } from './roles.mjs';

const shells = new Set(['sh', 'bash', 'zsh', 'dash']);
const wrappers = new Set(['sudo', 'env', 'command', 'exec', 'nohup', 'time', 'timeout', 'nice', 'xargs', 'builtin']);
const keywords = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', '{', '(']);
const fileWriters = new Set(['tee', 'cp', 'mv', 'rm', 'ln', 'dd', 'install', 'rsync', 'truncate', 'touch', 'patch']);
const reviewerGit = new Set(['diff', 'log', 'show', 'status', 'merge-base', 'rev-parse', 'ls-files', 'blame', 'grep']);

/** Splits a script into simple commands. Text inside quotes stays one word, so a commit message can't match a rule. */
export function parse(script) {
  const commands = [];
  const nested = [];
  let words = [];
  let word = null;
  let writesTo = [];
  let redirect = false;

  const endWord = () => {
    if (word === null) return;
    if (redirect) writesTo.push(word);
    else words.push(word);
    redirect = false;
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length || writesTo.length) commands.push({ words, writesTo });
    words = [];
    writesTo = [];
    redirect = false;
  };
  /** Reads a $(...) or `...` body starting after its opener. Returns the index of its closer. */
  const substitution = (start, close) => {
    let depth = 1;
    let i = start;
    for (; i < script.length; i++) {
      if (script[i] === '\\') i++;
      else if (script[i] === close && --depth === 0) break;
      else if (close === ')' && script[i] === '(') depth++;
    }
    nested.push(script.slice(start, i));
    word = `${word ?? ''}$()`;
    return i;
  };

  for (let i = 0; i < script.length; i++) {
    const c = script[i];
    if (c === "'") {
      const end = script.indexOf("'", i + 1);
      const stop = end < 0 ? script.length : end;
      word = (word ?? '') + script.slice(i + 1, stop);
      i = stop;
    } else if (c === '"') {
      word ??= '';
      for (i++; i < script.length && script[i] !== '"'; i++) {
        if (script[i] === '\\') word += script[++i] ?? '';
        else if (script[i] === '$' && script[i + 1] === '(') i = substitution(i + 2, ')');
        else if (script[i] === '`') i = substitution(i + 1, '`');
        else word += script[i];
      }
    } else if (c === '\\') {
      if (script[++i] !== '\n') word = (word ?? '') + (script[i] ?? '');
    } else if (c === '$' && script[i + 1] === '(') {
      i = substitution(i + 2, ')');
    } else if (c === '`') {
      i = substitution(i + 1, '`');
    } else if (c === '#' && word === null) {
      while (i + 1 < script.length && script[i + 1] !== '\n') i++;
    } else if (c === '>') {
      if (/^\d+$/.test(word ?? '')) word = null;
      endWord();
      while (['>', '|'].includes(script[i + 1])) i++;
      if (script[i + 1] === '&' && /[\d-]/.test(script[i + 2] ?? '')) i += 2;
      else redirect = true;
    } else if (c === '&' && script[i + 1] === '>') {
      endWord();
    } else if (';&|\n()'.includes(c)) {
      endCommand();
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      word = (word ?? '') + c;
    }
  }
  endCommand();
  return { commands, nested };
}

/** Removes heredoc bodies, which are data, and returns the ones that are fed to a shell. */
function splitHeredocs(script) {
  const scripts = [];
  const text = script.replace(
    /^(.*?)<<-?\s*(['"]?)([A-Za-z_]\w*)\2(.*)\n([\s\S]*?)^\s*\3\s*$/gm,
    (_, before, _quote, _tag, after, body) => {
      if (/(^|[\s;|&/])(ba|z|da)?sh\b/.test(`${before} ${after}`)) scripts.push(body);
      return `${before}${after}`;
    },
  );
  return { text, scripts };
}

function unwrap(words) {
  let rest = words;
  for (;;) {
    const name = basename(rest[0] ?? '');
    if (/^\w+=/.test(rest[0] ?? '') || keywords.has(name)) {
      rest = rest.slice(1);
    } else if (wrappers.has(name)) {
      rest = rest.slice(1);
      while (rest.length && /^(-|\w+=|\d+[smh]?$)/.test(rest[0])) rest = rest.slice(1);
    } else {
      return rest;
    }
  }
}

function checkWords(words) {
  const [name, ...args] = [basename(words[0] ?? ''), ...words.slice(1)];
  const has = (...options) => args.some((arg) => options.includes(arg));

  if (name === 'az') return 'Azure CLI commands run only in CI.';
  if (name === 'terraform') {
    const command = args.find((arg) => !arg.startsWith('-'));
    if (['apply', 'destroy', 'state', 'import', 'plan'].includes(command)) return `terraform ${command} runs only in CI.`;
    if (command === 'init' && !has('-backend=false')) return 'Use terraform init -backend=false. Only CI uses the real state.';
  }
  if (name === 'gh' && args[0] === 'secret') return 'This repository has no secrets. Ask a maintainer.';
  if (name === 'dotnet' && args.includes('ef') && args.includes('database') && has('update', 'drop')) {
    return 'Migrations are applied by the app in Development and by CI in production.';
  }
  if (name === 'git') return checkGit(args);
  if (args.some((arg) => /(^|\/)\.env(\.[^/]+)?$|\.tfstate(\.|$)/.test(arg)) && !['git', 'ls', 'rg', 'grep', 'find'].includes(name)) {
    return 'Environment files and Terraform state must not be read or changed.';
  }
  return null;
}

function checkGit(allArgs) {
  let args = allArgs;
  while (args[0]?.startsWith('-')) args = args.slice(['-C', '-c'].includes(args[0]) ? 2 : 1);
  const [command, ...rest] = args;
  const shortFlag = (letter) => rest.some((arg) => new RegExp(`^-[a-zA-Z]*${letter}`).test(arg));

  if (command === 'push') {
    if (shortFlag('f') || rest.some((arg) => arg.startsWith('--force') || arg.startsWith('+') || arg === '--mirror')) {
      return 'Force pushes are not allowed.';
    }
    if (rest.some((arg) => /^(.*:)?(refs\/heads\/)?main$/.test(arg))) return 'main changes only through pull requests.';
  }
  if (command === 'add' && (rest.includes('--force') || shortFlag('f'))) return 'Never add an ignored path.';
  if (command === 'commit' && (rest.includes('--no-verify') || shortFlag('n'))) {
    return 'The pre-commit privacy guard must run.';
  }
  return null;
}

/** Path guards see only the edit tools, so subagents may not write files through the shell. */
function checkRole(agent, words, writesTo) {
  const name = basename(words[0] ?? '');
  if (agent === 'security-reviewer') {
    const readOnlyGit = name === 'git' && reviewerGit.has(words[1]) && !words.some((word) => word.startsWith('--output'));
    if (!readOnlyGit || writesTo.length) return 'security-reviewer may run only read-only git commands.';
  }
  const inPlace = ['sed', 'perl', 'ruby'].includes(name) && words.some((word) => /^(-[a-zA-Z]*i|--in-place)/.test(word));
  if (fileWriters.has(name) || inPlace || writesTo.some((path) => path !== '/dev/null')) {
    return `${agent} must change files with the edit tools, so that the path guard applies.`;
  }
  return null;
}

export function checkScript(script, agent) {
  const { text, scripts } = splitHeredocs(script);
  const { commands, nested } = parse(text);

  for (const { words: raw, writesTo } of commands) {
    const words = unwrap(raw);
    const name = basename(words[0] ?? '');
    const reason = checkWords(words) ?? (isRole(agent) ? checkRole(agent, words, writesTo) : null);
    if (reason) return reason;

    if (shells.has(name)) {
      const flag = words.findIndex((word) => /^-[a-z]*c$/.test(word));
      if (flag > 0 && words[flag + 1]) scripts.push(words[flag + 1]);
    }
    if (name === 'eval') scripts.push(words.slice(1).join(' '));
    const exec = words.findIndex((word) => /^-(exec|execdir|ok)$/.test(word));
    if (exec > 0) {
      const execReason = checkWords(unwrap(words.slice(exec + 1)));
      if (execReason) return execReason;
    }
  }
  for (const inner of [...nested, ...scripts]) {
    const reason = checkScript(inner, agent);
    if (reason) return reason;
  }
  return null;
}

if (isMain(import.meta.url)) {
  runHook(({ tool_input: input, agent_type: agent }) => checkScript(input.command, agent));
}
