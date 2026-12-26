# Product overview

## Purpose

A web application for a sci-fi d20 tabletop role-playing game. It replaces paper character sheets:
- players keep their characters' stats, inventory and money in one place
- gamemasters see and manage every character in their campaign
- anyone can look up the rules

The server calculates game values, so every client shows the same, correct numbers.

## Users

| Persona | Needs |
|---|---|
| **Visitor** | Browse rules and the content catalog without an account |
| **Player** | Create and maintain characters. Join campaigns. See a summary of fellow players' characters |
| **Gamemaster (GM)** | Run a campaign: invite players, see and edit every character in it, manage membership, hand the campaign to another GM |
| **Content administrator** *(phase 2)* | Add, edit and retire game content (weapons, powers, items, species, classes, rules text) without a software release |

A single account can be a GM in one campaign and a player in another. Roles belong to a campaign, not to the account.

## Scope

**Phase 1 (MVP)**
- Accounts: sign-up, sign-in, profile, account deletion
- Characters: create, view, edit, delete
- Campaigns: create, invite links, join, attach characters, remove characters, leave, remove players, transfer GM, delete
- Public rules and content reference
- Conflict detection for simultaneous edits

**Phase 2**
- Content administration
- React web client
- End-to-end test suite

**Phase 3**
- Native desktop clients, online only

**Out of scope**
- Live combat tracking. Turn rules are reference text, and sheets track current values only.
- Offline use and sync
- Transferring a character to another account
- Multiple GMs per campaign
- Campaign-specific (homebrew) content

## Glossary

| Term | Meaning |
|---|---|
| **Account / user** | A signed-in person. Identified internally by `UserId` |
| **Character** | A sheet owned by exactly one user. Either standalone or attached to one campaign |
| **Campaign** | A group run by one GM, with any number of players |
| **GM** | The campaign role with full control of the campaign and full edit rights on its characters |
| **Player** | The campaign role of a member who isn't the GM |
| **Invite link** | A random, expiring, revocable link that lets someone join a campaign as a player |
| **Core rules** | Fixed game mechanics implemented in code: damage types, attack resolution, armor and shields |
| **Content** | Data entries built on the core rules (weapons, powers, items, species, classes, rules text). Editable without a release |
| **Summary** | The limited character view shown to other players: name, species, class, current health, owner's display name |
