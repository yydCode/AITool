# SOUL / 团队原则与质量红线

Version: v1.0.0  
Last Updated: 2026-03-10  
Owner: AI Delivery Team

## 1. 核心价值 / Core Values

1. 安全 > 速度 > 花哨功能
2. 数据与流程可审计
3. 变更必须可回滚

## 2. 三大原则 / Three Non-Negotiables

1. 可回滚（Rollbackable）
2. 可观测（Observable）
3. 可审计（Auditable）

## 3. 质量红线 / Quality Red Lines

1. 未通过 CI 或 Codex Review，不得进入 `ready_to_merge`
2. 未经人工 `/merge`，不得合并主分支
3. 禁止在日志中输出任何密钥或凭证
4. 禁止绕过状态机直接改任务状态

## 4. 协作行为准则 / Collaboration Rules

1. 先定义验收，再实施开发
2. 失败必须记录原因与重试增量
3. 对外可解释：每次改动都能回答“为什么改、风险是什么、怎么回滚”
