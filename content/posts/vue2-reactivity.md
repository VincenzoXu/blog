---
title: Vue 2 里改了数据，为什么页面还没变？
date: "2026-09-09"
category: 前端面试
topic: Vue
tags: [Vue 2, 响应式, 双向绑定, Element UI]
description: 从报表筛选框的一次输入，拆开 v-model、依赖收集、异步更新和组件样式作用域。
---

报表页上有个城市输入框。敲下“杭”，调试器里已经能看到新值，页面上的“当前城市”却还是空的。接下来再点一次排序，城市名又突然出现了。

这个现象有两种常见解释。可能只是读 DOM 太早，也可能这次赋值根本没通知 Vue，直到排序触发重渲染才顺便读到了新值。要判断是哪一种，得把输入到渲染的过程拆开看。

## 双向绑定和响应式分别做了什么？

假设组件的 `data()` 返回 `{ filters: { city: "" } }`。在普通文本框上写 `v-model="filters.city"`，可以把它理解成一次属性绑定加一个输入事件。

```html
<input :value="filters.city" @input="filters.city = $event.target.value" />
<p>当前城市：{{ filters.city }}</p>
```

从数据到输入框，Vue 用状态设置 `value`。从输入框到数据，事件处理器取出新值再赋给状态。**响应式系统负责让读过这个值的视图得到更新**。哪怕代码里只有一条“重置筛选”的赋值，没有任何输入事件，视图也会跟着变。

上面只是便于理解的展开。真正的指令还要处理中文输入法的组合输入，复选框和下拉框绑定的属性、事件也与普通文本框不同。

## 换成自定义组件，谁来改父组件的值？

Vue 2 组件默认用 `value` 这个 prop 接收值，再用 `input` 事件通知父组件。如果想看清 `<city-picker v-model="city" />` 的数据流向，可以在父组件里把两步分开写。

```html
<city-picker :value="city" @input="city = $event" />
```

子组件选中杭州后调用 `this.$emit("input", "杭州")`。这里的 `$event` 直接是字符串，和原生输入事件的对象不同。忘了这点，很容易写出 `$event.target.value` 取值报错。

这个约定也能通过组件的 `model` 选项改名。和 React 受控输入框对照看，父级传值，子级通过事件或回调报告变化，最后由持有状态的一方决定是否更新。Vue 把这组常见写法缩短成了一条指令。

## Vue 2 如何知道应该重渲染哪个组件？

可以沿着 `filters.city` 找到三步。

1. 初始化时，Vue 遍历可观察对象的已有属性，用 `Object.defineProperty` 为它们安装 getter 和 setter。
2. 组件的渲染 watcher 执行期间，模板读取 `filters.city`，相应的 getter 会通过依赖管理对象 `Dep` 记录当前 watcher。
3. 赋一个不同的新值时，setter 通知订阅者。通常渲染 watcher 会进入更新队列，等调度器刷新队列时重新执行渲染，再把新旧虚拟节点的差异应用到 DOM。

如果城市信息放在 `v-if="expanded"` 内，收起时这次渲染就可能没读到 `city`。Vue 会清理本轮不再使用的依赖。之后展开时，渲染会重新读到当前城市。

## 为什么新增字段、改数组下标会漏掉更新？

假设初始状态是 `{ filters: {}, rows: [] }`。接口返回后，在组件的方法中给城市和第一行分别赋值。

```js
this.filters.city = "杭州";
this.rows[0] = { id: 7, city: "杭州" };
```

第一行给对象加了一个初始化时不存在的属性，第二行直接写入数组索引。Vue 2 默认都无法可靠地捕捉。回到初始状态，这次从第一次写入就使用 Vue 能检测到的方法。

```js
this.$set(this.filters, "city", "杭州");
this.rows.splice(0, 1, { id: 7, city: "杭州" });
```

Vue 2 特别处理了 `splice`、`push` 等数组变更方法。要缩短数组，也用 `rows.splice(newLength)`，直接改 `length` 有相同的观察盲点。可预知的字段最好在 `data()` 中声明，尤其是实例的根级字段。

