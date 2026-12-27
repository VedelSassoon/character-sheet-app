import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function isMain(moduleUrl) {
  return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(moduleUrl));
}

/** Runs a check that returns a reason to block, or null. Exit code 2 blocks and shows the reason to the agent. */
export function runHook(check) {
  let reason;
  try {
    reason = check(JSON.parse(readFileSync(0, 'utf8')));
  } catch (error) {
    reason = `hook failed, so the action is blocked: ${error.message}`;
  }
  if (reason) {
    console.error(reason);
    process.exit(2);
  }
}
