// Pure rules for an item's glitching value. No Foundry globals here.
// An item is glitching when it has the "glitching" trait. Its value is stored in
// flags.sf2e-glitching-items.value. Older versions used Glitching 1-5 traits
// ("glitching-N"), which are still read and converted.

export const MODULE_ID = "sf2e-glitching-items";
export const GLITCH_TRAIT = "glitching";

const LEGACY_RE = /^glitching-(\d+)$/;
const SUFFIX_RE = /\s*\(\s*glitching(?:[\s-]*\d+)?\s*\)\s*$/i;

const isLegacy = (t) => LEGACY_RE.test(String(t));

/** Highest N among legacy glitching-N traits, 0 if none. */
export function legacyValue(traits) {
  let n = 0;
  for (const t of traits ?? []) {
    const m = String(t).match(LEGACY_RE);
    if (m) n = Math.max(n, Number(m[1]));
  }
  return n;
}

/** The item's glitching value: 0 when not glitching, otherwise at least 1. */
export function readGlitch(traits, flagValue) {
  const list = traits ?? [];
  const legacy = legacyValue(list);
  if (!list.includes(GLITCH_TRAIT) && !legacy) return 0;
  if (Number.isInteger(flagValue) && flagValue > 0) return flagValue;
  return legacy || 1;
}

/** Traits and flag value for an item set to glitching value n (n <= 0: not glitching). */
export function glitchChanges(traits, n) {
  const rest = (traits ?? []).filter((t) => !isLegacy(t));
  const value = Math.floor(Number(n));
  if (!(value >= 1)) return { traits: rest.filter((t) => t !== GLITCH_TRAIT), value: null };
  if (!rest.includes(GLITCH_TRAIT)) rest.push(GLITCH_TRAIT);
  return { traits: rest, value };
}

/**
 * Item update setting the glitching value to n, built from the item's source data
 * (not prepared data, so derived traits aren't written back). null when n isn't a number.
 */
export function glitchUpdate(source, n) {
  const value = typeof n === "string" && n.trim() !== "" ? Number(n) : n;
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const c = glitchChanges(source?.system?.traits?.value ?? [], value);
  return { "system.traits.value": c.traits, [`flags.${MODULE_ID}.value`]: c.value };
}

/** Update converting legacy glitching-N traits on item source data, or null if none. */
export function migrateSource(source) {
  const traits = source?.system?.traits?.value;
  if (!Array.isArray(traits) || !traits.some(isLegacy)) return null;
  const n = readGlitch(traits, source.flags?.[MODULE_ID]?.value);
  const c = glitchChanges(traits, n);
  return { "system.traits.value": c.traits, [`flags.${MODULE_ID}.value`]: c.value };
}

/** Effect: Raise a Shield (compendium id in both PF2e and SF2e). */
const RAISE_SHIELD_ID = "2YgXoHvJfrDHucMr";

/**
 * Whether item source data is the Raise a Shield effect: by compendium source, slug,
 * or a rule that sets the shield as raised.
 */
export function isRaiseShieldEffect(source) {
  if (source?.type !== "effect") return false;
  const from = String(source._stats?.compendiumSource ?? source.flags?.core?.sourceId ?? "");
  if (from.endsWith(`.Item.${RAISE_SHIELD_ID}`)) return true;
  if (["raise-a-shield", "effect-raise-a-shield"].includes(source.system?.slug)) return true;
  return (source.system?.rules ?? []).some((r) => r?.path === "system.attributes.shield.raised" && r?.value === true);
}

/** Rule added to a raised shield's effect on a failed check: an item penalty to AC. */
export function shieldPenaltyRule(n) {
  return { key: "FlatModifier", selector: "ac", type: "item", value: -n, label: `Glitching ${n}`, slug: "glitching" };
}

/** Keep " (Glitching N)" at the end of the name; removed when n is 0. */
export function syncedName(name, n) {
  const base = String(name ?? "").replace(SUFFIX_RE, "");
  return n > 0 ? `${base} (Glitching ${n})` : base;
}
