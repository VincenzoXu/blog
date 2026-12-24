---
title: 从一张报表看懂 TypeScript 的类型收窄与泛型
description: 接口可能少字段，金额可能为零，列名也可能拼错。用九个问题看看哪些错误能在编译时拦住。
date: "2026-10-12"
category: 前端面试
topic: TypeScript
tags: [泛型, 类型收窄, 报表]
---

想象一张销售报表，第一列是门店，第二列是金额。某天页面把零元显示成了「暂无数据」，导出时还出现了 `NaN`。从这个小问题出发，几乎可以把常见的 TypeScript 面试题串起来。

下面的例子按 `strict: true` 编写，使用 TypeScript 4.9 及以上版本。

## 接口数据写了类型，为什么还会出错？

```ts
interface Sale {
  store: string;
  amount: number;
}

const row = JSON.parse('{"store":"北店","amount":"0"}') as Sale;
console.log(row.amount + 1); // "01"
```

`as Sale` 只改变编译器看待这个表达式的方式。生成 JavaScript 后，断言会被擦除，字符串仍然是字符串。这里的 `+` 执行了拼接。

接口声明、网络响应、页面模型是三个可能发生偏差的地方。如果接口合同约定金额是字符串，就应在适配层明确转换并处理空串、精度和非法值。下面先按「只接受有限的数字」来设计。

## 接收外部输入时，unknown 比 any 多做了什么？

`any` 允许直接读属性、调用方法，错误很容易顺着调用链扩散。`unknown` 也能接收任意值，但使用前需要提供足够的证据。可以在请求边界写一个类型守卫。

```ts
function isSale(input: unknown): input is Sale {
  return (
    typeof input === "object" &&
    input !== null &&
    "store" in input &&
    typeof input.store === "string" &&
    "amount" in input &&
    typeof input.amount === "number" &&
    Number.isFinite(input.amount)
  );
}

function parseRows(input: unknown): Sale[] {
  if (!Array.isArray(input) || !input.every(isSale)) {
    throw new TypeError("销售报表格式有误");
  }
  return input;
}
```

`typeof null` 也是 `"object"`，所以要单独排除。`input is Sale` 让调用方在判断成功后得到更具体的类型。编译器信任守卫的承诺，漏掉金额检查同样可能通过编译，因此守卫值得单测。

有一道业务追问很实用：能直接 `filter(isSale)` 吗？在汇总金额的报表上，悄悄丢掉坏记录会让总额变小。这里选择整批报错。如果产品允许展示部分数据，至少要同时返回异常条数并标明总额不完整。

## 为什么用 if 判断金额会把零漏掉？

```ts
function showAmount(value: number | null | undefined) {
  return value == null ? "暂无数据" : value.toFixed(2);
}

showAmount(0); // "0.00"
showAmount(null); // "暂无数据"
```

这里有意用 `== null` 一次排除 `null` 和 `undefined`。如果团队要求全等，可以分别比较。写成 `if (value)` 会连 `0` 也排除。

只需要默认值时，`value ?? "暂无数据"` 保留零，而 `value || "暂无数据"` 会替换零。收窄条件要和业务上的「缺失」含义一致。

## 加载、失败、空列表怎么设计，才能避免互相矛盾？

三个布尔值 `loading`、`hasError`、`empty` 可以组成八种组合。对一个每次重新加载都会清空旧结果的页面，用可辨识联合能直接表达允许的几种状态。

```ts
type ReportState =
  { status: "loading" } | { status: "error"; message: string } | { status: "ready"; rows: Sale[] };

function describe(state: ReportState): string {
  switch (state.status) {
    case "loading":
      return "加载中";
    case "error":
      return state.message;
    case "ready":
      return state.rows.length ? "已加载" : "暂无记录";
    default: {
      const unhandled: never = state;
      throw new Error(String(unhandled));
    }
  }
}
```

`status` 是判别字段。进入 `ready` 分支后，编译器知道 `rows` 一定存在。所有可能性都处理完，剩余类型就是 `never`。试着加一个 `{ status: "refreshing"; rows: Sale[] }`，遗漏的分支会在赋值处报错。

这里的 `never` 表示没有可能的值。`void` 常用于表示调用方无需使用函数的返回值，两者含义不同。

## interface 和 type 都能描述对象，该选谁？

`Sale` 这样结构稳定的对象，两种写法都可以。接口支持同名声明合并，给第三方库扩充接口时很有用。类型别名适合联合、元组、条件类型等表达式，前面的 `ReportState` 就很适合用 `type`。

