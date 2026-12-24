---
title: "Open Props：让 Coding Agent 告别魔法数字与样式漂移的设计 Token 方案"
description: "别再让 Coding Agent 在手写 CSS 时随手编造圆角、间距、z-index 与不可见的暗色阴影。Open Props 提供标准化 CSS 自定义属性、零权重 Normalize 与按需编译，用纯原生标准锁住 UI 一致性。"
pubDate: 2026-12-24
category: components
tags:
  - 组件库推荐
  - CodingAgent
  - 样式库
featured: false
draft: false
npmPackage: "open-props"
docsUrl: "https://open-props.style/"
repoUrl: "https://github.com/argyleink/open-props"
demoPath: "/demos/open-props/"
agentPrompt: |
  # 前端开发约束：使用 Open Props 统一设计 Token 与基础样式

  ## 适用场景
  - 当项目使用原生 CSS、CSS Modules、Web Components、Astro 或轻量框架页面，需要编写卡片、表单、排版、阴影、层级、缓动动画及亮暗主题切换时，禁止在样式中手写未经约束的魔法数字（如 `border-radius: 7px`、`padding: 13px 18px`、`z-index: 9999`、`#1f2937`），必须统一引用 `open-props` 的 CSS 变量 Token。

  ## 安装与引入命令
  ```bash
  # 工程化项目（推荐搭配 postcss-jit-props 按需注入用到的变量）
  npm install -D open-props postcss-jit-props
  ```
  ```css
  /* 在全局样式入口引入基础 Token 与零权重 Normalize */
  @import "open-props/style";
  @import "open-props/normalize";
  /* 如需手动切换 data-theme="light" / "dark"，追加主题切换文件 */
  @import "open-props/switch/light";
  @import "open-props/switch/dark";
  ```
  ```html
  <!-- 单文件 HTML / 原型 CDN 引入 -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/open-props@1.7.23/open-props.min.css" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/open-props@1.7.23/normalize.min.css" />
  ```

  ## 必须遵守的实现规范
  1. **严禁手写颜色、间距、圆角与阴影魔法数字**：
     - 表面背景与文字色优先使用语义变量：`--surface-1`..`--surface-4`、`--text-1`、`--text-2`、`--link`（搭配 `normalize` 后自动随系统或 `data-theme` 切换亮暗色）。
     - 间距与圆角使用标尺变量：`--size-1`..`--size-10`、`--radius-1`..`--radius-6`、`--radius-round`。
     - 投影使用 `--shadow-1`..`--shadow-6`，严禁手写 `rgba(0, 0, 0, 0.08)`，避免暗黑模式下阴影消失。
  2. **层叠顺序必须使用 `--layer-*` 阶梯**：统一使用 `--layer-1`（1）到 `--layer-5`（5）以及 `--layer-important`，严禁出现 `z-index: 999` / `99999` 的层级竞赛。
  3. **微动效必须使用标准缓动与内置关键帧**：优先使用 `--ease-2`、`--ease-3`、`--ease-spring-3`、`--ease-elastic-2` 与 `--animation-fade-in`、`--animation-shake-x` 等变量，严禁随手写死 `linear` 或无测试的 `cubic-bezier(...)`。
  4. **禁止用高权重选择器覆盖 `normalize`**：`open-props/normalize` 全部基于 `:where(...)` 零权重编写，自定义样式直接写普通类选择器即可覆盖，禁止滥用 `!important`。

  ## 最小可用代码模板
  ```css
  .panel-card {
    background: var(--surface-1);
    color: var(--text-1);
    border: var(--border-size-1) solid var(--surface-3);
    border-radius: var(--radius-3);
    padding: var(--size-4);
    box-shadow: var(--shadow-2);
    transition: transform 0.25s var(--ease-spring-3), box-shadow 0.25s var(--ease-3);
  }

  .panel-card:hover {
    transform: translateY(calc(var(--size-1) * -0.5));
    box-shadow: var(--shadow-4);
  }

  .panel-badge {
    z-index: var(--layer-2);
    background: var(--indigo-6);
    color: var(--gray-0);
    border-radius: var(--radius-round);
    padding: var(--size-1) var(--size-2);
    font-size: var(--font-size-0);
  }
  ```
---

## 为什么不要让 Agent 自己裸写

当项目没有用 Tailwind 或完整 UI 组件库，而是让 Coding Agent 直接写原生 CSS、CSS Modules 或 Astro/Web Components 样式时，单看一个文件往往看不出毛病，但多生成三四个模块后，视觉和边界就会迅速失控：

| 真实使用边界场景 | Agent 裸写 CSS 的典型翻车 | Open Props 的处理方式 |
| --- | --- | --- |
| **间距与圆角标尺漂移** | A 卡片 `padding: 14px; border-radius: 10px`，B 卡片变成 `16px / 7px`，同类控件高矮不一 | 统一约束使用 `--size-1..15` 与 `--radius-1..6` 标尺，全站节奏天然对齐 |
| **暗黑模式配色与阴影失效** | 卡片写死 `#ffffff` 与 `0 4px 12px rgba(0,0,0,0.08)`，切暗色后白底刺眼、阴影直接隐身 | `normalize` 提供 `--surface-1..4` / `--text-1..2`，`--shadow-1..6` 在暗色下自动提高 `--shadow-strength` 保证层次感 |
| **`z-index` 层级竞赛** | 为了盖住上一个弹窗，Agent 在不同文件里依次写出 `z-index: 99`、`999`、`99999` | 提供 `--layer-1` 到 `--layer-5` 及 `--layer-important` 语义阶梯，强制收敛堆叠上下文 |
| **动效生硬与缺少物理曲线** | 全部写 `transition: all 0.3s ease`，或者手写错误的 `cubic-bezier` 参数导致动画卡顿突兀 | 内置 `--ease-spring-*`、`--ease-elastic-*`、`--ease-squish-*` 以及 `--animation-shake-x` 等开箱即用关键帧 |
| **CSS Reset 权重打架** | 引入或手写全局 reset 后，元素选择器优先级过高，组件样式被迫加 `!important` | `open-props/normalize` 与主题文件全部采用 `:where()` 零权重包装，任何普通类选择器都能轻松覆盖 |

