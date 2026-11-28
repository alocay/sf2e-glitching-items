import { test } from "node:test";
import assert from "node:assert/strict";
import { glitchingLinks, lowerInlineCheckDcs } from "../scripts/card-edits.js";

const link = (traits) =>
  `<p><a class="inline-check" data-pf2-dc="20" data-item-uuid="Actor.a.Item.b" data-pf2-traits="${traits}">DC 20 Computers</a></p>`;

test("glitchingLinks: a link with the glitching trait has no value of its own", () => {
  assert.deepEqual(glitchingLinks(link("glitching,tech")), [{ n: null, dc: 20, itemUuid: "Actor.a.Item.b" }]);
});

test("glitchingLinks: a legacy glitching-N link keeps its value", () => {
  assert.deepEqual(glitchingLinks(link("glitching-3,tech")), [{ n: 3, dc: 20, itemUuid: "Actor.a.Item.b" }]);
});

test("glitchingLinks: links without a glitching trait are ignored", () => {
  assert.deepEqual(glitchingLinks(link("tech")), []);
});

test("lowerInlineCheckDcs: lowers glitching-trait links when no item is given", () => {
  const out = lowerInlineCheckDcs(link("glitching,tech"), 4, null);
  assert.match(out, /data-pf2-dc="16"/);
  assert.match(out, /DC 16 \(Glitching −4\)/);
});

test("lowerInlineCheckDcs: leaves non-glitching links alone when no item is given", () => {
  const html = link("tech");
  assert.equal(lowerInlineCheckDcs(html, 4, null), html);
});
