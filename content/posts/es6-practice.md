---
title: ES6 的变量、迭代器与模块，哪些值会跟着变？
date: "2026-09-12"
category: 前端面试
topic: JavaScript
tags: [ES6, ESM, CommonJS]
description: 用循环闭包、参数解构和模块计数器验证绑定的含义，再分清 ES2015 与后来加入的语法。
---

把 `var` 换成 `let`，一组按钮突然能记住各自的序号。把 `import` 换成一次解构，计数器却停在初始值。这两个问题适合放在一起看，都要先弄清变量指向哪一份绑定。

## var、let、const 都有提升吗？

`var` 的作用域通常是函数或脚本，声明在代码执行前已经创建并初始化为 `undefined`。`let` 与 `const` 具有块级作用域，在进入作用域时也会创建绑定，但执行到声明之前不能读取，这个区间称为暂时性死区。

```js
const label = "外层";
{
  try {
    console.log(typeof label);
  } catch (error) {
    console.log(error.name); // ReferenceError
  }
  const label = "内层";
  console.log(label); // 内层
}
```

块内声明的 `label` 从块开始处就遮住了外层变量。即使用 `typeof`，访问这个尚未初始化的绑定也会报错。对完全没有声明的标识符用 `typeof` 则能得到字符串 `"undefined"`。

`const` 约束重新赋值。`const state = { page: 1 }` 后可以写 `state.page++`，不能给 `state` 重新赋一个对象。即使调用 `Object.freeze(state)`，默认也只冻结当前这一层。

## for 循环里换成 let，为什么回调结果变了？

```js
function makeHandlers() {
  const first = [];
  const second = [];
  for (var i = 0; i < 3; i++) first.push(() => i);
  for (let j = 0; j < 3; j++) second.push(() => j);
  return [first, second];
}

for (const group of makeHandlers()) {
  console.log(group.map((read) => read()));
}
// [3, 3, 3]
// [0, 1, 2]
```

第一组回调共享函数里的 `i`，循环结束时它已经变成 3。第二组的 `j` 声明在循环头里，循环体每次执行都能捕获对应迭代的绑定。把 `let j` 提前放在循环外，改成 `for (j = 0; ...)`，它们又会共享同一个变量。

## 解构默认值、逻辑或和空值合并，如何保留合法的 0？

假设 `delay: 0` 表示立即执行，缺省才用 300 毫秒。先让调用方说清楚 `null` 的含义。

```js
function options({ delay = 300 } = {}) {
  return [delay, delay || 300, delay ?? 300];
}
console.log(options()); // [300, 300, 300]
console.log(options({ delay: 0 })); // [0, 300, 0]
console.log(options({ delay: null })); // [null, 300, 300]
```

解构默认值只在取到 `undefined` 时启用。`||` 会把 `0`、`false`、空字符串等假值一并替换。`??` 只处理 `null` 和 `undefined`。

这里还有两层默认值。外层的 `= {}` 处理省略参数，内层的 `= 300` 处理缺少字段。如果调用 `options(null)`，解构依然会失败。若接口允许整个配置为 `null`，可先用 `config ?? {}` 处理。

## 箭头函数和普通函数怎么选？

写对象方法时，要看调用者是否需要提供 `this`。箭头函数使用外层的 `this` 和 `arguments`，不能用作构造函数，也没有自己的 `new.target`。普通函数适合需要动态接收者的场合。

```js
const invoice = {
  rate: 2,
  convert(...prices) {
    return prices.map((price) => price * this.rate);
  },
};
console.log(invoice.convert(3, 5)); // [6, 10]
console.log(invoice.convert.call({ rate: 4 }, 3)); // [12]
```

`convert` 以方法形式定义，调用时可以更换接收者。内部的箭头回调则沿用这次调用的 `this`。同一行的 `...prices` 出现在形参位置，用来收集剩余实参。调用时的 `invoice.convert(...[3, 5])` 则把迭代结果逐项展开。

## 对象、Map、Set 和 WeakMap 各适合存什么？