在上方在线交互 Demo 中可以直观验证这些差异：把右上角切到「Agent 裸写硬编码」，再点击「切换暗色」并查看“层级与标尺”页签，就能看到硬编码白底卡片刺眼、浅灰输入文字对比度崩溃，以及 `z-index: 9999` 反向盖住浮层的真实问题；切回「Open Props Token」后，所有表面色、阴影和层级全部自动恢复正常。

## Open Props 的核心优势与稳定性保障

`open-props`（npm 包名 `open-props`，由 Adam Argyle 维护，当前稳定版本 `1.7.x`）本质上是一套只基于浏览器原生 **CSS Custom Properties** 的设计系统基石，而不是绑定某个框架的组件包。它特别契合 Coding Agent 协作的原因有三点：

1. **受限词表大幅降低 Agent 幻觉率**：与其让模型在无穷大的颜色十六进制和像素数值里自由发挥，不如只允许它从 `--gray-0..12`、`--indigo-0..12`、`--size-1..10`、`--shadow-1..6` 这组可枚举的语义 Token 中挑选，代码审查和跨页面一致性都会稳定得多。
2. **原生 CSS 标准，零框架锁定**：无论项目是 React、Vue、Svelte、Astro 还是纯 HTML/Web Components，CSS 变量都能跨 Shadow DOM 和编译边界直接生效，不存在升级框架主版本带来的破坏性迁移成本。
3. **支持 JIT 按需摇树，零冗余负担**：虽然直接引入 `open-props.min.css` 体积也很克制，但在工程化项目中配合官方生态包 `postcss-jit-props`，PostCSS 会在构建时扫描代码里实际引用到的 `var(--...)`，只把用到的变量注入 `:root`，未使用的 Token 一个字节都不会进入最终产物。

## 最小接入示例与关键配置

### 1. 工程化项目（PostCSS JIT 按需注入）

```bash
npm install -D open-props postcss-jit-props
```

在 `postcss.config.js` 中注册按需注入插件：

```js
import postcssJitProps from 'postcss-jit-props';
import OpenProps from 'open-props';

export default {
  plugins: [postcssJitProps(OpenProps)],
};
```

如果不想配置 PostCSS 插件，也可以直接在全局 CSS 入口全量引入核心变量与零权重 Normalize（支持明暗手动切换时可追加 `switch/light` 与 `switch/dark`）：

```css
@import "open-props/style";
@import "open-props/normalize";
@import "open-props/switch/light";
@import "open-props/switch/dark";
```

### 2. 编写一组 Token 约束的组件样式

```css
.task-card {
  background: var(--surface-1);
  color: var(--text-1);
  border: var(--border-size-1) solid var(--surface-3);
  border-radius: var(--radius-3);
  padding: var(--size-4);
  box-shadow: var(--shadow-2);
  transition: transform 0.25s var(--ease-spring-3), box-shadow 0.25s var(--ease-3);
}

.task-card__meta {
  color: var(--text-2);
  font-size: var(--font-size-0);
  margin-top: var(--size-1);
}
```

## 适用边界与避坑建议

Open Props 定位非常清晰，写给 Coding Agent 的规范里一定要明确它的适用边界：

- **它只提供设计 Token 与轻量基础样式，不包含复杂交互组件**：如果你需要下拉选择框、日期选择器、拖拽排序或富文本编辑器，请搭配 Radix UI、Floating UI、SortableJS 等行为层组件库一起使用，用 Open Props 负责视觉 Token，而不是让它替代交互逻辑。
- **区分 `normalize` 与 `switch` 的主题触发方式**：`open-props/normalize` 默认跟随系统的 `@media (prefers-color-scheme: dark)` 切换亮暗色；如果页面需要像后台管理系统一样提供“手动切换主题按钮（`data-theme="dark"`）”，必须额外引入 `open-props/switch/light` 和 `open-props/switch/dark`，否则手动改属性不会生效。
- **不要与全量重置库混用**：如果项目已经引入 Tailwind CSS Preflight 或 DaisyUI 等自带全局 reset 的框架，就不要再盲目引入 `open-props/normalize` 和 `open-props/buttons`，只保留纯变量定义（`open-props/style` 或 `postcss-jit-props`）即可，避免基础表单标签样式互相覆盖。
- **谨慎在未配置编译的情况下写媒体查询自定义变量**：`@custom-media` 查询变量（如 `--md-n-above`）属于 CSS 草案语法，原生浏览器暂不直接支持，需要配合 `@csstools/postcss-global-data` + `postcss-custom-media` 才能在生产 CSS 中正常展开。
