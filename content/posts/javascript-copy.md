---
title: 深拷贝怎么写，才能保留日期和对象之间的关系？
date: "2026-09-16"
category: 前端面试
topic: JavaScript
tags: [深拷贝, Lodash]
description: 从一张可以取消编辑的表单出发，测试浅拷贝、JSON、structuredClone 和手写递归在嵌套与循环引用下的表现。
---

一个编辑弹窗里，用户修改了收件人姓名，点“取消”后表格中的姓名也变了。这样的题，我会先找到编辑前后的两个对象，比较它们的地址关系，再决定该复制多少数据。

## 明明展开成了新对象，为什么原值还会变？

```js
const order = { id: 7, customer: { name: "小林" } };
const draft = { ...order };

console.log(draft === order); // false
console.log(draft.customer === order.customer); // true
draft.customer.name = "小夏";
console.log(order.customer.name); // 小夏
```

展开语法只复制对象自身可枚举的属性值。`customer` 的值是引用，两份对象仍然指向同一个客户。`Object.assign({}, order)` 也会保留这层共享。数组的 `slice()` 和 `[...rows]` 同理。

两种对象复制的一个差别是 `Object.assign` 写入目标对象时会触发已有的 setter，对象展开直接在新对象上创建属性。两者读取源属性时都可能执行 getter。

## 只是改一个字段，也要复制整份订单吗？

表单只改客户名时，可以只复制从订单到客户的这条路径，其余只读数据继续共享。

```js
function renameCustomer(order, name) {
  return {
    ...order,
    customer: { ...order.customer, name },
  };
}

const oldOrder = { customer: { name: "小林" }, lines: [{ sku: "A" }] };
const nextOrder = renameCustomer(oldOrder, "小夏");
console.log(oldOrder.customer.name); // 小林
console.log(nextOrder.lines === oldOrder.lines); // true
```

这种做法称为结构共享。它减少了不必要的分配，也让按引用比较的组件知道哪些子树没有变化。前提是所有参与方都遵守不可变更新约定。若编辑器会直接修改任意嵌套字段，可以在打开时复制完整草稿，保存时再按接口需要挑选字段。

## JSON 往返一次，原始数据会损失什么？

```js
const record = {
  at: new Date("2026-09-16T00:00:00Z"),
  extra: undefined,
  numbers: [NaN, Infinity, undefined],
  tags: new Set(["待发货"]),
};
const copy = JSON.parse(JSON.stringify(record));
console.log(copy.at, typeof copy.at); // 2026-09-16T00:00:00.000Z string
console.log("extra" in copy, copy.numbers); // false [null, null, null]
console.log(copy.tags); // {}
```

`Date` 在序列化时通常通过 `toJSON` 转成 ISO 字符串。普通 JSON 解析器不知道它是否应当恢复成日期。对象字段里的函数、`undefined` 和 Symbol 值会被省略，数组里的同类值会变成 `null`。默认情况下，遇到 `BigInt` 或循环引用还会抛错。

更隐蔽的损失是共享引用。即使 `record.owner` 和 `record.editor` 原本指向同一个普通对象，JSON 往返后也会得到两份独立对象。只适合按 JSON 数据约定做序列化往返。

## structuredClone 能处理哪些类型？大文件怎么传？

浏览器原生的 `structuredClone` 可以保留 `Date`、`Map`、`Set`、许多二进制类型和循环关系。测试时不要只把对象打印出来，要直接比较身份。

```js
const date = new Date("2026-09-16T00:00:00Z");
const entry = { created: date, updated: date };
entry.self = entry;

const snapshot = structuredClone(entry);
console.log(snapshot.created instanceof Date); // true
console.log(snapshot.created !== date); // true
console.log(snapshot.created === snapshot.updated); // true
console.log(snapshot.self === snapshot); // true
```

遇到函数或 DOM 节点等不可克隆的数据，可能抛出 `DataCloneError`。它也不会照搬自定义类的原型链、访问器和属性描述符。需要恢复业务对象的方法时，可以给类设计显式的序列化与构造流程。

大块二进制数据还能选择**转移所有权**。调用以后，原来的 `ArrayBuffer` 会分离，无法再从旧缓冲区读取数据。

```js
const bytes = new Uint8Array([1, 2, 3]);
const moved = structuredClone(bytes, { transfer: [bytes.buffer] });
console.log(bytes.byteLength, moved.byteLength); // 0 3
```

