# Game rules specification

**Status:** Draft, incomplete. Open items are listed at the end. Don't implement rule math for an item until its open questions are resolved.

These are the **core rules**. They're implemented in code (`Game.Domain`) and change only through a software release. Weapons, powers, items, species and classes are **content** built on these rules ([ADR-0011](../adr/0011-game-content-as-data.md)).

## Character attributes

| Attribute | Description |
|---|---|
| Name | Character name |
| Age | Character age |
| Species | Ancestry, such as Human or Martian. Grants a set of skills |
| Class | Archetype, such as Gunner, Medic, Smuggler or Heavy. Grants a set of skills |
| Health | Damage the character can take before being killed |
| Armor | Damage armor can absorb before it's depleted |
| Armor Value | Amount by which armor reduces each qualifying hit, until armor is depleted |
| Shields | Damage shields can absorb before they're depleted |
| Shield Regen | Amount shields recover at the start of each turn, unless depleted |
| Speed | Movement per turn, in grid squares. Default 4 squares (20 ft; one square is 5 ft) |

## Damage types

| Type | Sources | Defended by |
|---|---|---|
| Physical | Physical and explosive attacks | Armor |
| Energy | Tech and magical attacks | Shields |

## Armor

- Reduces each Physical hit by the Armor Value while armor remains.
- Has a capacity and is depleted by the damage it absorbs.
- Doesn't regenerate on its own. It's repaired outside combat.

## Shields

- Absorb Energy hits completely while shields remain.
- Regenerate by Shield Regen at the start of each turn.
- Once depleted, shields can't recharge.

## Turn structure

Each combat turn has **one action** and **movement**.

**Actions:**

| Action | Effect |
|---|---|
| Attack | Roll d20 + the weapon's attack bonus. If the total beats the target's evasion, roll the weapon's damage dice |
| Use Power | Use a feature, cast a spell or activate a tech power |
| Use Object | Interact with an object carried by the character or nearby |
| Take Cover | Move into a position behind cover |

**Movement:** move up to the character's Speed in one go.

## Application scope

The application shows these rules as reference text and calculates sheet values. It does **not** track combat turns (see the [product overview](overview.md#scope)).

## Open questions

| # | Question |
|---|---|
| GR-1 | Is Explosive its own damage type, or part of Physical? |
| GR-2 | When an Energy hit exceeds the remaining shields, does the excess carry through to health? |
| GR-3 | Does armor lose the amount it blocked, or the full hit? |
| GR-4 | What restores shields once they're depleted? |
| GR-5 | Is movement separate from the one action, or can an action be traded for extra movement? |
| GR-6 | Does an attack that ties evasion hit? |
| GR-7 | Still to define: evasion, ability scores, skills, level, inventory rules, money, and which attributes have current and maximum values |
