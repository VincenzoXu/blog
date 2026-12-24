---
title: 从 await 42 到手写 Promise，排清异步执行顺序
date: "2026-09-06"
category: 前端面试
topic: JavaScript
tags: [Promise, 事件循环, 异步编程]
description: 用浏览器控制台验证定时器、微任务和 await 的先后，再写一个能串联回调、接住异常的 Promise 小模型。
---

先在浏览器控制台跑一段代码。猜输出时记下两件事，哪一行会**立即执行**，哪一行只是**安排以后执行**。

```js
console.log("A");

setTimeout(() => console.log("B"), 0);

new Promise((resolve) => {
  console.log("C");
  resolve();
}).then(() => {
  console.log("D");
  queueMicrotask(() => console.log("E"));
});

(async () => {
  console.log("F");
  await 42;
  console.log("G");
})();

console.log("H");
```

## 定时器先注册，为什么最后才输出？

结果是 `A C F H D G E B`。把控制台中这次脚本执行看作一个任务，先只考虑代码里安排的工作。

| 执行到哪里           | 已输出          | 排队中的微任务 |
| -------------------- | --------------- | -------------- |
| 脚本结束             | A C F H         | D、G           |
| 第一个微任务结束     | A C F H D       | G、E           |
| 本次微任务检查点结束 | A C F H D G E   | 空             |
| 定时器回调执行后     | A C F H D G E B | 空             |

`new Promise` 的执行器同步执行，所以 `C` 立刻出现。给已经兑现的 Promise 注册 `then`，处理函数会作为微任务排队。`D` 执行中追加的 `E` 排在已经等待的 `G` 后面。

定时器回调属于后续任务，面试里也常叫“宏任务”。`0` 仅表示请求的延迟，不能保证立刻执行。浏览器还要考虑定时器限制、其他任务和渲染机会。

## await 一个普通值，也会让出执行权吗？

会。`await 42` 的值最终是数字 42，但包含它的异步函数会暂停，剩下的部分在后续微任务中继续。外部调用者先拿到的是一个 Promise。

```js
async function answer() {
  const n = await 42;
  console.log("函数内", n);
  return n + 1;
}

answer().then((n) => console.log("调用方", n));
console.log("同步");
// 同步 → 函数内 42 → 调用方 43
```

传给 `await` 的也可以是带 `then` 方法的对象。吸收这类对象的结果可能带来额外的微任务。碰到更复杂的输出题，先把每次注册回调时 Promise 的状态写出来，别直接数 `await` 的个数。

## 每处理一千条记录就 await 一下，页面会变流畅吗？

如果写的是 `await Promise.resolve()`，连续排入的微任务仍可能让浏览器迟迟等不到渲染机会。微任务检查点会处理其间新添的微任务，直至队列清空。

对于可以分批处理的计算，可以让出当前任务，给输入事件和渲染留下机会。

```js
async function processRows(rows, visit) {
  let start = performance.now();
  for (const row of rows) {
    visit(row);
    if (performance.now() - start >= 8) {
      await new Promise((resume) => setTimeout(resume, 0));
      start = performance.now();
    }
  }
}
```

这里假定 `visit` 是短小的同步操作。8 毫秒只是一个可调的试验值，也无法保证每次让步都会绘制。单条记录就要算很久时，应拆小单次计算，或评估把纯计算转给 Web Worker 的成本。

## Promise 的状态只改一次，那后注册的回调还能执行吗？

能。Promise 保存最终状态和结果，`then` 记录的是对这个结果的处理。尚在等待时要把处理函数存起来，已经兑现或拒绝时则安排微任务。无论哪种时机，回调都不会在 `then` 的当前调用栈里直接执行。

还有个容易混淆的区别。把另一个待定的 Promise 交给 `resolve` 时，外层就已经锁定要跟随它的结果，但此时还没兑现。接着调用 `reject` 也不能反悔。

```js
let finish;
const inner = new Promise((resolve) => {
  finish = resolve;
});
const outer = new Promise((resolve, reject) => {
  resolve(inner);
  reject("太晚了");
});
outer.then(console.log, console.error);
finish("完成"); // 只会输出“完成”
```

## 手写 Promise 时，怎样让 then 可以链式调用？

先把范围缩小到普通返回值、异常、回调排队和同类实例的串联。下面的 `MiniPromise` 在浏览器中可以单独运行。每次 `then` 创建一个新的实例，上一步回调的返回值决定下一步收到什么。

