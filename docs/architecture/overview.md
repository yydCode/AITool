# 系统架构总览

当前架构基线已经从“5 个离散图片工具 + 多服务治理”收敛为“图片优先的统一工作台 + worker 化执行单体”。

## 1. 服务拓扑

### 核心运行单元

- `frontend/`：Next.js 16，负责营销站、能力页、统一工作台、账户页、后台壳层
- `backend-api/`：FastAPI，负责认证、计费、内容治理、任务创建、SSE、历史记录、后台 API
- `backend-worker/`：与 FastAPI 共用同一代码库，负责消费 job 队列、提交 APIMart、轮询任务并落库
- `postgres`：统一存储用户、内容、SEO、任务、账务与审计数据
- `redis`：任务队列与短期状态桥接
- `object storage / CDN`：存储上传原图、mask、输出图和案例素材

### 外部依赖

- `APIMart`：唯一正式图片执行入口
- `GPT-Image-2`：当前生产使用的图片模型能力
- `Stripe`：订阅与充值
- `Loki / Grafana`：结构化日志与运行时回溯（可选 profile）

### 非主链路边界

- `LiteLLM / OpenRouter` 已从图片主链路移出，默认不随生产核心链路启动
- `payload-cms` 不再是正式架构中的独立业务服务，默认也不属于生产核心链路

## 2. 公开产品边界

公开能力收敛为 3 组：

- `generate`
- `edit`
- `repair`

不再把以下能力作为首版公开主能力：

- `background-remover`
- 透明底抠图

## 3. 后端核心模块

- `auth`：登录注册、会话、用户读取
- `billing`：积分扣减、账本、Stripe 同步
- `catalog/capabilities`：公开能力与展示 schema
- `jobs api`：平台任务创建、状态查询与 SSE
- `job worker`：任务消费、供应商调用、轮询、重试与结果持久化
- `provider adapter`：`ImageProvider` 抽象与 `APIMartGptImage2Provider`
- `history`：任务与历史记录聚合
- `backoffice`：内容、SEO、产品和运行配置治理

## 4. 当前实现原则

### 图片执行原则

- 图片主执行统一走 `APIMart gpt-image-2`
- 前端只感知平台 `jobs` 和统一 SSE
- API 进程不直接执行图片任务，worker 才是正式执行单元
- 后端不向前端暴露供应商原始轮询协议

### 扩展原则

- 保留统一图片供应商接口：`submit / poll / normalize_result / normalize_error`
- 当前只实现 `APIMart`
- 允许预留未来供应商配置，但状态必须是 `inactive` 或 `experimental`

### 工程原则

- 后端保持“模块化单体 + worker”形态，不拆微服务
- 前后端契约围绕 `capability + job`，不再围绕旧 `tool + execute`
- 结构化日志必须带上 `request_id`、`job_id`、`capability_slug`、`provider`、`provider_task_id`