## 手写深拷贝，为什么要在递归前存入 WeakMap？

先和面试官约定范围。这里支持原始值、同一运行环境中的普通对象、数组与标准日期，复制自身可枚举的数据属性，包括 Symbol 键。函数、访问器及其他需要专门处理的对象拒绝复制。输入假定为普通业务数据，不处理代理对象。

```js
function cloneData(value, seen = new WeakMap()) {
  if (typeof value === "function") throw new TypeError("不支持函数");
  if (value === null || typeof value !== "object") return value;
  if (seen.has(value)) return seen.get(value);

  const proto = Object.getPrototypeOf(value);
  let result;
  if (Array.isArray(value)) {
    result = new Array(value.length);
  } else if (proto === Date.prototype) {
    result = new Date(Date.prototype.getTime.call(value));
  } else if (proto === Object.prototype || proto === null) {
    result = Object.create(proto);
  } else {
    throw new TypeError("未支持的对象类型");
  }

  seen.set(value, result);
  for (const key of Reflect.ownKeys(value)) {
    const property = Object.getOwnPropertyDescriptor(value, key);
    if (!property.enumerable) continue;
    if (!("value" in property)) throw new TypeError("不支持访问器");
    Object.defineProperty(result, key, {
      value: cloneData(property.value, seen),
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  return result;
}

const when = new Date(0);
const original = { start: when, end: when, ids: new Array(3) };
original.self = original;
const cloned = cloneData(original);

console.assert(cloned !== original && cloned.self === cloned);
console.assert(cloned.start !== when && cloned.start === cloned.end);
console.assert(cloned.start.getTime() === 0);
console.assert(cloned.ids.length === 3 && !(0 in cloned.ids));
```

读到 `self` 时，原对象已经有了对应的副本，直接把引用接回去即可。如果等到递归结束才登记，这个例子会无限递归。第二次读到同一个日期时也要查表，否则 `start` 和 `end` 的共享关系会被拆掉。

用 `Map` 同样能完成一次调用内的去重，算法真正需要的是从源对象到副本的映射。只用 `WeakSet` 能判断访问过，却拿不到已经创建的副本。层级特别深时递归仍可能让调用栈耗尽，可以改成显式的待处理队列。

## Lodash 的 cloneDeep 和 merge 用法有什么不同？

`_.cloneDeep(value)` 适合对库支持的数据结构进行递归复制。`_.merge(target, source)` 则把来源字段递归合并到目标对象，直接修改目标。合并配置遇到数组时要尤其留意，Lodash 默认按下标合并。

```js
// 在已安装 lodash 的 Node.js 项目中，以 .cjs 文件运行
const _ = require("lodash");
const defaults = { columns: ["姓名", "城市"] };
const user = { columns: ["编号"] };

const merged = _.merge({}, defaults, user);
console.log(merged.columns); // ["编号", "城市"]
console.log(defaults.columns); // ["姓名", "城市"]
```

如果用户明确要求只显示编号，应该约定数组整体替换，例如在这一层用 `{ ...defaults, ...user }`，或使用 `mergeWith` 制定数组规则。面试举例还可以说清 `_.get` 的默认值只在结果为 `undefined` 时生效，`_.isEqual` 的深比较也会产生遍历成本。

## 输入搜索用防抖，滚动统计用节流，收尾时还要做什么？

`_.debounce` 适合等待输入停顿后再查询。`_.throttle` 适合连续滚动时按时间间隔限制采样频率。两者都要保留同一个包装函数，才能在连续事件间共享计时状态。

```js
// 假定页面中已加载 Lodash，search 接收输入字符串
function bindSearch(input, search) {
  const run = _.debounce(search, 250);
  const onInput = () => run(input.value);
  input.addEventListener("input", onInput);
  return () => {
    input.removeEventListener("input", onInput);
    run.cancel();
  };
}
```

只移除监听无法阻止已经排队的尾部调用。销毁时 `cancel()` 可以丢弃它，需要立刻提交最后一次输入时可考虑 `flush()`。防抖也无法取消已发出的网络请求，避免旧结果覆盖新结果还要用请求序号或 `AbortController`。

**参考资料** · [结构化克隆算法](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Workers_API/Structured_clone_algorithm) · [structuredClone 与转移](https://developer.mozilla.org/zh-CN/docs/Web/API/Window/structuredClone) · [JSON.stringify](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify) · [Lodash API](https://lodash.com/docs/4.17.15#cloneDeep)
