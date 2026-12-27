---
name: build-feature
description: Build a feature with the project's agents, from spec to pull request. Started only by a maintainer.
argument-hint: <feature or work item>
disable-model-invocation: true
---

# Build a feature

Feature: $ARGUMENTS

You are the orchestrator. Starting this skill is the maintainer's request to use the project's agents.

- **Delegate.** Don't write the spec, tests or feature code yourself. You may edit only what no agent owns, such as `Directory.Packages.props`, `Game.slnx`, a new project file, generated files and current-state docs.
- **Brief each agent fully.** It doesn't see this conversation. Give it the spec path, the requirement and authorization row IDs, what earlier agents changed, and what it must deliver.
- **Check results, not claims.** Run the scripts yourself after each step.
- **Stop and ask** if an agent reports an ambiguity, a gap in the game rules, or a conflict with the docs. Never fill the gap.
- Run agents one at a time in the same checkout. Run them in parallel only in separate worktrees, on work that shares no files.

## Step 1 — Prepare

If the feature is empty or unclear, ask. If it's no larger than a single endpoint, suggest the `add-endpoint` skill instead and let the maintainer choose. Start from a clean working tree, on a new `feat/<name>` branch from an up-to-date `main`.

## Step 2 — Spec

Send `spec-writer` the feature and its requirement IDs. Then show the maintainer the spec's path, a short summary, the affected authorization rows and every open question.

**Stop here until the maintainer approves the spec.** Send changes back to `spec-writer`. Once it's approved, commit it. If it changes permissions, update `docs/security/authorization.md` as approved in the same commit.

## Step 3 — Failing tests

Send `test-writer` the approved spec. Check that:
- every affected authorization cell and acceptance criterion has a test
- the tests fail because the behavior is missing. Not compiling is fine only if the missing types are ones the spec calls for

Commit the tests and note the commit as `<tests-commit>`.

## Step 4 — Implementation

Use only the agents the spec needs, in this order: `infra-dev` or `pipeline-dev` if the feature needs them, `domain-dev`, `api-dev`, `web-dev`. After each one, run the script for its area (`scripts/dotnet.sh`, `scripts/web.sh` or `scripts/lint.sh`). Before the last agent, tests for later layers may still fail. Commit after each agent.

Then confirm that the tests weren't changed to fit the code:

```bash
git diff --stat <tests-commit> -- tests ':(exclude)tests/Game.Domain.Tests' ':(exclude)**/packages.lock.json'
```

This must show nothing, unless `test-writer` made the change. If an implementer says a test is wrong, compare it with the spec. If the test is wrong, `test-writer` fixes it. If the spec is wrong, ask the maintainer.

## Step 5 — Review

Send `security-reviewer` the branch, and run the `code-review` skill on it. Send each real finding to the agent that owns the code. A missing test goes to `test-writer` first. Review again after fixes. If findings remain after three rounds, stop and report them.

## Step 6 — Finish

1. Run all four scripts: `dotnet.sh`, `web.sh`, `lint.sh` and `security.sh`. Never skip or weaken a test to get to green.
2. Work through the definition of done in `docs/engineering/development-process.md`.
3. Add an entry to `docs/engineering/agent-retrospectives.md`, creating it if needed: the agents that ran, the defects found, where the maintainer stepped in, and suggested changes to agents, skills or hooks. Suggest those changes. Don't make them here.
4. Commit, push the branch and open a PR to `main` that links the spec and requirement IDs. Never merge it.
5. Report the PR link, files changed, commands run with their results, anything skipped, and open questions.
