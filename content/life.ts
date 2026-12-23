export type Moment = {
  id: string;
  date: string;
  title: string;
  text: string;
  image: string;
  alt: string;
  colors: string[];
};

// 示例手记。id 同时用于手记锚点和明信片链接，发布后尽量保持不变。
const entries: Moment[] = [
  {
    id: "pine-window",
    date: "2026-12-22",
    title: "松林里的灯",
    text: "林子里天黑得早。窗户透出一点暖黄，整座山就有了回家的方向。",
    image: "/images/lodge.webp",
    alt: "层层松林间有一间亮着暖灯的木屋",
    colors: ["#173D37", "#4C746A", "#93AC9B", "#E8E1C9", "#FFD46D"],
  },
  {
    id: "evening-tide",
    date: "2026-12-14",
    title: "最后一班潮汐",
    text: "浪把脚印一行行擦掉。太阳刚要落进海里，灯塔就亮了。",
    image: "/images/beacon.webp",
    alt: "日落时的灯塔、海面上的小帆船和飞鸟",
    colors: ["#453544", "#AA7B74", "#FBB88B", "#FFF1BC", "#839EB8"],
  },
  {
    id: "first-snow",
    date: "2026-12-06",
    title: "云散了几分钟",
    text: "山顶从云里探出来，露出一道白边。等水烧开，雪线又藏起来了。",
    image: "/images/mountains.webp",
    alt: "深色山林后，雪峰从雾气中显露",
    colors: ["#142F39", "#526D82", "#9DB9C7", "#D8DFDB", "#FFF4DB"],
  },
  {
    id: "quiet-night",
    date: "2026-11-27",
    title: "月亮走得很慢",
    text: "关掉桌灯，窗玻璃里的人影不见了。远处的山脊上多了一轮月亮。",
    image: "/images/night.webp",
    alt: "深蓝色的星空下，满月悬在山脊上方",
    colors: ["#112B3E", "#2A4360", "#5B6782", "#9A99B5", "#FFF4D1"],
  },
];

export const moments = entries.toSorted((a, b) => b.date.localeCompare(a.date));
