---
title: ECharts 报表怎么封装，切换筛选后为什么还留着旧曲线？
description: 从门店排行和销售趋势两张图出发，处理实例复用、序列合并、容器变化和大数据量绘制。
date: "2026-10-06"
category: 前端面试
topic: 数据可视化
tags: [ECharts, 报表, 组件封装, 性能优化]
---

「做过两种报表，组件是怎么封装的？」这道题可以先画两张草图，找出相同的部分，再看看哪些逻辑放到一起反而会让代码难读。这里用门店排行和销售趋势作为示例，代码采用 Apache ECharts 5 或 6 的模块化接口。

## 两张报表有什么区别，为什么不用同一个配置对象？

门店排行回答「谁卖得多」，销售趋势回答「哪一天发生了变化」。同一笔订单进入两张图后，聚合维度和交互目标都变了。

| 需求           | 门店排行               | 销售趋势                   |
| -------------- | ---------------------- | -------------------------- |
| 聚合           | 按门店汇总，取前十     | 按业务日汇总，按时间升序   |
| 图形           | 横向柱状图，容纳长店名 | 折线图，对比本期和去年同期 |
| 点击           | 打开指定门店明细       | 查看某一业务日的订单       |
| 容易忽略的边界 | 同名门店、并列名次     | 时区、缺失日期、同期对齐   |

先和产品确认一个细节。如果某天没收到数据，要显示零还是断线？零意味着已经确认没有销售，缺失意味着暂时不知道。后者可以补齐时间轴、把该点标记为缺失，并保留折线的断口。这个决定应该在整理数据时做，图表组件无需猜测。

## 组件封装到什么程度比较合适？

我会把查询、配置和图表实例分开，让改一项需求时只动少量代码。

- 页面持有门店和日期筛选条件，决定请求、重试、空状态与点击后的跳转。快速切换时取消旧请求，或用递增序号忽略过期响应。
- `makeRankOption(rows)` 和 `makeTrendOption(rows)` 是两个纯函数，分别处理排序、字段映射和图形配置。可以不启动浏览器就测试返回值。
- 图表容器接收配置和事件回调，负责 `init`、`setOption`、`resize` 和 `dispose`。容器不知道订单接口的路径。

如果写出了 `isRank`、`isCompare`、`isDrillDown` 等越来越多互相影响的开关，就回头看它们是否应该分别留在两份配置函数里。一个简单的判断方法是，新增第三种报表时，图表容器能否保持原样。

## 怎样按需引入 ECharts，为什么配置正确却画不出来？

```js
// report-charts.js
import * as echarts from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { DatasetComponent, GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([
  BarChart,
  LineChart,
  DatasetComponent,
  GridComponent,
  TooltipComponent,
  CanvasRenderer,
]);

export { echarts };
```

使用 `echarts/core` 时，图形、坐标系所需组件和渲染器都要注册。补上 `legend` 或 `dataZoom` 配置时，也要记得注册对应组件。排查空白图时先看控制台，再看容器宽高和实际传给 `setOption` 的数据。

**按需引入和按需加载解决不同的问题。** 上面的写法限制打进包里的模块范围。若希望用户进入报表页才下载图表代码，可以在路由层动态导入页面，并确保其他首屏模块没有静态导入同一个图表模块。

## dataset 和 encode 有什么好处？

假设门店接口返回的是 `{ id, store, amount }`。如果把名称和数值拆成两份数组再各自排序，很容易让柱子对错店名。把整行放在一起更方便。

```js
function makeRankOption(rows) {
  const top = [...rows].sort((a, b) => b.amount - a.amount).slice(0, 10);
  return {
    dataset: { dimensions: ["id", "store", "amount"], source: top },
    tooltip: {},
    xAxis: { type: "value" },
    yAxis: { type: "category", inverse: true },
    series: [
      {
        id: "sales-ranking",
        type: "bar",
        encode: { x: "amount", y: "store", itemId: "id" },
      },
    ],
  };
}
```

`dataset` 提供数据表，`encode` 指定哪列映射到哪个轴，`itemId` 提供数据项的标识。这里只复制再排序，避免改变父组件数组的顺序。`inverse: true` 让第一名显示在上方。

示例假定店名唯一。遇到同名门店，要给类目轴提供可区分的标签，例如「中山店 · 001」。仅添加 `itemId` 并不能保证类目名称不重复。点击时则始终使用业务 ID。

## 从两条折线切到一条，旧曲线为什么没消失？

`setOption` 默认会合并配置。只传一条新折线时，另一条旧序列可能仍被保留。先给序列分配稳定的 `id`，切换对比开关时传入本次需要的完整序列列表。

```js
function updateTrend(chart, dates, current, previous, compare) {
  const series = [{ id: "current", name: "本期", type: "line", data: current }];
  if (compare) {
    series.push({ id: "previous", name: "同期", type: "line", data: previous });
  }

  chart.setOption(
    {
      xAxis: { type: "category", data: dates },
      yAxis: { type: "value" },
      series,
    },
    { replaceMerge: ["series"] },
  );
}
```

