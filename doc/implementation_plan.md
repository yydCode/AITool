# AI 工具平台完整架构设计 v5

> ⚠️ 状态说明（2026-03）：
> 本文档为历史规划稿，包含大量未来设计。当前可执行事实源请以 `AGENTS.md` 和 `docs/architecture/*` 为准。

> Monorepo + Docker Compose | Next.js 15 前端 + FastAPI 后端 + LiteLLM 大模型路由 | 可观测性 + UI 自动化 | Codex Agent-first

---

## 一、系统总览

```mermaid
graph TB
    subgraph "Docker Compose 编排"
        subgraph "应用层"
            FE["🖥️ frontend<br/>Next.js 15<br/>UI + SSR + SEO"]
            BE["⚙️ backend<br/>FastAPI<br/>业务逻辑 + API"]
        end
        subgraph "AI 层"
            LLM["🤖 llm-proxy<br/>LiteLLM Proxy<br/>统一大模型路由"]
        end
        subgraph "可观测性层"
            LOKI["📋 loki<br/>日志聚合<br/>LogQL 查询"]
            PROMTAIL["📡 promtail<br/>日志采集"]
            GRAFANA["📊 grafana<br/>可视化面板"]
        end
        subgraph "数据层"
            DB["🗄️ db<br/>PostgreSQL"]
            RD["⚡ redis<br/>缓存 + 队列"]
        end
    end
    
    user["👤 用户"] --> FE
    FE -->|"REST/SSE"| BE
    BE -->|"OpenAI 兼容 API"| LLM
    BE --> DB
    BE --> RD
    BE -.->|"结构化日志"| PROMTAIL
    FE -.->|"结构化日志"| PROMTAIL
    PROMTAIL --> LOKI
    GRAFANA --> LOKI
    LLM --> openai["OpenAI"]
    LLM --> claude["Claude"]
    LLM --> gemini["Gemini"]
    LLM --> deepseek["DeepSeek"]
    LLM --> more["其他模型..."]
```

### 数据流

```mermaid
sequenceDiagram
    participant U as 用户浏览器
    participant F as Next.js 前端
    participant B as FastAPI 后端
    participant L as LiteLLM
    participant M as 大模型 API

    U->>F: 使用 AI 工具
    F->>B: POST /api/v1/tools/{slug}/execute
    B->>B: 验证输入 + 鉴权 + 扣费检查
    B->>L: POST /chat/completions (stream=true)
    L->>M: 路由到目标模型
    M-->>L: SSE 流式响应
    L-->>B: SSE 流式转发
    B-->>F: SSE 流式返回
    F-->>U: 实时渲染输出
    B->>B: 异步记录用量 + 更新余额
```

---

## 二、技术栈

| 层级 | 前端 | 后端 |
|------|------|------|
| **框架** | Next.js 15 (App Router) | FastAPI (Python 3.12) |
| **语言** | TypeScript 5 严格模式 | Python + 类型注解 |
| **样式** | Tailwind CSS 4 + shadcn/ui | — |
| **ORM** | — | SQLAlchemy 2.0 + Alembic |
| **缓存/队列** | — | Redis (aioredis) |
| **认证** | NextAuth.js v5 | JWT (python-jose) |
| **大模型路由** | — | LiteLLM Proxy |
| **单元测试** | Vitest | Pytest + pytest-asyncio |
| **E2E 测试** | Playwright | httpx (API 测试) |
| **Lint** | ESLint (含 Codex 指令) | Ruff + Mypy |
| **部署** | Docker + Nginx | Docker |

---

## 三、Monorepo 项目结构

