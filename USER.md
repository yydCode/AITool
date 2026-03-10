# USER / 产品目标与需求模板

Version: v1.0.0  
Last Updated: 2026-03-10  
Owner: Product + AI Delivery

## 1. 产品目标 / Product Goals

AITool 是 AI 工具站，目标是让用户快速发现、试用、比较并组合 AI 工具，提高开发与业务交付效率。

## 2. 目标用户 / Target Users

1. 开发者（工具集成、自动化开发）
2. 产品经理（方案验证、效率评估）
3. 运营/增长（工具运营、转化实验）

## 3. 发布节奏 / Release Cadence

1. 常规迭代：每周 1-2 次
2. 紧急修复：按需热修复
3. 每次发布必须经过 CI + Codex Review + 人工 merge

## 4. 优先级规则 / Priority Rules

1. P0：影响核心流程或安全风险
2. P1：关键功能缺失或主要体验问题
3. P2：优化项与增强功能

## 5. 需求最小字段 / Minimum Requirement Fields

用于 `/task` 的最小描述建议：

1. 目标（要解决什么问题）
2. 范围（改哪些页面/接口）
3. 验收标准（可量化）
4. 禁止事项（不能改什么）

示例：

```text
目标：在工具详情页增加“相似工具推荐”。
范围：仅改 web 前端和推荐接口读取逻辑。
验收：页面首屏 2s 内出现推荐区，至少展示 4 个工具。
禁止事项：不修改登录/支付模块。
```

## 6. 验收模板 / Acceptance Template

1. 功能正确性（Functional）
2. 性能基线（Performance）
3. 安全与权限（Security）
4. 可观测性（Observability）
