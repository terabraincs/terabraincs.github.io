import type { StoryScene } from "./storyPlayback.ts";

// STV-INT-010: the web viewer intentionally replays the original event on every
// shortcut click. The client's UserUID/PlayerPrefs first-open gate is not used.
export const STORY_OMEN_INTRO_URL = "/story/reader/?event=omen";
export const STORY_OMEN_RETURN_URL = "/story/?view=omen";
export const STORY_OMEN_INTRO_SCENE = {
  id: "INTRO_OMEN_MOVIEPLAY",
  title: "전조",
  commandCount: 49,
  url: "/story/reader/scenes/INTRO_OMEN_MOVIEPLAY.json",
};
export const STORY_OMEN_INTRO_MOVIE_URL = "/story/omen-intro/OMEN_INTRO_KOR.mp4";

export function isStoryOmenIntroRequest(parameters: URLSearchParams) {
  return parameters.get("event") === "omen";
}

export function resolveStoryOmenIntroMovie(scene: StoryScene): StoryScene {
  if (scene.id !== STORY_OMEN_INTRO_SCENE.id) return scene;
  return {
    ...scene,
    commands: scene.commands.map((command) =>
      command.movieName === "OMEN_INTRO.mp4"
        ? { ...command, movieUrl: STORY_OMEN_INTRO_MOVIE_URL }
        : command,
    ),
  };
}
