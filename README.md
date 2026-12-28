# CloudCLI Mention Enhancer

增强 CloudCLI 聊天框的 @ 文件引用，支持目录浏览、模糊搜索和分页。安装需要 Node.js、npm 以及 CloudCLI 安装目录的写权限，无第三方运行依赖。

## 版本兼容性

| 增强插件 | 验证截止日期（UTC） | 已验证 CloudCLI | 构建 |
| --- | --- | --- | --- |
| [v1.0.0](releases/v1.0.0.md) | 2026-12-28 | 1.37.15 | 官方 npm 构建、Codex autoConnect 变体 |

未验证版本默认显示警告并尝试安装。安装成功只表示文件检查通过，仍需在页面中确认交互。若只允许已验证构建，运行 `MENTION_STRICT=1 ./install.sh`，或在 Docker 服务环境变量中设置 `MENTION_STRICT=1`。严格模式不阻止卸载。

安装器从页面识别入口文件，检查补丁位置及脚本语法。结构不兼容时不替换文件。替换或回读校验失败时，安装器会尝试恢复安装前的内容。断电、进程被强制终止、磁盘故障和浏览器运行异常无法保证自动恢复。页面异常时运行 `./uninstall.sh` 并刷新，使用自动安装的容器还需停用启动脚本。

## 使用

输入 @ 浏览当前项目根目录，输入 @AGENTS 或 @agts 按名称搜索，精确匹配和较浅的同名项优先。每项仅显示一行完整的项目相对路径，目录以 `/` 结尾。上下键选择，Tab 或点击目录逐级浏览，Enter 或 Shift 点击可直接引用目录，点击文件插入路径，Esc 关闭。输入 `@src/` 列出直接子项，输入 `@src/demo` 可递归搜索该目录下各层级的文件和目录，目录路径先按大小写精确匹配，找不到时再忽略大小写。支持连续展开含 `@` 的目录。每页最多显示 100 个结果，点击「下一页」或「上一页」，也可用方向键选中翻页项后按 Enter 或 Tab。沿用原生行为，插入相对路径并去掉 @，目录末尾保留斜杠。引用目录不会自动上传目录内容。可见范围受 CloudCLI 文件树的过滤和深度限制。

## Docker 启动时自动安装

适用于 libzonda/claudecodeui-docker。将 docker-compose.example.yml 中的 volumes 挂载项和 command 合并到现有服务，保留镜像的 entrypoint、环境变量和原有挂载。将挂载源改成宿主机上的项目路径。只挂载可信代码，启动脚本会以容器服务用户身份运行。

如果已有整个 /workspace 挂载，可以省略额外挂载，仅在服务下设置以下命令。

    command: ["sh", "/workspace/cloudcli-mention-enhancer/start.sh"]

在宿主机运行 `docker compose up -d cloudcli`，再用 `docker compose logs cloudcli` 查看安装结果。按实际服务名调整命令。镜像完成可选更新后，start.sh 尝试安装补丁，然后执行 cloudcli start。如需自定义启动命令，在 start.sh 后追加完整命令及参数。

重复启动不会重复修改。保留原件备份时，可直接升级或卸载已识别的初版补丁及上一版带摘要入口的补丁。安装后检测到额外的本地修改时会停止覆盖。安装失败时记录错误并继续启动原服务。自动更新到未知版本后，增强功能可能暂时不可用。要永久停用，移除新增的 command 和补丁挂载并重建容器。仅手动卸载会在下次启动时再次安装。

## 手动部署

在容器内进入本项目，运行 ./install.sh，然后刷新网页。若浏览器刚更新 Service Worker，可能需要再次刷新。运行 node manage.mjs check 检查状态，运行 ./uninstall.sh 恢复原文件。默认通过 npm root -g 定位，可设置 CLOUDCLI_ROOT 指向 CloudCLI 包目录。

安装器先检查原文件摘要，将原件备份到 CloudCLI 包根目录，然后更新聊天入口脚本、dist/index.html 和 dist/sw.js。页面通过带内容摘要的入口地址避开原版脚本的长期缓存，使用 import map 让延迟加载的模块共用同一入口。Service Worker 优先从网络加载入口脚本。升级 CloudCLI 前先卸载。

容器重建会丢失容器内补丁。若项目仍挂载于 /workspace，可在容器启动后执行下列命令，服务名按实际情况替换。

    docker compose exec cloudcli sh /workspace/cloudcli-mention-enhancer/install.sh

## 验证

运行 node --test 检查搜索、插入和启动回退。设置 TEST_CLOUDCLI_ROOT 为未安装本增强补丁的 CloudCLI 包目录后再运行测试，可在临时副本上验证重复安装、卸载及中途失败回滚。旧版迁移测试还需要本地 Git 历史包含初版提交 `456c236`。在聊天框中用 @、@AGENTS 和一个目录测试点击、Tab、Enter 和 Esc。安装器也会执行 node --check 校验修改后的脚本。

文本框交互回归测试需要额外的测试依赖 jsdom 26、react 19 和 react-dom 19。将 NODE_PATH 指向这些依赖所在的 node_modules，设置 TEST_CLOUDCLI_ROOT 为可信的原版 CloudCLI 1.37.15 安装目录，并用 TEST_MENTION_DOM=1 node --test 验证连续点击、连续 Tab 和混合操作。部署补丁无需安装这些测试依赖。

## 发布新版本

每次发布新增 `releases/vX.Y.Z.md`，沿用 [v1.0.0 的说明格式](releases/v1.0.0.md)，记录验证截止日期、实际测试过的 CloudCLI 版本、构建、测试范围和恢复方法。同步更新上方兼容表及安装器中的已验证构建列表，保留历史记录。推送对应的 `vX.Y.Z` 标签后，GitHub Actions 会检查版本说明并创建 Release 草稿，维护者核对后再公开发布。
