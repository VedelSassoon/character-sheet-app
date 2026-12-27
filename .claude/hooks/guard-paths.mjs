// Before file edits: each subagent writes only to its own paths.
import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { isMain, runHook } from './hook-io.mjs';
import { isRole, writablePaths } from './roles.mjs';

/** Resolves symlinks in the part of the path that exists, so a link can't lead out of an allowed folder. */
function realPath(path) {
  if (existsSync(path)) return realpathSync(path);
  const parent = dirname(path);
  return parent === path ? path : join(realPath(parent), basename(path));
}

/** The checkout that contains the path: the repository, or a worktree of it. */
function checkoutRoot(path) {
  for (let dir = dirname(path); dir !== dirname(dir); dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir;
  }
  return null;
}

export function checkPath({ agent_type: agent, tool_input: input, cwd }) {
  if (!isRole(agent)) return null;

  const path = realPath(resolve(cwd ?? process.cwd(), input.file_path ?? input.notebook_path));
  const root = checkoutRoot(path);
  const inside = root && relative(root, path).split(sep).join('/');
  const allowed = writablePaths[agent];
  if (inside && allowed.some((prefix) => inside.startsWith(prefix))) return null;

  return `${agent} may write only to: ${allowed.join(', ') || 'nothing (read-only)'}. Blocked: ${path}. Report the change you need instead.`;
}

if (isMain(import.meta.url)) runHook(checkPath);
