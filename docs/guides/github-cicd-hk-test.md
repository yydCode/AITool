# GitHub CI/CD 部署到香港测试机

本文档说明如何通过 GitHub Actions 将当前仓库部署到 `103.183.3.74` 的 `hk-test` 环境。

## 1. GitHub Environment

在 GitHub 仓库中创建环境 `hk-test`。

### 必填 Secrets

- `HK_TEST_ROOT_PASSWORD`
- `HK_TEST_DEPLOY_SSH_PRIVATE_KEY`
- `HK_TEST_GHCR_USERNAME`
- `HK_TEST_GHCR_TOKEN`
- `BYTEDANCE_IMAGE_API_KEY`
- `FAL_API_KEY`
- `LITELLM_MASTER_KEY`
- `JWT_SECRET_KEY`
- `GF_SECURITY_ADMIN_PASSWORD`

### 可选 Secrets

- `OPENROUTER_API_KEY`
- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `DEEPSEEK_API_KEY`
- `RESPONSES_API_KEY`

### 必填 Vars

- `SERVER_HOST=103.183.3.74`
- `SERVER_PORT=15965`
- `SERVER_USER=deploy`
- `NEXT_PUBLIC_SITE_URL=http://103.183.3.74`
- `NEXT_PUBLIC_API_BASE_URL=http://103.183.3.74`
- `INTERNAL_API_BASE_URL=http://backend:8000`
- `PUBLIC_ASSET_BASE_URL=http://103.183.3.74`

### 可选 Vars

- `RESPONSES_API_URL`

## 2. 首次初始化服务器

运行 workflow `Bootstrap HK Test`。

它会完成：

- 安装并启用 `nginx`
- 创建 `deploy` 用户并加入 `docker` 组
- 配置 SSH 公钥登录
- 创建 `/opt/toolwebsite/current`
- 写入 `nginx` 反代配置
- 以 `deploy` 用户执行 `docker login ghcr.io`

## 3. 发布流程

### 自动发布

推送 tag：

```bash
git tag test-v0.1.0
git push origin test-v0.1.0
```

### 手动重发

运行 workflow `Deploy HK Test`，并填写已有 tag，例如：

```text
test-v0.1.0
```

## 4. 发布行为

`Deploy HK Test` 会按顺序执行：

1. 校验 tag 名称并确认 tag commit 属于 `main`
2. 执行 `make check-p0`
3. 执行 `make check-p1` 并上传 UI 报告
4. 构建并推送 `frontend/backend` 镜像到 GHCR
5. 下发部署包与服务器 `.env`
6. 在服务器上执行 `docker compose up -d`
7. 运行 `./scripts/check-health.sh`
8. 运行 ByteDance 烟雾测试
9. 成功则更新当前版本，失败则自动回滚

## 5. 验证入口

- 首页：`http://103.183.3.74`
- 健康检查：`http://103.183.3.74/health`
- 工具列表：`http://103.183.3.74/api/v1/tools`

Grafana 和 Loki 保持内网访问，不直接暴露公网。
