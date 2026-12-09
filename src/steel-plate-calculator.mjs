export const DENSITIES_KG_M3 = Object.freeze({
  carbonSteel: 7850,
  stainlessSteel: 8000,
  aluminium: 2700
});

const UNIT_TO_METRES = Object.freeze({
  mm: 0.001,
  cm: 0.01,
  m: 1,
  in: 0.0254
});

export function calculatePlateMass({ width, length, thickness, unit = "mm", densityKgM3 = DENSITIES_KG_M3.carbonSteel, quantity = 1 }) {
  for (const [name, value] of Object.entries({ width, length, thickness, densityKgM3 })) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new TypeError(name + " must be a finite number greater than zero.");
    }
  }
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {\n    throw new TypeError("quantity must be a positive safe integer.");\n  }\n  const factor = UNIT_TO_METRES[unit];
  if (!factor) throw new TypeError("Unit must be mm, cm, m or in.");
  const widthM = width * factor;
  const lengthM = length * factor;
  const thicknessM = thickness * factor;
  const areaM2 = widthM * lengthM;
  const volumeM3 = areaM2 * thicknessM;
  const massKg = volumeM3 * densityKgM3;
  if (![widthM, lengthM, thicknessM, areaM2, volumeM3, massKg].every(Number.isFinite) ||
      [widthM, lengthM, thicknessM, areaM2, volumeM3, massKg].some(value => value <= 0)) {
    throw new RangeError("Dimensions produce a result outside the supported numeric range.");
  }
  return Object.freeze({
    areaM2,
    volumeM3,
    massKg,
    massTonnes: massKg / 1000
  });
}
