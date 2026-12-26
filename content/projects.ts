export type Project = {
  title: string;
  description: string;
  href: string;
  image: string;
  stack: string[];
};

export const projects: Project[] = [
  {
    title: "调试工具箱",
    description: "换算不同时区的时间戳，处理 Base64、JSON 和 URL 参数。",
    href: "/projects/devtools",
    image: "/images/night.webp",
    stack: ["TypeScript", "Intl", "Web APIs"],
  },
  {
    title: "明信片",
    description: "导入一张照片，或挑一幅插画，写几句话寄给朋友。",
    href: "/projects/postcard",
    image: "/images/beacon.webp",
    stack: ["Canvas", "TypeScript"],
  },
  {
    title: "山野色卡",
    description: "从远山、松林和暮色里选出几组颜色，复制色值，用在下一次设计里。",
    href: "/projects/palette",
    image: "/images/lodge.webp",
    stack: ["React", "CSS"],
  },
];
