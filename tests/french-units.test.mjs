import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis;
globalThis.localStorage = {
  getItem() { return null; },
  setItem() {}
};

await import("../french-units-game.js");

test("French Units campaign renders six worlds and both proficiency routes", () => {
  assert.equal(typeof window.MYPFrenchUnits.markup, "function");
  const html = window.MYPFrenchUnits.markup();
  assert.equal((html.match(/class="fu-unit /g) || []).length, 6);
  assert.match(html, /Emergent · Phases 1–2/);
  assert.match(html, /Capable · Year 4/);
  assert.match(html, /grammar reference · 18 topics/i);
  assert.equal(window.MYPFrenchUnits.units.length, 6);
});

test("French guide includes all 31 Capable weekly lessons and six-week careers unit", () => {
  const units = window.MYPFrenchUnits.units;
  const capableLessons = units.reduce((sum, unit) => sum + unit[6].length, 0);
  assert.equal(capableLessons, 31);
  assert.equal(units[3][6].length, 6);
  assert.equal(window.MYPFrenchUnits.grammarIndex.length, 18);
});

test("the Units game uses local-only progress and exposes lesson/challenge actions", () => {
  const html = window.MYPFrenchUnits.markup();
  assert.match(html, /data-fu-done=/);
  assert.match(html, /data-fu-ch=/);
  assert.match(html, /data-fu-submit/);
  assert.match(html, /Progress is saved on this browser/);
});
