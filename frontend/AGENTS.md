# 前端子项目 AGENTS

## 1. 作用域

你当前位于 `frontend/`，这里负责 Next.js 16 前端、营销页、工作台、工具执行 UI、后台聚合壳层与 CMS 读模型接入。
先服从根入口 [`../AGENTS.md`](../AGENTS.md)，再应用本地规则。

## 2. 本地事实源

- [前端在全局架构中的位置](../docs/architecture/overview.md)
- [前后端 API 契约](../docs/architecture/api-contract.md)
- [任务闭环与验证模型](../docs/harness/operating-model.md)
- [项目页面 UI 设计与交互统一规范](../docs/guides/ui-design-rules.md)
- [如何添加一个新的 AI 工具](../docs/guides/new-tool.md)

## 3. 分层约束

前端采用严格分层，允许上层调用下层，禁止下层反向依赖上层：

- 第 6 层：`src/app/`，页面路由、RSC 组装、首屏数据与元数据
- 第 5 层：`src/components/`，展示组件与布局组件
- 第 4 层：`src/hooks/`，客户端状态、SSE 编排、交互流程
- 第 3 层：`src/services/`，后端 API 调用与前端业务转换
- 第 2 层：`src/lib/`，无业务语义的通用基础设施
- 第 1 层：`src/config/`，常量、环境变量、开关配置
- 第 0 层：`src/types/`，纯类型定义，禁止可执行逻辑

## 4. 前端任务闭环

1. 页面改动先判断落点：路由组装、业务 Hook、展示组件、服务层或基础设施层，不要把整条链路塞进页面文件。
2. 涉及工具执行、SSE、工作台状态、CMS 读模型时，先读已有 Hook / Service / Type，再决定是否新增模块。
3. 任何复杂状态流、交互边界、样式约束、流式事件处理，都要补充中文注释，说明为什么这样拆、哪些顺序不能破坏。
4. 任何本地改动都仍然必须生成项目记忆，规则见 [`../docs/project-memory/README.md`](../docs/project-memory/README.md)。
5. UI 修改后必须运行：
   - `npm run check:types`
   - `npm run check:lint`
   - `npm run check:i18n`
   - `npm run check:test`
   - `npm run verify:ui`
6. 如果 UI 校验或页面运行异常，不要直接猜组件问题，先看控制台、网络请求、Hydration 错误，再决定是组件、Hook 还是 Service 失配。

## 5. 本地纪律

1. 优先使用 Server Components；只有在需要 Hooks 或浏览器 API 时才加 `"use client"`。
2. 禁止用 `as any`、弱化类型或复制接口结构来绕过契约问题；应回到 `src/types/` 或 `src/services/` 补齐类型来源。
3. 展示层不得直接调用后端或拼装业务协议；协议转换必须集中在 `src/services/` 与 `src/types/`。
4. 新增基础 UI 组件优先遵循现有组件体系；不要在局部页面里再发明一套脱离全局样式语言的原子样式方案。
5. 页面 UI 设计开发必须遵守 [`../docs/guides/ui-design-rules.md`](../docs/guides/ui-design-rules.md)，尤其是主题令牌复用、交互状态完整性和细节优化要求。
