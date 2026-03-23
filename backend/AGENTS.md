# 后端开发指南 (FastAPI)

## 📍 当前位置：后端子项目 (`/backend`)

采用 FastAPI (Python 3.12) + SQLAlchemy 2.0 (Async) 架构。

## 🏗️ 四层架构约束

为保证代码高内聚低耦合，我们实施了严格的四层架构设计，**数据只能单向从上层至下层传递，禁止跨层级反向调用**。

*   **第 5 层：API 路由 (`app/api/`)**
    *   职责：接收 HTTP 请求，执行 Pydantic 数据验证，将请求分发给对应的 Service 处理，返回标准化响应。
*   **第 4 层：业务逻辑 (`app/services/`)**
    *   职责：处理核心业务。如串联数据库、调用 LiteLLM 等大模型接口。
    *   注意：这里只处理逻辑，不编写 SQL。
*   **第 3 层：数据访问 (`app/repositories/`)**
    *   职责：封装所有对数据库的增删改查（CRUD）操作。返回纯净的 ORM 模型对象。
*   **第 2 层：校验模型 (`app/schemas/`)**
    *   职责：Pydantic 模型，负责输入验证和序列化。
*   **第 1 层：数据库实体 (`app/models/`)**
    *   职责：SQLAlchemy ORM 映射模型，反映真实的数据库表结构。

## 🛠️ 关键指令集

### 1. 语法检查和类型约束
```bash
make lint       # 运行 Ruff 分析，检查包含导入顺序、冗余代码等
make typecheck  # 运行 Mypy (Strict 模式)
```
*所有新增的函数签名都必须包含显式的类型注解。*

### 2. 数据库迁移
当你修改了 `app/models/` 下的文件时：
```bash
alembic revision --autogenerate -m "Add new table"
alembic upgrade head
```

### 3. 测试
```bash
make test       # 运行 Pytest
```

## 🧩 后端代码组织与注释规范

1. **坚持模块化拆分**：后端代码必须围绕分层架构拆分，API、Service、Repository、Schema、Model 各司其职；复杂能力应继续下沉为独立模块，而不是在单个 Service 文件中堆积所有逻辑。
2. **默认补充详细中文注释**：新增或修改类、函数、异步流程、供应商适配、重试逻辑、边界条件时，必须写清晰完整的中文注释，说明业务意图、输入输出、异常分支和约束条件。
3. **注释强调设计原因与边界**：不要只解释“这行代码做了什么”，更要解释“为什么这样做”“依赖什么前提”“失败后如何处理”“哪些字段不能被破坏”。
4. **控制单文件复杂度**：如果单个文件同时出现多条业务链路、多种外部集成、多类工具函数或明显过长，应主动拆为 provider、helper、assembler、constants、tests 等更小模块。
5. **遵循主流后端范式**：保持类型优先、依赖方向清晰、事务边界明确、日志结构化、测试同步补齐，禁止为了赶进度写难以复用和难以维护的临时实现。

## ⚠️ 核心规则

1.  **AI 模型解耦**：所有与 AI 模型的通信（无论是 OpenAI 还是 Claude），都必须通过 LiteLLM 代理接口（在 `app/services/llm_service.py` 封装），**禁止**在业务代码中直接硬编码调用特定服务商的 SDK。
2.  **强制结构化日志**：当在服务层遇到错误、警告或重要的状态流转时，必须使用 `structlog` 输出 JSON 格式的字典。禁止调用内置的 `print`。
    ```python
    import structlog
    logger = structlog.get_logger()
    logger.info("tool_invoked", tool_name="translation", duration_ms=120)
    ```