这段代码假定本期与同期的值都已按 `dates` 对齐。关闭对比时，匹配上的本期序列继续合并，没有匹配的同期序列被移除。

- 只更新同一序列的数据时，通常用默认合并即可。
- 需要删除部分序列时，可以用 `replaceMerge: ["series"]`。同 ID 仍会合并，想清除某个旧属性也要检查具体字段。
- 从排行切成完全不同的坐标系时，可以传完整配置并使用 `notMerge: true`。之前的缩放、图例选中等交互状态也可能重置。
- `lazyUpdate: true` 可以把视图更新延后到下一帧，不能自动减少接口传输量或业务侧的数据处理成本。

## 图表放进弹窗后，为什么必须拖一下窗口才显示？

常见原因是初始化时弹窗还隐藏着，容器宽高为零。等弹窗打开、布局稳定后再初始化，随后观察容器尺寸。侧栏折叠和网格重排都可能改变容器宽度，浏览器窗口却没有发生 `resize`。

下面的容器函数保留最新配置，第一次收到有效尺寸时才创建实例。CSS 仍需给容器明确高度，例如 `height: 320px`。

```js
import { echarts } from "./report-charts.js";

function mountRanking(el, onSelect) {
  let chart;
  let option;

  function onClick(event) {
    if (event.seriesId === "sales-ranking" && event.data?.id != null) {
      onSelect(event.data.id);
    }
  }

  const observer = new ResizeObserver(() => {
    if (!el.clientWidth || !el.clientHeight) return;
    if (chart) {
      chart.resize();
      return;
    }
    chart = echarts.init(el);
    chart.on("click", onClick);
    if (option) chart.setOption(option);
  });
  observer.observe(el);

  return {
    update(rows) {
      option = makeRankOption(rows);
      chart?.setOption(option);
    },
    dispose() {
      observer.disconnect();
      chart?.off("click", onClick);
      chart?.dispose();
      chart = undefined;
    },
  };
}
```

在 Vue 中，可以挂载后调用 `mountRanking`，数据变化时调用 `update`，卸载前调用 `dispose`。React 中则把创建和清理放在配对的 Effect 里。遇到频繁的拖拽缩放，可以把连续尺寸通知合并到一帧内处理，卸载时记得取消待执行的回调。

## 点击一次却打开三个弹窗，先检查哪里？

先在监听器入口记录触发次数。如果刷新三次数据后恰好执行三遍，优先检查 `chart.on("click", ...)` 是否写在数据监听器里。上面的例子只在创建实例时绑定一次，销毁时用相同的函数引用卸载。

第二个问题是点击后取谁的 ID。图表已经排过序、筛过前十，`dataIndex` 对应的是图表当前的数据位置，用它回查原始接口数组可能点错门店。这里直接读 `event.data.id`，前提是图表保留了对应的对象数据。若源数据采用数组结构，回调中也得按实际维度取值。

如果两个图需要联动，可以在页面中维护一个选中的门店 ID。用户点击改变该 ID，再按需要用 `dispatchAction` 高亮另一张图。双向联动时要区分程序触发和用户触发，避免事件来回传播。

## 十万条数据往图里一放就卡，该从哪里优化？

先把十万条订单和十万个图形分开考虑。排行只显示十家门店时，最有效的一步可能是让服务端按筛选条件完成汇总与排序，仅返回前十行。前端直接截取原始订单的前十条，会改变业务含义。

趋势图要保留时间结构，可以按下面的顺序排查。

| 观察                   | 可尝试的改动                                         | 需要复核               |
| ---------------------- | ---------------------------------------------------- | ---------------------- |
| 网络和 JSON 解析耗时高 | 服务端按时间窗口聚合，缩放后再查细节                 | 日期边界和合计是否一致 |
| 数据处理阻塞输入       | 减少重复排序，必要时交给 Worker 做聚合               | 传输与复制成本         |
| 画布绘制或动画慢       | 关闭密集点的 `showSymbol` 和大规模动画，评估折线采样 | 峰值和异常点是否丢失   |
| 持续推送导致频繁重绘   | 合并一批更新，限制可见时间窗口                       | 最新值延迟及内存增长   |

如果图的用途是告警，平均采样可能让尖峰消失。可以按时间桶保留极值，或者另画一条峰值线。验收时放入一个已知异常点，确认优化前后都能看见它。流畅和可解释要一起验证。

---

延伸阅读：[按需引入](https://echarts.apache.org/handbook/zh/basics/import/)、[数据集与维度映射](https://echarts.apache.org/handbook/zh/concepts/dataset/)、[容器尺寸与销毁](https://echarts.apache.org/handbook/zh/concepts/chart-size/)、[实例 API 与合并规则](https://github.com/apache/echarts-doc/blob/master/zh/api/echarts-instance.md)。
