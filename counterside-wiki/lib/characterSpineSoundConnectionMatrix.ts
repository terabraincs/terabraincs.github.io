import { updateNativeSoundConnectionRamp } from "./characterSpineSoundConnectionSettings.ts";
import type { NativeSoundConnectionSettings } from "./characterSpineSoundConnectionSettings";

/** Original16EF0D0. Input is a flat row-major matrix of raw float32 bits.
 * The 6/8-row paths copy one or two columns regardless of requestedRows and
 * leave remaining target columns intact. The generic path instead clears
 * cells outside the requested shape. Native callers provide enough storage. */
export function setNativeSoundConnectionMatrix(settings: NativeSoundConnectionSettings, input: readonly number[] | null, requestedRows: number, requestedColumns: number): number {
  if (input === null) return 37;
  requestedRows |= 0; requestedColumns |= 0;
  if (requestedColumns === 0) return 0;
  const read = (index: number): number => {
    const result = input[index];
    if (result === undefined) throw new Error("Native connection matrix source storage is too small");
    return result >>> 0;
  };
  if ((settings.rows === 6 || settings.rows === 8) && requestedColumns < 3) {
    const copiedColumns = requestedColumns === 1 ? 1 : 2;
    if (settings.columns < copiedColumns) throw new Error("Native specialized matrix destination storage is too small");
    for (let row = 0; row < settings.rows; row++) for (let column = 0; column < copiedColumns; column++)
      settings.matrices[0][row][column] = read(row * copiedColumns + column);
  } else {
    for (let row = 0; row < settings.rows; row++) for (let column = 0; column < settings.columns; column++)
      settings.matrices[0][row][column] = row < requestedRows && column < requestedColumns ? read(row * requestedColumns + column) : 0;
  }
  settings.flags[0] = 1; settings.flags[1] = 0;
  return updateNativeSoundConnectionRamp(settings);
}

/** Original16EF3B0. Update one row, clear its remaining columns, preserve the
 * other rows, and update the existing ramp. Null precedes the zero-count gate. */
export function setNativeSoundConnectionRow(settings: NativeSoundConnectionSettings, row: number, input: ArrayLike<number> | null, requestedColumns: number): number {
  if (input === null) return 37;
  row |= 0; requestedColumns |= 0;
  if (requestedColumns === 0) return 0;
  if (row >= settings.rows) return 39;
  if (row < 0 && settings.columns > 0) throw new Error("Native connection row addresses unavailable storage");
  for (let column = 0; column < settings.columns; column++) {
    const value = column < requestedColumns ? input[column] : 0;
    if (value === undefined) throw new Error("Native connection row input storage is too small");
    settings.matrices[0][row][column] = value >>> 0;
  }
  settings.flags[0] = 1; settings.flags[1] = 0;
  return updateNativeSoundConnectionRamp(settings);
}
