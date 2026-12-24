---
title: 百万条数据的表格，除了分页还能怎么优化？
date: "2026-10-09"
category: 前端面试
topic: JavaScript
tags: [性能优化, 虚拟滚动, 懒加载, 浏览器]
description: 把大表格拆成请求、计算和渲染三段，手算虚拟列表的可见范围，再排查滚动加载时的漏页和重复请求。
---

“如果数据有一百万条呢？”这道追问通常接在分页、懒加载之后。回答之前，先确认用户想在这一百万条里做什么。财务要全量导出，运营要看每天的汇总，客服要搜一笔订单。这三个需求很难用同一个表格解决。

## 第一屏很慢，怎么判断时间花在了哪里？

以订单查询为例，从点击查询到首批订单可以操作，至少要经过接口查询、响应下载、解析、转换、组件更新和浏览器绘制。只看 Network 面板里的一条请求耗时，会漏掉后半段。

- **等待响应时间长**，结合服务端日志或 `Server-Timing` 看查询、聚合和缓存耗时，区分网络往返与服务端工作。
- **响应下载慢**，比较传输体积和解压后大小，检查是否一次带回了所有详情、附件和重复字典。
- **请求结束后仍然卡顿**，在 Performance 录制里查找长时间的脚本执行、样式计算、布局与绘制。关注大量同步排序、日期格式化和 DOM 创建。
- **越往下滚越慢**，记录节点数、堆内存和保留的数据页数，查看移出视口的行是否依然挂在页面上。

`await fetch(url)` 在响应头可用时就可能返回。计时只包住它，会遗漏读取和解析响应体的成本。要分别标记 `response.json()` 前后、数据转换前后，再结合浏览器录制确认第一帧实际显示的时刻。

## 如果只能先改一个地方，如何减少到达浏览器的数据？

即使每行按 200 字节粗估，一百万行原始文本就有约 200 MB。传输压缩能降低下载量，但解压、解析和对象分配仍然要付出成本。

| 用户目标     | 可行方案                                 | 需要继续追问                 |
| ------------ | ---------------------------------------- | ---------------------------- |
| 查某一笔订单 | 服务端按单号过滤，只返回列表需要的字段   | 搜索条件是否命中索引         |
| 浏览最近记录 | 稳定排序，按游标分段取数                 | 新数据插入时会不会重复或漏项 |
| 查看趋势     | 服务端按天或类目聚合，按需下钻           | 汇总口径与明细是否一致       |
| 导出全部     | 后台任务生成文件，前端显示进度与下载入口 | 如何处理失败、过期和取消     |

例如按 `createdAt DESC, id DESC` 展示订单，可以把上一页末项的时间和唯一 ID 一起作为游标。只传时间，碰到同一秒创建的几十笔订单时就可能漏数据。游标适合连续浏览，需要随意跳到第几百页时还得考虑额外索引或另一种分页方式。

## 懒加载、无限滚动和虚拟列表分别限制了什么？

懒加载控制**何时取得资源**，例如图片接近视口才下载。无限滚动描述**如何触发下一批内容**。虚拟列表限制**同时存在的行节点数量**。

无限滚动若每次都往页面尾部追加 100 行，滚动 50 批就可能积累 5000 行。虚拟列表可以维持几十行 DOM，但如果保存所有响应，内存仍在增长。实际实现可同时维护一个可见窗口和一个稍大的数据缓存，淘汰远处的页，并保留按游标重新获取的途径。

另一个限制是定位。只有“下一页”游标的接口无法直接取第 80 万条记录。给用户一个能拖到任意位置的滚动条之前，需要确认后端是否支持按范围取数。

## 固定行高的虚拟列表怎样计算开始和结束位置？

假设每行 40 像素，可视区高 400 像素，当前滚动了 845 像素。第 21 行从 840 像素开始，顶部被遮住 5 像素，第 31 行也有 5 像素可见。这里行号从 0 开始，实际能看到 11 行。

```js
function visibleRange({ count, rowHeight, viewport, scrollTop, overscan = 3 }) {
  const height = count * rowHeight;
  const maxTop = Math.max(0, height - viewport);
  const top = Math.min(maxTop, Math.max(0, scrollTop));
  const start = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const end = Math.min(count, Math.ceil((top + viewport) / rowHeight) + overscan);
  return { start, end, offset: start * rowHeight, height };
}

console.log(visibleRange({ count: 1000, rowHeight: 40, viewport: 400, scrollTop: 845 }));
// { start: 18, end: 35, offset: 720, height: 40000 }
```

`end` 是不包含的右边界，正好可以用 `rows.slice(start, end)`。滚动容器内放一个总高为 `height` 的占位层，内部行组从顶部向下平移 `offset` 像素。示例中上下各多渲染 3 行，一共 17 行。

实现时行高要包含边框等实际占用空间，并确保大于零。选中、编辑状态按订单 ID 存到行组件之外，否则行被卸载、复用后容易丢失或串行。

