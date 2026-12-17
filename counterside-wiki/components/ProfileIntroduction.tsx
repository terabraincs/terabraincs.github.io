import CharacterProfileIcon from "@/components/CharacterProfileIcon";
import type { CharacterProfileIcon as ProfileIcon } from "@/lib/characterProfileIcon";

type ProfileIntroductionProps = {
  text: string;
  icon: ProfileIcon | null;
  name: string;
  grade: string;
};

export default function ProfileIntroduction({
  text,
  icon,
  name,
  grade,
}: ProfileIntroductionProps) {
  return (
    <div className="min-h-32 border-b border-[#343844] py-5 text-base leading-7 text-[#9ca3af]">
      <div className="flex flex-col gap-5">
        {icon ? (
          <div className="w-fit rounded-md border border-[#343844] bg-[#171a21] p-3">
            <CharacterProfileIcon icon={icon} name={name} grade={grade} />
          </div>
        ) : null}
        {text ? (
          <blockquote className="min-w-0 border-l-4 border-white bg-[#171a21]/70 px-5 py-4 text-[#d1d5db] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]">
            <p className="whitespace-pre-line">{text}</p>
          </blockquote>
        ) : null}
      </div>
    </div>
  );
}
