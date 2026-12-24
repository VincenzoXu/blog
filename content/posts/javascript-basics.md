---
title: JavaScript 里的回调，谁来调用，传了什么？
date: "2026-09-03"
category: 前端面试
topic: JavaScript
tags: [数组, 闭包, 原型链]
description: 从 map(parseInt) 的意外结果出发，拆解数组遍历、闭包和 this，最后用一张 Map 解两数之和。
---

`["10", "10", "10"].map(parseInt)` 能得到三个 10 吗？要是只记得 `map` 会把每个元素交给回调，很容易答错。把实际发生的三次调用写出来，答案就清楚了。

## 回调函数一定异步执行吗？

把函数作为参数交给另一段代码，由对方决定何时、用哪些参数调用它，这个函数就承担了回调的角色。`map` 会在返回新数组前同步执行回调。`setTimeout` 则会把回调留给之后的任务。两者都允许调用方提供具体行为，复用同一套遍历或调度逻辑。

`map` 传给回调的参数依次是元素、下标、原数组。`parseInt` 恰好把第二个参数当成进制。

```js
console.log(["10", "10", "10"].map(parseInt)); // [10, NaN, 2]
// parseInt("10", 0)  推断进制，这里按十进制
// parseInt("10", 1)  进制 1 无效
// parseInt("10", 2)  二进制 10 等于十进制 2

console.log(["10", "10", "10"].map((s) => parseInt(s, 10))); // [10, 10, 10]
```

还有一道追问。把回调直接换成 `Number` 也能得到三个 10，但处理 `"10px"` 时，`Number` 得到 `NaN`，`parseInt("10px", 10)` 得到 10。选哪个取决于接口是否允许单位。

## 遍历数组时，怎样决定用哪个方法？

比如要导出报表，先看期望的结果形状，再看是否需要提前结束遍历。

| 需求                         | 选择                  | 容易漏掉的细节                       |
| ---------------------------- | --------------------- | ------------------------------------ |
| 把每行金额从分转成元         | `map`                 | 回调漏写 `return` 会填入 `undefined` |
| 保留已审核的行               | `filter`              | 新数组仍引用原来的行对象             |
| 定位第一条异常记录           | `find` 或 `findIndex` | 没找到分别返回 `undefined` 和 `-1`   |
| 有没有失败项、是否全部通过   | `some` 或 `every`     | 空数组上分别返回 `false` 和 `true`   |
| 每行触发一次同步日志         | `forEach`             | 回调中的 `return` 只能结束这次调用   |
| 遇到指定条件就跳出或逐项等待 | `for...of`            | 可直接使用 `break` 或 `await`        |

`for...in` 枚举可枚举的字符串属性名，还会访问继承来的可枚举属性。给数组加上 `rows.source = "api"`，它就可能把 `source` 也枚举出来。

稀疏数组是另一道边界题。`[1, , 3].forEach(log)` 默认只回调两次，`for...of` 则能在中间读到一次 `undefined`。数组有三个位置，并不保证每个位置都有自己的元素。

## reduce 的累加器从哪来，为什么要给初始值？

用一组订单按地区计算实收金额。把金额存成整数分，整个累加过程就不需要处理小数显示。

```js
const orders = [
  { city: "苏州", cents: 200 },
  { city: "杭州", cents: 350 },
  { city: "苏州", cents: -50 },
];

const totals = orders.reduce((sum, { city, cents }) => {
  sum.set(city, (sum.get(city) ?? 0) + cents);
  return sum;
}, new Map());

console.log([...totals]); // [["苏州", 150], ["杭州", 350]]
```

第一次调用收到空 `Map`，之后每次都收到上一次回调的返回值。这里改变的是函数内部新建的累加器，订单对象保持原样。

如果省略初始值，`reduce` 会取首个存在的元素作为初始累加器，再从后续元素开始。上面第一笔订单没有 `set` 方法，运行会出错。空数组或只有空槽的数组在没有初始值时也会抛 `TypeError`。

如果每轮都用 `{ ...sum, [key]: value }` 复制全部分组，分组数量又随订单数持续增长，总复制量可能达到平方级。此时直接用一轮 `for...of` 写入局部 `Map` 也很好读。

