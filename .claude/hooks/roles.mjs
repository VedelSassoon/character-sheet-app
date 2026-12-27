// What each subagent may write, from docs/engineering/ai-assisted-development.md.
// Paths are relative to the repository root. The main session has no entry, so it has no path limits.
export const writablePaths = {
  'spec-writer': ['docs/features/'],
  'test-writer': ['tests/'],
  'domain-dev': ['src/Game.Domain/', 'tests/Game.Domain.Tests/'],
  'api-dev': ['src/Game.Application/', 'src/Game.Infrastructure/', 'src/Game.Api/', 'src/Game.Bff/'],
  'web-dev': ['src/web/'],
  'infra-dev': ['infra/'],
  'pipeline-dev': ['.github/', 'scripts/'],
  'security-reviewer': [],
};

export function isRole(agentType) {
  return Object.hasOwn(writablePaths, agentType ?? '');
}
