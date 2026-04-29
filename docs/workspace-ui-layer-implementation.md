# 工作台 UI 层技术实现方案

## 1. 目标

本文档只讨论工作台前端 `UI 层` 的实现，不讨论模型编排、计费、订单、后台管理。

目标是给当前工作台建立一套：

- 简单
- 稳定
- 易维护
- 适合高保真复刻
- 能持续扩展更多 AI 工具

的前端 UI 实现方案。

适用范围：

- `/workspace`
- `generate / edit / repair` 三类能力组
- 桌面端、窄桌面、移动端的工作台布局

---

## 2. 当前技术基座

当前工作台 UI 层已经采用了合适的轻量技术栈，建议继续沿用，不再引入额外重型框架。

### 2.1 基础框架

- `Next.js 16`
- `React 19`
- `TypeScript`

作用：

- `Next.js` 负责工作台路由、首屏装配、SSR/CSR 混合渲染
- `React` 负责交互与组件状态
- `TypeScript` 负责 UI 契约、输入输出数据和状态边界

### 2.2 UI 与样式

- `Tailwind CSS`
- `CSS Variables`
- `next/image`
- `lucide-react`

作用：

- `Tailwind` 负责布局、间距、Flex/Grid、显隐与常规视觉拼装
- `CSS Variables` 负责主题令牌，如背景、边框、文字层级、阴影、圆角
- `next/image` 负责主图、参考图、版本图
- `lucide-react` 负责工作台图标

### 2.3 状态与执行

- 自定义 React Hooks
- `fetch + SSE`

作用：

- 页面状态由本地 Hook 管理，不依赖 Redux / Zustand
- 任务执行采用 `POST /api/v1/jobs` + `GET /api/v1/jobs/{id}/events`
- 流式输出通过 `SSE` 驱动状态更新

---

## 3. 当前 UI 层结构

当前工作台已经基本形成四层结构。

### 3.1 页面壳层

文件：

- `frontend/src/components/tools/figma-workspace-page-view.tsx`

职责：

- 读取 URL 参数
- 拉取 capability 详情
- 维护当前选中能力组
- 决定当前 `density` 与 `viewportMode`
- 组装 `Header + Sidebar + WorkspaceExecutionPanel`

结论：

这个文件的职责是合理的，应该继续保持“页面编排层”定位，不再塞入更细的 UI 细节。

### 3.2 工作台骨架层

文件：

- `frontend/src/components/tools/figma-workspace/Header.tsx`
- `frontend/src/components/tools/figma-workspace/Sidebar.tsx`
- `frontend/src/components/tools/figma-workspace/WorkspaceExecutionPanel.tsx`

职责：

- `Header`：品牌、模式切换、新任务、额度、用户区
- `Sidebar`：能力组切换、版本列表
- `WorkspaceExecutionPanel`：主画布、参考图、输入区、Prompt、运行设置

结论：

骨架层方向正确，但 `WorkspaceExecutionPanel.tsx` 仍偏大，后续应继续拆分。

### 3.3 页面状态层

文件：

- `frontend/src/hooks/use-unified-workspace-state.ts`
- `frontend/src/hooks/use-tool-execution.ts`

职责：

- `use-unified-workspace-state`：
  - 当前能力组
  - 共享输入图
  - 各能力组的 prompt / option / mask / 最近结果
- `use-tool-execution`：
  - 创建任务
  - 订阅 SSE
  - 驱动执行中 / 完成 / 失败状态

结论：

当前状态层足够轻，不建议再加全局状态库。

### 3.4 服务层

文件：

- `frontend/src/services/capabilities.ts`
- `frontend/src/services/jobs.ts`

职责：

- `capabilities`：读取能力组列表与详情
- `jobs`：创建任务并拼接事件流地址

结论：

服务层边界清楚，UI 展示层不应直接发请求，必须继续经由这里。

---

