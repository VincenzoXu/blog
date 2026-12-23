export type Project = {
  title: string;
  description: string;
  href: string;
  image: string;
  stack: string[];
};

export const projects: Project[] = [
  {
    title: "山海明信片",
    description: "挑一幅风景，写下此刻想说的话，做一张可以寄给朋友的明信片。",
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
