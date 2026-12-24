---
title: 知识库编辑器里的确认弹窗，该由谁来管？
date: "2026-11-16"
category: 前端面试
topic: 工程化
tags: [低代码, 组件设计, 重构]
description: 从拦截一次未保存的跳转开始，讨论弹窗并发、配置驱动表单、开源依赖和渐进重构。
---

设想一个 AI 知识库的文档编辑页。左边是目录，右边有正文、文档来源和自动生成的摘要。用户改完正文还没保存，先点了目录里的 A，又点了 B。这时弹窗只问了一句“确定离开吗”。

如果用户点确定，应该去哪一页？这比“封装过一个全局弹窗吗”更能检验设计细节。下面按这个假设场景拆解，不预设项目规模和线上数据。

## 全局弹窗用函数调用好，还是写成组件好？

调用位置决定接口，交互复杂度决定视图。离开确认只有一段文案和两个结果，调用者可以写 `const ok = await confirmLeave("放弃当前草稿？")`。至于哪个按钮获得焦点、如何显示长文案，可以让一个常驻的弹窗组件处理。

在 Vue 3 中，可以在应用根部创建服务，向后代提供调用函数。组件通过 `Teleport` 把内容挂到专门的容器中，仍保留原有的组件关系和依赖注入。它解决挂载位置问题，模态交互还需要另外处理。

如果弹窗里装的是完整的文档导入向导，有上传进度、校验错误和返回上一步的需求，我会让业务页面显式持有向导组件。把这些细节都塞进一个全局函数的参数，会让调用方很难知道哪些组合有效。

## 连点两个入口，两个 Promise 会怎样结束？

保留一个全局 `resolve` 然后反复覆盖，第一次调用就可能永远等不到结果。对独立任务可以排队，但离开页面只能执行一次。这里选定一条规则，**确认期间只接受第一次跳转，后来的请求立即得到 false**。

```js
import { shallowRef } from "vue";

function createLeaveConfirm() {
  const current = shallowRef(null);
  let disposed = false;

  function ask(message) {
    if (disposed || current.value) return Promise.resolve(false);
    return new Promise((resolve) => {
      const request = {
        message,
        finish(ok) {
          if (current.value !== request) return;
          current.value = null;
          resolve(ok);
        },
      };
      current.value = request;
    });
  }

  function dispose() {
    disposed = true;
    current.value?.finish(false);
  }

  return { current, ask, dispose };
}
```

这个函数每个编辑器实例创建一次，在 `setup` 中用 `onBeforeUnmount(service.dispose)` 注册清理。全局宿主只负责展示当前请求。确认按钮调用该请求的 `finish(true)`，取消、Esc 和意外关闭都走 `finish(false)`。

这里用 `shallowRef` 保留请求对象的原始身份。关闭动画结束时要持有**当时那次请求**的引用，旧回调即使延迟到下一次弹窗打开后才执行，也无法误关新弹窗。若让两个调用者共享同一个成功的 Promise，两个等待中的跳转都可能继续执行。

## 怎么拦住普通 a 标签，又保留浏览器原有操作？

先把站内路由和普通链接分开。通过 Vue Router 跳转的页面可以走导航守卫。下面只处理一个场景，编辑器里的普通同源文档链接会触发整页导航。事件处理器直接绑定在链接上。

```js
async function onDocumentClick(event) {
  const link = event.currentTarget;
  if (event.defaultPrevented || !event.cancelable || event.button !== 0) return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

  const url = new URL(link.href);
  if (url.origin !== location.origin || !url.pathname.startsWith("/docs/")) return;
  if (url.pathname === location.pathname && url.search === location.search) return;
  if (!dirty.value) return;

  event.preventDefault();
  if (await service.ask("放弃当前草稿并打开另一篇文档？")) {
    location.assign(url.href);
  }
}
```

要在第一次 `await` 之前保存目标地址并同步调用 `preventDefault()`。只调用 `stopPropagation()` 会阻止事件继续传播，浏览器仍可能执行默认跳转。这里还特意保留了 Ctrl 或 Command 打开新标签、下载文件和页内锚点的行为。

这个例子只接管指定链接。浏览器后退、整页刷新和路由内参数变化需要分别测试。若页面已有 `beforeunload` 提示，确认成功时还要协调这次放行，避免用户连续确认两遍。

## 弹窗看起来没问题，为什么键盘用户仍然可能丢失草稿？

危险操作的默认焦点放在“放弃草稿”上时，用户可能刚按回车打开弹窗，又按一次就删掉了内容。我会优先把焦点放到“继续编辑”，并用以下顺序测试。

