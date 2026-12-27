// At stop: a fast build of whatever changed. A failure goes back to the agent once.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isMain, runHook } from './hook-io.mjs';

// The test writer's tests come before the code they call, so they may not compile yet. The other two write no code.
const skipped = new Set(['test-writer', 'spec-writer', 'security-reviewer']);

/** Picks the checks to run from the output of git status --porcelain. */
export function checksFor(status) {
  const paths = status.split('\n').map((line) => line.slice(3));
  const checks = [];
  if (paths.some((path) => /\.(cs|csproj|props|targets|slnx)"?$|(^|\/)global\.json$/.test(path))) {
    checks.push({ command: 'dotnet', args: ['build', 'Game.slnx', '-v', 'quiet', '-nologo'], cwd: '.' });
  }
  if (paths.some((path) => path.startsWith('src/web/'))) {
    checks.push({ command: 'npm', args: ['run', '-s', 'typecheck'], cwd: 'src/web' });
  }
  return checks;
}

function check({ agent_type: agent, stop_hook_active: retrying, cwd }) {
  if (retrying || skipped.has(agent)) return null;
  const git = (...args) => spawnSync('git', args, { cwd, encoding: 'utf8' }).stdout ?? '';
  const root = git('rev-parse', '--show-toplevel').trim();
  if (!existsSync(join(root, 'Game.slnx'))) return null;

  for (const { command, args, cwd: dir } of checksFor(git('-C', root, 'status', '--porcelain', '-uall'))) {
    if (dir === 'src/web' && !existsSync(join(root, dir, 'node_modules'))) continue;
    const result = spawnSync(command, args, { cwd: join(root, dir), encoding: 'utf8' });
    if (result.status !== 0) {
      const output = `${result.stdout ?? ''}${result.stderr ?? ''}${result.error?.message ?? ''}`;
      return `${command} ${args.join(' ')} failed:\n${output.slice(-4000)}`;
    }
  }
  return null;
}

if (isMain(import.meta.url)) runHook(check);
