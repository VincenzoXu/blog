---
title: 同一个接口，为什么浏览器多发了一次 OPTIONS？
description: 用一条跨域报表请求，串起预检、凭据、Axios、HTTP 缓存和请求排查。
date: "2026-11-10"
category: 前端面试
topic: 计算机网络
tags: [HTTP, CORS, Axios, 预检请求]
---

报表页在 `https://app.example.com`，接口在 `https://api.example.com/reports`。点一次查询，Network 面板先出现一个 OPTIONS，再出现一个 POST。隔几秒再点，却只剩 POST。要解释这两种结果，得分清谁发请求、谁决定放行、缓存保存了什么。

## 两个地址只有子域名不同，也算跨域吗？

源由协议、主机和端口共同决定。上面的地址主机不同，属于跨源。它们在这个例子里又是同站，Cookie 的 SameSite 判定与浏览器同源策略要分开讨论。

浏览器允许许多类型的跨源加载，但会限制脚本读取跨源响应。CORS 让服务器通过响应头告诉浏览器，哪些来源的脚本可以读到哪些响应。接口仍需独立校验身份和权限。

## 哪些请求会触发 preflight？

先假定这是浏览器脚本发起的跨源请求，预检缓存还没命中。把下面三种请求分别放进 Network 面板。

| 请求                               | 通常是否先发 OPTIONS | 关键差别                            |
| ---------------------------------- | -------------------- | ----------------------------------- |
| GET，只有普通 Accept               | 否                   | 方法与请求头满足安全列出的条件      |
| POST，正文为表单编码，无额外请求头 | 否                   | 内容类型符合条件                    |
| POST，JSON 正文，带 Authorization  | 是                   | JSON 和这个请求头各自都足以触发预检 |

常见的安全列出方法包括 GET、HEAD 和 POST。请求头及其值也有约束，不能只按方法判断。仅设置 `credentials: "include"` 不会自动触发预检。即使跳过预检，实际响应也必须满足 CORS 的读取条件。

## 一次预检到底在协商什么？

下面用简化的 HTTP 首部表示。浏览器自动发出预检，询问能否从这个源发送给定方法和请求头。

```text
OPTIONS /reports HTTP/1.1
Origin: https://app.example.com
Access-Control-Request-Method: POST
Access-Control-Request-Headers: authorization,content-type
```

服务器允许后，可以这样响应。

```text
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: POST
Access-Control-Allow-Headers: Authorization, Content-Type
Access-Control-Max-Age: 600
Vary: Origin
```

预检结果可以放在浏览器专用的预检缓存中，浏览器可能限制最大有效期。重复请求命中时便少一次 OPTIONS。这里没有缓存报表正文。实际 POST 的响应仍要带允许该来源的响应头，哪怕返回的是错误状态。

## 接口返回 200，为什么前端仍然拿不到数据？

先确定 200 属于 OPTIONS 还是业务请求。若只有预检成功，核对允许的源、方法和请求头与实际请求是否相符。如果 POST 已经发出，检查它的响应头，尤其要看网关转发后的最终结果。动态按来源返回响应时，要考虑 `Vary: Origin`，防止共享缓存把一个来源的响应复用给另一个来源。

用 Cookie 做跨源身份验证时，Fetch 通常需要 `credentials: "include"`，Axios 需要 `withCredentials: true`。服务器应明确返回允许的源并允许凭据，不能把允许源写成星号。Cookie 自身的 Domain、Path、Secure、SameSite 及浏览器隐私策略也会影响实际发送。

只想读自定义响应头 `X-Total-Count` 时还要检查 `Access-Control-Expose-Headers`。请求头许可和响应头暴露解决的是两个方向的问题。

## Ajax、XHR、Fetch 和 Axios 到底是什么关系？

Ajax 描述无需整页刷新的异步数据交互。XMLHttpRequest 和 Fetch 是浏览器提供的两套接口。Axios 是 HTTP 客户端库，提供请求配置、拦截器、数据转换等能力，通过适配器把请求交给浏览器或 Node 环境。换成 Axios 并不会改变浏览器的同源策略。

```js
async function loadReports(signal) {
  const response = await fetch("https://api.example.com/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ page: 1 }),
    signal,
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}
```

这里假设接口成功时返回 JSON。Fetch 收到一个可读的 404 响应时通常仍兑现 Promise，所以要检查 `ok`。Axios 默认按 2xx 判断成功，规则可用 `validateStatus` 调整。两者都可以接收 AbortSignal。客户端中止等待后，后端仍可能已经开始执行。

## 强缓存和协商缓存分别省下什么？

假设请求一份允许缓存的公开字典，服务器返回 `Cache-Control: max-age=60` 和 `ETag: "v7"`。在新鲜期内，如果没有强制重新验证等条件，浏览器可以直接复用，省掉一次请求。过期后可以带 `If-None-Match: "v7"` 问服务器资源是否改变。

内容未变时，304 响应让浏览器继续用已有正文，仍花了一次往返。内容变化则返回新正文及其验证器。`no-cache` 允许存储，但复用前要验证。`no-store` 要求缓存不要存储这次交换。带内容指纹的 JS 可以长缓存，引用它的 HTML 往往更适合及时重新验证。

## GET 和 POST 到底能不能重试？

先判断操作语义。读取订单的 GET 应当安全且幂等。创建订单的 POST 可能在响应丢失前就已写入成功，超时后盲目重试可能产生两份订单。如果服务端支持幂等键，同一次提交的所有重试使用同一个键，服务端负责原子去重与结果复用。

再判断失败是否值得重试。参数错误应该修参数，请求被限流时遵循服务端给出的等待提示，短暂网络故障可以限制次数并增加退避。搜索输入已经改变时，要直接放弃旧查询。

## HTTP/2 有了多路复用，为什么仍然怕丢包？

HTTP/1.1 可以复用连接，但常用多个连接来并行获取资源。HTTP/2 把同一连接里的请求响应拆成多个流的帧，交错传输。底层 TCP 仍交付有序字节，缺失的字节可能让多个流一起等待。

HTTP/3 的 QUIC 流分别保证有序交付，一个流缺数据时，其他流已到达的数据通常仍可交付。各流仍会共享路径和拥塞控制。区分「丢包阻塞哪些数据」和「总带宽还剩多少」就能理解为什么升级协议也有边界。

延伸阅读：[MDN 跨源资源共享](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) · [HTTP 缓存](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) · [Axios 请求配置](https://axios-http.com/docs/req_config) · [TCP 连接的生命周期](./tcp-connections.md)
