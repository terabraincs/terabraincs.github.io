"use client";
import { useEffect, type RefObject } from "react";
import { mountStoryChronicleFixedGradient } from "@/lib/storyChronicleFixedGradientDom";

export default function useStoryChronicleFixedGradient(ref: RefObject<HTMLImageElement | null>) {
  useEffect(() => {
    if (!ref.current) return;
    return mountStoryChronicleFixedGradient(ref.current);
  }, [ref]);
}
