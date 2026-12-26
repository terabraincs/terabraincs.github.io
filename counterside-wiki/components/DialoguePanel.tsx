import type { ComponentType } from "react";
import VoicePlayButtons from "@/components/VoicePlayButton";

export type DialogueEntry = {
  id: string;
  label: string;
  text: string;
  audioPath: string;
  japaneseAudioPath?: string;
  playbackLabel?: string;
};

type DialoguePanelProps = {
  dialogues: DialogueEntry[];
  extraDialogues?: DialogueEntry[];
  extraTitle?: string;
  extraBadge?: string;
  className?: string;
  textComponent?: ComponentType<DialogueTextProps>;
  preserveLineBreaks?: boolean;
};

type DialogueTextProps = {
  text: string;
  className: string;
};

function DialogueText({ text, className }: DialogueTextProps) {
  return <p className={className}>{text}</p>;
}

function DialogueCard({
  dialogue,
  badge,
  playbackSuffix = "대사",
  textComponent: TextComponent,
  preserveLineBreaks,
}: {
  dialogue: DialogueEntry;
  badge?: string;
  playbackSuffix?: string;
  textComponent: ComponentType<DialogueTextProps>;
  preserveLineBreaks: boolean;
}) {
  return (
    <div className="voice-dialogue-card border border-[#343844] bg-[#0b0d12] p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-black text-[#bf9000]">{dialogue.label}</p>
          {badge ? (
            <span className="border border-[#4b5160] bg-[#222631] px-1.5 py-0.5 text-[10px] font-black text-[#cfd4dc]">
              {badge}
            </span>
          ) : null}
        </div>
        {dialogue.audioPath || dialogue.japaneseAudioPath ? (
          <VoicePlayButtons
            src={dialogue.audioPath}
            japaneseSrc={dialogue.japaneseAudioPath}
            label={dialogue.playbackLabel ?? `${dialogue.label} ${playbackSuffix}`}
          />
        ) : null}
      </div>
      <TextComponent
        text={dialogue.text}
        className={`mt-2 text-base leading-7 text-[#d1d5db]${preserveLineBreaks ? " whitespace-pre-line" : ""}`}
      />
    </div>
  );
}

export default function DialoguePanel({
  dialogues,
  extraDialogues = [],
  extraTitle = "추가 대사",
  extraBadge,
  className = "mt-5",
  textComponent = DialogueText,
  preserveLineBreaks = false,
}: DialoguePanelProps) {
  return (
    <div className={`rounded-md border border-[#343844] bg-[#171a21] ${className}`}>
      {dialogues.length > 0 ? (
        <div className="grid gap-3 p-3 sm:p-5">
          <h3 className="text-lg font-bold text-[#e5e7eb]">기본 대사</h3>
          {dialogues.map((dialogue) => (
            <DialogueCard
              key={dialogue.id}
              dialogue={dialogue}
              textComponent={textComponent}
              preserveLineBreaks={preserveLineBreaks}
            />
          ))}
        </div>
      ) : null}
      {extraDialogues.length > 0 ? (
        <details className="group/extra pb-3 sm:pb-5">
          <summary className={`group/toggle relative flex min-h-15 cursor-pointer list-none flex-wrap items-center gap-2 px-3 pt-2 sm:px-5 [&::-webkit-details-marker]:hidden ${dialogues.length > 0
            ? "before:absolute before:-inset-x-px before:top-0 before:h-1.5 before:rounded-t-md before:border-x before:border-t before:border-[#343844]"
            : ""
          }`}>
            <span className="text-lg font-bold text-[#e5e7eb]">{extraTitle}</span>
            <span className="text-xs font-semibold text-[#b1bac9]">{extraDialogues.length}개</span>
            <span className="ml-auto inline-flex h-9 min-w-18 items-center justify-center gap-1.5 rounded-md border border-[#4b5160] bg-[#222631] px-2 text-[13px] font-bold text-[#cfd4dc] transition-colors group-hover/toggle:border-[#737d90] group-hover/toggle:bg-[#2e3542] group-hover/toggle:text-white sm:min-w-20 sm:px-3">
              <span className="group-open/extra:hidden">펼치기</span>
              <span className="hidden group-open/extra:inline">접기</span>
              <span aria-hidden="true" className="text-lg font-medium leading-none group-open/extra:hidden">+</span>
              <span aria-hidden="true" className="hidden text-lg font-medium leading-none group-open/extra:inline">−</span>
            </span>
          </summary>
          <div className="mt-1.5 grid gap-3 px-3 sm:px-5">
            {extraDialogues.map((dialogue) => (
              <DialogueCard
                key={dialogue.id}
                dialogue={dialogue}
                badge={extraBadge}
                playbackSuffix={extraTitle}
                textComponent={textComponent}
                preserveLineBreaks={preserveLineBreaks}
              />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}
