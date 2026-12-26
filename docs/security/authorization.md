# Authorization

The source of truth for who can do what. Every row ID maps to integration tests that include the ID in their name, for example `C1_ViewFullSheet_Peer_Returns403`. A change to this document and its tests ships in the same PR. Model rationale: [ADR-0009](../adr/0009-authorization-model.md).

All paths are relative to `/api/v1`. Browsers reach them through the BFF on `<web-host>`, which forwards them with the session's token. Desktop clients call `<api-host>` directly. The API enforces these rules either way. For browsers, the **Anon** column means no session: the BFF returns `401` before the request reaches the API.

## Principles

1. Every endpoint requires authentication unless this document marks it **Public**.
2. The caller's identity comes only from the validated token, never from the body, route or query.
3. **Load → work out the relationship → check → act.** List queries filter by the caller inside the database query.
4. Campaign roles are looked up on every request, never carried in tokens.
5. `404` when the caller may not know the resource exists. `403` when they may know but can't act.
6. Separate DTOs per audience. The client never hides fields as a security measure.
7. Invite tokens are random (256-bit), stored hashed, expiring, revocable, and only allow joining.
8. All checks go through one Application-layer authorization service. Endpoints contain no authorization logic.
9. Data is loaded only through caller-scoped interfaces that require the authenticated `Caller`. Crossing the caller boundary requires `ISystemDataAccess`, and only allowlisted handlers may use it ([ADR-0019](../adr/0019-caller-scoped-data-access-instead-of-rls.md)).

## Roles and relationships

- **Site role:** `ContentAdmin`, an identity provider app role carried in the token. Phase 2.
- **Campaign roles:** `GM` (exactly one per campaign) and `Player`. Stored as memberships.

**Caller → character.** Checked in this order; the first match wins:

| Relationship | Condition |
|---|---|
| Owner | `character.OwnerId == caller` |
| GM | The character is in a campaign, and the caller is its GM |
| Peer | The character is in a campaign, and the caller is a Player in it |
| Stranger | Any other authenticated caller, including members of other campaigns and former members |
| Anon | No valid token |

**Caller → campaign:** GM, Player, NonMember or Anon.

## Account