```
ToolWebsite/
├── AGENTS.md                        ← Codex 全局入口（地图）
├── docker-compose.yml               ← 生产环境编排
├── docker-compose.dev.yml           ← 开发环境覆盖
├── Makefile                         ← 全局命令（make check-all, make dev）
│
├── docs/                            ← 全局文档
│   ├── architecture/
│   │   ├── overview.md              ←   系统架构总览
│   │   ├── data-flow.md             ←   数据流说明
│   │   └── api-contract.md          ←   前后端 API 契约
│   └── guides/
│       ├── new-tool.md              ←   添加新 AI 工具标准流程
│       ├── new-model.md             ←   添加新大模型流程
│       ├── debug-with-logs.md       ←   如何用日志排查错误
│       └── deployment.md            ←   部署指南
│
├── scripts/                         ← Codex 可执行的自动化脚本
│   ├── AGENTS.md                    ←   脚本使用说明
│   ├── query-logs.sh                ←   日志查询（LogQL）
│   ├── check-health.sh              ←   服务健康检查
│   ├── query-metrics.sh             ←   指标查询（错误率/延迟）
│   └── ui-verify.sh                 ←   UI 自动化验证入口
│
├── frontend/                        ← Next.js 15 前端
│   ├── AGENTS.md                    ←   Codex 前端入口
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json                ←   TypeScript 最严格模式
│   ├── eslint.config.mjs            ←   ESLint（含 [Codex 指令]）
│   ├── vitest.config.ts
│   ├── playwright.config.ts
│   ├── e2e/                         ←   Playwright E2E + UI 验证
│   │   ├── helpers/
│   │   │   └── screenshot.ts        ←     截图 + 控制台错误采集
│   │   ├── verify-ui.spec.ts        ←     UI 自动化验证脚本
│   │   └── __screenshots__/         ←     截图输出目录（Codex 可查看）
│   └── src/
│       ├── types/                   # 第0层：类型定义
│       ├── config/                  # 第1层：配置
│       ├── lib/                     # 第2层：通用工具
│       │   ├── api-client.ts        #   后端 API 调用封装
│       │   └── logger.ts            #   前端结构化日志（JSON）
│       ├── services/                # 第3层：前端业务逻辑
│       ├── hooks/                   # 第4层：React Hooks
│       │   ├── use-tool-execution.ts#   工具执行（含 SSE 流式）
│       │   └── use-auth.ts
│       ├── components/              # 第5层：UI 组件
│       │   ├── ui/                  #   shadcn/ui 基础组件
│       │   ├── tools/               #   工具 UI（输入/输出面板）
│       │   │   ├── ToolInputPanel.tsx
│       │   │   ├── ToolOutputPanel.tsx
│       │   │   └── StreamingText.tsx
│       │   └── layout/              #   布局组件
│       └── app/                     # 第6层：页面路由
│           ├── (marketing)/         #   首页、定价、关于
│           ├── (dashboard)/         #   用户仪表盘
│           └── tools/               #   工具页面
│               └── [slug]/          #   动态路由
│
├── backend/                         ← FastAPI 后端
│   ├── AGENTS.md                    ←   Codex 后端入口
│   ├── Dockerfile
│   ├── pyproject.toml               ←   项目配置 + 依赖
│   ├── alembic.ini                  ←   数据库迁移配置
│   ├── alembic/                     ←   迁移脚本
│   └── app/
│       ├── main.py                  ←   FastAPI 入口
│       ├── config.py                ←   环境变量配置
│       ├── logging_config.py        ←   结构化日志配置（JSON 格式）
│       ├── models/                  # 第1层：数据库模型（SQLAlchemy）
│       │   ├── user.py
│       │   ├── tool.py
│       │   └── usage.py
│       ├── schemas/                 # 第2层：Pydantic 校验模型
│       │   ├── tool.py
│       │   └── user.py
│       ├── repositories/            # 第3层：数据访问层
│       │   ├── tool_repo.py
│       │   └── user_repo.py
│       ├── services/                # 第4层：业务逻辑
│       │   ├── llm_service.py       #   LiteLLM 调用封装
│       │   ├── tool_service.py      #   工具执行编排
│       │   └── auth_service.py
│       ├── api/                     # 第5层：API 路由
│       │   ├── v1/
│       │   │   ├── tools.py         #   /api/v1/tools/*
│       │   │   ├── auth.py          #   /api/v1/auth/*
│       │   │   └── users.py         #   /api/v1/users/*
│       │   └── deps.py              #   依赖注入
│       ├── core/                    #   核心：安全、中间件
│       │   ├── security.py
│       │   └── middleware.py
│       └── tests/                   #   测试
│           ├── conftest.py
│           ├── test_tools.py
│           └── test_auth.py
│
├── litellm/                         ← LiteLLM 配置
│   ├── AGENTS.md                    ←   Codex：如何管理模型
│   └── config.yaml                  ←   模型路由配置
│
└── observability/                   ← 可观测性配置
    ├── AGENTS.md                    ←   Codex：如何查询日志和指标
    ├── loki-config.yaml             ←   Loki 日志聚合配置
    ├── promtail-config.yaml         ←   Promtail 日志采集配置
    └── grafana/
        └── provisioning/            ←   Grafana 预配置（数据源 + 面板）
```

---

## 四、后端架构（FastAPI 四层模型）

```mermaid
graph LR
    subgraph "FastAPI 后端分层"
        API["🌐 API 层<br/>api/v1/"] -->|"调用"| SVC["⚙️ Service 层<br/>services/"]
        SVC -->|"读写"| REPO["💾 Repository 层<br/>repositories/"]
        SVC -->|"调用"| LLM["🤖 LLM Service<br/>llm_service.py"]
        REPO -->|"映射"| MODEL["📦 Model 层<br/>models/ + schemas/"]
    end
```