1. 只用键盘打开弹窗，确认读屏软件能从标题读出这是哪一份草稿。
2. 用 Tab 和 Shift + Tab 循环操作，确保焦点不会跑到底下的工具栏。
3. 按 Esc 取消，检查草稿是否还在，焦点能否回到触发链接。若原链接已因列表刷新而消失，选择编辑区等合理的后备位置。
4. 确认离开并进入新页面，检查焦点是否指向有意义的新内容。

原生 `<dialog>` 配合 `showModal()` 可以承担模态显示和背景不可交互等行为。自己用普通元素实现时，单独补一个 `aria-modal="true"` 不会自动完成焦点管理。

## 什么样的需求值得做成低代码配置？

假设不同知识库只在“来源地址、所属部门、文档类型”的排列和必填规则上有差异。可以先定义一个版本化表单协议，把重复的部分交给渲染器。

```json
{
  "version": 1,
  "fields": [
    { "key": "source", "kind": "url", "label": "来源地址", "required": true },
    { "key": "department", "kind": "select", "optionsFrom": "departments" }
  ]
}
```

渲染前校验版本、字段名是否重复、控件类型是否在注册表中。`kind` 对应允许使用的组件，`optionsFrom` 对应预先定义的数据加载器。配置里只保存数据，避免执行任意脚本。保存时把表单值转换为明确的接口结构，服务端独立校验。

一个好的追问是“旧表单明天还能打开吗”。例如某字段从单选改为多选，升级时要将已有单值迁移成数组，空值另作处理。给每个历史版本保留一份样例，测试从旧数据加载到重新保存的全过程。像富文本选区和引用高亮这种复杂交互，先保留专门组件更容易维护。

## 编辑器越来越臃肿，先拆哪个部分？

先看需求变化时哪些地方总是一起改。假如每增加一个来源字段，都要修改模板、回填逻辑、必填校验和提交转换，优先把字段定义和转换规则集中起来。单纯把模板拆成四个小文件，下一次仍要改四处。

可以先固定三份输入输出样例，分别覆盖新建、编辑旧文档和清空字段。让新旧转换函数对同一份输入并行计算，比较结果，但只让原有流程提交一次。确认等价后，切换一类字段，再逐步替换其余字段。

另外要分清“正文已修改”和“AI 摘要已返回”。如果用一个深度监听器把任何对象变化都标记为未保存，后台更新摘要也会触发离开提示。更稳妥的做法是明确哪些字段由用户编辑，只比较这些字段与上次保存快照的差异。

## 选 Vue 和 AI 知识库依赖时，如何评估开源方案？

如果被问到“为什么只选 Vue”，先还原当时的限制条件。现有编辑器插件是否适配？团队维护的是哪个版本？能否替换框架而保留文档格式？不要从某个插件的限制直接推断另一个框架不可用。

可以给候选方案各做一次小规模验证，使用同一份不含敏感信息的文档，检查长文编辑、中文输入、引用定位、导出后再导入的完整性。还要模拟模型服务超时，确认基础编辑与保存可以继续。

开源依赖要按实际交付物逐项核实。前端包、传递依赖、编辑器插件、模型权重和示例数据可能各有来源。记录确切版本、来源地址、许可证文件、交付方式和替代方案。软件物料清单可以帮助盘点依赖，模型与数据还需单列。遇到许可范围不明确的项目，把具体材料提交给负责合规审核的人确认。

## 被问“最棘手的问题”，怎样把这次设计说清楚？

可以拿最初的连续点击做一次可复现的演示。先写下预期，再按实际顺序记录每个请求的结果。

| 操作                      | 应当观察到的结果                 |
| ------------------------- | -------------------------------- |
| 草稿未保存，依次点击 A、B | 只显示 A 的确认框，B 立即取消    |
| 按 Esc，随后再点 B        | A 不跳转，B 能正常发起新确认     |
| A 的关闭回调晚到          | B 的弹窗仍然可用                 |
| 在弹窗打开时卸载编辑器    | 未决请求得到取消结果，页面不跳转 |

到这里就有了问题、复现、原因、取舍和验证。最后再解释为什么不排队。用户离开编辑器后，第二个跳转已经失去了原来的上下文。面试中如果只做过原型，就说清验证覆盖到哪一步，用真实的测试结果代替未经测量的线上提升数字。

**延伸阅读** · [Vue Teleport](https://cn.vuejs.org/guide/built-ins/teleport) · [取消事件默认行为](https://developer.mozilla.org/zh-CN/docs/Web/API/Event/preventDefault) · [WAI 模态对话框模式](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [npm 软件物料清单](https://docs.npmjs.com/cli/v11/commands/npm-sbom/)
