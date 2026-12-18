import { test } from "node:test";
import assert from "node:assert/strict";
import { readGlitch, glitchChanges, migrateSource, syncedName, legacyValue, glitchUpdate } from "../scripts/glitch-data.js";

test("readGlitch: not glitching without a glitching trait", () => {
  assert.equal(readGlitch([], undefined), 0);
  assert.equal(readGlitch(["tech"], 4), 0);
});

test("readGlitch: trait with no valid flag counts as 1", () => {
  assert.equal(readGlitch(["glitching"], undefined), 1);
  assert.equal(readGlitch(["glitching"], "x"), 1);
  assert.equal(readGlitch(["glitching"], 0), 1);
  assert.equal(readGlitch(["glitching"], null), 1);
});

test("readGlitch: flag holds the value, with no upper limit", () => {
  assert.equal(readGlitch(["glitching"], 6), 6);
  assert.equal(readGlitch(["glitching"], 12), 12);
});

test("readGlitch: legacy traits give their value, highest wins", () => {
  assert.equal(readGlitch(["glitching-3"], undefined), 3);
  assert.equal(readGlitch(["glitching-1", "glitching-3"], undefined), 3);
  assert.equal(legacyValue(["tech"]), 0);
});

test("readGlitch: flag wins over a legacy trait", () => {
  assert.equal(readGlitch(["glitching-2"], 7), 7);
});

test("glitchChanges: sets the value and swaps legacy traits for the glitching trait", () => {
  assert.deepEqual(glitchChanges(["tech", "glitching-2"], 4), { traits: ["tech", "glitching"], value: 4 });
  assert.deepEqual(glitchChanges(["glitching", "tech"], 3), { traits: ["glitching", "tech"], value: 3 });
});

test("glitchChanges: zero or less removes glitching", () => {
  assert.deepEqual(glitchChanges(["glitching", "tech"], 0), { traits: ["tech"], value: null });
  assert.deepEqual(glitchChanges(["tech"], -2), { traits: ["tech"], value: null });
  assert.deepEqual(glitchChanges(["glitching-3", "tech"], 0), { traits: ["tech"], value: null });
});

test("glitchChanges: floors fractional values", () => {
  assert.equal(glitchChanges(["glitching"], 2.7).value, 2);
});

test("migrateSource: converts legacy traits to the trait plus flag", () => {
  assert.deepEqual(
    migrateSource({ system: { traits: { value: ["glitching-2", "tech"] } } }),
    { "system.traits.value": ["tech", "glitching"], "flags.sf2e-glitching-items.value": 2 }
  );
});

test("migrateSource: keeps an existing flag value", () => {
  const out = migrateSource({
    system: { traits: { value: ["glitching-2"] } },
    flags: { "sf2e-glitching-items": { value: 5 } }
  });
  assert.equal(out["flags.sf2e-glitching-items.value"], 5);
});

test("migrateSource: nothing to do for converted or trait-less items", () => {
  assert.equal(migrateSource({ system: { traits: { value: ["glitching"] } } }), null);
  assert.equal(migrateSource({ system: {} }), null);
  assert.equal(migrateSource({}), null);
});

test("syncedName: shows the value as a suffix", () => {
  assert.equal(syncedName("Battery (Glitching 2)", 6), "Battery (Glitching 6)");
  assert.equal(syncedName("Battery (Glitching)", 0), "Battery");
  assert.equal(syncedName("Battery", 1), "Battery (Glitching 1)");
});

test("glitchUpdate: builds the update from the item's source traits", () => {
  const source = { system: { traits: { value: ["tech", "glitching-2"] } } };
  assert.deepEqual(glitchUpdate(source, 5), {
    "system.traits.value": ["tech", "glitching"],
    "flags.sf2e-glitching-items.value": 5
  });
});

test("glitchUpdate: numeric strings are numbers, anything else is no update", () => {
  const source = { system: { traits: { value: ["glitching"] } } };
  assert.equal(glitchUpdate(source, "3")["flags.sf2e-glitching-items.value"], 3);
  assert.equal(glitchUpdate(source, undefined), null);
  assert.equal(glitchUpdate(source, "abc"), null);
  assert.equal(glitchUpdate(source, NaN), null);
});

import { isRaiseShieldEffect, shieldPenaltyRule } from "../scripts/glitch-data.js";

test("isRaiseShieldEffect: by compendium source, slug or raised-shield rule", () => {
  assert.equal(isRaiseShieldEffect({ type: "effect", _stats: { compendiumSource: "Compendium.sf2e.equipment-effects.Item.2YgXoHvJfrDHucMr" } }), true);
  assert.equal(isRaiseShieldEffect({ type: "effect", system: { slug: "raise-a-shield" } }), true);
  assert.equal(isRaiseShieldEffect({ type: "effect", system: { rules: [{ key: "ActiveEffectLike", path: "system.attributes.shield.raised", value: true }] } }), true);
});

test("isRaiseShieldEffect: other items and effects are not", () => {
  assert.equal(isRaiseShieldEffect({ type: "shield", system: { slug: "raise-a-shield" } }), false);
  assert.equal(isRaiseShieldEffect({ type: "effect", system: { slug: "parry", rules: [] } }), false);
  assert.equal(isRaiseShieldEffect(null), false);
});

test("shieldPenaltyRule: item penalty to AC equal to the value", () => {
  assert.deepEqual(shieldPenaltyRule(3), { key: "FlatModifier", selector: "ac", type: "item", value: -3, label: "Glitching 3", slug: "glitching" });
});
