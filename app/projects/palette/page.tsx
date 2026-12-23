import { Studio } from "@/components/studio";

export const metadata = {
  title: "山野色卡",
  description: "浏览风景插画的配色，复制 HEX 色值。",
  alternates: { canonical: "/projects/palette" },
};

export default function PalettePage() {
  return <Studio mode="palette" title={metadata.title} />;
}
