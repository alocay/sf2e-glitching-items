# Glitching Items

Automates the Starfinder 2e **glitching** condition on equipment. Give an item the Glitching trait and a glitching value, and each time it's used the module rolls the DC (5 + glitching value) flat check in chat.

**Requires:** Foundry VTT v12–v14 and the SF2e system.

## Install

In Foundry, go to **Add-on Modules → Install Module** and paste this manifest URL:

```
https://github.com/alocay/sf2e-glitching-items/releases/latest/download/module.json
```

## How to use

### 1. Tag the item

Add the **Glitching** trait to the item. The module adds it to the weapon, shield and equipment trait lists. Consumables and armor get it too.

![A frag grenade with the Glitching trait](images/gltiched_item.png)

The item sheet then shows a glitching value control at the bottom of the item summary column, under Price:

![The Glitching value control under Price in the item summary](images/item_summary.png)

The value starts at 1 and can be any number from 1 up, so effects like Amplify Glitch (+2 or +4) or Manipulate Glitch (±1) can be applied directly. Setting it to 0 (or pressing − at 1) removes the Glitching trait. Only the item's owners and the GM can change it.

The item's name shows the value automatically, e.g. `Laser Rifle (Commercial) (Glitching 2)`, and updates when the value changes or the trait is removed.

Items tagged with the Glitching 1–5 traits from older versions are converted to the Glitching trait with the same value when the GM loads the world, or when they're created (e.g. dragged in from a compendium).

### 2. Use the item

When the item posts a chat card (a Strike, Area Fire, an activation), the module rolls the flat check and posts the result:

| Result | Effect |
|---|---|
| Critical success | Works normally, and the glitching value drops by 1. |
| Success | Works normally. |
| Failure | Item penalty equal to the glitching value on checks and DCs for this use. |
| Critical failure | The item doesn't function, and the actions are lost. |

The result is applied to the item's card:

- **Failure:** the DCs on the card drop by the glitching value: the save DC of an Area Fire or Auto-Fire card (e.g. `Save DC 15 basic Reflex (Glitching −1)`), and any check links from the item. Targets roll against the lower DC.
- **Critical failure:** the item's save, damage, healing and check buttons on the card are hidden from players. The GM still sees them, outlined, in case they want to override the result.
- **Critical failure on a consumable:** it's used up. The check card says "X has been consumed.", and the GM gets a **Restore** button to put it back. A consumable the system already used up (e.g. a Medpatch) isn't taken twice.

![A critical failure on a frag grenade, with the Restore button](images/crit_failure_restore.png)

Restore works any time while the check card is in chat. It adds 1 back to the stack, or recreates the item if it was the last one.

A Strike's attack is already rolled when the check happens, so apply its penalty however your group sees fit.

### Roll Glitch Check button

When an item's check is posted to chat (e.g. a glitching keypad lock's `DC 20 Computers`), it isn't a use, so nothing rolls by itself. The card gets a **Roll Glitch Check** button instead. Anyone can click it, once per card. The result is applied to that card the same way: a failure lowers the DC, a critical failure hides the check from players, and a critical success lowers the item's glitching value.

![A keypad lock's check in chat, with the Roll Glitch Check button](images/item_use_roll_glitch_button.png)

The check uses the item's glitching value. A check written by hand with no item behind it uses the value in its traits, e.g. `@Check[computers|dc:20|traits:glitching-3]` uses 3, and a plain `traits:glitching` uses 1.

### What counts as a use

- Every attack roll gets a check.
- Raising a glitching shield (Raise a Shield) gets a check.
- Damage rolls never get a check. They're part of the Strike or Area Fire that already got one.
- Saves against the item, damage taken by targets, and cards posted by other creatures are ignored.
- Posting an item to chat just to show its description isn't a use.

### Shields

Raise a Shield rolls the check when the shield is raised. With **Apply glitch results to cards** on:

- **Failure:** an item penalty to AC equal to the glitching value, until the shield is lowered.
- **Critical failure:** the shield is lowered again; it isn't raised.
- **Critical success:** the shield's glitching value drops by 1.

### Critical success

The glitching value drops by 1: Glitching 2 becomes Glitching 1, and at Glitching 1 the Glitching trait is removed.

- **Single item:** the item itself is lowered.
- **Stack of reusable items:** the used one is split off into its own stack with the lower value. The rest stay glitching.

### Limitations

- The check is rolled after the attack card appears, so adjust a Strike's attack by hand on a failure or critical failure.
- Changing a card made by another player needs the GM online (or that player).
- Shield Block doesn't roll a check.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Apply glitch results to cards | On | Failure lowers the DCs on the item's card; critical failure hides the item's buttons from players (GM still sees them). Off: results are only posted in chat. |
| Consume on crit failures | On | A critical failure uses up a consumable (grenade), with a GM-only Restore button on the check card. Works whatever the setting above is. Off: the grenade stays. A Medpatch is still used up by the system, so its Restore button still appears. |

## Macro API

```js
const api = game.modules.get("sf2e-glitching-items").api;
api.getGlitch(item);          // the item's glitching value, 0 if it isn't glitching
api.setGlitch(item, 4);       // set the value (0 removes the Glitching trait)
api.adjustGlitch(item, 2);    // raise by 2 (adds the trait if needed); use a negative number to lower
```

## License

MIT
