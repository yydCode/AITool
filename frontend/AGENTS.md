# 前端开发指南 (Next.js 16)

## 📍 当前位置：前端子项目 (`/frontend`)

所有前端代码均采用 Next.js 16 (App Router) + TypeScript 5 + Tailwind CSS 4。

## 🏗️ 六层架构约束

我们的前端采用严格分层架构，**上层可以调用下层，但下层绝对禁止引用上层**（违反此规则会导致 Linter 报错）：

*   **第 6 层：页面路由 (`src/app/`)**
    *   职责：页面组装、纯服务器端获取初始数据、提供元数据（SEO）。
    *   绝大部分为 RSC (React Server Components)。
*   **第 5 层：UI 组件 (`src/components/`)**
    *   职责：纯展示逻辑、可复用 UI、包含 Shadcn/UI 组件。
    *   划分为 `ui/`（基础）、`tools/`（工具专用）、`layout/`（全局布局）。
*   **第 4 层：业务 Hooks (`src/hooks/`)**
    *   职责：React 客户端状态管理、连接 Services 和 UI。
    *   所有 SSE 流式响应和工具执行逻辑封装于此（例如 `use-tool-execution.ts`）。
*   **第 3 层：前端业务服务 (`src/services/`)**
    *   职责：封装对后端 API 的调用，以及前端特有的纯逻辑转换。
*   **第 2 层：通用工具 (`src/lib/`)**
    *   职责：与业务无关的基础模块，如 `api-client.ts`（统一请求）、`logger.ts`（结构化日志）、`utils.ts`。
*   **第 1 层：配置 (`src/config/`)**
    *   职责：常量字典、环境变量引用。
*   **第 0 层：类型定义 (`src/types/`)**
    *   职责：全域共享的 TS Interfaces/Types。禁止包含任何可执行代码。

## 🛠️ 关键指令集

### 1. 代码质量验证
```bash
npm run check:types  # 类型检查
npm run check:lint   # 静态分析
npm run check:test   # 运行 Vitest
```

### 2. UI 自动化验证 (重要！)
**任何对组件、布局或样式的修改，都必须运行：**
```bash
npm run verify:ui
```
此脚本会通过 Playwright 驱动无头浏览器访问你的页面，若存在控制台报错（如 Hydration Error、渲染崩溃）或缺失关键 DOM 元素，它会截停你并给予错误报告。
截图报告保存在 `e2e/__screenshots__/` 中。

## 🧩 前端代码组织与注释规范

1. **坚持模块化开发**：页面、组件、Hooks、Services、Lib、Types 必须按职责拆分；复杂页面应优先拆为页面容器、业务 Hook、展示组件和数据服务，避免单文件承载完整业务闭环。
2. **默认补充详细中文注释**：新增或修改组件、Hook、状态流、SSE 处理、表单编排、数据转换和复杂样式逻辑时，必须写清楚中文注释，说明职责、数据流、交互约束、边界状态和设计意图。
3. **注释应解释原因与约束**：不要只重复 JSX 或变量名的字面意思，要说明为什么这么拆、为什么这样管理状态、哪些依赖顺序不能变、哪些 UI 行为必须保持一致。
4. **控制单文件体量**：当页面文件、组件文件或 Hook 文件出现职责混杂、条件分支过多、可读性下降时，必须继续拆分，不允许把所有逻辑塞进一个超大文件。
5. **遵循主流前端范式**：保持组件单一职责、状态来源清晰、类型定义前置、服务调用集中封装、展示与业务分离，并同步补充测试与验证脚本。

## ⚠️ 常见排坑指南

1.  **"use client" 界限**：优先使用 Server Components，仅在需要 Hooks (`useState`, `useEffect`) 或浏览器 API 时才在顶部标记 `"use client"`。
2.  **避免 `any`**：如果在你的类型推断中遇到了困难，不要使用 `as any`，应该回退到定义清晰的类型文件。
3.  **UI 库规范**：只能通过 `npx shadcn@latest add <component>` 添加基础组件，然后使用 Tailwind 搭配使用。禁止自建一套与规范相悖的原子样式。