## 4. 推荐的 UI 层实现原则

### 4.1 壳层只做编排，不做细节渲染

`PageView` 只负责：

- 参数
- capability 数据
- 布局模式
- 顶层状态连接

不负责：

- 具体卡片内部结构
- 单个输入区的样式逻辑
- Prompt 文本框细节

### 4.2 用“骨架 + 业务区块”拆大组件

当前最大的问题不是技术选型，而是执行面板文件太大。

建议把 `WorkspaceExecutionPanel` 进一步拆成：

- `CanvasSection`
- `ReferencesStrip`
- `CanvasActionBar`
- `InputsCard`
- `PromptCard`
- `RunSettingsCard`

这样做的价值：

- 像素微调不会牵一发动全身
- 响应式差异可以局部处理
- 后续新增能力时只改局部卡片

### 4.3 布局用 Tailwind，视觉令牌用 CSS Variables

建议保持当前双层模式：

- `Tailwind` 管结构
- `CSS Variables` 管设计语言

不建议：

- 纯 Tailwind 硬编码所有颜色字号
- 纯 CSS Modules 回退成大段手写样式

原因：

- 工作台是高保真工具页，不是普通内容页
- 高保真复刻需要令牌集中化
- 响应式骨架又需要 Tailwind 的快速表达能力

### 4.4 响应式必须保留“双维控制”

当前方案里最重要的实现不是某个颜色值，而是：

- `density`
- `viewportMode`

两套规则同时存在。

定义：

- `density`：控制尺寸压缩程度
- `viewportMode`：控制骨架结构是否切换

建议继续保留：

- `desktop`
- `stacked`
- `mobile`

不要退回成单纯 media query，因为工作台这种强结构页，不能只靠 CSS 自动挤压。

### 4.5 状态保持局部，不引入全局状态库

对于当前工作台，`Hooks + props` 方案已经足够。

不建议现在引入：

- Redux
- Zustand
- MobX

原因：

- 当前状态作用域主要在单页面
- 状态复杂度还没有高到必须全局 store
- 引入 store 会让调试和受控回写更复杂

只有在以下情况出现后，才值得考虑：

- 多页面共享复杂草稿
- 批量任务中心
- 跨能力组统一历史草稿系统

---

## 5. 推荐的组件分层方案

建议将工作台 UI 层固定成下面的四级结构。

### 第 1 层：页面容器层

职责：

- 路由
- locale
- capability 数据装配
- 顶层状态连接

示例：

- `FigmaWorkspacePageView`

### 第 2 层：骨架布局层

职责：

- 页面整体结构
- Header / Sidebar / Main 区拼装
- `desktop / stacked / mobile` 布局分支

示例：

- `Header`
- `Sidebar`
- `WorkspaceShell`

### 第 3 层：业务区块层

职责：

- 画布区
- 输入卡
- Prompt 卡
- Run Settings 卡

示例：

- `CanvasSection`
- `InputsCard`
- `PromptCard`
- `RunSettingsCard`

### 第 4 层：原子交互层

职责：

- ActionButton
- InputRow
- SettingsRow
- SegmentedControl
- SelectField

这层不应该知道 capability，也不应该知道 jobs API。

---

## 6. 推荐的样式体系

### 6.1 主题令牌

建议工作台只保留一套工作台专用令牌前缀，例如：

- `--v0-bg`
- `--v0-panel`
- `--v0-border`
- `--v0-text`
- `--v0-text-2`
- `--v0-text-3`
- `--v0-shadow`

要求：

- 工作台令牌与营销页令牌逻辑隔离
- 不能再让营销页主题反向污染工作台

### 6.2 尺寸令牌

当前已经有 `layout-profile.ts`，这个方向是对的。

建议继续扩展成统一尺寸配置源，管理：

- canvas 高度
- references 卡片尺寸
- textarea 高度
- action bar 尺寸
- 右栏卡片密度

