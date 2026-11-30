// Timers made of many small frame times.

/**
 * Adding up many small frame times leaves tiny rounding errors, such as 9.9999999 instead
 * of 10. Times this close to a limit count as reaching it.
 */
const roundingError = 1e-6;

/** True if a time added up from frames has reached a limit, allowing for rounding. */
export function reached(totalSeconds: number, limitSeconds: number): boolean {
  return totalSeconds >= limitSeconds - roundingError;
}

/** True if a count-down timer made of frames has run out, allowing for rounding. */
export function runOut(secondsLeft: number): boolean {
  return secondsLeft <= roundingError;
}
