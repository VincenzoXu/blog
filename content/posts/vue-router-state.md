---
title: 从一条报表链接讲清 Vue Router 和 Vuex
date: "2026-09-25"
category: 前端面试
topic: Vue
tags: [Vue Router, Vuex, Vue 3, 状态管理]
description: 从刷新丢条件、首屏路由失配到离开前确认，辨别 URL、组件和全局状态各自的职责。
---

把某张报表的链接发给同事，对方打开后看到第一页，自己明明在第三页。再一刷新，整个页面又变成了 404。

这两个问题可以分别追问。浏览器发给服务器的请求路径是什么？应用启动后，又能从哪里还原出那张报表当时的状态？下面用 Vue 3、Vue Router 4 和 Vuex 4 演练一遍。

## 哪些状态值得放进 Vuex？

拿 `/reports/7?city=hangzhou&page=3` 来说，报表 ID 决定打开哪个资源，城市和页码决定如何展示它们。希望复制链接、刷新和浏览器后退都能恢复这些条件，就把它们放进 URL。

| 状态                           | 建议放在哪           | 理由                           |
| ------------------------------ | -------------------- | ------------------------------ |
| 报表 ID、已提交的筛选条件      | 路由 params 和 query | 可以分享和回退                 |
| 输入中的关键字、弹窗开关       | 页面组件             | 关闭页面时可以丢弃             |
| 多个页面都要读取的当前组织信息 | 共享 store           | 跨组件读取和修改都需要统一约定 |

Vuex 默认把状态保存在内存里，整页刷新后仍需重新初始化。如果 URL、store、组件各保留一份可写的页码，三个地方再互相监听，很容易让旧页码覆盖刚刚恢复的值。可以直接从路由派生页码，在切换页码时只修改路由。

## 不用 Vuex 和 provide/inject，祖孙组件怎么通信？

组件树只有两三层时，祖先通过 props 下发状态，后代用事件上报意图。**组件自定义事件不会自动向上冒泡**，中间层需要显式转发。如果中间层只负责布局，可以用插槽让祖先直接声明并绑定里面的操作按钮。

另一种办法是让多个组件使用同一个组合式函数。关键是状态在哪里创建。把 `ref` 放进函数体，每次调用都有独立状态。放到模块顶层，才会在同一个模块实例内共享。服务端渲染时要按请求创建共享实例，以免把前一个用户的资料带给下一个请求。

如果只有一处“打开帮助”通知而没有需要查询的状态，也可以用小型事件发布器。记得在组件卸载时取消订阅，且别指望晚挂载的组件能收到历史事件。

## Vuex 怎么安装？一次提交如何更新视图？

已有 Vue 3 项目可以用 `pnpm add vuex@4` 安装。下面的入口文件把组织选择保存在 store 中。

```js
import { createApp } from "vue";
import { createStore } from "vuex";
import App from "./App.vue";

const store = createStore({
  state: () => ({ org: null }),
  getters: {
    orgName: (state) => state.org?.name ?? "未选择组织",
  },
  mutations: {
    setOrg(state, org) {
      state.org = org;
    },
  },
  actions: {
    async loadOrg({ commit }) {
      const res = await fetch("/api/current-org");
      if (!res.ok) throw new Error("读取组织失败");
      commit("setOrg", await res.json());
    },
  },
});

createApp(App).use(store).mount("#app");
```

组件调用 `store.dispatch("loadOrg")`，action 等待接口返回，再通过 `commit` 触发同步 mutation。同步修改方便调试工具记录每次提交前后的状态。组件渲染期间读过 `store.getters.orgName`，它依赖的组织信息发生变化后，Vue 会调度相关组件重新渲染，比较新旧虚拟节点，再按需更新页面。

如果维护 Vue 2 + Vuex 3 的老项目，典型入口则是先 `Vue.use(Vuex)`，创建 `new Vuex.Store(options)`，再把 `store` 传给根 Vue 实例。

## Vuex 四个 map 辅助函数究竟映射到哪里？

想在选项式组件里展示组织名并提供刷新按钮，可以沿用上面的定义。

```js
import { mapState, mapGetters, mapMutations, mapActions } from "vuex";

export default {
  computed: {
    ...mapState(["org"]),
    ...mapGetters(["orgName"]),
  },
  methods: {
    ...mapMutations({ chooseOrg: "setOrg" }),
    ...mapActions({ refreshOrg: "loadOrg" }),
  },
};
```

前两个生成读取状态或派生值的计算属性，后两个生成包装 `commit` 或 `dispatch` 的方法。`this.refreshOrg()` 就会派发 `loadOrg`。对象写法允许把组件里的名字和 store 的名字分开。