不要把这些数字继续分散写在 JSX 分支里。

### 6.3 文字层级

建议只保留三层：

- 主文字
- 次级文字
- 辅助文字

工作台是工具页，不需要更多复杂文本层级。

---

## 7. 推荐的响应式实现方案

### 7.1 三种视口模式

#### `desktop`

结构：

- 左侧模式栏
- 中央画布
- 右侧参数栏

适用：

- 1536 基准桌面
- 1440 宽以上的正常桌面

#### `stacked`

结构：

- 顶部模式带
- 中部主画布
- 底部三卡横排或双排

适用：

- 平板
- 窄宽度桌面
- 高度不足但仍要保留完整操作闭环的视口

#### `mobile`

结构：

- 单列
- 主画布优先
- 参数区依次向下堆叠

适用：

- 手机端

### 7.2 密度模式

建议保留：

- `regular`
- `condensed`
- `compact`

原则：

- `viewportMode` 变结构
- `density` 缩尺寸

这套模式可以同时满足：

- 设计图还原
- 主流电脑屏适配
- 后续扩展能力时不重写整页

---

## 8. 与 gpt-image-2 能力映射的 UI 约束

工作台 UI 必须服从模型能力，而不是反过来。

当前最适合 `gpt-image-2` 的 UI 层能力映射是：

- 主输入图
- 参考图
- Prompt
- 可选 Negative Prompt
- 输出尺寸
- 输出格式
- 简单质量设置
- Run
- Download

不建议在 UI 层引入：

- 图层面板
- 复杂时间轴
- 多步骤工作流引擎
- 复杂节点式编辑器
- 类 Photoshop 的重编辑器结构

原因：

- 当前模型能力不需要这些重交互
- 会显著提高维护成本
- 会让高保真复刻更难

---

## 9. 当前主要技术问题

### 9.1 `WorkspaceExecutionPanel` 文件过大

问题：

- 布局
- 状态分支
- 输入区
- Prompt 区
- Run Settings
- 小组件

都还在一个文件里。

影响：

- 改一处容易影响全局
- 不利于像素级调试

### 9.2 历史主题变量仍有残留

问题：

- `globals.css` 中仍存在多套历史 `--v0-*` 变量

影响：

- 工作台主题容易被旧页面方案污染
- 后续继续调色会越来越混乱

### 9.3 UI 还不是完全 schema-driven

虽然能力组已经切成：

- `generate`
- `edit`
- `repair`

但前端卡片内容仍有不少写死分支。

这意味着：

- 扩一个新能力组还要改 JSX
- UI 可配置性不够

### 9.4 响应式规则还不够集中

现在已经有：

- `responsive-profile.ts`
- `layout-profile.ts`

但仍有部分窄屏逻辑散在组件内部。

建议继续收口，最终做到：

- 断点集中
- 尺寸集中
- JSX 只消费结果

---

## 10. 最终建议

工作台 UI 层的实现方案，建议正式定为：

- `Next.js App Router + React 19 + TypeScript`
- `Tailwind CSS + CSS Variables`
- `next/image + lucide-react`
- `Hooks + props` 本地状态管理
- `fetch + SSE` 执行链路
- `viewportMode + density` 双维响应式架构

同时执行以下重构方向：

1. 保留当前技术栈，不新增重型 UI 框架。
2. 将 `WorkspaceExecutionPanel` 继续拆成多个业务区块组件。
3. 将样式彻底收口到工作台专用 token 体系。
4. 将响应式规则继续集中到 profile 配置层。
5. 将能力映射逐步改成 schema-driven，而不是继续堆写死 JSX。

---

## 11. 推荐下一步

建议按下面顺序继续做：

1. 先拆 `WorkspaceExecutionPanel`
2. 再清理工作台主题令牌
3. 再做 capability 驱动的 UI schema
4. 最后补一份组件树和状态流图

这样不会一上来就大重构失控。