**层级规则**（通过 Ruff 自定义规则 + AGENTS.md 约束）：
- `api/` → 只做请求解析、参数校验、调用 Service、返回响应
- `services/` → 核心业务逻辑编排，调用 Repository 和 LLM Service
- `repositories/` → 纯数据库操作（CRUD），不含业务逻辑
- `models/` → SQLAlchemy ORM 模型；`schemas/` → Pydantic 输入输出模型

### LLM Service 封装

```python
# backend/app/services/llm_service.py
from openai import AsyncOpenAI

class LLMService:
    """统一的 LLM 调用层，通过 LiteLLM Proxy 路由"""
    
    def __init__(self):
        self.client = AsyncOpenAI(
            base_url=settings.LITELLM_BASE_URL,  # http://llm-proxy:4000
            api_key=settings.LITELLM_API_KEY,
        )
    
    async def chat_stream(
        self, 
        model: str, 
        messages: list[dict],
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """流式调用，LiteLLM 自动路由到对应的大模型提供商"""
        response = await self.client.chat.completions.create(
            model=model,  # 如 "gpt-4o", "claude-3.5-sonnet", "deepseek-v3"
            messages=messages,
            stream=True,
            **kwargs,
        )
        async for chunk in response:
            if chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content
```

---

## 五、前端架构（Next.js 六层模型）

```mermaid
graph LR
    subgraph "Next.js 前端分层"
        APP["📄 App 层<br/>app/ 页面路由"] -->|"组装"| COMP["🧩 Component 层<br/>components/"]
        COMP -->|"使用"| HOOK["🪝 Hook 层<br/>hooks/"]
        HOOK -->|"调用"| SVC["⚙️ Service 层<br/>services/"]
        SVC -->|"依赖"| LIB["📚 Lib 层<br/>lib/"]
        LIB -->|"依赖"| TYPE["📐 Type 层<br/>types/"]
    end
```

### 流式输出 Hook

```typescript
// frontend/src/hooks/use-tool-execution.ts
export function useToolExecution(toolSlug: string) {
  const [output, setOutput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);

  const execute = async (input: Record<string, unknown>) => {
    setIsStreaming(true);
    setOutput("");
    
    // 调用后端 API，通过 SSE 接收流式响应
    const response = await fetch(`/api/v1/tools/${toolSlug}/execute`, {
      method: "POST",
      body: JSON.stringify(input),
    });
    
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      setOutput(prev => prev + decoder.decode(value));
    }
    setIsStreaming(false);
  };

  return { output, isStreaming, execute };
}
```

---

## 六、数据库设计

```mermaid
erDiagram
    USER ||--o{ USAGE_LOG : "产生"
    USER ||--o{ API_KEY : "拥有"
    TOOL ||--o{ USAGE_LOG : "被使用"
    TOOL }o--|| TOOL_CATEGORY : "属于"

    USER {
        uuid id PK
        string email
        string name
        string password_hash
        int credits "剩余额度"
        string plan "free|pro|enterprise"
        datetime created_at
    }

    TOOL {
        uuid id PK
        string slug UK "URL标识: text-generator"
        string name "显示名称"
        string description
        uuid category_id FK
        json config "模型、温度、prompt模板等"
        boolean is_active
        int sort_order
    }

    TOOL_CATEGORY {
        uuid id PK
        string slug UK
        string name "文本/图片/音频/代码..."
        string icon
        int sort_order
    }

    USAGE_LOG {
        uuid id PK
        uuid user_id FK
        uuid tool_id FK
        string model "使用的模型名"
        int input_tokens
        int output_tokens
        float cost "本次费用"
        int latency_ms
        datetime created_at
    }

    API_KEY {
        uuid id PK
        uuid user_id FK
        string key_hash
        string name
        datetime expires_at
    }
```

---

## 七、Docker Compose（8 服务）

