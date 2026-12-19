/**
 * The one place the forecast's calendar year lives (owner, 19 Dec: no literal year in copy). Everything user-facing
 * says "the year ahead"; code that needs the number imports it from here. scripts/check-copy.mjs allows "2027" only
 * in this file.
 */
export const FORECAST_YEAR = 2027;
