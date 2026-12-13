"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import StoryWaitBox from "@/components/story/StoryWaitBox";
import type { MatchTenConfig } from "@/lib/matchTen";
import { miniGames, type MinigamePreparationProps } from "@/lib/minigames";
import SiteSettings from "@/components/SiteSettings";
import { registerPreparedMinigameAssets } from "@/lib/minigameAssets";
import { prepareMinigameAssets } from "@/lib/prepareMinigameAssets";
import styles from "./MinigameLaunch.module.css";

const MatchTenGame = dynamic(() => import("./MatchTenGame"), { ssr: false });
const CafeStregaGame = dynamic(() => import("./cafe-strega-client/CafeStregaClientGame"), { ssr: false });
const SwordTrainingGame = dynamic(() => import("./sword-training/SwordTrainingClientGame"), { ssr: false });

type LaunchProps = { game: "match-ten"; config: MatchTenConfig } | { game: "cafe-strega" | "sword-training" };
type LaunchState = { phase: "download"; progress: number } | { phase: "prepare" | "ready" } | { phase: "error"; message: string };

export default function MinigameLaunch(props: LaunchProps) {
  const { game } = props;
  const title = miniGames.find(entry => entry.slug === game)?.title;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LaunchState>({ phase: "download", progress: 0 });

  useEffect(() => {
    const controller = new AbortController();
    let unregister: (() => void) | undefined;
    void prepareMinigameAssets(game, controller.signal, progress => {
      if (!controller.signal.aborted) setState({ phase: "download", progress });
    }).then(files => {
      if (controller.signal.aborted) return;
      unregister = registerPreparedMinigameAssets(files);
      setState({ phase: "prepare" });
    }).catch(error => {
      if (controller.signal.aborted) return;
      controller.abort();
      setState({ phase: "error", message: error instanceof Error ? error.message : "게임 파일을 불러오지 못했습니다." });
    });
    return () => { controller.abort(); unregister?.(); };
  }, [game, attempt]);

  const onPrepared = useCallback(() => {
    setState(current => current.phase === "prepare" ? { phase: "ready" } : current);
  }, []);
  const onPreparationError = useCallback((message: string) => {
    setState(current => current.phase === "prepare" ? { phase: "error", message } : current);
  }, []);

  useEffect(() => {
    if (state.phase !== "prepare") return;
    const timeout = setTimeout(() => onPreparationError("게임 화면을 준비하는 데 시간이 초과되었습니다."), 45000);
    return () => clearTimeout(timeout);
  }, [state.phase, onPreparationError]);

  const loading = state.phase !== "ready";
  const progress = state.phase === "download" ? Math.floor(state.progress * 100) : undefined;
  const runtime: MinigamePreparationProps = { active: !loading, onPrepared, onPreparationError };
  return (
    <div className="flex min-w-0 flex-1 flex-col" data-minigame-launch={state.phase}>
      {game !== "match-ten" && <SiteSettings overlay />}
      {(state.phase === "prepare" || state.phase === "ready") && (
        <div className="flex min-w-0 flex-1 flex-col" inert={loading} style={loading ? { visibility: "hidden" } : undefined}>
          {props.game === "match-ten" ? <MatchTenGame config={props.config} {...runtime} />
            : game === "cafe-strega" ? <CafeStregaGame {...runtime} /> : <SwordTrainingGame {...runtime} />}
        </div>
      )}
      {loading && (
        <div className={styles.screen}>
          {state.phase === "error" ? (
            <section aria-label={title} className={styles.errorPanel}>
              <h1 className={styles.title}>{title}</h1>
              <p role="alert" className={styles.error}>{state.message}</p>
              <div className={styles.actions}>
                <button type="button" className={styles.retry} onClick={() => {
                  setState({ phase: "download", progress: 0 });
                  setAttempt(previous => previous + 1);
                }}>다시 시도</button>
                <Link href="/minigames/" className={styles.retry}>미니게임 목록</Link>
              </div>
            </section>
          ) : (
            <StoryWaitBox
              progress={progress}
              progressLabel="미니게임 준비 진행률"
              cancelHref="/minigames/"
            />
          )}
        </div>
      )}
    </div>
  );
}
