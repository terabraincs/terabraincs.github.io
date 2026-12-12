"use client";

import { useEffect, useEffectEvent, type RefObject, type VideoHTMLAttributes } from "react";
import { canStreamCloudflareStoryMovie, playDownloadedMovieParts, type PreparedStoryMovie } from "@/lib/cloudflareStoryMovie";
import { STORY_MOVIE_PREPARE_WAIT_LIMIT_MS } from "@/lib/storyPlayback";
import { setSiteMediaVolume } from "@/lib/siteMediaVolume";

export default function StoryHostedMovie({ movie, videoRef, onUnavailable, ...props }: Omit<VideoHTMLAttributes<HTMLVideoElement>, "src"> & {
  movie: PreparedStoryMovie;
  videoRef: RefObject<HTMLVideoElement | null>;
  onUnavailable: () => void;
}) {
  const unavailable = useEffectEvent(onUnavailable);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setSiteMediaVolume(video, "video");
    const controller = new AbortController();
    const { signal } = controller;
    let objectUrl = "";
    let usedMediaSource = false;
    let finished = false;
    let timer: number | undefined;
    const ready = () => window.clearTimeout(timer);

    function attach(source: Blob | MediaSource) {
      ready();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(source);
      video!.src = objectUrl;
      // The client's decoder deadline starts after the complete file is available.
      timer = window.setTimeout(failed, STORY_MOVIE_PREPARE_WAIT_LIMIT_MS);
    }

    function failed() {
      if (signal.aborted || finished) return;
      ready();
      if (movie.parts.length > 1 && !usedMediaSource && canStreamCloudflareStoryMovie()) {
        attachMediaSource();
        return;
      }
      finished = true;
      unavailable();
    }

    function attachMediaSource() {
      usedMediaSource = true;
      const media = new MediaSource();
      attach(media);
      void playDownloadedMovieParts(media, video!, movie.parts, signal).catch(failed);
    }

    video.addEventListener("canplay", ready);
    video.addEventListener("playing", ready);
    video.addEventListener("error", failed);
    if (movie.useMediaSource) attachMediaSource();
    else attach(movie.blob);
    return () => {
      controller.abort();
      ready();
      video.removeEventListener("canplay", ready);
      video.removeEventListener("playing", ready);
      video.removeEventListener("error", failed);
      video.pause();
      video.removeAttribute("src");
      video.load();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [movie, videoRef]);
  return <video {...props} ref={videoRef} />;
}
