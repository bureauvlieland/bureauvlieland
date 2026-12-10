/** Afronden op centen zoals de factuurmodule dat doet. */
export const rondCenten = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/** Btw-deel van een bedrag inclusief btw, voor een tarief in procenten (21, 9, 0). */
export const btwUitIncl = (incl: number, tarief: number): number =>
  tarief <= 0 ? 0 : rondCenten(incl - incl / (1 + tarief / 100));
