export function calculateBoltCircle({ pitchCircleDiameter, holeCount, startAngleDegrees = 0 }) {
  if (typeof pitchCircleDiameter !== "number" || !Number.isFinite(pitchCircleDiameter) || pitchCircleDiameter <= 0) throw new TypeError("Pitch circle diameter must be a finite number greater than zero.");
  if (!Number.isSafeInteger(holeCount) || holeCount < 2 || holeCount > 360) throw new RangeError("Hole count must be a whole number from 2 to 360.");
  if (typeof startAngleDegrees !== "number" || !Number.isFinite(startAngleDegrees)) throw new TypeError("Start angle must be a finite number.");
  const radius = pitchCircleDiameter / 2;
  if (!Number.isFinite(radius) || radius <= 0) throw new RangeError("Pitch circle diameter is too small or too large for supported numeric geometry.");
  const stepDegrees = 360 / holeCount;
  const holes = Array.from({ length: holeCount }, (_, index) => {
    const angleDegrees = startAngleDegrees + index * stepDegrees;
    // Keep trigonometric inputs bounded; very large finite angles lose
    // useful argument-reduction precision when passed directly to sin/cos.
    const normalizedAngleDegrees = ((angleDegrees % 360) + 360) % 360;
    const radians = normalizedAngleDegrees * Math.PI / 180;
    const x = radius * Math.cos(radians), y = radius * Math.sin(radians);
    if (![angleDegrees, x, y].every(Number.isFinite)) throw new RangeError("Inputs produce coordinates outside the supported numeric range.");
    return Object.freeze({ index: index + 1, angleDegrees, x, y });
  });
  const adjacentChord = pitchCircleDiameter * Math.sin(Math.PI / holeCount);
  if (!Number.isFinite(adjacentChord) || adjacentChord <= 0) throw new RangeError("Inputs produce an adjacent-hole spacing outside the supported numeric range.");
  return Object.freeze({ radius, stepDegrees, adjacentChord, holes: Object.freeze(holes) });
}
