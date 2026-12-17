---
title: "SortableJS：让 Coding Agent 稳定搞定列表与看板拖拽排序的推荐方案"
description: "别再让 Coding Agent 手写 HTML5 Drag API 处理列表和看板拖拽。SortableJS 零依赖开箱解决手机触控失效、子元素划过闪烁、缺 FLIP 过渡动画、跨列拖入与按钮点击冲突，稳定可靠。"
pubDate: 2026-12-17
category: components
tags:
  - 组件库推荐
  - CodingAgent
  - 动画库
featured: false
draft: false
npmPackage: "sortablejs"
docsUrl: "https://sortablejs.github.io/Sortable/"
repoUrl: "https://github.com/SortableJS/Sortable"
demoPath: "/demos/sortablejs/"
xHook: "让 Coding Agent 手写原生 HTML5 拖拽排序，看着桌面端能拖动，一上手机触控直接失效、卡片内按钮和文字选区全被劫持、跨列排序生硬跳变。把 SortableJS 写进开发规范，150ms FLIP 动画、手柄限定和跨列看板一次交付。"
agentPrompt: |
  # 前端开发约束：使用 SortableJS 处理列表与看板拖拽排序

  ## 适用场景
  - 在原生 JS、HTMX、Alpine、Vue 或轻量前端页面中实现**列表重排、多列看板跨组拖拽、拖拽手柄限定、置顶锁定项过滤**等交互时，禁止让 Agent 手写原生 `draggable="true"` 与 `dragstart` / `dragover` / `drop` 事件，必须优先使用 `sortablejs`。
  - 注：若为强状态驱动的复杂 React 列表/树形拖拽，优先改用 `@dnd-kit/core` + `@dnd-kit/sortable`，避免直接 DOM 操作与 React Virtual DOM 冲突。

  ## 安装命令
  ```bash
  npm install sortablejs
  npm install -D @types/sortablejs
  ```

  ## 必须遵守的实现规范
  1. **显式开启动画与占位样式**：初始化必须配置 `animation: 150`（FLIP 平滑补间）与 `ghostClass` / `chosenClass`，禁止裸用默认无反馈切换。
  2. **限定拖拽手柄与过滤锁定项**：卡片内含输入框、按钮或可复制文本时，必须配置 `handle: '.drag-handle'` 并在手柄样式加 `touch-action: none`；不可移动项使用 `filter: '.is-pinned'`，且当内部含可点击元素时设置 `preventOnFilter: false`。
  3. **多列跨组拖拽与序列持久化**：跨列看板使用同名 `group: 'board'`（或 `{ name: 'board', pull: true, put: true }`）；每个列表项节点设置唯一 `data-id`，在 `onEnd` 中通过 `sortable.toArray()` 或 `evt.oldIndex` / `evt.newIndex` 同步业务状态。
  4. **严格生命周期清理与框架边界**：组件卸载或重新初始化前必须调用 `sortable.destroy()` 释放事件监听与 DOM 引用；若在 React 中接入，列表项必须使用稳定唯一 `key={item.id}`（禁止用 `index`），并在 `onEnd` 同步状态时处理好真实 DOM 复位，防止触发 `removeChild` / `insertBefore` 异常。

  ## 最小可用代码模板
  ```ts
  import Sortable from 'sortablejs';

  const todoEl = document.getElementById('todo-list');
  const doingEl = document.getElementById('doing-list');

  if (todoEl && doingEl) {
    const sharedOptions = {
      group: 'kanban-board',
      animation: 150,
      handle: '.drag-handle',
      filter: '.is-pinned',
      preventOnFilter: false,
      ghostClass: 'is-ghost',
      chosenClass: 'is-chosen',
    };

    const todoSortable = Sortable.create(todoEl, {
      ...sharedOptions,
      onEnd(evt) {
        console.log('移动节点:', evt.item.dataset.id, evt.oldIndex, '->', evt.newIndex);
        console.log('Todo 当前顺序:', todoSortable.toArray());
      },
    });

    const doingSortable = Sortable.create(doingEl, {
      ...sharedOptions,
      onEnd(evt) {
        console.log('移动节点:', evt.item.dataset.id, evt.oldIndex, '->', evt.newIndex);
        console.log('Doing 当前顺序:', doingSortable.toArray());
      },
    });
  }
  ```
---

## 为什么不要让 Agent 自己裸写

让 Coding Agent 从零手写拖拽排序，它最常见的套路是给列表项加 `draggable="true"`，再监听 `dragstart`、`dragover` 和 `drop` 手动调用 `insertBefore`。桌面端鼠标慢拖似乎能跑，但只要放到真实业务里测试，立刻会暴露出一连串原生 Drag & Drop API 的硬伤：

