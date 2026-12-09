import test from "node:test";
import assert from "node:assert/strict";
import { calculatePipeVolume } from "../src/pipe-volume-calculator.mjs";

test("calculates internal capacity for a 100 mm OD, 5 mm wall, 1 m pipe", () => {
  const result = calculatePipeVolume({ outsideDiameter: 100, wallThickness: 5, length: 1000 });
  const expected = Math.PI * 0.09 * 0.09 / 4;
  assert.ok(Math.abs(result.internalVolumeM3 - expected) < 1e-12);
  assert.ok(Math.abs(result.internalVolumeLitres - expected * 1000) < 1e-9);
});

test("converts equivalent mm, cm and metre inputs consistently", () => {
  const mm = calculatePipeVolume({ outsideDiameter: 100, wallThickness: 5, length: 1000, unit: "mm" });
  const cm = calculatePipeVolume({ outsideDiameter: 10, wallThickness: 0.5, length: 100, unit: "cm" });
  const m = calculatePipeVolume({ outsideDiameter: 0.1, wallThickness: 0.005, length: 1, unit: "m" });
  assert.ok(Math.abs(mm.internalVolumeM3 - cm.internalVolumeM3) < 1e-12);
  assert.ok(Math.abs(mm.internalVolumeM3 - m.internalVolumeM3) < 1e-12);
});

test("rejects wall thickness that closes or inverts the bore", () => {
  assert.throws(() => calculatePipeVolume({ outsideDiameter: 100, wallThickness: 50, length: 1000 }), RangeError);
  assert.throws(() => calculatePipeVolume({ outsideDiameter: 100, wallThickness: 60, length: 1000 }), RangeError);
});

test("rejects non-positive, missing and non-finite inputs", () => {
  for (const key of ["outsideDiameter", "wallThickness", "length"]) {
    for (const value of [0, -1, NaN, Infinity]) {
      assert.throws(() => calculatePipeVolume({ outsideDiameter: 100, wallThickness: 5, length: 1000, [key]: value }), TypeError);
    }
  }
});

test("rejects unsupported units and numeric overflow", () => {
  assert.throws(() => calculatePipeVolume({ outsideDiameter: 100, wallThickness: 5, length: 1000, unit: "yards" }), /Unit must be/);
  assert.throws(() => calculatePipeVolume({ outsideDiameter: 1e308, wallThickness: 1, length: 1e308 }), /supported numeric range/);
  assert.throws(() => calculatePipeVolume({ outsideDiameter: 1e153, wallThickness: 1, length: 100, unit: "m" }), /supported numeric range/);
});

test("rejects positive dimensions whose converted geometry or volume underflows to zero", () => {
  assert.throws(
    () => calculatePipeVolume({
      outsideDiameter: 1e-320,
      wallThickness: 1e-321,
      length: 1e-320,
      unit: "m"
    }),
    /supported numeric range/
  );
});
