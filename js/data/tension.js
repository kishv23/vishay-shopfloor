/**
 * tension.js — winding tension setpoint table.
 *
 * Mirrors the "Winding setting" reference the real PECR/LVAC apps draw on:
 * the correct web tension depends on the film type and thickness. The wizard
 * looks the setpoint up so the operator can't run a reel at the wrong tension.
 */
export const TENSION_DB = [
  { film: "PPZRV 100/8", thickness_um: 2.8, tension_cN: 320, speed_max: 520 },
  { film: "PPZRV 100/8", thickness_um: 3.1, tension_cN: 335, speed_max: 500 },
  { film: "PPZRV 90/10", thickness_um: 2.8, tension_cN: 300, speed_max: 480 },
  { film: "PPZRV 90/10", thickness_um: 3.5, tension_cN: 345, speed_max: 440 },
  { film: "PSP 960", thickness_um: 3.1, tension_cN: 340, speed_max: 520 },
  { film: "PSP 800", thickness_um: 3.5, tension_cN: 355, speed_max: 460 },
];

export const FILMS = [...new Set(TENSION_DB.map((t) => t.film))];

export function lookupTension(film, thickness) {
  const exact = TENSION_DB.find((t) => t.film === film && t.thickness_um === Number(thickness));
  if (exact) return exact;
  // nearest thickness for the film
  const cands = TENSION_DB.filter((t) => t.film === film);
  if (!cands.length) return null;
  return cands.reduce((best, t) =>
    Math.abs(t.thickness_um - thickness) < Math.abs(best.thickness_um - thickness) ? t : best);
}
