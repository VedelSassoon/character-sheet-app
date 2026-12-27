import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { checksFor } from './check-build.mjs';
import { checkPath } from './guard-paths.mjs';
import { checkScript } from './guard-shell.mjs';
import { writablePaths } from './roles.mjs';

const root = resolve(import.meta.dirname, '../..');

const blocked = [
  'terraform apply',
  'terraform -chdir=infra/main destroy -auto-approve',
  'cd infra && terraform state list',
  'terraform init',
  'sh -c "terraform apply"',
  "bash -lc 'cd infra; az login'",
  'echo $(az account show)',
  'echo "`az account show`"',
  'env FOO=1 az group list',
  'FOO=1 /opt/homebrew/bin/az group list',
  'echo x | xargs -n 1 terraform import',
  'find . -name x -exec terraform apply {} \\;',
  'eval "terraform apply"',
  'bash <<EOF\nterraform apply\nEOF',
  'if true; then az login; fi',
  'gh secret set X',
  'git push --force',
  'git push -f origin feat/x',
  'git push --force-with-lease',
  'git push origin main',
  'git push origin HEAD:main',
  'git -C . push origin +feat/x',
  'git add -f .env',
  'git add --force _local',
  'git add -Af',
  'git commit --no-verify -m x',
  'git commit -nm x',
  'cat .env',
  'cat infra/terraform.tfstate',
  'dotnet ef database update',
];
for (const command of blocked) {
  test(`shell guard blocks: ${command}`, () => assert.ok(checkScript(command)));
}

const allowed = [
  'terraform fmt -check -recursive infra',
  'terraform init -backend=false',
  'git commit -m "docs: explain why terraform apply and az login are blocked"',
  "git commit -F - <<'EOF'\nterraform apply\nEOF",
  'git push -u origin feat/maintenance',
  'git add -A',
  'grep -rn "az login" docs',
  'dotnet test --solution Game.slnx 2>&1 | tail -5',
  'dotnet ef migrations add AddCampaigns',
  'echo hi > notes.txt',
  '# terraform apply',
];
for (const command of allowed) {
  test(`shell guard allows: ${command}`, () => assert.equal(checkScript(command), null));
}

test('subagents cannot write files through the shell', () => {
  for (const command of ['echo x > tests/a.cs', 'sed -i "" s/a/b/ a.cs', 'cat a | tee b', 'sh -c "rm a"', 'echo x &> a']) {
    assert.ok(checkScript(command, 'api-dev'), command);
  }
  assert.equal(checkScript('dotnet test 2>&1 >/dev/null', 'api-dev'), null);
  assert.equal(checkScript('dotnet build 2>/dev/null', 'api-dev'), null);
});

test('the security reviewer runs only read-only git', () => {
  assert.equal(checkScript('git diff main...HEAD', 'security-reviewer'), null);
  for (const command of ['git checkout main', 'git diff --output=x', 'dotnet build', 'git diff | sh']) {
    assert.ok(checkScript(command, 'security-reviewer'), command);
  }
});

const paths = [
  ['test-writer', 'tests/Game.Bff.Tests/New.cs', true],
  ['test-writer', 'src/Game.Api/Program.cs', false],
  ['api-dev', 'src/Game.Api/New/Endpoint.cs', true],
  ['api-dev', 'tests/Game.Bff.Tests/BffRoutesTests.cs', false],
  ['api-dev', 'src/Game.Api/../../tests/x.cs', false],
  ['api-dev', 'src/Game.ApiOther/x.cs', false],
  ['domain-dev', 'tests/Game.Domain.Tests/x.cs', true],
  ['web-dev', '.claude/settings.json', false],
  ['security-reviewer', 'docs/x.md', false],
  ['api-dev', '/etc/x', false],
  [undefined, 'CLAUDE.md', true],
  ['general-purpose', 'CLAUDE.md', true],
];
for (const [agent, path, ok] of paths) {
  test(`path guard ${ok ? 'allows' : 'blocks'} ${agent ?? 'main session'}: ${path}`, () => {
    const reason = checkPath({ agent_type: agent, cwd: root, tool_input: { file_path: path.startsWith('/') ? path : `${root}/${path}` } });
    assert.equal(reason === null, ok, reason ?? 'allowed');
  });
}

test('hooks block with exit code 2, and fail closed on bad input', () => {
  const run = (hook, input) => spawnSync('node', [join(import.meta.dirname, hook)], { input }).status;
  assert.equal(run('guard-shell.mjs', JSON.stringify({ tool_input: { command: 'az login' } })), 2);
  assert.equal(run('guard-shell.mjs', JSON.stringify({ tool_input: { command: 'ls' } })), 0);
  assert.equal(run('guard-shell.mjs', 'not json'), 2);
  assert.equal(run('guard-paths.mjs', '{"agent_type":"web-dev","tool_input":{}}'), 2);
});

test('the stop check builds only what changed', () => {
  assert.deepEqual(checksFor(' M docs/README.md\n').map((c) => c.command), []);
  assert.deepEqual(checksFor(' M src/Game.Api/Program.cs\n').map((c) => c.command), ['dotnet']);
  assert.deepEqual(checksFor('?? src/web/src/a.ts\n').map((c) => c.command), ['npm']);
});

test('every agent definition has a path rule, and every rule an agent', () => {
  const agents = readdirSync(join(root, '.claude/agents')).map((file) => file.replace(/\.md$/, ''));
  assert.deepEqual(agents.sort(), Object.keys(writablePaths).sort());
});
