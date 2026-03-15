import eslintConfigNext from "eslint-config-next";
import importX from "eslint-plugin-import-x";
import tseslint from "typescript-eslint";

export default tseslint.config(
  ...eslintConfigNext,
  ...tseslint.configs.recommended,
  {
    plugins: {
      "import-x": importX,
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",

      "import-x/no-restricted-paths": [
        "error",
        {
          zones: [
            {
              target: "./src/types",
              from: ["./src/config", "./src/lib", "./src/services", "./src/hooks", "./src/components", "./src/app"],
              message: "[Codex 指令]: 第 0 层 (types) 报错。只能包含 interface 和 type 定义，禁止导入可执行代码模块。",
            },
            {
              target: "./src/config",
              from: ["./src/lib", "./src/services", "./src/hooks", "./src/components", "./src/app"],
              message: "[Codex 指令]: 第 1 层 (config) 报错。配置层不能依赖业务逻辑或 UI 组件树。",
            },
            {
              target: "./src/lib",
              from: ["./src/services", "./src/hooks", "./src/components", "./src/app"],
              message: "[Codex 指令]: 第 2 层 (lib) 报错。通用工具函数应该是纯粹的，不能引入特定的业务服务或 UI 组件。",
            },
            {
              target: "./src/services",
              from: ["./src/hooks", "./src/components", "./src/app"],
              message: "[Codex 指令]: 第 3 层 (services) 报错。业务服务层负责数据转换和 API 交互，禁止引入 React Hooks 或 UI 渲染相关的组件。",
            },
            {
              target: "./src/hooks",
              from: ["./src/components", "./src/app"],
              message: "[Codex 指令]: 第 4 层 (hooks) 报错。禁止直接导入 components 或 app 页面。",
            },
            {
              target: "./src/components",
              from: ["./src/app"],
              message: "[Codex 指令]: 第 5 层 (components) 报错。禁止导入具体的 app 页面级文件。",
            },
          ],
        },
      ],
    },
  },
);
