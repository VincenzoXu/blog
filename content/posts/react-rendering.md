---
title: React 的一次输入，为什么整张表都重新渲染了？
description: 从一个受控输入框追到 Fiber，分清重新渲染、修改 DOM、缓存计算和降低更新优先级各自解决的问题。
date: "2026-12-23"
category: 前端面试
topic: React
tags: [Hooks, Fiber, 性能优化]
---

想象一个订单页。输入框里打一个字，下面五千条记录就按客户名过滤一次。把过滤函数包进 `useMemo`，打字还是慢。面试官这时问「那再给函数套一层 `useCallback` 呢？」先看看一次输入到底改变了什么。

## React 的单向数据流和 Vue 的双向绑定差在哪？

父组件把 `value` 传下去，子组件通过事件把用户意图传回来，最终由父组件决定是否写入状态。React 里常把这两个动作直接写在 JSX 里。

```jsx
function SearchBox({ value, onChange }) {
  return (
    <input aria-label="客户名" value={value} onChange={(event) => onChange(event.target.value)} />
  );
}
```

如果父组件只传当前值，回调里却没有更新它，受控输入会回到旧值。Vue 3 的组件 `v-model` 默认把 `modelValue` 和 `update:modelValue` 组合成一条指令。拆开以后，两边都能明确指出谁持有状态、谁发出变更。差异还在于 Vue 会跟踪渲染时读取的响应式依赖，React 里一次状态更新通常会让组件及其下游重新参与渲染。

## 连续调用三次 setState，为什么只加了一次？

函数组件的每次渲染都拿到当时的状态快照。假设 `count` 为 0，同一事件里连续调用三次 `setCount(count + 1)`，排队的都是「替换为 1」。需要连续累加时，把计算写成接收队列中上一个结果的更新函数。

```jsx
function addThree() {
  setCount((n) => n + 1);
  setCount((n) => n + 1);
  setCount((n) => n + 1);
}
```

队列依次得到 1、2、3。批处理影响何时渲染，快照解释回调闭包里读到什么。即便在事件末尾打印 `count`，读到的仍然是这一轮的 0。

## 组件函数执行了一次，DOM 就会重建一次吗？

一次更新经过触发、渲染、提交。渲染阶段计算下一棵 UI 树，React 在协调过程中比较前后结果，提交阶段才把需要的操作应用到宿主环境。父组件多执行一次、子组件多计算一次、浏览器多绘制一次，是三个可以分别测量的问题。

一个简单验证是在行组件里放 `console.count`，同时在浏览器 Elements 面板给某个单元格设置 DOM 变动断点。即使行函数执行了，文本没变时断点也未必命中。开发期 Strict Mode 还可能额外调用渲染逻辑，不能直接将日志条数当成线上提交次数。

## 列表重排后，勾选状态为什么跑到另一行？

组件状态与它在树里的身份有关。同一父节点下，稳定的 `key` 和匹配的元素类型帮助 React 找到对应项。原本 A、B 两行，B 有一份本地编辑草稿。用数组下标作 key，删除 A 后，B 占据位置 0，可能接到 A 的状态。

用 `key={order.id}`，让身份跟着订单走。每次随机生成 key 则会反复卸载和挂载，丢掉输入焦点。想有意清空详情表单时，反而可以用 `key={customerId}` 在切换客户时重置它。

## useMemo、useCallback 和 memo 应该一起用吗？

`useMemo` 缓存计算结果，`useCallback` 保持函数引用，`memo` 让组件有机会在 props 未变时跳过父级引发的渲染。依赖项以及默认的逐项 props 比较都使用 `Object.is`。组件自己的 state 或所读 Context 改了，仍可能触发渲染。

```jsx
const Rows = memo(function Rows({ rows, onPick }) {
  return rows.map((row) => (
    <button key={row.id} onClick={() => onPick(row.id)}>
      {row.customer}
    </button>
  ));
});

function Orders({ data }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const rows = useMemo(() => data.filter((row) => row.customer.includes(query)), [data, query]);
  const pick = useCallback((id) => setSelected(id), []);

  return (
    <>
      <SearchBox value={query} onChange={setQuery} />
      <p>已选订单 {selected}</p>
      <Rows rows={rows} onPick={pick} />
    </>
  );
}
```

点击订单时，`selected` 改变，过滤条件不变，缓存可能省下过滤和列表计算。打字时 `query` 每次都变，缓存自然无法命中。再追问一步，这里的 `pick` 只转发一个参数，可以直接传稳定的 `setSelected`，连 `useCallback` 都省了。若上游每次传入一个新数组，先查那次拷贝是否必要。

## 为什么不在 useEffect 里过滤再更新列表？

`rows` 能由现有 props 和 state 计算出来。把它再存一份，界面会先带着旧结果提交，Effect 执行后又触发更新。渲染时计算可以让输入和结果来自同一份快照。

Effect 更适合与外部系统同步。比如输入变化后向服务端搜索，旧请求后返回可能覆盖新结果。下面假定 `searchOrders` 是模块级函数，并支持取消信号。

```jsx
useEffect(() => {
  const controller = new AbortController();
  const { signal } = controller;
  searchOrders(query, { signal })
    .then((result) => {
      if (!signal.aborted) setRows(result);
    })
    .catch((error) => {
      if (!signal.aborted) setError(error);
    });
  return () => controller.abort();
}, [query]);
```

依赖变化时 React 先运行上次清理逻辑，再启动新的同步。开发期 Strict Mode 可能额外演练一次启动和清理，恰好能暴露忘记解绑的订阅。

## Fiber 怎么让出主线程？能把一次很慢的 filter 暂停吗？

Fiber 是 React 协调器的内部工作单元。可以沿着子节点、兄弟节点和父节点的引用遍历工作树。并发渲染时，React 能在工作单元之间检查是否该让出执行权，暂停或放弃低优先级的渲染。最终提交 DOM 变更的阶段仍需同步完成。

如果一个函数组件内部正在同步遍历一百万条记录，React 无法在这次普通的 JavaScript 调用中间抢占。数据计算可以移到 Worker、建立索引或交给服务端。DOM 太多时看[虚拟列表的窗口计算](./large-lists.md)。

## 输入要立即响应，结果可以稍后更新，怎么做？

保持输入框绑定 `query`，用 `const deferredQuery = useDeferredValue(query)` 得到可延后的值，过滤计算和它的依赖数组都改用 `deferredQuery`。配合能跳过无关渲染的列表，输入更新时可以先沿用旧结果。`query !== deferredQuery` 时降低旧列表的不透明度，告诉用户它还在追赶输入。

如果自己控制结果状态的更新，也能用 `startTransition` 标记那部分工作。控制输入框的更新要保留紧急优先级。延后渲染没有固定等待时间，也不会自动减少网络请求，接口限频仍需独立处理。

验证时在 React Profiler 分别录制「点选一行」和「连续输入」。前者看列表有没有无效提交，后者用浏览器 Performance 看输入后最久的一段工作在哪里。两种操作可以得出完全不同的优化结论。

延伸阅读：[渲染与提交](https://react.dev/learn/render-and-commit) · [useMemo](https://react.dev/reference/react/useMemo) · [useDeferredValue](https://react.dev/reference/react/useDeferredValue) · [ReactFiber 源码](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiber.js)