```yaml
# docker-compose.yml
services:
  # === 应用层 ===
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
    environment:
      - BACKEND_URL=http://backend:8000
    depends_on: [backend]
    logging: &json-logging
      driver: "json-file"
      options: { max-size: "10m", max-file: "3" }

  backend:
    build: ./backend
    ports: ["8000:8000"]
    environment:
      - DATABASE_URL=postgresql+asyncpg://user:pass@db:5432/toolwebsite
      - REDIS_URL=redis://redis:6379/0
      - LITELLM_BASE_URL=http://llm-proxy:4000
      - LITELLM_API_KEY=${LITELLM_MASTER_KEY}
      - LOG_FORMAT=json  # 结构化日志，Codex 可解析
    depends_on: [db, redis, llm-proxy]
    logging: *json-logging

  # === AI 层 ===
  llm-proxy:
    image: ghcr.io/berriai/litellm:main-stable
    ports: ["4000:4000"]
    volumes:
      - ./litellm/config.yaml:/app/config.yaml
    environment:
      - LITELLM_MASTER_KEY=${LITELLM_MASTER_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    command: ["--config", "/app/config.yaml"]
    logging: *json-logging

  # === 可观测性层（Codex 可查询） ===
  loki:
    image: grafana/loki:3-latest
    ports: ["3100:3100"]
    volumes:
      - ./observability/loki-config.yaml:/etc/loki/config.yaml
      - loki-data:/loki
    command: -config.file=/etc/loki/config.yaml

  promtail:
    image: grafana/promtail:3-latest
    volumes:
      - ./observability/promtail-config.yaml:/etc/promtail/config.yaml
      - /var/run/docker.sock:/var/run/docker.sock:ro  # 采集 Docker 容器日志
    command: -config.file=/etc/promtail/config.yaml
    depends_on: [loki]

  grafana:
    image: grafana/grafana:11-latest
    ports: ["3001:3000"]
    volumes:
      - ./observability/grafana/provisioning:/etc/grafana/provisioning
      - grafana-data:/var/lib/grafana
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
      - GF_AUTH_ANONYMOUS_ENABLED=true  # 开发环境免登录

  # === 数据层 ===
  db:
    image: postgres:16-alpine
    volumes: [pgdata:/var/lib/postgresql/data]
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
      - POSTGRES_DB=toolwebsite

  redis:
    image: redis:7-alpine
    volumes: [redisdata:/data]

volumes:
  pgdata:
  redisdata:
  loki-data:
  grafana-data:
```

---

## 八、API 设计

### 工具相关

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/api/v1/tools` | 获取所有工具列表 |
| `GET` | `/api/v1/tools/{slug}` | 获取工具详情 |
| `POST` | `/api/v1/tools/{slug}/execute` | 执行工具（流式 SSE） |

### 用户相关

| 方法 | 路径 | 说明 |
|------|------|------|
| `POST` | `/api/v1/auth/register` | 注册 |
| `POST` | `/api/v1/auth/login` | 登录 |
| `GET` | `/api/v1/users/me` | 当前用户信息 |
| `GET` | `/api/v1/users/me/usage` | 使用记录 |

---

## 九、Harness Engineering 五层模型（前后端统一）

| 层 | 前端实施 | 后端实施 |
|----|---------|---------|
| **约束层** | TypeScript strict + ESLint（含 `[Codex 指令]`）+ 层级导入约束 | Ruff + Mypy strict + 层级导入约束 |
| **文档层** | `frontend/AGENTS.md` + 子目录 AGENTS.md | `backend/AGENTS.md` + 子目录 AGENTS.md |
| **反馈层** | `npm run check:all` + `npm run verify:ui` | `make check-backend` (Ruff + Mypy + Pytest) |
| **可观测层** | 前端 `logger.ts` 结构化日志 → Loki | `structlog` JSON 日志 → Promtail → Loki |
| **自动化层** | Husky + lint-staged + Playwright UI 验证 | pre-commit hooks |

---

## 十、可观测性增强（Codex 自主排错能力）

**核心理念**：让 Codex 像人类一样查日志、看指标、定位错误根因，而不是盲目猜测。

### 10.1 结构化日志（JSON 格式）

所有服务输出 JSON 格式日志，包含统一字段，Codex 可用 `jq` 或 LogQL 精确查询：

```python
# backend/app/logging_config.py
import structlog

def setup_logging():
    """配置结构化 JSON 日志，让 Codex 可机器解析"""
    structlog.configure(
        processors=[
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.add_log_level,
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.JSONRenderer(),  # 关键：JSON 输出
        ],
    )

# 使用示例 — 每条日志都带有可查询的结构化字段
logger = structlog.get_logger()
logger.info("tool_executed", 
    tool_slug="text-generator", 
    model="gpt-4o",
    user_id="abc123",
    input_tokens=150,
    output_tokens=420, 
    latency_ms=1200,
    status="success"
)
# 输出: {"event":"tool_executed","tool_slug":"text-generator","model":"gpt-4o",...}
```

### 10.2 Codex 日志查询脚本

Codex 可直接执行这些脚本来排查问题：

```bash
#!/bin/bash
# scripts/query-logs.sh — Codex 可调用的日志查询工具
# 用法: ./scripts/query-logs.sh [选项]
# 
# [Codex 指令]: 当遇到运行时错误时，使用此脚本查询相关日志。
# 常用查询模式：
#   查看最近错误:    ./scripts/query-logs.sh --level error --last 30m
#   按工具过滤:      ./scripts/query-logs.sh --tool text-generator --last 1h
#   按请求ID追踪:    ./scripts/query-logs.sh --request-id abc123
#   查看慢请求:      ./scripts/query-logs.sh --slow 3000  (>3秒的请求)

