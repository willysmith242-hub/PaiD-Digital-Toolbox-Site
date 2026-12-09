import test from "node:test";
import assert from "node:assert/strict";
import { calculateBoltCircle } from "../src/bolt-circle-calculator.mjs";
test("calculates four equally spaced holes on a 100 mm PCD", () => {
 const r=calculateBoltCircle({pitchCircleDiameter:100,holeCount:4});
 assert.equal(r.holes.length,4); assert.equal(r.stepDegrees,90);
 assert.ok(Math.abs(r.adjacentChord-70.71067811865474)<1e-10);
 assert.ok(Math.abs(r.holes[0].x-50)<1e-10); assert.ok(Math.abs(r.holes[1].y-50)<1e-10);
});
test("supports angular offset and preserves hole count",()=>{
 const r=calculateBoltCircle({pitchCircleDiameter:200,holeCount:8,startAngleDegrees:22.5});
 assert.equal(r.holes.length,8); assert.equal(r.holes[0].angleDegrees,22.5); assert.equal(r.holes[7].angleDegrees,337.5);
});
test("rejects invalid diameter, hole count and angle",()=>{
 for(const value of [0,-1,NaN,Infinity,"100"]) assert.throws(()=>calculateBoltCircle({pitchCircleDiameter:value,holeCount:4}));
 for(const value of [0,1,2.5,361,NaN,Infinity]) assert.throws(()=>calculateBoltCircle({pitchCircleDiameter:100,holeCount:value}));
 assert.throws(()=>calculateBoltCircle({pitchCircleDiameter:100,holeCount:4,startAngleDegrees:Infinity}));
});
test("returns immutable results",()=>{
 const r=calculateBoltCircle({pitchCircleDiameter:150,holeCount:6});
 assert.equal(Object.isFrozen(r),true); assert.equal(Object.isFrozen(r.holes),true); assert.equal(Object.isFrozen(r.holes[0]),true);
});

test("normalizes very large finite angular offsets before trigonometry", () => {
 const angle = 1e+200;
 const normalized = ((angle % 360) + 360) % 360;
 const actual = calculateBoltCircle({ pitchCircleDiameter: 250, holeCount: 12, startAngleDegrees: angle });
 const expected = calculateBoltCircle({ pitchCircleDiameter: 250, holeCount: 12, startAngleDegrees: normalized });
 assert.ok(Math.abs(actual.holes[0].x - expected.holes[0].x) < 1e-10);
 assert.ok(Math.abs(actual.holes[0].y - expected.holes[0].y) < 1e-10);
});
