"use client";

import { useEffect } from "react";
import { mountStoryButtonTracking, type StoryButtonTrackingTarget } from "@/lib/storyButtonTrackingDom";
import contracts from "@/lib/storyChronicleButtonTracking.json";
import map from "../StorylineMap.module.css";
import seasonal from "./StorySeasonalViewer.module.css";
import upside from "./StoryReader.module.css";

const targets: Record<"map" | "seasonal", StoryButtonTrackingTarget[]> = {
  map: [
    { kind: "chronicleNode", selector: '[data-story-chronicle-node-input="STV-CHR-011"]', ...contracts.chronicleNode },
    { kind: "navigation", selector: '[data-story-chronicle-navigation-action]', ...contracts.navigation },
    { kind: "shortcutClose", selector: `.${map.safeAreaEpisodeListClose}`, ...contracts.shortcutClose },
    { kind: "shortcutSort", selector: '[data-story-chronicle-shortcut-sort]', selectedAttribute: "aria-pressed", ...contracts.shortcutSort },
    { kind: "shortcutSlot", selector: '[data-story-chronicle-shortcut-slot]', ...contracts.shortcutSlot },
    { kind: "detailBack", selector: '[data-story-chronicle-upside-input="back"]', persistenceKey: "chronicle-back", ...contracts.detailBack },
    { kind: "detailHome", selector: '[data-story-chronicle-upside-input="home"]', ...contracts.detailHome },
    { kind: "detailRelated", selector: '[data-story-chronicle-related-toggle]', selectedAttribute: "aria-expanded", ...contracts.detailRelated },
    { kind: "detailEnter", selector: '[data-story-chronicle-detail-enter]', ...contracts.detailEnter },
  ],
  seasonal: [
    { kind: "seasonalBack", selector: `[data-story-seasonal-upside-menu] .${upside.operationBack}`, ...contracts.seasonalBack },
    { kind: "seasonalEpisode", selector: 'button[data-story-seasonal-episode-id]', selectedAttribute: "aria-pressed", selectionImmediate: true,
      dragOwnerSelector: '[data-story-seasonal-scroll-motion="dragging"], [data-story-unity-scrollrect-pointer-phase="dragging"]', ...contracts.seasonalEpisode },
    { kind: "seasonalRelated", selector: `[data-story-seasonal-viewer] .${map.detailRelatedToggle}`, selectedAttribute: "aria-expanded", ...contracts.seasonalRelated },
    { kind: "seasonalEnter", selector: `[data-story-seasonal-viewer] a.${seasonal.enter}`, ...contracts.seasonalEnter },
  ],
};

// STV-CHR-070: selectors deliberately exclude supplemental main nodes, removed
// guides, the Animator-owned detail BG and the separate native Omen renderer.
export default function useStoryChronicleButtonTracking(scope: "map" | "seasonal") {
  useEffect(() => mountStoryButtonTracking(targets[scope].map(target => ({ ...target, scopeId: "STV-CHR-070" }))), [scope]);
}
