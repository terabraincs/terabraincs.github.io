export type StoryParticleBirth = {
  particleIndex: number;
  birthTime: number;
  emitterX?: number;
  emitterY?: number;
};

// STV-PERF-026: render-owned temporary storage, never a distance-emission log.
// Enumeration, stable tie order and the caller's original particle cap remain.
export function createStoryParticleBirthBuffer() {
  const births: StoryParticleBirth[] = [];
  const records: StoryParticleBirth[] = [];
  let used = 0;
  let previousTime = -Infinity;
  let needsSort = false;
  return {
    reset() {
      births.length = 0;
      used = 0;
      previousTime = -Infinity;
      needsSort = false;
      return births;
    },
    push(particleIndex: number, birthTime: number) {
      let record = records[used];
      if (!record) {
        record = { particleIndex, birthTime };
        if (used < 512) records[used] = record;
      } else {
        record.particleIndex = particleIndex;
        record.birthTime = birthTime;
      }
      used += 1;
      if (!Number.isFinite(birthTime) || birthTime < previousTime) needsSort = true;
      previousTime = birthTime;
      births.push(record);
    },
    sortIfNeeded() {
      if (needsSort) births.sort((left, right) => left.birthTime - right.birthTime);
    },
  };
}
