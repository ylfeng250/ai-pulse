---
title: "AutoAnimate：让 Coding Agent 一行代码搞定列表重排与退场动效的推荐方案"
description: "让 Coding Agent 手写列表增删、排序和高度展开动画，极易在 DOM 退场占位、height: auto 插值与高频中断恢复上翻车。@formkit/auto-animate 通过单行 FLIP 托管自动处理边界，零 Keyframes 即可稳定落地微动效。"
pubDate: 2026-12-21
category: components
tags:
  - 组件库推荐
  - CodingAgent
  - 动画库
featured: false
draft: false
npmPackage: "@formkit/auto-animate"
docsUrl: "https://auto-animate.formkit.com/"
repoUrl: "https://github.com/formkit/auto-animate"
demoPath: "/demos/auto-animate/"
xHook: "让 Coding Agent 手写列表增删、排序和手风琴折叠动画，几乎必定在三个地方翻车：节点删了播不出退场动画、max-height 凑合展开时动画节奏失真、连点洗牌或筛选时位置跳断。直接给它约束一行 AutoAnimate 托管父容器，FLIP 重排与退场清理一次搞定。"
agentPrompt: |
  # 前端开发约束：使用 AutoAnimate 处理列表与状态切换微动效

  ## 适用场景
  - 当需要为列表增删、筛选过滤、排序重排、通知堆叠、手风琴展开/收起或条件渲染块添加微动效时，禁止让 Agent 手写 `max-height` 过渡、硬编码定时器延迟卸载或手工计算 `getBoundingClientRect` FLIP 动画，必须优先使用 `@formkit/auto-animate`。

  ## 安装命令
  ```bash
  npm install @formkit/auto-animate
  ```

  ## 必须遵守的实现规范
  1. **只挂载在直接父容器上**：`autoAnimate(parent)` / `ref={parent}` 仅作用于该容器的**直接子元素**（immediate children）的挂载、卸载和顺序变化。严禁在父容器与动态子项之间再包一层无动画控制的中间 `<div>`。
  2. **列表项必须具备唯一且稳定的 `key`**：在 React、Vue、Solid 等框架中渲染动态列表时，必须使用业务主键（如 `key={item.id}`），**严禁使用数组下标 `key={index}`**，否则重排或删除首项时会出现动画目标错位甚至失效。
  3. **禁止在动态子项上叠加冲突的 CSS `transition`**：不要给被托管的子元素自身再写 `transition: all ...` 或手动 `transform` 过渡，避免与 AutoAnimate 注入的内联 FLIP 变换相互打架导致抖动。
  4. **按需开关动画使用控制器或 Hook 返回值**：
     - React：`const [parent, enableAnimations] = useAutoAnimate({ duration: 250, easing: 'ease-in-out' })`，通过 `enableAnimations(false)` 临时暂停（需注意仅在组件挂载后响应事件调用）。
     - 原生 JS：`const controller = autoAnimate(el)`，通过 `controller.enable()` / `controller.disable()` / `controller.isEnabled()` 控制。
  5. **默认尊重系统无障碍减弱动效偏好**：不要随意传入 `disrespectUserMotionPreference: true`，保持对 `prefers-reduced-motion` 的自动适配。

  ## 最小可用代码模板
  ```tsx
  import { useState } from 'react';
  import { useAutoAnimate } from '@formkit/auto-animate/react';

  interface Task {
    id: string;
    title: string;
  }

  export function TaskList({ initialTasks }: { initialTasks: Task[] }) {
    const [tasks, setTasks] = useState(initialTasks);
    const [parent, enableAnimations] = useAutoAnimate({
      duration: 250,
      easing: 'ease-in-out',
    });

    return (
      <div>
        <button type="button" onClick={() => enableAnimations(true)}>
          启用动效
        </button>
        {/* 必须将 ref 挂在直接包裹列表项的父容器上 */}
        <ul ref={parent}>
          {tasks.map((item) => (
            // 严禁使用 index 作为 key
            <li key={item.id}>
              <span>{item.title}</span>
              <button
                type="button"
                onClick={() => setTasks((prev) => prev.filter((t) => t.id !== item.id))}
              >
                删除
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  ```
---

## 为什么不要让 Agent 自己裸写

在实际需求里，我们经常只需要“新增条目滑入、删除条目淡出、排序或筛选时列表平滑补位、手风琴卡片自然展开”。这种需求看似简单，但一旦让 Coding Agent 用原生 CSS 或 React 状态自己硬写，很容易在以下真实边界中翻车：

