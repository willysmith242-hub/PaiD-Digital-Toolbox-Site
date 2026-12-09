import test from "node:test";
import assert from "node:assert/strict";
import { calculatePlateMass, DENSITIES_KG_M3 } from "../src/steel-plate-calculator.mjs";

test("calculates a 1000 x 1000 x 10 mm carbon-steel plate", () => {
  const result = calculatePlateMass({ width: 1000, length: 1000, thickness: 10 });
  assert.equal(result.areaM2, 1);
  assert.equal(result.volumeM3, 0.01);
  assert.equal(result.massKg, 78.5);
  assert.equal(result.massTonnes, 0.0785);
});

test("supports centimetres, metres and inches", () => {
  const mm = calculatePlateMass({ width: 1000, length: 500, thickness: 10, unit: "mm" });
  const cm = calculatePlateMass({ width: 100, length: 50, thickness: 1, unit: "cm" });
  const metres = calculatePlateMass({ width: 1, length: 0.5, thickness: 0.01, unit: "m" });
  assert.equal(mm.massKg, cm.massKg);
  assert.equal(mm.massKg, metres.massKg);
  const inch = calculatePlateMass({ width: 39.37007874015748, length: 19.68503937007874, thickness: 0.3937007874015748, unit: "in" });
  assert.ok(Math.abs(inch.massKg - mm.massKg) < 1e-9);
});

test("uses selected material density", () => {
  const aluminium = calculatePlateMass({ width: 1000, length: 1000, thickness: 10, densityKgM3: DENSITIES_KG_M3.aluminium });
  assert.equal(aluminium.massKg, 27);
});

test("rejects zero, negative, missing and non-finite dimensions or density", () => {
  for (const key of ["width", "length", "thickness", "densityKgM3"]) {
    for (const value of [0, -1, NaN, Infinity]) {
      const input = { width: 100, length: 100, thickness: 10, densityKgM3: 7850, [key]: value };
      assert.throws(() => calculatePlateMass(input), TypeError);
    }
  }
});

test("rejects unsupported units and numeric overflow", () => {
  assert.throws(() => calculatePlateMass({ width: 1, length: 1, thickness: 1, unit: "yards" }), /Unit must be/);
  assert.throws(() => calculatePlateMass({ width: 1e308, length: 1e308, thickness: 1e308 }), /supported numeric range/);
});

test("rejects positive dimensions that underflow to zero after unit conversion", () => {
  assert.throws(
    () => calculatePlateMass({
      width: Number.MIN_VALUE,
      length: Number.MIN_VALUE,
      thickness: Number.MIN_VALUE,
      unit: "mm"
    }),
    /supported numeric range/
  );
});

test("rejects non-zero dimensions whose calculated volume underflows to zero", () => {
  assert.throws(
    () => calculatePlateMass({
      width: 1e-110,
      length: 1e-110,
      thickness: 1e-110,
      unit: "m"
    }),
    /supported numeric range/
  );
});

test("calculates total mass for a batch while preserving single-plate mass", () => {
  const result = calculatePlateMass({
    width: 1219.2,
    length: 2438.4,
    thickness: 6,
    quantity: 15,
    unit: "mm"
  });
  assert.equal(result.quantity, 15);
  assert.ok(Math.abs(result.massKg - 140.023461888) < 1e-9);
  assert.ok(Math.abs(result.totalMassKg - result.massKg * 15) < 1e-10);
  assert.equal(result.totalMassTonnes, result.totalMassKg / 1000);
});

test("rejects invalid batch quantity and total-mass overflow", () => {
  for (const quantity of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => calculatePlateMass({
      width: 1000, length: 1000, thickness: 10, quantity
    }), TypeError);
  }
  assert.throws(() => calculatePlateMass({
    width: 1e100, length: 1e100, thickness: 1e100, unit: "m", quantity: 2_000_000
  }), /supported numeric range/);
});


test("applies an explicitly user-entered profile allowance without changing flat mass", () => {
  const result = calculatePlateMass({
    width: 1000, length: 1000, thickness: 10, quantity: 4, profileAllowancePct: 8
  });
  assert.equal(result.massKg, 78.5);
  assert.equal(result.totalMassKg, 314);
  assert.equal(result.adjustedMassKg, 84.78);
  assert.equal(result.adjustedTotalMassKg, 339.12);
  assert.equal(result.profileAllowancePct, 8);
});

test("rejects profile allowances outside the documented 0 to 100 percent range", () => {
  for (const profileAllowancePct of [-0.01, 100.01, NaN, Infinity, "8"]) {
    assert.throws(() => calculatePlateMass({
      width: 1000, length: 1000, thickness: 10, profileAllowancePct
    }), TypeError);
  }
});

test("rejects adjusted mass overflow", () => {
  assert.throws(() => calculatePlateMass({
    width: 1e100, length: 1e100, thickness: 1e100, unit: "m",
    profileAllowancePct: 100
  }), /supported numeric range/);
});
