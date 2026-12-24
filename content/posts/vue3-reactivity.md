---
title: Vue 3 从 ref 到列表更新，中间发生了什么？
date: "2026-09-20"
category: 前端面试
topic: Vue
tags: [Vue 3, 响应式, 组合式 API, 虚拟 DOM, Diff]
description: 顺着报表筛选、异步加载和行重排，理解代理、组件通信与带 key 的列表比较。
---

给报表加一个“只看异常”的开关。勾上它以后，筛选条件变了，请求重新发出，表格里几行数据的位置也换了。这个小功能刚好能把面试里分开问的几件事接起来。

## 为什么要用响应式变量？普通 let 不行吗？

普通变量当然也能保存值。问题在于，写入之后谁能知道要更新页面？普通的 `let onlyErrors = false` 赋值时没有给 Vue 发出信号。换成 `ref(false)`，渲染期间读到它的值时，Vue 可以记录这次依赖，赋新值时再通知使用它的地方。

我会把影响界面的开关、加载状态做成响应式数据。只用来比较请求先后顺序的序号，如果没有视图或其他响应式逻辑读取它，留作普通变量就够了。

## Vue 3 的 Proxy 比 Vue 2 改变了什么？

Vue 2 的典型做法是遍历已有属性，逐个安装 getter 和 setter。Vue 3 的 `reactive` 返回对象代理，可以在访问发生时拦截操作。新加字段、删除字段、按索引修改数组，都能通过代理被观察到。

```js
import { reactive, watchEffect } from "vue";

const raw = {};
const filters = reactive(raw);
watchEffect(() => console.log(filters.city ?? "全部"));
filters.city = "杭州";
```

首次执行时，哪怕 `city` 还不存在，读取操作也经过了代理。稍后新增字段会让这段逻辑再次运行。如果改成 `raw.city = "杭州"`，就绕过了代理。此后手动读可能拿到新值，订阅者却没收到通知。

读源码时可以先找三个角色。当前执行的响应式副作用负责读取，`track` 记录目标对象和属性关联的依赖，`trigger` 找到受影响的订阅者。组件渲染还有调度和批处理，不能把每次属性写入都算作一次 DOM 操作。

## ref、reactive 和 shallowRef 怎么选？

| 报表中的数据         | 可以怎么写                        | 主要更新方式                |
| -------------------- | --------------------------------- | --------------------------- |
| 只看异常             | `ref(false)`                      | 切换 `.value`               |
| 多字段查询条件       | `reactive({ city: "", page: 1 })` | 保持同一对象，更新属性      |
| 接口整批返回的大列表 | `shallowRef([])`                  | 收到结果后整体替换 `.value` |

普通 `ref` 也能装对象，通常会把对象转成深层响应式代理。深层代理可以在访问嵌套对象时按需创建。`shallowRef` 只跟踪外层的 `.value`，内部若是普通数组，直接 `push` 不会通知依赖它的渲染。

这里还有一道追问。即使省掉了深层代理开销，一次渲染十万行表格仍然要创建大量 DOM。解决这个问题要靠分页、虚拟滚动或减少展示的行数。

## 解构为什么会丢失响应性？Vue 3.5 解决了吗？

```js
import { reactive, toRef } from "vue";

const filters = reactive({ page: 1 });
const { page } = filters;
const linkedPage = toRef(filters, "page");
filters.page = 2;
console.log(page, linkedPage.value); // 1 2
```

第一次解构取出了当时的数字。读取这个局部变量时，已经没有再次访问代理属性的动作了。`toRef` 保留了读写原属性的通道。需要同时拆出多个已有字段时，可以用 `toRefs`。

Vue 3.5 在 `<script setup>` 内对直接从 `defineProps()` 解构的变量做了编译转换。这个特例没有改变普通 JavaScript 解构的行为。要把解构出的 prop 交给 `watch`，仍然应传入 `() => page` 这样的读取函数。

## v-model 到了 Vue 3 有哪些变化？

Vue 2 组件的默认约定是 `value` 和 `input`。Vue 3 默认变为 `modelValue` 和 `update:modelValue`，还支持同一组件上多个具名绑定。比如分页器的 `v-model:page="filters.page"` 可以展开为下面的形式。

```html
<Pager :page="filters.page" @update:page="filters.page = $event" />
```