| 需求                               | 选择      | 原因                                     |
| ---------------------------------- | --------- | ---------------------------------------- |
| 一条订单的固定字段                 | 普通对象  | 便于按名称读写，也方便与 JSON 交互       |
| 以组件实例为键，按插入顺序列出记录 | `Map`     | 键可以是任意值，可遍历并读取 `size`      |
| 过滤重复标签                       | `Set`     | 只保留唯一值，迭代顺序取决于插入顺序     |
| 给 DOM 节点附加私有元数据          | `WeakMap` | 键的存在不阻止对应节点被回收，不能枚举键 |

```js
console.log(new Set([NaN, NaN, -0, 0]).size); // 2
console.log(new Set([{ id: 1 }, { id: 1 }]).size); // 2
```

`Map` 的键和 `Set` 的值按 SameValueZero 判断相等，`NaN` 与自身相等，正负零也相等。对象则按身份判断。若要求按 `id` 给订单去重，可用 `new Map(rows.map((row) => [row.id, row]))`，同一个键最后写入的值会覆盖先前的值，键的位置仍按第一次插入排序。

## 哪些对象可以被 for...of 遍历？生成器为什么会耗尽？

可迭代对象通过 `Symbol.iterator` 提供迭代器，迭代器的 `next()` 返回包含 `value` 和 `done` 的结果对象。普通对象默认没有这个接口，可通过 `Object.entries(obj)` 获取键值对数组。生成器函数调用后返回一个同时具备迭代器和可迭代接口的对象。

```js
function* pages(total) {
  for (let page = 1; page <= total; page++) yield page;
}

const iterator = pages(3);
console.log(iterator.next()); // { value: 1, done: false }
console.log([...iterator]); // [2, 3]
console.log([...iterator]); // []
console.log([...pages(3)]); // [1, 2, 3]
```

生成器保留上次暂停的位置。想重头遍历就再调用一次生成器函数。遇到大量数据时，边取边处理才能发挥惰性求值的作用，直接展开会一次性消费剩余序列并创建数组。

## CommonJS 和 ES Modules 对同一个计数器会读到什么？

先把以下两组文件分别放在同一目录，用 Node.js 运行 `node main.mjs` 和 `node main.cjs`。

```js
// counter.mjs
export let count = 0;
export function increment() {
  count++;
}
```

```js
// main.mjs
import { count, increment } from "./counter.mjs";
increment();
console.log(count); // 1
```

```js
// counter.cjs
exports.count = 0;
exports.increment = () => {
  exports.count++;
};
```

```js
// main.cjs
const counter = require("./counter.cjs");
const { count } = counter;
counter.increment();
console.log(count, counter.count); // 0 1
```

ESM 里的命名导入是只读的实时绑定。导出模块更新 `count` 后，导入方再次读取时能看到变化。CommonJS 的 `require` 在这里返回导出对象。解构把当时的数字留在了局部变量里，沿原对象属性读取仍然能看到更新。

静态 `import` 的依赖可以在运行模块主体前分析，构建工具能借此识别未使用的导出，还要考虑模块副作用。`require` 可以在分支里同步调用，循环依赖时可能读到初始化到一半的导出。ESM 的循环引用也有风险，过早访问尚未初始化的绑定会报错。

## 可选链和 async 函数也属于 ES6 吗？

ES6 对应 ES2015。面试里常把现代语法笼统归到 ES6，谈兼容性时最好把具体特性单独列出来。

| 标准   | 常见特性                                                                  |
| ------ | ------------------------------------------------------------------------- |
| ES2015 | 块级声明、箭头函数、参数默认值、解构、类、生成器、模块、Promise、数组展开 |
| ES2017 | `async/await`、`Object.entries`                                           |
| ES2018 | 对象剩余与展开属性、异步迭代                                              |
| ES2020 | 可选链 `?.`、空值合并 `??`、动态 `import()`                               |

如果老浏览器解析不了可选链，需要构建工具转换语法。缺少 `Map` 或 `Promise` 这类运行时能力时，还要核查是否引入了对应的 polyfill。判断兼容性时，可以在目标浏览器里验证实际发布的代码和运行环境。

**延伸阅读** · [JavaScript 模块](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules) · [Node.js 对 CommonJS 的说明](https://nodejs.org/api/modules.html) · [迭代器和生成器](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Iterators_and_generators) · [Map 的键比较](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Map)