```js
class MiniPromise {
  constructor(executor) {
    this.state = "pending";
    this.queue = [];
    let locked = false;

    const settle = (state, value) => {
      if (this.state !== "pending") return;
      this.state = state;
      this.value = value;
      for (const run of this.queue) queueMicrotask(run);
      this.queue = [];
    };

    const resolve = (value) => {
      if (locked) return;
      locked = true;
      if (value === this) {
        settle("rejected", new TypeError("循环引用"));
      } else if (value instanceof MiniPromise) {
        value.then(
          (v) => settle("fulfilled", v),
          (e) => settle("rejected", e),
        );
      } else {
        settle("fulfilled", value);
      }
    };
    const reject = (reason) => {
      if (locked) return;
      locked = true;
      settle("rejected", reason);
    };

    try {
      executor(resolve, reject);
    } catch (error) {
      reject(error);
    }
  }

  then(onValue, onError) {
    return new MiniPromise((resolve, reject) => {
      const run = () => {
        const ok = this.state === "fulfilled";
        const handler = ok ? onValue : onError;
        if (typeof handler !== "function") {
          if (ok) resolve(this.value);
          else reject(this.value);
          return;
        }
        try {
          resolve(handler(this.value));
        } catch (error) {
          reject(error);
        }
      };
      if (this.state === "pending") this.queue.push(run);
      else queueMicrotask(run);
    });
  }
}

const p = new MiniPromise((resolve) => resolve(2));
p.then((n) => n * 3)
  .then((n) => {
    throw new Error(String(n));
  })
  .then(undefined, (e) => console.log(e.message));
p.then((n) => console.log(n));
console.log("同步");
// 同步 → 2 → 6
```

最后两条链都从 `p` 开始，所以乘法不会改变第二条链读到的 2。处理器省略时，成功值继续向下传，拒绝原因也要原样传递。

这段模型只识别同类实例，遇到原生 Promise 或任意 thenable 会把它当普通值。完整实现还要处理读取 `then` 时抛错、外部对象多次调用回调、递归吸收结果等情况。实际代码请使用原生 Promise。

## 为什么 catch 有时接不到异步错误？

`catch` 只能接到当前链上的拒绝。最常见的断点是回调创建了新 Promise 却没把它返回。另一个断点是定时器里的抛错，执行器外层的 `try...catch` 到那时早已结束。

```js
function readLater(text) {
  return new Promise((resolve) => setTimeout(resolve, 0, text)).then((value) => JSON.parse(value));
}

readLater("{")
  .catch((error) => {
    console.log(error.name); // SyntaxError
    return [];
  })
  .then((rows) => console.log(rows.length)); // 0
```

把解析放进 `then`，同步抛出的解析异常就会变成下一步的拒绝。这里 `catch` 返回了空数组，链恢复为成功状态。若业务需要上层显示失败提示，应在记录后重新抛出错误。

## Promise.all 会控制并发数吗？其中一个失败会怎样？

`Promise.all(urls.map(load))` 中，`map` 已经调用了每个 `load`。`all` 负责汇总结果，成功值按输入顺序排列。当其中一个输入拒绝时，汇总 Promise 会拒绝，其他请求仍可能继续运行。

- 所有结果缺一不可，用 `Promise.all`。
- 允许部分报表失败，想逐项展示状态，用 `Promise.allSettled`。
- 多个镜像中取第一个成功结果，用 `Promise.any`，全部拒绝时得到 `AggregateError`。
- 关心最先结束的一项，无论成功或失败，用 `Promise.race`。需要实际取消请求时，还要让请求接受 `AbortSignal` 并触发取消。

## 只有三个请求名额，怎么保证结果仍按原顺序排列？

把待执行的工作保存成函数，让几个异步循环共享下一个下标。每次领取下标发生在 `await` 之前，同一线程里的两个循环不会领到同一个位置。

```js
async function mapLimit(items, limit, load) {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError("limit");
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await load(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

mapLimit([30, 10, 20, 5], 3, (ms) => new Promise((done) => setTimeout(done, ms, ms))).then(
  console.log,
); // [30, 10, 20, 5]
```

这段代码选择了快速报告失败，某个循环抛错后其他循环仍会领取工作。如果题目要求出错就停止调度，还需要共享停止标记，并单独处理已经发出的请求。

**继续查证** · [浏览器的微任务](https://developer.mozilla.org/zh-CN/docs/Web/API/HTML_DOM_API/Microtask_guide) · [await 的控制流](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/await) · [then 的返回值](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/then) · [使用 Promise](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Using_promises)
