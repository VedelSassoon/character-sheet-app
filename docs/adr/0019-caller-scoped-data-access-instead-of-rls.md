# ADR-0019: Caller-scoped data access instead of row-level security

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

The main data-exposure risk is a query that forgets to scope its results to the caller (threat T5, IDOR). SQL Server Row-Level Security (RLS) could enforce scoping in the database as defense in depth. The authorization model, though, is relationship-based (Owner, GM, Peer, Stranger). It distinguishes full sheets from summaries and `403` from `404`. And it includes deliberate cross-user operations: accepting an invite, first-sign-in provisioning, account deletion.

## Decision drivers

- No unscoped data access can reach production
- One authoritative copy of the authorization rules
- Exceptions to scoping are explicit and reviewable
- Low ongoing maintenance for engineers and agents

## Considered options

1. Caller-scoped data access in the application, enforced by architecture tests
2. SQL Server Row-Level Security, with the caller set through `SESSION_CONTEXT`
3. EF Core global query filters

## Decision outcome

Chosen option: **caller-scoped data access in the application**, because it enforces the same guarantee as RLS at build time, keeps the rules in one place, and makes every exception an allowlisted, named code path.

**1. `Caller` type**
- An Application-layer type that only the authentication pipeline can construct, after token validation and user resolution. Request values can't be turned into a `Caller`.

**2. Caller-scoped queries**
- Interfaces marked `[CallerScoped]`, such as `ICharacterQueries` and `ICampaignQueries`, require a `Caller` on every method.
- Implementations work out the caller's relationship in the same query that loads the data.
- They return nothing for Strangers, which becomes a `404`.

**3. System access**
- Operations that legitimately cross the caller boundary use `ISystemDataAccess`, whose methods are named for their purpose.
- Only allowlisted handlers may depend on it: `AcceptInviteHandler`, `ProvisionUserHandler` and `DeleteAccountHandler`.

**4. Persistence boundary**
- Only `Game.Infrastructure` references the `DbContext`.

**Rejected alternatives**
- **RLS:**
  - It controls row visibility only, so the summary-vs-full, `403`-vs-`404` and action-level rules would stay in C#. The logic would be duplicated in T-SQL, not replaced.
  - Cross-user operations and data fixes in migrations would need bypass predicates, because RLS also applies to `db_owner`.
  - Every permission change would touch two languages.
- **Global query filters:** they can't express relationship logic cleanly, and any query can turn them off with `IgnoreQueryFilters()`. They aren't a security boundary.

### Consequences

- Good, because a forgotten filter is a build failure, not a production incident. The rules exist once, and bypasses need a reviewed allowlist change.
- Good, because the "load → relationship → check → act" flow is built into the interfaces, not left to convention.
- Bad, because the guarantee covers only access through the API. Direct database access by humans or other systems isn't scoped. Today only the API identity and the `sql-admins` group can reach the data.

### Confirmation

Architecture tests ([ADR-0015](0015-testing-strategy.md)):
1. `Game.Api` and `Game.Application` have no dependency on the persistence namespace or `DbContext`.
2. Every method on a `[CallerScoped]` interface has a `Caller` parameter.
3. Only allowlisted handlers depend on `ISystemDataAccess`.

The permission-matrix integration tests prove the scoping is correct.

### Revisit when

- Any consumer other than the API reads the database directly (reporting, analytics, a second service).
- A tenant-like isolation boundary is introduced (for example, organizations).
- A compliance requirement demands database-enforced isolation.
