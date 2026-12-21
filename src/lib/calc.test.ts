import assert from "node:assert/strict";
import test from "node:test";
import {
  articleFor,
  calcDucts,
  calcGas,
  calcMakeup,
  rectEquivalentRound,
  rectVelocityFpm,
  wholeHouseEquationCfm,
  wholeHouseTableCfm,
} from "./calc";
import { createApplianceFromPreset, createBlankRoom, createDefaultState, createExhaustFromPreset } from "./state";

/* ── 1. NC 2018 vs Model 2024 Makeup Air ────────────────────────────────── */

test("NC 2018 default: 600 CFM hood with draft-hood appliance requires 200 CFM (exhaust - 400)", () => {
  const s = createDefaultState().makeup;
  assert.equal(s.codeBook, "nc-2018");
  s.rows = [{ ...createExhaustFromPreset("hood"), cfm: 600 }];
  const r = calcMakeup(s);
  assert.equal(r.status, "short");
  assert.equal(r.stats.find((x) => x.label === "Makeup req")?.value, "200 CFM");
  assert.match(r.verdict, /200 CFM/);
  assert.match(r.verdict, /NC 2018 M1503.4/);
});

test("NC 2018 all-sealed exception: 800 CFM hood requires 200 CFM (exhaust - 600)", () => {
  const s = createDefaultState().makeup;
  s.sealedOnly = true;
  s.rows = [{ ...createExhaustFromPreset("hood"), cfm: 800 }];
  const r = calcMakeup(s);
  assert.equal(r.status, "short");
  assert.equal(r.stats.find((x) => x.label === "Makeup req")?.value, "200 CFM");
  assert.match(r.verdict, /200 CFM/);
});

test("NC 2018 all-sealed exception: exact 600 CFM hood requires 0 CFM and says 'at the 600 CFM threshold'", () => {
  const s = createDefaultState().makeup;
  s.sealedOnly = true;
  s.rows = [{ ...createExhaustFromPreset("hood"), cfm: 600 }];
  const r = calcMakeup(s);
  assert.equal(r.stats.find((x) => x.label === "Makeup req")?.value, "0 CFM");
  assert.match(r.verdict, /at the 600 CFM threshold/);
  assert.doesNotMatch(r.verdict, /under the 600/);
});

test("Exact 400 CFM hood says 'at the 400 CFM threshold' (never 'under')", () => {
  const s = createDefaultState().makeup;
  s.rows = [{ ...createExhaustFromPreset("hood"), cfm: 400 }];
  const r = calcMakeup(s);
  assert.equal(r.stats.find((x) => x.label === "Makeup req")?.value, "0 CFM");
  assert.match(r.verdict, /at the 400 CFM threshold/);
  assert.doesNotMatch(r.verdict, /under the 400/);
});

test("Model 2024 toggle: 600 CFM hood requires full 600 CFM exhaust", () => {
  const s = createDefaultState().makeup;
  s.codeBook = "model-2024";
  s.rows = [{ ...createExhaustFromPreset("hood"), cfm: 600 }];
  const r = calcMakeup(s);
  assert.equal(r.status, "short");
  assert.equal(r.stats.find((x) => x.label === "Makeup req")?.value, "600 CFM");
});

test("Pluralization: two hoods together say '2 hoods together need'", () => {
  const s = createDefaultState().makeup;
  s.rows = [
    { ...createExhaustFromPreset("hood"), cfm: 400 },
    { ...createExhaustFromPreset("island"), cfm: 400 },
  ];
  const r = calcMakeup(s);
  assert.match(r.verdict, /2 hoods together need 400 CFM/);
});

/* ── 2. Makeup Provided Updates Top Banner ──────────────────────────────── */

test("Makeup provided banner: 700 CFM provided for 600 CFM Model 2024 hood shows ok (86%) instead of Short", () => {
  const s = createDefaultState().makeup;
  s.codeBook = "model-2024";
  s.rows = [{ ...createExhaustFromPreset("hood"), cfm: 600 }];
  s.providedCfm = 700;
  const r = calcMakeup(s);
  assert.equal(r.status, "ok");
  assert.equal(r.hero, "86%");
  assert.match(r.verdict, /Covered: 700 CFM of makeup provided covers the 600 CFM required/);
});

test("Makeup provided banner: 150 CFM provided for NC 2018 600 CFM hood (needs 200) stays short (133%)", () => {
  const s = createDefaultState().makeup;
  s.rows = [{ ...createExhaustFromPreset("hood"), cfm: 600 }];
  s.providedCfm = 150;
  const r = calcMakeup(s);
  assert.equal(r.status, "short");
  assert.equal(r.hero, "133%");
  assert.match(r.verdict, /short 50 CFM/);
});

/* ── 3. Dryer Closet Free-Area %, 2+ Dryers, and 2024 200 CFM Label ────── */

test("Dryer closet louver free-area %: 12x10 metal louver (75%) = 90 in² free -> short of 100 in² (NC 614.6)", () => {
  const s = createDefaultState().makeup;
  s.rows = [
    {
      ...createExhaustFromPreset("dryer-closet"),
      cfm: 180,
      doorWidth: 12,
      doorHeight: 10,
      doorLouver: "metal",
    },
  ];
  const r = calcMakeup(s);
  assert.equal(r.status, "short");
  assert.match(r.formulas.join("\n"), /NC Fuel Gas 614.6/);
  assert.match(r.formulas.join("\n"), /90.0 in² free/);
});

