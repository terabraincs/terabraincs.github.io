import MinigameLaunch from "@/components/minigames/MinigameLaunch";

// Compatibility URL for earlier verification links; the main route now uses
// this same source-client implementation.
export default function SwordTrainingRebuildPreview() {
  return <MinigameLaunch game="sword-training" />;
}
