/** Shared artwork dimensions and decorations used by employee cards and the editor. */
export const CARD_ARTWORK = { width: 256, height: 354, bandHeight: 6 } as const;

// Values from the site's existing CharacterAwakenCircuit presentation.
export const AWAKEN_CIRCUIT = {
  planeWidth: 1.08594,
  planeHeight: 1.0791,
  rotationDegrees: 36,
  scale: 2,
  tileHeight: 0.4347826087,
  durationMs: 100_000,
  travelX: 10,
} as const;

const awakenBackgroundImages: Record<string, string> = {
  SR: "/unit/unit_bg/UNIT_SLOT_CONTRACT_FX_BG_SR_AWAKEN.png",
  SSR: "/unit/unit_bg/UNIT_SLOT_CONTRACT_FX_BG_SSR_AWAKEN.png",
};

export function getAwakenBackgroundPath(grade: string) {
  return awakenBackgroundImages[grade] ?? "";
}

export const awakenCircuitStyle = {
  "--awaken-plane-width": `${AWAKEN_CIRCUIT.planeWidth * 100}%`,
  "--awaken-plane-height": `${AWAKEN_CIRCUIT.planeHeight * 100}%`,
  "--awaken-rotation": `${AWAKEN_CIRCUIT.rotationDegrees}deg`,
  "--awaken-scale": AWAKEN_CIRCUIT.scale,
  "--awaken-tile-height": `${AWAKEN_CIRCUIT.tileHeight * 100}cqh`,
  "--awaken-duration": `${AWAKEN_CIRCUIT.durationMs}ms`,
  "--awaken-travel-x": `${-AWAKEN_CIRCUIT.travelX * 100}cqw`,
};
