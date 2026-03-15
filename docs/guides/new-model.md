# 添加新大模型流程

当接收到使用某个新渠道模型的需求（如：添加某个开源模型用于本地测试，或者将原有的 gpt-4 切换为 deepseek-v3）时：

1. **修改配置**：直接打开 `litellm/config.yaml`。
2. **遵守结构**：增加 `model_list` 条目：
    ```yaml
    - model_name: <你将在代码里的称呼，尽力保持不变如 gpt-4o>
      litellm_params:
        model: <实际要调用的底层标志，如 openrouter/deepseek>
        api_key: <对应的 env 变量>
    ```
3. **重启代理**：在根目录下执行：
    ```bash
    docker-compose restart llm-proxy
    ```
4. **校验调用**：此时 LiteLLM 已经接管了流量代理，你无需修改任何 Backend 的 `llm_service.py` 业务代码，之前的逻辑将无缝调用到全新的底层大模型。测试后端可用性。