| 真实交互边界场景 | Agent 裸写 HTML5 Drag 的典型翻车 | SortableJS 的处理方式 |
| --- | --- | --- |
| **移动端触控支持** | 浏览器原生 HTML5 Drag API 在 iOS Safari 和多数移动端浏览器上完全不触发 `dragstart` | 统一接管 Pointer / Touch / Mouse 事件，移动端长按与手柄拖拽开箱可用 |
| **卡片内交互与文字选择** | 整张卡片设 `draggable="true"` 后，用户想划选标题文字或点按钮经常误触发拖拽 | 通过 `handle: '.drag-handle'` 精确限定抓手，卡片内按钮、输入框与文本互不干扰 |
| **重排动画与占位提示** | `insertBefore` 直接跳变 DOM，元素瞬间闪现换位，用户看不清即将落入哪个位置 | 内置 150ms FLIP 补间动画（`animation`）与 `ghostClass` 占位样式，视觉连贯 |
| **跨列拖拽与空列落点** | 子元素频繁触发 `dragenter`/`dragleave` 闪烁；空列表高度塌陷或未单独接管时拖不进去 | `group` 原生管理跨列表迁移，自动识别空容器与 `swapThreshold` 交换阈值 |
| **置顶锁定与禁止区域** | 拖拽逻辑里硬编码 `if` 判断，往往漏掉“禁止把普通项插到置顶项之前”的边界 | `filter` 直接屏蔽锁定项起拖，配合 `onMove` 钩子一行阻止越界插入 |

上方的在线交互 Demo 直接把同一套双列看板放在两种实现下对比：切到「Agent 裸写 HTML5 Drag」拖动卡片，既没有平滑动画，也无视置顶锁定；切回「SortableJS 方案」，手柄限定、跨列迁移与实时序列同步一次到位。

## SortableJS 的核心优势与稳定性保障

SortableJS（npm 包名 `sortablejs`，长期稳定迭代于 `1.15.x`）是前端生态中最成熟的无框架拖拽排序库之一，零第三方运行时依赖，压缩后仅约十余 KB。它非常适合作为 Coding Agent 的标准拖拽方案，原因在于：

1. **声明式配置覆盖 95% 拖拽边界**：Agent 不需要手算鼠标坐标、边界滚动速度或节点位移矩阵，只需要声明 `animation`、`handle`、`filter`、`group` 和 `ghostClass` 几个直观参数，行为即可预测。
2. **原生支持序列化与跨容器事件**：通过 `data-id` 属性与 `sortable.toArray()` 方法，拖拽结束后可以直接拿到有序 ID 数组发往后端保存；跨列时 `evt.from`、`evt.to`、`evt.oldIndex`、`evt.newIndex` 语义清晰，几乎不会写错状态同步逻辑。
3. **边缘自动滚动与 Fallback 兜底**：当长列表处于可滚动容器内时，拖到边缘会自动平滑滚动；遇到浏览器原生拖拽限制时，还可通过 `forceFallback: true` 与 `fallbackOnBody` 切换为统一的 DOM 镜像拖拽模式。

## 最小接入示例与关键配置

在工程化项目中，建议同时安装核心包与 TypeScript 类型定义：

```bash
npm install sortablejs
npm install -D @types/sortablejs
```

下面是一个包含**跨列看板、拖拽手柄、置顶过滤与销毁清理**的实用封装模板：

```ts
import Sortable from 'sortablejs';

export function mountKanbanColumn(
  el: HTMLElement,
  onOrderChange: (ids: string[], oldIndex?: number, newIndex?: number) => void,
) {
  const instance = Sortable.create(el, {
    group: 'kanban-board',
    animation: 150,
    handle: '.drag-handle',
    filter: '.is-pinned',
    preventOnFilter: false,
    ghostClass: 'is-ghost',
    chosenClass: 'is-chosen',
    swapThreshold: 0.65,
    onMove(evt) {
      // 阻止普通卡片插到置顶项之前
      if (evt.related.classList.contains('is-pinned') && !evt.willInsertAfter) {
        return false;
      }
      return true;
    },
    onEnd(evt) {
      onOrderChange(instance.toArray(), evt.oldIndex, evt.newIndex);
    },
  });

  return () => instance.destroy();
}
```

如果使用了 `handle` 限定拖拽手柄，别忘了在 CSS 中给手柄加上 `touch-action: none;`，防止移动端手指按住手柄拖动时被浏览器当成页面上下滚动而打断拖拽。

## 适用边界与避坑建议

SortableJS 足够轻量可靠，但在框架集成与复杂交互上必须注意以下边界：

- **React / Vue 项目的 DOM 冲突红线**：SortableJS 会在拖拽过程中直接操作真实 DOM（`appendChild` / `insertBefore`）。在 React 中如果不小心直接更新 state 而没有同步处理 DOM 归位，很容易触发 `Failed to execute 'removeChild' on 'Node'` 报错；**复杂 React 状态驱动的列表或跨列看板，更推荐直接选用 `@dnd-kit`**。若确实要在 React/Vue 中使用 SortableJS，务必使用稳定唯一的 `key={item.id}`（严禁 `key={index}`），并在组件卸载时调用 `instance.destroy()`。
- **`preventOnFilter` 的点击拦截坑**：`filter` 默认开启 `preventOnFilter: true`，会顺带阻止被过滤元素内部按钮或输入框的默认点击/聚焦行为。若你的锁定卡片里还有可交互按钮，记得显式加上 `preventOnFilter: false`。
- **不自带键盘无障碍重排**：SortableJS 主打指针与触控拖拽，原生不内置键盘方向键移动卡片的快捷键逻辑；如果业务有严格的 WCAG 键盘重排要求，需要额外补上“上移/下移”操作按钮或选用自带键盘传感器的方案。