如果模块开启了 `namespaced: true`，要把命名空间也传进去，比如 `mapActions("account", ["loadOrg"])`。排查 “unknown action type” 时，先对照模块的注册路径和实际派发的类型。

## Hash 和 History 模式为什么只有一个容易刷新 404？

- `createWebHashHistory()` 生成类似 `https://example.com/#/reports/7` 的地址。井号后的片段留在浏览器，服务器收到的是对根路径的请求。
- `createWebHistory()` 生成 `https://example.com/reports/7`。应用内跳转可以借助 `pushState` 或 `replaceState` 修改历史记录，浏览器前进、后退时路由器通过 `popstate` 感知变化。直接刷新时，服务器会真正收到 `GET /reports/7`。

对单页应用来说，服务器通常要让前端路由回退到入口 HTML，同时保留资源和 API 本来的状态码。否则缺失的 JavaScript 也可能得到一份 HTML，控制台出现 MIME 类型错误。没有重写能力的静态托管可以考虑 Hash 模式，或者为已知路径提前生成 HTML。

## 动态路由指路径参数，还是按需添加页面？

这两个意思都常见。`/reports/:id` 是一条提前注册好的规则，可以同时匹配 7 号和 8 号报表。两条地址命中同一组件时，组件实例可能复用。只在 `mounted` 请求数据，切换 ID 时就容易继续显示上一张表。可以监听 `() => route.params.id` 并设置 `immediate: true`。

另一个意思是拿到用户可访问的功能清单后，再用 `router.addRoute` 改变路由表。下面假设 `canViewReports()` 能同步读取已经加载好的权限。

```js
router.beforeEach((to) => {
  if (!to.path.startsWith("/reports/")) return;
  if (!canViewReports()) return { name: "forbidden" };

  if (!router.hasRoute("report")) {
    router.addRoute({
      name: "report",
      path: "/reports/:id",
      component: () => import("./Report.vue"),
    });
    return to.fullPath;
  }
});
```

`addRoute` 只登记规则。守卫里返回原目标地址会发起一次新的匹配，`hasRoute` 保证下一次不会重复添加、无限重定向。在守卫外给当前地址补规则，可以主动调用 `router.replace(router.currentRoute.value.fullPath)`。退出登录时要移除与身份有关的记录。接口端仍须独立检查数据访问权限。

## 离开编辑页前，怎样弹出一个全局确认框？

先划分职责。页面知道草稿有没有保存，路由守卫决定是否继续导航，弹窗组件负责焦点、按钮、键盘和遮罩。调用方只需要一个返回 `Promise<boolean>` 的 `confirmLeave()` 函数。

```js
import { ref } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate } from "vue-router";

const dirty = ref(false);
const checkDraft = () => (dirty.value ? confirmLeave() : true);

onBeforeRouteLeave(checkDraft);
onBeforeRouteUpdate((to, from) => {
  if (to.params.id !== from.params.id) return checkDraft();
});
```

守卫等到 Promise 完成再决定结果，返回 `false` 会取消本次导航。只写离开守卫会漏掉从 7 号切到 8 号并复用组件的情况。

弹窗可以在应用根部只挂载一次，借助 `Teleport` 显示到 `body`。服务保存待处理请求和各自的 `resolve`，同一时间只展示队首。确认、取消、Esc、关闭按钮都走同一个收尾函数，处理完当前请求再显示下一个。测试时连续点两次链接，检查两个 Promise 会不会有一个永远等不到结果。

## 普通 a 链接和浏览器刷新也能被导航守卫拦住吗？

路由守卫只能处理经过路由器的导航。站内链接优先使用 `RouterLink`。若要接管普通链接，先判断是否为当前窗口的普通左键点击，保留组合键、新窗口和下载行为。确定要接管后，在第一次 `await` 之前同步调用 `event.preventDefault()`，再等待确认。单独调用 `stopPropagation()` 只会阻止事件传播。

整页刷新、关闭标签页等操作可以在有未保存内容期间注册 `beforeunload`，保存后就移除。浏览器会限制提示条件和文案，移动端还可能不触发。对真正重要的草稿，定期保存比把最后一次机会押在弹窗上更可靠。

**延伸阅读** · [Vuex 入门](https://vuex.vuejs.org/zh/guide/) · [历史模式](https://router.vuejs.org/zh/guide/essentials/history-mode.html) · [动态路由](https://router.vuejs.org/zh/guide/advanced/dynamic-routing.html) · [导航守卫](https://router.vuejs.org/zh/guide/advanced/navigation-guards.html)