LOKI_URL="http://localhost:3100"

case "$1" in
  --level)
    # LogQL 查询：按日志级别过滤
    curl -s "$LOKI_URL/loki/api/v1/query_range" \
      --data-urlencode "query={service=~\".+\"} |= \"$2\"" \
      --data-urlencode "limit=50" | jq '.data.result[].values[][1]' | jq -r '. | fromjson'
    ;;
  --tool)
    # LogQL 查询：按工具 slug 过滤
    curl -s "$LOKI_URL/loki/api/v1/query_range" \
      --data-urlencode "query={service=\"backend\"} | json | tool_slug=\"$2\"" \
      --data-urlencode "limit=50" | jq '.data.result[].values[][1]' | jq -r '. | fromjson'
    ;;
  --request-id)
    # 全链路追踪：用 request_id 串联前后端日志
    curl -s "$LOKI_URL/loki/api/v1/query_range" \
      --data-urlencode "query={service=~\".+\"} |= \"$2\"" | jq '.data.result[].values[][1]' | jq -r '. | fromjson'
    ;;
esac
```

```bash
#!/bin/bash
# scripts/check-health.sh — 服务健康检查
# [Codex 指令]: 在修改代码后运行此脚本确认所有服务正常。

echo "🔍 检查服务健康状态..."

services=("frontend:3000" "backend:8000/health" "llm-proxy:4000/health" "loki:3100/ready" "grafana:3001/api/health")
all_ok=true

for svc in "${services[@]}"; do
  name=$(echo $svc | cut -d: -f1)
  url="http://localhost:$(echo $svc | cut -d: -f2-)"
  if curl -sf "$url" > /dev/null 2>&1; then
    echo "  ✅ $name"
  else
    echo "  ❌ $name — 不可达"
    all_ok=false
  fi
done

$all_ok && echo "✅ 所有服务正常" || { echo "❌ 存在异常服务"; exit 1; }
```

### 10.3 AGENTS.md 中的排错指引

在 `observability/AGENTS.md` 中写明排错标准流程，Codex 遇到错误时遵循：

```markdown
# 可观测性指南

## 排错标准流程

当代码运行出错时，请按以下顺序排查：

1. 运行 `./scripts/check-health.sh` 确认所有服务在线
2. 运行 `./scripts/query-logs.sh --level error --last 10m` 查看最近错误
3. 如果是某个工具的错误，运行 `./scripts/query-logs.sh --tool {slug} --last 30m`
4. 分析 JSON 日志中的 `error` 和 `traceback` 字段定位根因
5. 修复代码后运行 `make check-all` 验证
6. 再次运行 `./scripts/check-health.sh` 确认修复生效

## Grafana 面板（人类查看）
访问 http://localhost:3001，预配置面板包括：
- 请求速率与错误率
- 各工具的 P95 延迟
- 各模型的调用量与成本
```

---

## 十一、UI 自动化验证（Codex 自主验证 UI）

**核心理念**：Codex 修改 UI 后，能自动驱动浏览器截屏、检测控制台错误、验证关键元素是否存在，而不依赖人类手动点击确认。

### 11.1 Playwright UI 验证脚本

```typescript
// frontend/e2e/helpers/screenshot.ts
import { Page } from "@playwright/test";
import path from "path";

/**
 * 截图并采集控制台错误
 * [Codex 指令]: 修改 UI 后，调用此方法对关键页面截图。
 * 截图保存在 e2e/__screenshots__/，你可以查看截图确认 UI 是否正确。
 */
