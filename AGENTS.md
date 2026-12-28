# CloudCLI Mention Enhancer

## 上游项目

- CloudCLI UI (https://github.com/siteboon/claudecodeui)
- 本仓库独立维护 CloudCLI 网页端的 @ 引用补丁。排查兼容性时，先核对上游对应版本源码，再用相同版本的 npm 构建验证补丁位置。
- 本项目采用 AGPL-3.0-or-later。保留两份 README 中的上游署名和独立维护声明，涉及上游代码时查阅[上游许可证及附加条款](https://github.com/siteboon/claudecodeui/blob/main/LICENSE)。

## 开发与验证

- 搜索和插入逻辑在 `mentions.mjs`，网页脚本补丁在 `patch.mjs`，安装、校验和回滚在 `manage.mjs`。
- 用 `node --test` 运行测试。涉及安装或交互时，按 README 配置 `TEST_CLOUDCLI_ROOT` 和 DOM 测试依赖，确认哪些测试实际运行。用临时副本做安装测试。
- 更改用户可见行为时同步更新 `README.md` 和 `README.zh-CN.md`。发布时记录验证日期、上游版本和实际测试范围。