| 真实使用边界场景 | Agent 裸写 CSS / JS 的典型翻车 | AutoAnimate 的处理方式 |
| --- | --- | --- |
| **DOM 卸载时的退场动画** | React/Vue 状态一删节点立刻从 DOM 消失，Agent 为播退场常会多写一套 `isLeaving` 状态 + `setTimeout` 延迟清理，极易与快速连点产生竞态 Bug | 通过 `MutationObserver` 拦截被移除的节点，临时保留克隆快照在原坐标播放淡出与缩放，动画结束后自动清理，完全不污染业务状态 |
| **`height: auto` 折叠展开** | 标准 CSS 无法对 `auto` 高度做插值，Agent 常见退路是写 `max-height: 500px`，导致展开很快但收起前几百毫秒纹丝不动、曲线失真 | 在 DOM 变更前后直接测量容器真实几何尺寸，自动生成高度平滑插值，无需预设固定像素或 `scrollHeight` 测量逻辑 |
| **排序 / 筛选时的元素位移** | 原生 CSS 无法自动给 `flex` / `grid` 子元素换位补间，只靠手写坐标差值极易漏掉滚动偏移与多行换行 | 内置完整 FLIP（First, Last, Invert, Play）计算管线，自动比较子元素前后坐标差并用 `transform` 平滑归位 |
| **高频连续操作的动画中断恢复** | 用户快速连点“洗牌”“筛选”或连续删除多条记录时，手写定时器或固定 keyframe 会突然闪回起点或出现残影 | 每次新变更都基于当前屏幕上真实渲染的瞬时几何位置重新计算差值，平滑衔接未完成的过渡 |
| **无障碍动态偏好适配** | Agent 几乎每次都会忘记在自定义 JS 动画里检查 `window.matchMedia('(prefers-reduced-motion: reduce)')` | 默认内置 `prefers-reduced-motion` 检测，开启减弱动效的系统环境下自动跳过位移与缩放动画 |

上方在线交互 Demo 可以直接对比两种体验：在「AutoAnimate（FLIP 托管）」模式下连续点击新增、洗牌、分类筛选或折叠右侧手风琴，卡片会自然滑动补位并带退场过渡；切到「裸写无动画」后，同样一段 DOM 更新代码立刻退化为生硬闪烁与视觉断层。

## AutoAnimate 的核心优势与稳定性保障

`@formkit/auto-animate` 由 FormKit 团队开源维护，定位非常克制：**它不做复杂的时间轴编排，只专注把“父容器下直接子元素的增删改序”做成零配置自动动画。** 这种设计对 Coding Agent 尤其友好：

1. **极低代码熵与侵入性**：传统动画库往往要求 Agent 给每个列表项包一层 `<AnimatePresence>`、声明 `initial` / `animate` / `exit` 三套变体并手动透传 `layout` 属性；而 AutoAnimate 只需要给父容器加一个 `ref={parent}` 或调用一次 `autoAnimate(el)`。Agent 改动面越小，破坏现有布局和业务状态的概率就越低。
2. **框架无关、统一心智模型**：同一个包内置了原生 JS（`.`）、React（`@formkit/auto-animate/react`）、Vue（`@formkit/auto-animate/vue`）以及 Solid、Preact、Angular 等导出入口。无论项目采用什么栈，Agent 都不必重新学习一套动画状态机。
3. **非破坏式渐进增强**：由于底层基于浏览器 `MutationObserver` 观测真实 DOM 变化，即便在服务端渲染（SSR）或第三方组件内部，只要容器挂载后拿到 DOM 引用即可接管过渡，不会阻塞首屏渲染，也不要求改动数据结构。

## 最小接入示例与关键配置

安装核心包（包含全部框架适配器）：

```bash
npm install @formkit/auto-animate
```

在 **React** 中通过 `useAutoAnimate` Hook 接入，并可传入 `duration`、`easing` 与获取开关函数 `enableAnimations`：

```tsx
import { useAutoAnimate } from '@formkit/auto-animate/react';

export function NotificationStack({ items }: { items: { id: string; text: string }[] }) {
  const [parent, enableAnimations] = useAutoAnimate({
    duration: 250,
    easing: 'ease-in-out',
  });

  return (
    <ul ref={parent}>
      {items.map((item) => (
        <li key={item.id}>{item.text}</li>
      ))}
    </ul>
  );
}
```

在 **Vue 3** 中可以直接使用插件提供的 `v-auto-animate` 指令，或在 `<script setup>` 中调用 `useAutoAnimate`；在 **原生 JavaScript** 中只需调用一次 `autoAnimate` 并接收返回的 `AnimationController`：

```js
import autoAnimate from '@formkit/auto-animate';

const listEl = document.getElementById('task-list');
const controller = autoAnimate(listEl, {
  duration: 280,
  easing: 'ease-out',
});

// 需要批量静默更新或做虚拟列表重置时可临时关闭
controller.disable();
// 查询状态与恢复
if (!controller.isEnabled()) {
  controller.enable();
}
```

## 适用边界与避坑建议

虽然 AutoAnimate 是给日常列表、表单错误提示、标签云和手风琴加动效的利器，但仍需在工程规范里划清它的边界：

- **只追踪直接子元素（Immediate Children）**：这是最常见的失效原因。如果 Agent 在 `ref={parent}` 的容器里面多包了一层 `<div class="inner-wrapper">`，真正增删的孙子节点不会触发任何动画。
- **动态列表严禁使用数组下标作为 `key`**：如果写成 `key={index}`，在数组头部插入或删除元素时，框架会复用原有 DOM 节点并只替换文本内容，AutoAnimate 会误以为只是最后一个元素被删除，导致错位动画。
- **不要与子元素自身的 CSS `transition` 混用**：若子元素本来就带有 `transition: all 0.3s ease`，浏览器会对 AutoAnimate 写入的 `transform` 再次做二次插值，造成明显的卡顿或回弹重影。
- **不适合复杂手势拖拽、滚动视差与多阶段时间轴**：如果你需要随手指拖拽跟手回弹、基于滚动条进度的视差编排（Scroll-linked）或复杂路径关键帧，请换用 Motion（Framer Motion）或 GSAP；面对上千条高频滚动渲染的虚拟列表，也应优先使用 `controller.disable()` 关闭整表过渡，避免无谓的布局测量开销。
