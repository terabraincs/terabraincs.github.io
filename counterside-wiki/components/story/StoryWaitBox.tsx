"use client";

import type { CSSProperties, MouseEvent } from "react";
import Link from "next/link";
import Image from "@/components/AssetImage";
import { useCloudflareCatalogImageUrl } from "@/components/CloudflareImage";
import { playStoryUiPointerSound } from "@/lib/storyUiAudio";
import styles from "./StoryReader.module.css";

const defaultUi = {
  cog: "/story/reader/ui/cog.png",
  NKM_UI_WAIT_arrow: "/story/reader/ui/nkm_ui_wait_arrow.png",
  NKM_UI_WAIT_box: "/story/reader/ui/nkm_ui_wait_box.png",
  NKM_UI_WAIT_ring: "/story/reader/ui/nkm_ui_wait_ring.png",
  NKM_UI_UPSIDE_MENU_BUTTON_BACK: "/story/reader/ui/nkm_ui_upside_menu_button_back.png",
};

type WaitBoxProps = {
  ui?: Readonly<Record<string, string>>;
  progress?: number;
  progressLabel?: string;
} & ({ onCancel: () => void; cancelHref?: never } | { cancelHref: string; onCancel?: never });

export default function StoryWaitBox({ ui = defaultUi, progress, progressLabel = "컷신 준비 진행률", onCancel, cancelHref }: WaitBoxProps) {
  const cog = ui.cog;
  const arrow = ui.NKM_UI_WAIT_arrow;
  const ring = ui.NKM_UI_WAIT_ring;
  const backdropPath = ui.NKM_UI_WAIT_box ?? "";
  const backdrop = useCloudflareCatalogImageUrl(backdropPath, backdropPath);
  const backControl = {
    className: `${styles.operationBack} ${styles.storyWaitCancel}`,
    "aria-label": "로딩 취소하고 뒤로 가기",
    "data-story-ui-click-sound": "back",
    onClick: (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
      playStoryUiPointerSound(event, "back");
      onCancel?.();
    },
  };
  const backImage = ui.NKM_UI_UPSIDE_MENU_BUTTON_BACK ? (
    <Image src={ui.NKM_UI_UPSIDE_MENU_BUTTON_BACK} alt="←" width={232} height={70} unoptimized loading="eager" />
  ) : <span>←</span>;

  return (
    <div
      className={styles.storyWaitBox}
      data-story-wait-box="true"
      data-story-wait-box-type="1"
      data-story-load-progress={progress}
      role="status"
      aria-label="please WAIT"
      style={{ "--story-wait-box": backdrop ? `url("${backdrop}")` : "none" } as CSSProperties}
    >
      <div className={styles.storyWaitCogs} aria-hidden="true">
        {[1, 2, 3].map((index) => (
          <span key={index} data-cog={index}>
            {cog ? <Image src={cog} alt="" fill unoptimized loading="eager" /> : null}
          </span>
        ))}
      </div>
      <div className={styles.storyWaitAnimation} aria-hidden="true">
        <i className={styles.storyWaitBoxFill} />
        <strong className={styles.storyWaitText}>please{"\n"}WAIT</strong>
        {ring ? (
          <Image
            src={ring}
            alt=""
            width={400}
            height={400}
            unoptimized
            loading="eager"
            className={styles.storyWaitRing}
          />
        ) : null}
        {(["left", "right"] as const).flatMap((side) =>
          [1, 2, 3].map((index) => (
            <span
              key={`${side}-${index}`}
              className={styles.storyWaitArrow}
              data-side={side}
              data-step={index}
            >
              {arrow ? (
                <Image src={arrow} alt="" width={10} height={17} unoptimized loading="eager" />
              ) : null}
            </span>
          )),
        )}
      </div>
      <progress className={styles.storyWaitProgress} max={100} value={progress} aria-label={progressLabel} />
      {cancelHref ? (
        <Link href={cancelHref} {...backControl}>{backImage}</Link>
      ) : (
        <button type="button" {...backControl}>{backImage}</button>
      )}
    </div>
  );
}
