---
title: "从 flex: 1 开始，排查 CSS 布局里的八个意外"
description: 等宽列被长标题撑破，弹窗的层级怎么调都不对。用几个能算出答案的小例子拆解布局问题。
date: "2026-09-02"
category: 前端面试
topic: CSS
tags: [Flexbox, Grid, 布局]
---

把两个标签页都设成 `flex: 1`，其中一个换成很长的文件名，另一个就被挤到角落了。这道题真正有意思的地方在于，简写、空间分配和最小尺寸是三个独立的判断。

## flex: 1 展开后是什么？和 auto 有什么区别？

浏览器通常把单个正数 `flex: 1` 展开为 `1 1 0%`。三个值依次是放大因子、缩小因子和参与分配前的基准尺寸。`flex: auto` 展开为 `1 1 auto`，会先看主轴上的尺寸设置，尺寸也是 `auto` 时再看内容。`flex: none` 是 `0 0 auto`。

举个可以心算的例子。容器内容区 620px，两列间隔 20px，子项没有边距和内边距，最小宽度为 0。

| 设置                                     |  左列 |  右列 |
| ---------------------------------------- | ----: | ----: |
| 两列均为 `flex: 1`                       | 300px | 300px |
| 左边 1，右边 2，基准均为 0               | 200px | 400px |
| 两列均为 `auto`，基准分别为 100 和 200px | 250px | 350px |

还有一个容易忽略的追问。规范的简写展开用的是 `0`，浏览器常用 `0%`。列方向、父容器高度不确定时，百分比基准可能按内容计算，绝对的 `0px` 则始终是零。

## 同样允许收缩，为什么宽列缩得更多？

假设两列基准宽度为 300 和 200px，只剩 400px 可用，`flex-shrink` 都是 1。分配负空间时要把收缩因子乘以各自的内部基准尺寸，比例是 3∶2。左列让出 60px，右列让出 40px，结果是 240 和 160px。碰到最小或最大尺寸限制，浏览器还要固定受限项，重新分配剩余空间。

## 标题省略号为什么没有出现？

行方向上的 flex 子项默认有自动最小宽度。长 URL 没有可用断点时，内容最小宽度可以很大。即便标题本身写了省略号，外层仍然可能拒绝缩小。

```css
.row {
  display: flex;
  gap: 12px;
}
.copy {
  flex: 1;
  min-width: 0;
}
.title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.action {
  flex: none;
}
```

这里 `.copy` 是直接参与 flex 布局的子项，`.title` 在它里面。排查时从标题往外逐层看，找到实际溢出的那一层。换成纵向布局，如果想让中间一栏独立滚动，常用的对应处理是 `min-height: 0` 配合 `overflow: auto`。

## Grid 已经用了 1fr，为什么页面还会横向滚动？

单独的 `1fr` 带有自动最小轨道尺寸。两列布局中，右侧的大表格可能把整个轨道撑开。可以把容器写成 `grid-template-columns: 220px minmax(0, 1fr)`，再让表格外层横向滚动。

什么时候选 Grid？如果卡片要跨行对齐标题和价格，先把行列轨道画出来更自然。如果只要一排按钮随文字长度排列，Flexbox 通常更直接。

## width: 100% 还会超出父容器吗？

父级内容宽度 320px，子项 `width: 100%`，左右各有 16px 内边距和 1px 边框。在 `content-box` 下，边框盒宽度是 354px。改为 `border-box`，边框盒为 320px，内容剩下 286px。外边距仍在这个宽度之外。

另一个常见来源是 `100vw`。在有传统垂直滚动条的桌面环境，视口宽度可能大于可用区域。先比较 `document.documentElement.scrollWidth` 和 `clientWidth`，再查最宽的元素。

## 父元素为什么像是跟着子元素一起向下移动？

普通块布局中，父级没有上边框、上内边距等分隔，首个流内块的上外边距可能和父级发生折叠。两个正外边距折叠通常取较大值。若上下留白属于容器设计，直接用父级内边距最清楚。

需要隔离内部浮动或阻止父子外边距折叠时，可以用 `display: flow-root` 建立新的块格式化上下文（BFC）。它也能让父级高度包含内部浮动。使用 `overflow: hidden` 前要确认是否会裁掉阴影和浮层。

## 为什么 z-index 设成 9999 还是被盖住？

假设页头的层叠级别是 2，内容区是 1，两者形成同级层叠上下文。弹窗在内容区里，即便给它 9999，在页头看来整个内容区仍然处于下面。祖先上的 `transform`、小于 1 的 `opacity` 或 `isolation: isolate` 都值得检查。

先在开发者工具里向上找创建层叠上下文的祖先。业务浮层可以挂到统一容器，真正的模态弹窗还可以用 `dialog.showModal()` 进入顶层，并处理关闭后的焦点恢复。

## sticky 表头为什么失效？

先看有没有设置 `top: 0` 这样的吸附阈值。然后从表头向上找最近建立滚动机制的祖先。外层为了裁切圆角写了 `overflow: hidden`，它可能成为吸附的参照，即使用户实际在滚动页面。

最后看空间。表头不能超出其包含块，父元素只有表头那么高，或者 Grid 子项被拉伸到整列高度，就没有可供吸附的行程。临时切换 `align-self: start`，比反复改 `z-index` 更容易验证这个猜想。

延伸阅读：[MDN 的 flex 简写](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/flex) · [块格式化上下文](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Display/Block_formatting_context) · [层叠上下文](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Positioned_layout/Stacking_context)