test("Dryer 200 CFM rule is labeled 2024 model IRC M1502.6 and does not fail NC 2018 when door passes", () => {
  const s = createDefaultState().makeup;
  s.codeBook = "nc-2018";
  s.rows = [
    {
      ...createExhaustFromPreset("dryer-closet"),
      cfm: 220,
      doorWidth: 16,
      doorHeight: 10,
      doorLouver: "metal", // 120 in² free -> passes 100 in²
    },
  ];
  const r = calcMakeup(s);
  assert.equal(r.status, "ok");
  assert.match(r.formulas.join("\n"), /2024 model IRC M1502.6/);
});

test("Two closet dryers note that each closet needs its own 100 in² opening", () => {
  const s = createDefaultState().makeup;
  s.rows = [
    { ...createExhaustFromPreset("dryer-closet"), cfm: 160 },
    { ...createExhaustFromPreset("dryer-closet"), cfm: 160 },
  ];
  const r = calcMakeup(s);
  assert.match(r.formulas.join("\n"), /each dryer closet requires its own separate 100 in²/);
});

/* ── 4. Gas Combustion Air: Standard, KAIR 2-decimal ACH, Clearances, Defaults ─ */

test("Tankless preset defaults to direct-vent; connected room starts blank", () => {
  const tankless = createApplianceFromPreset("tankless");
  assert.equal(tankless.vent, "direct-vent");
  const room = createBlankRoom();
  assert.equal(room.length, 0);
  assert.equal(room.width, 0);
  assert.equal(room.height, 0);
});

test("Gas KAIR prints ACH to 2 decimal places (0.35, never 0.4)", () => {
  const g = createDefaultState().gas;
  g.spaces = [{ id: "r1", name: "Mech", length: 10, width: 10, height: 8 }]; // 800 ft³
  g.appliances = [{ ...createApplianceFromPreset("furnace-80"), btu: 80000, vent: "fan-assisted" }];
  g.achKnown = true;
  g.ach = 0.35;
  const r = calcGas(g);
  const text = r.formulas.join("\n") + "\n" + r.verdict;
  assert.match(text, /0.35/);
  assert.doesNotMatch(text, /ACH 0.4 is under/);
});

test("Gas Known ACH with 0 entered shows explicit fallback note instead of silent fallback", () => {
  const g = createDefaultState().gas;
  g.spaces = [{ id: "r1", name: "Mech", length: 20, width: 20, height: 10 }];
  g.appliances = [{ ...createApplianceFromPreset("furnace-80"), btu: 80000, vent: "fan-assisted" }];
  g.achKnown = true;
  g.ach = 0;
  const r = calcGas(g);
  assert.match(r.verdict, /Known ACH is checked with 0 entered/);
  assert.match(r.formulas.join("\n"), /Known ACH is selected, but ACH is blank or 0/);
});

test("Gas custom louver 0% clamps to 5% and never prints ÷ 0.0; single high opening cites 1 in / 6 in and 1/4 in mesh", () => {
  const g = createDefaultState().gas;
  g.spaces = [{ id: "r1", name: "Closet", length: 6, width: 6, height: 8 }]; // 288 ft³
  g.appliances = [{ ...createApplianceFromPreset("furnace-draft"), btu: 100000, vent: "atmospheric" }];
  g.louver = "custom";
  g.louverPercent = 0;
  const r = calcGas(g);
  const allText = [...r.formulas, ...r.actions.map((a) => a.detail)].join("\n");
  assert.doesNotMatch(allText, /÷ 0\.0(?!\d)/);
  assert.match(allText, /÷ 0.05/);
  assert.match(allText, /1″ clearance at sides\/back and 6″ at front/);
  assert.match(allText, /1\/4″ mesh/);
});

/* ── 5. Ducts: Rectangular Existing Duct Checker, Grammar, Whole-House ──── */

test("Article helper uses 'an' for 8, 11, 18 and 'a' for 6, 10, 12", () => {
  assert.equal(articleFor(8), "an");
  assert.equal(articleFor(18), "an");
  assert.equal(articleFor(6), "a");
  assert.equal(articleFor(10), "a");
});

test("Existing rectangular duct checker calculates velocity and equivalent round diameter", () => {
  assert.equal(Math.round(rectVelocityFpm(1000, 12, 12)), 1000);
  assert.ok(rectEquivalentRound(12, 12) > 13 && rectEquivalentRound(12, 12) < 13.5);

  const d = createDefaultState().ducts;
  d.mode = "duct";
  d.jobId = "supply-trunk"; // max 900 fpm
  d.cfm = 1200;
  d.existingShape = "rect";
  d.existingWidth = 12;
  d.existingHeight = 12; // 1 ft² -> 1200 fpm -> 133% of 900 max -> short
  const r = calcDucts(d);
  assert.equal(r.status, "short");
  assert.equal(r.hero, "133%");
  assert.match(r.verdict, /12.0×12.0″ rectangular duct/);
});

test("Whole-house ventilation equation, table, and balanced-system credit (30%)", () => {
  assert.equal(wholeHouseEquationCfm(2000, 3), 50);
  assert.equal(wholeHouseTableCfm(2000, 3), 60);

  const d = createDefaultState().ducts;
  d.mode = "whole-house";
  d.houseArea = 2000;
  d.houseBedrooms = 3;
  d.houseBalanced = true;
  const r = calcDucts(d);
  assert.equal(r.hero, "35 CFM"); // 50 * 0.70 = 35
  assert.match(r.formulas.join("\n"), /Balanced-system credit \(30%\)/);
});
