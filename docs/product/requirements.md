# Requirements

IDs are stable. Specs, tests and ADRs refer to them.

## Functional requirements

### Accounts
| ID | Requirement |
|---|---|
| FR-ACC-1 | Users sign up and sign in through the external identity provider. The application never handles passwords |
| FR-ACC-2 | An application profile is created automatically on first sign-in |
| FR-ACC-3 | Users can delete their account. This removes all their application data. The identity provider account is kept |
| FR-ACC-4 | Account deletion is blocked while the user is GM of a campaign that has other members, until they transfer GM or delete the campaign |

### Characters
| ID | Requirement |
|---|---|
| FR-CHR-1 | Users can create characters. A new character is standalone |
| FR-CHR-2 | A character belongs to exactly one owner, permanently, and to at most one campaign |
| FR-CHR-3 | The owner and the campaign's GM can view and edit the full sheet |
| FR-CHR-4 | Only the owner can delete a character |
| FR-CHR-5 | Calculated values (totals, derived stats) are computed by the server. Clients don't reimplement the rules |
| FR-CHR-6 | Simultaneous edits are detected. The later save is rejected with a conflict, and the user is told someone else changed the sheet |

### Campaigns
| ID | Requirement |
|---|---|
| FR-CMP-1 | Any user can create a campaign and becomes its GM |
| FR-CMP-2 | A campaign has exactly one GM. The GM can transfer the role to a current player, and the former GM becomes a player |
| FR-CMP-3 | The GM can create, list and revoke invite links. Links expire. A link only lets someone join as a player |
| FR-CMP-4 | Joining: open link → sign in → join as player → attach existing characters or create a new one |
| FR-CMP-5 | Members, including the GM, can attach several of their own standalone characters |
| FR-CMP-6 | The owner or the GM can remove a character from a campaign. It goes back to its owner as a standalone character |
| FR-CMP-7 | The GM can remove a player. A player can leave. Their characters become standalone |
| FR-CMP-8 | Deleting a campaign makes all its characters standalone. Characters are never deleted as a side effect |
| FR-CMP-9 | Members see a roster of the campaign's characters as summaries |

### Rules and content
| ID | Requirement |
|---|---|
| FR-REF-1 | Rules text and the content catalog are publicly readable without an account |
| FR-REF-2 | Reading rules and content must not depend on the database being available |
| FR-REF-3 *(phase 2)* | Content administrators can add, edit and retire content without a software release |
| FR-REF-4 *(phase 2)* | Content changes apply live: characters referencing an entry see its current values |
| FR-REF-5 *(phase 2)* | Content that characters reference can be retired but not deleted |

## Non-functional requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-SEC-1 | Security | OWASP ASVS Level 1 as the baseline for authentication, access control and input handling |
| NFR-SEC-2 | Security | Every endpoint requires authentication unless explicitly designated public |
| NFR-SEC-3 | Security | No long-lived secrets in the application or the pipeline. Workload identity and federation only. Sole permitted exception: the BFF's identity-provider client certificate, held in Key Vault and rotated, if managed-identity federation is unavailable |
| NFR-SEC-4 | Security | Every authorization rule has an automated integration test ([authorization](../security/authorization.md)) |
| NFR-SEC-5 | Security | Browsers never receive access or refresh tokens. Browser sessions are `HttpOnly` cookies issued by the backend-for-frontend |
| NFR-PRV-1 | Privacy | Store only the minimum personal data: identity provider object ID and display name. No email addresses |
| NFR-PRV-2 | Privacy | Logs and telemetry contain no tokens, emails or request bodies |
| NFR-AVL-1 | Availability | Best effort in a single region. No SLA |
| NFR-AVL-2 | Availability | After idle periods, the first request may take up to about 60 s while compute and database resume. The UI must show a waiting state, not an error |
| NFR-AVL-3 | Availability | Rules and content reference stays available when the database is paused or its monthly compute allowance is used up |
| NFR-PRF-1 | Performance | Warm API reads: p95 under 300 ms |
| NFR-REC-1 | Recovery | RPO ≤ 15 minutes (database point-in-time restore). RTO ≤ 24 hours |
| NFR-CST-1 | Cost | Operating budget hard ceiling of **$5/month**, target **$0/month** at expected load. Budget alerts at $1 and $5 |
| NFR-CST-2 | Cost | Compute and data services must be consumption-billed or free-tier. No fixed-price resources without an ADR |
| NFR-SCL-1 | Scale | Designed for under 100 monthly active users and low concurrency. Scaling beyond that requires revisiting NFR-CST-1 |
| NFR-ACC-1 | Accessibility | The web UI meets WCAG 2.2 AA |
| NFR-CMP-1 | Compatibility | Current and previous major version of evergreen browsers |
| NFR-OBS-1 | Observability | Traces, metrics and logs correlated from browser request to database call, within a daily ingestion cap |
| NFR-MNT-1 | Maintainability | Architectural layer rules are enforced by automated tests |