在 Vue 3.4 及以上的子组件中，`<script setup>` 可以直接用 `defineModel` 声明这一对 prop 和事件。

```js
const page = defineModel("page", { type: Number, required: true });
function nextPage() {
  page.value += 1;
}
```

给这个 ref 赋值会触发更新事件。调试时，如果子组件发的是 `update:modelValue`，父组件监听的却是 `update:page`，就能解释为什么按下“下一页”没有效果。

## 组合式 API 的优势只是可以少写几行吗？

想象一下查询逻辑已经散落在 `data`、`watch`、`methods` 和生命周期钩子中。再加一张独立报表，就得考虑怎样复用查询条件、请求取消和错误处理。把它们放在一个组合式函数里，可以让每次调用拥有自己的状态，也能从参数看出它依赖什么。

下面的函数接收一个返回完整查询 URL 的 getter。每当条件改变，旧请求就会被取消。

```js
import { ref, shallowRef, watch } from "vue";

function useReport(getUrl) {
  const rows = shallowRef([]);
  const error = ref(null);
  watch(
    getUrl,
    async (url, _, onCleanup) => {
      const controller = new AbortController();
      const { signal } = controller;
      onCleanup(() => controller.abort());
      error.value = null;
      try {
        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!signal.aborted) rows.value = data.rows;
      } catch (err) {
        if (!signal.aborted) error.value = err;
      }
    },
    { immediate: true },
  );
  return { rows, error };
}
```

在组件的 `setup` 中同步调用 `useReport(() => "/api/report?page=" + filters.page)`，页码就成为监听源。这里用 `watch` 明确指定依赖。如果改用异步 `watchEffect`，要记住它只自动收集第一次 `await` 之前同步读取的依赖。

## h 函数返回的到底是什么？

模板会编译成渲染函数，也可以手写渲染函数。下面这个函数根据一条报表记录生成按钮。

```js
import { h } from "vue";

function renderDetailButton(row, openDetail) {
  return h("button", { type: "button", onClick: () => openDetail(row.id) }, row.name);
}
```

`h` 返回一个虚拟节点，也就是描述节点类型、属性和子内容的 JavaScript 对象。真正创建元素、绑定事件和更新文本由渲染器负责。遇到列结构由配置决定的表格，函数可以方便地组合不同单元格。固定结构的页面通常用模板更直观，编译器还可以标记动态部分，减少更新时的比较工作。

## 列表重新排序时，diff 怎样减少移动？

假设每行都有稳定、唯一的业务 ID，旧顺序是 `A B C D E`，新顺序是 `A D B C E`。Vue 3 处理这类带 key 的子节点时，可以按下面的过程理解。

1. 从两端同步，先处理没有换位置的 `A` 和 `E`。
2. 为中间区间的新节点建立 key 到位置的映射，遍历旧节点，找到能复用的节点并更新。找不到对应项的旧节点需要卸载。
3. 按新顺序看，`D B C` 在旧列表中的位置是 `4 2 3`（从 1 计数）。其中 `2 3` 是最长递增子序列，对应的 `B C` 可以保持相对位置。
4. 从后往前以已定位的后继节点为锚点，补上新节点或移动需要调整的节点。这个例子只需要把 `D` 移到 `B` 前面。

Vue 2 的经典实现也会从两端比较，还会尝试首尾交叉匹配。Vue 3 在中间乱序区间检测到移动时，才需要求递增子序列。不要把这个步骤套到每次修改文本的更新上。

## 用数组下标当 key，有没有办法复现问题？

给每行放一个没有绑定数据的输入框，先在第二行 `B` 里输入“待核对”，再把 `D` 移到第二行。按下标复用时，第二个输入框的 DOM 仍可能留在原地，旁边的行名已经成了 `D`。

换成 `:key="row.id"` 后重试，输入框会跟随原记录移动。这个实验比背诵“key 提高性能”更有用。它直接说明了 **key 决定哪些同类型节点代表同一个业务实体**。

**延伸阅读** · [深入响应式系统](https://cn.vuejs.org/guide/extras/reactivity-in-depth) · [组件 v-model](https://cn.vuejs.org/guide/components/v-model) · [侦听器与副作用清理](https://cn.vuejs.org/guide/essentials/watchers) · [Vue 3.5.13 渲染器中的列表比较](https://github.com/vuejs/core/blob/v3.5.13/packages/runtime-core/src/renderer.ts#L1761-L1900)
