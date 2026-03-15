# 大模型路由指南 (LiteLLM)

## 📍 当前位置：代理层 (`/litellm`)

本项目使用 LiteLLM 作为所有后端 AI 路由的唯一入口点。

## 操作指南

当用户需求中提及“添加一个新模型”、“切换至 Claude”、“启用 Deepseek” 等任务时，请编辑本目录下的 `config.yaml`。

配置模板结构大致如下：
```yaml
model_list:
  - model_name: <调用别名>
    litellm_params:
      model: <渠道标识/真实模型名>
      api_key: os.environ/<环境变量名>
```

配置修改完毕后，需要确保 Docker 容器重新加载：
```bash
docker-compose restart llm-proxy
```
然后在后端代码中，你可以继续使用 `llm_service.py` 里的 OpenAI SDK 客户端兼容接口，只修改传递的 `model` 参数为刚刚配置好的 `<调用别名>` 即可。