| ID | Action | Endpoint | Authenticated | Anon |
|---|---|---|---|---|
| A1 | Get profile (created on first call) | `GET /me` | 200 | 401 |
| A2 | Delete account | `DELETE /me` | 204, or 409 (see [account deletion](#account-deletion)) | 401 |
| A3 | Create character | `POST /characters` | 201 standalone, caller is owner | 401 |
| A4 | List own characters | `GET /characters` | 200, only owned characters | 401 |
| A5 | Create campaign | `POST /campaigns` | 201, caller becomes GM | 401 |
| A6 | List own campaigns | `GET /campaigns` | 200, only campaigns the caller belongs to | 401 |

## Characters

| ID | Action | Endpoint | Owner | GM | Peer | Stranger | Anon |
|---|---|---|---|---|---|---|---|
| C1 | View full sheet | `GET /characters/{id}` | 200 | 200 | 403 | 404 | 401 |
| C2 | Edit | `PATCH /characters/{id}` | 200 | 200 | 403 | 404 | 401 |
| C3 | Delete | `DELETE /characters/{id}` | 204 | 403 | 403 | 404 | 401 |
| C4 | Remove from campaign | `DELETE /campaigns/{cid}/characters/{id}` | 204 | 204 | 403 | 404 | 401 |

## Campaigns

| ID | Action | Endpoint | GM | Player | NonMember | Anon |
|---|---|---|---|---|---|---|
| K1 | View campaign | `GET /campaigns/{id}` | 200 | 200 | 404 | 401 |
| K2 | View roster (summaries) | `GET /campaigns/{id}/characters` | 200 | 200 | 404 | 401 |
| K3 | Edit campaign | `PATCH /campaigns/{id}` | 200 | 403 | 404 | 401 |
| K4 | Delete campaign | `DELETE /campaigns/{id}` | 204 | 403 | 404 | 401 |
| K5 | Create invite | `POST /campaigns/{id}/invites` | 201 | 403 | 404 | 401 |
| K6 | List invites | `GET /campaigns/{id}/invites` | 200 | 403 | 404 | 401 |
| K7 | Revoke invite | `DELETE /campaigns/{id}/invites/{inviteId}` | 204 | 403 | 404 | 401 |
| K8 | Transfer GM | `POST /campaigns/{id}/transfer` | 200 | 403 | 404 | 401 |
| K9 | Remove player | `DELETE /campaigns/{id}/members/{userId}` | 204 | 403 | 404 | 401 |
| K10 | Leave | `DELETE /campaigns/{id}/members/me` | 409 | 204 | 404 | 401 |
| K11 | Attach own character | `POST /campaigns/{id}/characters` | 201 | 201 | 404 | 401 |

- **Roster summary fields:** `id`, `name`, `species`, `class`, `currentHealth`, `ownerDisplayName`. Exactly these.
- **K8:** the target must be a current Player (otherwise `400`). The former GM becomes a Player.
- **K9 and K10:** the departing user's characters become standalone.
- **K10:** the GM gets `409` and must transfer first.
- **K11:** the caller must own the character (otherwise `404`), and it must be standalone (otherwise `409`). Several characters per member are allowed.

## Invites

| ID | Action | Endpoint | Result |
|---|---|---|---|
| I1 | Preview | `GET /invites/{token}` | Authenticated: 200 with campaign name and GM display name. Invalid, expired or revoked: 404 |
| I2 | Accept | `POST /invites/{token}/accept` | NonMember: 201, joins as Player. Already a member: 200, no change. Invalid: 404 |

Invites expire after 7 days by default and can be used multiple times until they expire or are revoked.

## Public and administrative

| ID | Action | Endpoint | Result |
|---|---|---|---|
| R1 | Read rules and content | `GET /rules/**`, `GET /content/**` | **Public.** 200, never touches the database |
| R2 | Change content *(phase 2)* | `/admin/content/**` | ContentAdmin: 2xx. Other authenticated: 403. Anon: 401 |
| H1 | Liveness | `GET /health/live` | **Public.** Never touches the database |

## Lifecycle and edge cases

| ID | Scenario | Expected |
|---|---|---|
| E1 | GM removes a character, then requests it | 404 |
| E2 | After a GM transfer | Former GM: C1 on another player's character → 403, K5 → 403. New GM: 200, 201 |
| E3 | A player leaves | Their characters are standalone and gone from the roster. K1 for the former member → 404 |
| E4 | Campaign deleted | Characters still exist with `CampaignId = null`, and the owner can view them |
| E5 | The owner is also the campaign's GM | C3 → 204 |
| E6 | Same GM runs campaigns A and B; caller is a Player in A only | B's characters → 404 |
| E7 | Body contains `ownerId` or `userId` | 400 (unknown property). Ownership unchanged |
| E8 | User A lists characters | User B's characters never appear |
| E9 | Expired, revoked or tampered invite | 404 with an identical body in each case |
| E10 | Attach an already-attached character / someone else's character | 409 / 404 |
| E11 | Stale / missing `If-Match` on C2 | 412 / 428 |
| E12 | Transfer GM to a non-member | 400 |
| E13 | Token with wrong audience, wrong issuer or expired | 401 |
| E14 | Peer reads the roster | The summary JSON has exactly the allowed property names |
| E15 | Delete account while GM of a campaign with other members | 409, listing those campaigns |
| E16 | GM removes a player | That player's characters are standalone. K1 for them → 404 |

## Account deletion

1. If the user is GM of any campaign **with other members** → `409`, listing those campaigns.
2. Delete campaigns where the user is the only member.
3. Delete the user's characters, removing them from any rosters.
4. Delete the user's memberships and the `User` record.
5. The identity provider account isn't deleted. Signing in again creates a new, empty profile.