## 闭包保存的是创建时的值吗？

下面有两个筛选器，初始门槛相同。先修改其中一个，再运行之前拿到的回调。

```js
function createFilter(min) {
  return {
    accept: (amount) => amount >= min,
    update: (next) => {
      min = next;
    },
  };
}

const a = createFilter(10);
const b = createFilter(10);
const accept = a.accept;
a.update(20);

console.log([10, 15, 20].filter(accept)); // [20]
console.log([10, 15, 20].filter(b.accept)); // [10, 15, 20]
```

函数查找外部变量时沿着**定义处的词法作用域**向外找。`a.accept` 和 `a.update` 共享同一次调用里的 `min` 绑定，所以旧回调也能读到新值。第二次调用 `createFilter` 创建了另一份绑定。

回调注册到长寿命对象上时，还要留意数据的生命周期。比如用 `window.addEventListener` 监听滚动，回调捕获了一大批表格数据。组件销毁后若没有解除监听，这批数据可能一直可达。清理时要传入注册时的同一个函数引用。

## 方法传给 map 之后，this 为什么丢了？

普通函数的 `this` 取决于调用方式。`price.format(2)` 有明确的接收者，把 `price.format` 当参数传出去则只传了函数值。

```js
const price = {
  unit: "元",
  format(value) {
    "use strict";
    return value + this.unit;
  },
};

console.log([2, 5].map(price.format, price)); // ["2元", "5元"]
console.log([2, 5].map((n) => price.format(n))); // ["2元", "5元"]
const format = price.format.bind(price);
console.log(format(8)); // "8元"
```

在这个例子里，`[2].map(price.format)` 会抛出 `TypeError`，因为严格模式下回调收到的 `this` 是 `undefined`。第一种写法利用了 `map` 的第二个参数 `thisArg`，第二种保留方法调用，第三种返回一个绑定好的新函数。

`call` 和 `apply` 都立即调用函数，前者逐项传参，后者接受类数组参数集合。箭头函数沿外层作用域取 `this`，用这三种方法都无法改写它的 `this`。

## 原型链和作用域链查找的东西有什么区别？

在 `row.total + tax` 中，`row` 和 `tax` 是按作用域查找的标识符，`total` 是从 `row` 开始沿原型链查找的属性。

```js
const defaults = { total: 100 };
const row = Object.create(defaults);

console.log("total" in row); // true
console.log(Object.hasOwn(row, "total")); // false
row.total = 80;
console.log(row.total, defaults.total); // 80 100
delete row.total;
console.log(row.total); // 100
```

这里原型上的 `total` 是可写数据属性，赋值会在 `row` 上创建同名属性。删掉它后，继承的值就再次可见。原型链走到 `null` 仍没找到属性时，普通属性读取返回 `undefined`。

再追问 `new Row()` 做了什么。以普通构造函数为例，新对象通常以 `Row.prototype` 为原型，构造函数以它为 `this` 执行。如果构造函数明确返回另一个对象，`new` 的结果会换成那个对象。

## 两数之和为什么要先查再存？

给一组整数和目标值，返回两个不同位置的下标。遍历到 `x` 时，只需判断前面有没有出现过 `target - x`。

```js
function twoSum(nums, target) {
  const seen = new Map();
  for (const [i, x] of nums.entries()) {
    const need = target - x;
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(x, i);
  }
  return [];
}

console.log(twoSum([3, 3], 6)); // [0, 1]
console.log(twoSum([3], 6)); // []
console.log(twoSum([-1, 7, 4], 3)); // [0, 2]
```

循环开始时，`seen` 只包含当前下标之前的值。这个条件保证同一个位置不会被用两次。用 `has` 也避免了把下标 `0` 当成没找到。按哈希表平均常数时间查询估算，时间复杂度为 O(n)，额外空间为 O(n)。

若题目改成列出所有下标对，`[3, 3, 3]` 会产生三组答案。每个值就要保存多个下标，还得把输出结果的数量计入耗时。

**延伸阅读** · [reduce 的初始值](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce) · [闭包](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Closures) · [this](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/this) · [继承与原型链](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain)
