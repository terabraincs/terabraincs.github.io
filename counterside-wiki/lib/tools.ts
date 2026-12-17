import birthdayCover from "@/app/tools/birthday-calendar/cover.svg";

export type ToolSummary = {
  slug: string;
  title: string;
  imagePath: string;
};

export const toolsCatalog: ToolSummary[] = [
  {
    slug: "squad-code",
    title: "편성 공유코드",
    imagePath: "/tools/squad-tools.svg",
  },
  {
    slug: "image-maker",
    title: "나만의 카드·아이템 만들기",
    imagePath: "/tools/image-maker.svg",
  },
  {
    slug: "birthday-calendar",
    title: "생일 달력",
    imagePath: birthdayCover.src,
  },
];
