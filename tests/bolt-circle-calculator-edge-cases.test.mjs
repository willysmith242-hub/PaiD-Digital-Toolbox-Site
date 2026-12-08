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