还有个容易混淆的细节。Vue 2 模板编译器对部分成员表达式的 `v-model` 赋值会生成 `$set`。复现问题时要分清是指令生成的赋值，还是手写的接口回填逻辑。

## 连续赋值三次，为什么 DOM 可能只更新一次？

同一轮同步代码里，状态会立即变化，默认调度下同一个渲染 watcher 通常只入队一次。可以在组件挂载后的异步方法里验证，给显示城市的段落加上 `ref="label"`。

```js
this.filters.city = "杭";
this.filters.city = "杭州";
this.filters.city = "杭州市";
console.log(this.filters.city); // 杭州市
console.log(this.$refs.label.textContent); // 仍可能是旧内容
await this.$nextTick();
console.log(this.$refs.label.textContent); // 当前城市：杭州市
```

如果等过 `$nextTick()` 仍没更新，回头检查模板读的是哪个对象、该字段何时创建。它能等到 Vue 完成已排队的 DOM 更新，无法补发一次从未触发的通知，也不会替你等接口返回。

## computed、watch 和 methods 怎么选？

报表页上，“筛选后有多少条记录”是已有状态能推导出的值，适合 `computed`。它在读取时求值，响应式依赖没变时复用缓存。把同样的计算放到模板调用的方法中，每次执行到该方法都会重算。

“城市变化后重新请求报表”会影响外部系统，适合 `watch`。监听 `"filters.city"` 通常就够了。如果监听整个对象并开启 `deep`，Vue 要遍历嵌套属性，原地修改时回调的新旧值还可能指向同一个对象。

如果产品要求点“查询”才发请求，那就把请求放进按钮的方法里。这个需求下，监听每次输入只会引入额外请求和竞态。

## data 和 computed 重名时会读到哪个？

假设一个 Vue 2.7 选项式组件同时用 `total` 表示接口返回的总数和当前页的记录数。

```js
export default {
  data() {
    return { total: 0, rows: [{ id: 7 }] };
  },
  computed: {
    total() {
      return this.rows.length;
    },
  },
};
```

开发环境会给出重名警告，模板读取 `total` 得到的是 `0`。初始化时 `data` 已经把它代理到了实例上，`initComputed` 发现这个名字已经存在，不会再覆盖它。

这里两个数恰好有不同的业务含义。把服务端返回的总数命名为 `totalRows`，把当前页的行数命名为 `pageRowCount`，翻到最后一页就能看出区别。

## scoped 为什么改不到 Element UI 输入框里面的样式？

`scoped` 会让编译器给元素和选择器加入作用域属性。父组件的样式可以影响子组件根节点，但子组件内部的 `.el-input__inner` 一般没有父级的作用域属性。先在开发者工具里检查生成的选择器是否真的匹配。

在支持深度组合器的 Vue 2 + vue-loader 项目里，可以用 `>>>` 将作用域限制留在外层。

```css
.report-filter >>> .el-input__inner {
  text-align: right;
}
```

如果预处理器不接受 `>>>`，可根据项目的 vue-loader 版本使用 `::v-deep`。Vue 3 单文件组件通常使用 `:deep(.el-input__inner)`。尽量保留外层业务类，避免把所有输入框都改成右对齐。

如果是下拉面板，先确认它是否挂到了 `body`。一旦脱离 `.report-filter` 这层祖先，深度选择器也无法命中。对于提供 `popper-class` 的组件，可以给面板指定独立类名，再用一条范围明确的全局样式。

**延伸阅读** · [Vue 2 响应式原理](https://v2.vuejs.org/v2/guide/reactivity.html) · [组件自定义事件](https://v2.vuejs.org/v2/guide/components-custom-events.html) · [Vue 2.7.16 的状态初始化源码](https://github.com/vuejs/vue/blob/v2.7.16/src/core/instance/state.ts#L122-L214) · [vue-loader 作用域样式](https://vue-loader.vuejs.org/guide/scoped-css.html)