export async function capturePageState(page: Page, pageName: string) {
  const errors: string[] = [];
  
  // 监听控制台错误
  page.on("console", msg => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", err => errors.push(err.message));

  // 等待页面稳定
  await page.waitForLoadState("networkidle");
  
  // 截图
  const screenshotPath = path.join(__dirname, "../__screenshots__", `${pageName}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });

  return {
    screenshotPath,
    consoleErrors: errors,
    title: await page.title(),
    url: page.url(),
  };
}
```

```typescript
// frontend/e2e/verify-ui.spec.ts
import { test, expect } from "@playwright/test";
import { capturePageState } from "./helpers/screenshot";

/**
 * UI 自动化验证套件
 * [Codex 指令]: 每次修改 UI 组件后运行 `npm run verify:ui`
 * 此脚本会自动访问所有关键页面、截图、检查控制台错误。
 * 如果有控制台错误或关键元素缺失，测试会失败并告知具体问题。
 */

// 需要验证的页面清单（新增工具时在此添加）
const PAGES_TO_VERIFY = [
  { path: "/", name: "homepage", requiredElements: ["h1", "nav"] },
  { path: "/tools", name: "tools-list", requiredElements: ["[data-testid='tool-card']"] },
];

for (const pageConfig of PAGES_TO_VERIFY) {
  test(`验证页面: ${pageConfig.name}`, async ({ page }) => {
    await page.goto(pageConfig.path);
    const state = await capturePageState(page, pageConfig.name);

    // 断言1: 无控制台错误
    expect(state.consoleErrors, 
      `[Codex 指令]: 页面 ${pageConfig.name} 存在控制台错误，请检查: ${state.consoleErrors.join("; ")}`
    ).toHaveLength(0);

    // 断言2: 关键元素存在
    for (const selector of pageConfig.requiredElements) {
      await expect(page.locator(selector),
        `[Codex 指令]: 页面 ${pageConfig.name} 缺少关键元素 '${selector}'。请检查对应组件是否正确渲染。`
      ).toBeVisible();
    }

    // 断言3: 页面标题非空
    expect(state.title,
      `[Codex 指令]: 页面 ${pageConfig.name} 的 <title> 为空，请检查 SEO 配置。`
    ).toBeTruthy();
  });
}
```

### 11.2 验证命令

```jsonc
// frontend/package.json scripts
{
  "verify:ui": "playwright test e2e/verify-ui.spec.ts",
  "verify:ui:update": "playwright test e2e/verify-ui.spec.ts --update-snapshots",
  "check:all": "npm run check:types && npm run check:lint && npm run check:format && npm run check:test && npm run verify:ui"
}
```

### 11.3 AGENTS.md 中的 UI 验证指引

```markdown
## UI 修改后的标准验证流程

当你修改了任何 UI 组件或页面后：

1. 运行 `npm run verify:ui` 自动验证所有页面
2. 检查 `e2e/__screenshots__/` 目录中的截图确认视觉效果
3. 如果有控制台错误，错误信息中的 [Codex 指令] 会告诉你如何修复
4. 如果添加了新页面，在 `e2e/verify-ui.spec.ts` 的 PAGES_TO_VERIFY 中添加条目
5. 所有验证通过后，运行 `npm run check:all` 做最终确认
```

---

### 全局一键检查（含可观测性和 UI 验证）

```makefile
# Makefile
check-all:          ## 检查前后端所有代码 + UI 验证
	@echo "🔍 检查前端（含 UI 验证）..."
	cd frontend && npm run check:all
	@echo "🔍 检查后端..."
	cd backend && make check
	@echo "🏥 检查服务健康..."
	./scripts/check-health.sh
	@echo "✅ 全部通过！"

dev:                ## 启动开发环境（含可观测性堆栈）
	docker-compose -f docker-compose.yml -f docker-compose.dev.yml up

logs:               ## 查看最近错误日志
	./scripts/query-logs.sh --level error --last 30m

ui-verify:          ## 单独运行 UI 验证
	cd frontend && npm run verify:ui
```

---

## 十二、文档修剪 Agent（文档与代码自动同步）

**对应文章原则**：由专门的"文档修剪"智能体定期更新文档，确保文档逻辑与代码行为严丝合缝。

### 12.1 问题

文档会随时间与代码脱节。AGENTS.md 中写的"API 路径为 `/api/v1/tools`"，代码可能已改为 `/api/v2/tools`。过时文档会误导 Codex，导致生成错误代码。

### 12.2 方案：定期文档修剪任务

```markdown
<!-- docs/guides/doc-prune-checklist.md -->
# 文档修剪检查清单

## 触发时机
每完成一个大功能或每周一次，向 Codex 提交以下任务：

## Codex 任务指令模板

"请执行文档修剪任务：
1. 检查 `AGENTS.md` 中列出的所有命令（如 npm run check:all），
   逐个运行确认仍然有效。无效的请更新。
2. 检查 `docs/architecture/` 中描述的目录结构，
   与实际 `src/` 目录对比，更新不一致的部分。
3. 检查 `docs/guides/new-tool.md` 中的步骤，
   确认每一步引用的文件路径和代码示例仍然正确。
4. 运行 `make check-all` 确认修改不破坏任何功能。"
```

### 12.3 自动化检测脚本

```bash
#!/bin/bash
# scripts/check-docs.sh — 检测文档中引用的文件路径是否仍然存在
# [Codex 指令]: 文档修剪时先运行此脚本，快速发现过时引用。

echo "📝 检查文档中的文件引用..."
errors=0

# 扫描所有 md 文件中的路径引用
grep -rn "src/\|app/\|components/\|services/" docs/ AGENTS.md */AGENTS.md 2>/dev/null | \
  grep -oP '(?:src|app|components|services)/[a-zA-Z0-9_/.-]+' | sort -u | \
while read -r filepath; do
  if [ ! -e "$filepath" ] && [ ! -e "frontend/$filepath" ] && [ ! -e "backend/$filepath" ]; then
    echo "  ❌ 文档引用了不存在的路径: $filepath"
    ((errors++))
  fi
done

[ $errors -eq 0 ] && echo "✅ 所有文档引用均有效" || echo "⚠️ 发现 $errors 处过时引用"
```

---

## 十三、Agent-to-Agent PR 审核

**对应文章原则**：随着时间推移，大部分 PR 的审核工作由"智能体对智能体"自动完成。

### 13.1 原理

一个 Codex 实例负责**编写代码**，另一组 Codex 任务负责**审核代码**：
- **编码 Agent**：完成功能开发，提交 PR
- **审核 Agent**：检查 PR 的代码质量、架构合规性、测试覆盖

### 13.2 GitHub Actions 自动审核工作流

```yaml
# .github/workflows/agent-review.yml
name: Agent Code Review
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  auto-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      # 自动化检查（机械化审核）
      - name: 层级架构合规检查
        run: make check-all
      
      - name: 文档引用检查
        run: ./scripts/check-docs.sh
      
      - name: UI 自动化验证
        run: cd frontend && npm run verify:ui
      
      # Codex Agent 审核（智能审核）
      - name: Codex 代码审核
        uses: openai/codex-review-action@v1  # 或自定义调用
        with:
          instructions: |
            请审核此 PR，重点检查：
            1. 是否违反 docs/architecture/layer-rules.md 中的层级规则
            2. 新增文件是否放在正确的目录层级
            3. 类型定义是否完整（无 any）
            4. 是否有对应的测试
            5. 是否更新了相关的 AGENTS.md 文档
```

### 13.3 人类角色转变

- **初期**：人类审阅所有 PR（学习阶段）
- **中期**：Agent 自动审核通过的 PR，人类只看 Agent 标记的疑问
- **后期**：人类只审阅架构级变更，日常功能 PR 由 Agent 全自动处理

---

## 十四、垃圾回收机制（技术债自动清理）

**对应文章原则**：通过自动化的"垃圾回收"机制，定期发起重构 PR 以消除模型生成的冗余模式或技术债务。

### 14.1 问题

AI 生成的代码常见问题：
- 重复的工具函数（不同任务中生成了功能相同但命名不同的函数）
- 过度防御性编码（多余的 null 检查、冗余的 try-catch）
- 不一致的命名模式
- 未使用的导入、变量、类型

### 14.2 定期清理任务模板

```markdown
<!-- docs/guides/garbage-collection.md -->
# 垃圾回收（技术债清理）

## 触发时机
每两周一次，或每合并 20 个 PR 后。

## Codex 任务指令模板

"请执行代码垃圾回收任务：

### 前端清理
1. 运行 `npx knip` 检测未使用的导入、变量、类型和文件，清理所有报告项
2. 搜索 `src/` 中功能重复的工具函数（如多个日期格式化函数），合并为一个
3. 检查 `components/` 中是否有功能相似但命名不同的组件，合并重复
4. 确保所有组件的 props 类型定义在 `types/` 层，而非组件文件内部

### 后端清理
1. 运行 `ruff check --select F401` 清理未使用的导入
2. 运行 `vulture app/` 检测死代码并清理
3. 检查 `services/` 中是否有重复的业务逻辑，提取为共享方法
4. 确保异常处理遵循统一模式（参见 docs/architecture/error-handling.md）

### 验证
完成后运行 `make check-all`，确保清理不破坏功能。"
```

### 14.3 自动化检测工具

```makefile
# Makefile 新增
gc-check:           ## 检测潜在的技术债
	@echo "🗑️ 检测前端技术债..."
	cd frontend && npx knip --no-exit-code 2>/dev/null || true
	@echo "🗑️ 检测后端死代码..."
	cd backend && python -m vulture app/ --min-confidence 80 2>/dev/null || true
	@echo "📊 检测完成，请根据结果创建清理任务"
```

---

## 十五、"纠错优于阻断"策略

**对应文章原则**：由于智能体产出成本极低，团队更倾向于"先合并再纠错"，而非设置繁杂的准入标准。

### 15.1 理念转变

传统模式：**严格门禁 → 一切完美后才合并**
- 代码必须通过所有检查
- 所有测试必须通过
- 人类必须审批

Harness 模式：**快速合并 → 发现问题快速修复**
- 基础检查必须通过（类型安全、Lint、单元测试）
- 但不追求完美——可以先合并，再开后续优化任务
- 因为让 Codex 修复比让 Codex 一次做对成本更低

### 15.2 实施方案：分级合并策略

| 级别 | 条件 | 合并策略 |
|------|------|---------|
| **P0 必过** | `tsc --noEmit` + `eslint` + 单元测试 | 不通过则阻断 |
| **P1 应过** | E2E 测试 + UI 验证 | 失败时警告但允许合并，自动创建修复任务 |
| **P2 最佳实践** | 文档同步 + 代码覆盖率 | 仅记录，定期批量清理 |

```yaml
# .github/workflows/ci.yml — 分级检查
jobs:
  # P0: 必须通过
  p0-checks:
    runs-on: ubuntu-latest
    steps:
      - run: make check-all   # 类型 + Lint + 单测

  # P1: 失败时不阻断，但自动创建 Issue
  p1-checks:
    runs-on: ubuntu-latest
    continue-on-error: true  # 关键：失败不阻断合并
    steps:
      - run: cd frontend && npm run verify:ui
      - name: 失败时创建修复 Issue
        if: failure()
        uses: actions/github-script@v7
        with:
          script: |
            github.rest.issues.create({
              owner: context.repo.owner,
              repo: context.repo.repo,
              title: `[自动] UI 验证失败 - PR #${context.payload.pull_request.number}`,
              body: `PR #${context.payload.pull_request.number} 的 UI 验证未通过，请用 Codex 创建修复任务。`,
              labels: ['bug', 'auto-generated', 'codex-task']
            })
```

### 15.3 修复闭环

```
Codex 提交 PR → P0 通过 → 合并
                 P1 失败 → 合并 + 自动创建 Issue
                            ↓
                 Codex 接收 Issue → 修复 → 提交新 PR → 合并
```

成本极低（Codex 修复一个小 Bug 可能只需 2 分钟），但换来了极高的迭代速度。

---

## Harness Engineering 对照检查表

| 文章六大核心原则 | 方案对应章节 | 状态 |
|---|---|---|
| 1. 突破性的开发效能（人类不写代码） | 整体工作流（第九章） | ✅ |
| 2. 软件工程师角色重定义 | 工作流层 + 任务拆解 | ✅ |
| 3. 智能体友好型开发环境 | 第十章（可观测性）+ 第十一章（UI 自动化） | ✅ |
| 4. 代码仓库作为唯一事实来源 | 第三章（AGENTS.md 渐进式披露）+ 第十二章（文档修剪） | ✅ |
| 5. 规范架构与品味编码 | 第九章（约束层 ESLint/Ruff 含 Codex 指令） | ✅ |
| 6. 自主循环与垃圾回收 | 第十三章（Agent PR 审核）+ 第十四章（垃圾回收）+ 第十五章（纠错优于阻断） | ✅ |

---

## User Review Required

> [!IMPORTANT]
> 方案已 **100% 覆盖** Harness Engineering 六大核心原则：
> 1. ✅ 约束层 + 品味编码（ESLint/Ruff 含 `[Codex 指令]`）
> 2. ✅ 渐进式文档层（AGENTS.md + docs/）
> 3. ✅ 可观测性增强（Loki + 查询脚本）
> 4. ✅ UI 自动化验证（Playwright 截图 + 控制台检测）
> 5. ✅ 文档修剪 Agent（定期同步文档与代码）
> 6. ✅ Agent-to-Agent PR 审核（GitHub Actions 自动审核）
> 7. ✅ 垃圾回收机制（定期清理技术债）
> 8. ✅ 纠错优于阻断策略（分级合并 + 自动创建修复 Issue）
>
> 请确认整体方案是否可以开始实施。

---

## Verification Plan

### Automated
1. `docker-compose up` 所有 8 个服务正常启动
2. `make check-all` 前后端代码检查 + UI 验证全部通过
3. `./scripts/check-health.sh` 所有服务健康
4. `./scripts/query-logs.sh --level error --last 5m` 能正确查询日志
5. `./scripts/check-docs.sh` 文档引用检查通过
6. `make gc-check` 技术债检测正常运行
7. 通过 LiteLLM 发送测试请求验证模型路由
8. 故意违反层级约束，确认 Lint 输出 `[Codex 指令]`
9. 故意引入控制台错误，确认 `verify:ui` 捕获并输出修复指引

### Manual
- 用 Codex 提交排错任务，验证它能自主查日志定位并修复
- 用 Codex 提交 UI 任务，验证它能截图自验证
- 用 Codex 执行文档修剪，验证它能发现并修复过时文档
- 用 Codex 执行垃圾回收，验证它能清理冗余代码
- 验证 Codex 完整闭环：编码 → 自测 → 合并 → 排错 → 修复 → 清理
