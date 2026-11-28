import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGlitchInput } from "../scripts/sheet-control.js";

test("parseGlitchInput: whole numbers are taken as typed", () => {
  assert.equal(parseGlitchInput("6"), 6);
  assert.equal(parseGlitchInput(" 3 "), 3);
});

test("parseGlitchInput: zero and negatives pass through (they remove glitching)", () => {
  assert.equal(parseGlitchInput("0"), 0);
  assert.equal(parseGlitchInput("-2"), -2);
});

test("parseGlitchInput: blank or not a number means no change", () => {
  assert.equal(parseGlitchInput(""), null);
  assert.equal(parseGlitchInput("abc"), null);
  assert.equal(parseGlitchInput(undefined), null);
});
