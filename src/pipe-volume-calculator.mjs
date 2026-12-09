export function calculatePipeVolume({ outsideDiameter, wallThickness, length, unit = "mm" }) {
  const values = { outsideDiameter, wallThickness, length };
  for (const [name, value] of Object.entries(values)) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new TypeError(name + " must be a finite number greater than zero.");
    }
  }
  const factors = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254 };
  const factor = factors[unit];
  if (!factor) throw new TypeError("Unit must be mm, cm, m or in.");
  if (wallThickness * 2 >= outsideDiameter) {
    throw new RangeError("Wall thickness must be less than half the outside diameter.");
  }
  const outer = outsideDiameter * factor;
  const inner = (outsideDiameter - 2 * wallThickness) * factor;
  const lengthM = length * factor;
  const outerArea = Math.PI * outer * outer / 4;
  const innerArea = Math.PI * inner * inner / 4;
  const internalVolumeM3 = innerArea * lengthM;
  const metalVolumeM3 = (outerArea - innerArea) * lengthM;
  const internalVolumeLitres = internalVolumeM3 * 1000;
  const metalVolumeLitres = metalVolumeM3 * 1000;
  if (![outer, inner, lengthM, outerArea, innerArea, internalVolumeM3, internalVolumeLitres, metalVolumeM3, metalVolumeLitres].every(Number.isFinite) ||
      [outer, inner, lengthM, outerArea, innerArea, internalVolumeM3, internalVolumeLitres, metalVolumeM3, metalVolumeLitres].some(value => value <= 0)) {
    throw new RangeError("Dimensions produce a result outside the supported numeric range.");
  }
  return Object.freeze({
    internalDiameterM: inner,
    internalVolumeM3,
    internalVolumeLitres,
    metalVolumeM3,
    metalVolumeLitres
  });
}
