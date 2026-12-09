import test from "node:test";
import assert from "node:assert/strict";
import { calculateBoltCircle } from "../src/bolt-circle-calculator.mjs";

test("rejects positive diameters whose radius underflows to zero", () => {
  assert.throws(
    () => calculateBoltCircle({ pitchCircleDiameter: Number.MIN_VALUE, holeCount: 4 }),
    /too small or too large/
  );
});

test("rejects diameters whose adjacent-hole spacing underflows", () => {
  assert.throws(
    () => calculateBoltCircle({ pitchCircleDiameter: Number.MIN_VALUE * 4, holeCount: 360 }),
    /adjacent-hole spacing/
  );
});

test("accepts a small but representable engineering dimension", () => {
  const result = calculateBoltCircle({ pitchCircleDiameter: 1e-100, holeCount: 4 });
  assert.ok(result.radius > 0);
  assert.ok(result.adjacentChord > 0);
  assert.equal(result.holes.length, 4);
});

test("supports the maximum 360-hole layout with finite coordinates", () => {
  const result = calculateBoltCircle({ pitchCircleDiameter: 1000, holeCount: 360 });
  assert.equal(result.holes.length, 360);
  assert.ok(result.holes.every(hole => Number.isFinite(hole.x) && Number.isFinite(hole.y)));
  assert.ok(Math.abs(result.stepDegrees - 1) < 1e-12);
});

test("normalizes the largest finite angle before degree-to-radian conversion", () => {
  const result = calculateBoltCircle({
    pitchCircleDiameter: 100,
    holeCount: 4,
    startAngleDegrees: Number.MAX_VALUE
  });
  assert.equal(result.holes.length, 4);
  assert.ok(result.holes.every(hole => Number.isFinite(hole.x) && Number.isFinite(hole.y)));
});

test("rejects non-finite start angles", () => {
  for (const startAngleDegrees of [NaN, Infinity, -Infinity]) {
    assert.throws(
      () => calculateBoltCircle({ pitchCircleDiameter: 100, holeCount: 8, startAngleDegrees }),
      /start angle must be a finite number/i
    );
  }
});
