"use client";

import { useEffect } from "react";
import { mountStoryButtonTracking } from "@/lib/storyButtonTrackingDom";
import contracts from "@/lib/storyReaderButtonTracking.json";
import styles from "./StoryReader.module.css";

// STV-MAP-083: only the Reader's original operation/Counter Case buttons.
// Cutscene controls and other viewers retain their independent input paths.
const targets = [
  { kind: "back", selector: `.${styles.operationBack}`, persistenceKey: "upside-back", ...contracts.back },
  { kind: "home", selector: `.${styles.operationHome}`, persistenceKey: "upside-home", ...contracts.home },
  { kind: "menu", selector: `.${styles.episodeListButton}`, persistenceKey: "upside-menu", ...contracts.menu },
  { kind: "countercaseCard", selector: `.${styles.counterCaseActSlot}`, ...contracts.countercaseCard },
  { kind: "countercaseRecord", selector: `.${styles.counterCaseStageActions} button`, ...contracts.countercaseRecord },
  { kind: "act", selector: `.${styles.actNavigation} button`, ...contracts.act },
  { kind: "node", selector: `.${styles.stageNode}:not([data-story-operation-custom-node])`, baseTransform: "translate(-50%, -50%)", ...contracts.node },
  { kind: "phaseNode", selector: `.${styles.stageNode}[data-story-operation-custom-node="phase"]`,
    baseTransform: "translate(-50%, -50%)", touch: Math.fround(.97), select: 1, duration: Math.fround(.1), selectByClick: true },
  { kind: "geassNode", selector: `.${styles.stageNode}[data-story-operation-custom-node="geass"]`,
    baseTransform: "translate(-50%, -50%)", touch: Math.fround(.9), select: 1, duration: Math.fround(.1), selectByClick: false },
  { kind: "action", selector: `.${styles.stageActions} button`, ...contracts.action },
];

export default function useStoryButtonTracking() {
  useEffect(() => mountStoryButtonTracking(targets), []);
}
