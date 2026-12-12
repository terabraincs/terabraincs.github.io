import GroupedVoiceList from "@/components/GroupedVoiceList";
import type { CharacterBattleVoiceGroup } from "@/lib/characterBattleVoices";
import type { BattleVoiceArchiveTarget } from "@/lib/cloudflareVoice";

export default function BattleVoiceList({
  groups,
  target,
}: {
  groups: CharacterBattleVoiceGroup[];
  target: BattleVoiceArchiveTarget;
}) {
  return <GroupedVoiceList groups={groups} title="전투 대사" kind="battle" battleTarget={target} />;
}