还要留意浏览器对元素布局尺寸的上限。按每行 40 像素算，一百万行需要四千万像素的占位层。应在目标浏览器上核实实际 `scrollHeight`，必要时分段定位或限制一次滚动的逻辑范围。

## 行高不固定，怎样避免图片加载后列表突然跳动？

可以把行号到顶部距离的关系存成前缀和。第 `i` 行的顶部是前面所有行高之和，用二分查找找到覆盖 `scrollTop` 的行。初始值先估算，行挂载后再用 `ResizeObserver` 测量并更新。

假设首个可见订单距窗口顶部为 -5 像素，它上方一行加载图片后长高了 20 像素。若滚动位置保持不变，当前订单就会向下跳。可以记住首个可见订单的 ID 和相对偏移，更新高度后恢复这个锚点。浏览器若已进行滚动锚定，还要避免重复补偿。

行高频繁变动时，直接更新整个前缀和数组的后缀会很贵。可按块维护高度或使用树状数组。能为封面图提前指定宽高比时，先消除这类变化更省事。

## scroll、IntersectionObserver 和 MutationObserver 各自观察什么？

| 手段                   | 收到的信息                       | 适用场景                         |
| ---------------------- | -------------------------------- | -------------------------------- |
| `scroll`               | 容器发生滚动，可读取 `scrollTop` | 精确计算虚拟列表行号             |
| `IntersectionObserver` | 目标相对根容器的交叉状态跨过阈值 | 尾部哨兵进入预取区、图片延迟加载 |
| `MutationObserver`     | DOM 子节点、属性或文本发生变化   | 接管第三方组件动态插入的图片节点 |
| `ResizeObserver`       | 元素尺寸变化                     | 行高测量、容器缩放               |

滚动时 DOM 可能完全没有变化，所以仅用 `MutationObserver` 无法判断是否到底。反过来，插入新的卡片时也可能根本没有滚动。

`scroll` 监听中可以记录最新位置，让同一帧的 DOM 写入集中执行。`requestAnimationFrame` 的频率可能与滚动事件很接近。如果统计上报要求每 200 毫秒最多一次，还需要时间节流。

## 监听了列表底部，为什么第一页之后再也不请求？

常见情况是首批数据太少，哨兵始终处于可见状态，没有再次跨过交叉阈值。可以在加载期间暂时停止观察，等新数据渲染完再观察，让浏览器重新报告初始交叉状态。

```js
function watchTail(root, target, loadPage, onError) {
  let loading = false;
  let stopped = false;

  const observer = new IntersectionObserver(
    async (entries) => {
      if (stopped || loading || !entries.some((entry) => entry.isIntersecting)) return;
      loading = true;
      observer.unobserve(target);
      try {
        const hasMore = await loadPage();
        if (!stopped && hasMore) observer.observe(target);
      } catch (error) {
        if (!stopped) onError(error);
      } finally {
        loading = false;
      }
    },
    { root, rootMargin: "0px 0px 300px 0px" },
  );

  observer.observe(target);
  return () => {
    stopped = true;
    observer.disconnect();
  };
}
```

这里约定 `root` 是实际滚动容器，`target` 是尾部一个有高度的节点。`loadPage` 在列表更新到 DOM 后才返回是否还有下一页。底部 300 像素预取量要根据滚动速度和接口延迟调整。

接口必须能推进游标。若响应一直返回相同游标却声称还有下一页，应停止并提示重试，避免空转。上例失败后暂停观察，由重试按钮重新建立监听。切换筛选条件时，还需在请求层取消旧查询或丢弃过期响应，`disconnect()` 只负责停止观察。

## 怎么证明优化生效，又没有破坏可用性？

用同一批数据、同一视口和相同节流设置，依次录制首次查询、快速滚动、连续切换筛选、回到顶部四段操作。首屏比较可用时间和传输量，滚动比较帧耗时与 DOM 节点数，反复操作后再看保留内存和请求次数。

例如上面的固定行高模型，正常滚动中渲染的数据行应稳定在 16 至 17 行左右，靠近两端还会更少。如果 DOM 保持稳定但内存持续上涨，下一步应查缓存、未断开的观察器和保留旧数据的回调。

最后用键盘滚动和切换焦点，编辑一行后滚出再滚回，检查状态是否还在。浏览器的页内查找通常只能命中已渲染内容，需要全量检索时应提供单独的查询入口。

**参考资料** · [长列表虚拟化](https://web.dev/articles/virtualize-long-lists-react-window) · [交叉观察器](https://developer.mozilla.org/zh-CN/docs/Web/API/Intersection_Observer_API) · [DOM 变动观察器](https://developer.mozilla.org/zh-CN/docs/Web/API/MutationObserver) · [Chrome Performance 面板](https://developer.chrome.com/docs/devtools/performance/overview)
