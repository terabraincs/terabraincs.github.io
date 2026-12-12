"use client";

import { useEffect, useState } from "react";
import prefabNames from "@/data/story-stage-effect-prefabs.json";
import type { StoryGameObjectEffect } from "@/lib/storyPlayback";

export type StageEffectPass = StoryGameObjectEffect & { additive: boolean };
type StageEffects = {
  bones: string[];
  underBackground?: StageEffectPass[];
  back?: StageEffectPass[];
  front?: StageEffectPass[];
};

const names = new Set(prefabNames);

export function hasStoryStageEffects(prefab: string) {
  return names.has(prefab);
}

export function useStoryStageEffects(prefab: string) {
  const needed = hasStoryStageEffects(prefab);
  const [catalog, setCatalog] = useState<Readonly<Record<string, StageEffects>>>();
  useEffect(() => {
    if (!needed || catalog) return;
    let current = true;
    void import("@/data/story-stage-effects.json").then(({ default: effects }) => {
      if (current) setCatalog(effects as unknown as Record<string, StageEffects>);
    }).catch(() => undefined);
    return () => { current = false; };
  }, [catalog, needed]);
  return needed ? catalog?.[prefab] : undefined;
}