再追问一个容易忽略的区别。如果两个接口里的同名属性类型冲突，通过 `extends` 组合时编译器通常会在定义处报错。用交叉类型 `{ amount: string } & { amount: number }` 时，`amount` 同时满足两种要求，只能得到 `never`。如果原本打算把接口里的金额从字符串改为数字，先用 `Omit` 去掉旧字段，再声明新字段会更清楚。

## 怎样让取值函数知道某一列的返回类型？

```ts
function getCell<T, K extends keyof T>(row: T, key: K): T[K] {
  return row[key];
}

const sale: Sale = { store: "北店", amount: 0 };
const money = getCell(sale, "amount"); // number
const nameOfStore = getCell(sale, "store"); // string
// getCell(sale, "amout"); // 编译错误，列名拼错了
```

`keyof Sale` 是 `"store" | "amount"`。`K extends keyof T` 限制可选的键，`T[K]` 再通过具体键取出值类型。

如果把签名简化为 `(row: Sale, key: keyof Sale) => Sale[keyof Sale]`，传入 `"amount"` 也只能得到 `string | number`。泛型在这里保存了参数与返回值之间的对应关系。当传入的键本身就是联合时，结果也会相应变宽。

## 手写一个列配置类型，怎么让格式化函数拿到正确的参数？

```ts
type Formatters<T> = {
  [K in keyof T]?: (value: T[K]) => string;
};

const formatters = {
  amount: (value) => value.toFixed(2),
} satisfies Formatters<Sale>;

formatters.amount(12); // "12.00"
```

`[K in keyof T]` 逐个遍历属性名，`?` 允许某些列不提供格式化函数。类似地，`Partial<T>` 将每个属性变为可选，`Pick<T, K>` 只保留指定键。它们默认只处理第一层。

`satisfies` 会校验这个对象能否满足约束，同时保留对象实际拥有的字段。若改用 `const formatters: Formatters<Sale>`，变量类型就允许缺少 `amount`，调用前需要判空。试着把 `amount` 换成 `store`，字符串上调用 `toFixed` 会立刻报错。

## 条件类型里的 infer 能推断什么？

如果接口函数已经声明了返回值，导出模块还要再抄一份行类型吗？

```ts
declare function fetchRows(): Promise<Sale[]>;

type ItemOf<T> = T extends readonly (infer Item)[] ? Item : never;
type Rows = Awaited<ReturnType<typeof fetchRows>>;
type ExportRow = ItemOf<Rows>; // Sale
type Mixed = ItemOf<Sale[] | string>; // Sale
```

`ReturnType` 取得函数返回类型，`Awaited` 模拟等待完成后的值。条件类型匹配数组时，`infer Item` 给元素类型取了一个临时名字。已经确定是数组时，直接写 `Rows[number]` 更简短。

为什么 `Mixed` 里没有 `string`？左侧是单独的类型参数 `T`，条件会分发到联合的每个成员，结果是 `Sale | never`，化简为 `Sale`。如果要问「所有成员都是数组吗」，可以写 `[T] extends [readonly unknown[]] ? true : false`，用元组包住双方来关闭分发。

## 哪些错误该交给编译器，哪些还得写测试？

我会用两组很小的用例来区分。

| 改动或输入                         | 期望                       | 验证手段         |
| ---------------------------------- | -------------------------- | ---------------- |
| 列名写成 `amout`                   | 拒绝访问                   | `tsc --noEmit`   |
| 联合里新增刷新状态                 | 提醒补充分支               | `never` 穷尽检查 |
| 返回 `{"amount":"0"}`              | 发现缺少门店且金额类型不符 | 守卫单测         |
| 返回 `{"store":"北店","amount":0}` | 显示 `0.00`                | 格式化测试       |
| 服务器返回空数组                   | 显示空列表，允许重新查询   | 页面交互测试     |

类型能把很多错误提前到编辑阶段。真正决定报表结果是否可信的，仍有输入契约、格式转换和展示规则。回到开头，金额等于零和金额缺失要分别测，两种输入都很常见。

---

延伸阅读：[控制流与类型收窄](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)、[泛型约束](https://www.typescriptlang.org/docs/handbook/2/generics.html)、[条件类型](https://www.typescriptlang.org/docs/handbook/2/conditional-types.html)、[TypeScript 4.9 的 satisfies](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html)。
