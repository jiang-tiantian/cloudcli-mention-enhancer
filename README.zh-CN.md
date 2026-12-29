# CloudCLI Mention Enhancer

[English](README.md) · **简体中文**

在 CloudCLI 聊天框里，输入 `@` 就能**逐层浏览项目目录、用几个字母查找文件，或直接引用整个目录的路径**。无需切换到文件树复制路径。

例如，你记得用户资料组件在 `src/` 下面，却忘了它在哪一层。输入 **`@src/upf`** 就能找到 `src/components/UserProfile.tsx`。选中后按 Enter，完整的项目相对路径就会插入消息中。

## 原生 @ 引用与插件对比

| 场景 | CloudCLI 1.37.15 原生功能 | 安装插件后 |
| --- | --- | --- |
| 只输入 `@` | 从整个项目的文件列表中显示前 10 项 | 从根目录开始浏览，目录排在文件前面 |
| 输入 `@src/` | 列出路径中包含 `src/` 的文件，混合不同层级 | 只显示该目录的直接子项，按 Tab 或点击目录继续深入 |
| 只记得几个字母 | 文件名或路径必须包含连续输入的字符串 | 按顺序匹配不连续的字母，`@agts` 也能找到 `AGENTS.md` |
| 想引用目录 | 只能选文件 | 选中目录按 Enter 或 Shift 点击，直接插入 `src/` |
| 多个文件同名 | 按文件树遍历顺序显示 | 优先精确匹配，同名项中路径较浅的排在前面 |
| 匹配项很多 | 最多显示 10 项 | 每页最多 100 项，可前后翻页 |

**只想浏览时按 Tab，想插入目录路径时按 Enter。** 引用目录只插入路径，不会自动上传目录内容。

本项目是为 CloudCLI UI (https://github.com/siteboon/claudecodeui) 独立维护的补丁，修改已安装的网页端，非 Siteboon 官方发行版。

## 版本兼容性

| 增强插件 | 验证截止日期（UTC） | 已验证 CloudCLI | 构建 |
| --- | --- | --- | --- |
| [v1.0.1](releases/v1.0.1.md) | 2026-12-29 | 1.37.15 | 官方 npm 构建、Codex autoConnect 变体 |
| [v1.0.0](releases/v1.0.0.md) | 2026-12-28 | 1.37.15 | 官方 npm 构建、Codex autoConnect 变体 |

插件无第三方运行依赖。安装需要 Node.js 和 CloudCLI 包目录的写权限。自动定位包目录需要 npm。遇到未验证构建时，默认提示后尝试安装。设置环境变量 `MENTION_STRICT=1` 可仅允许安装到已验证构建，严格模式下仍可卸载。

## 使用

| 输入或操作 | 效果 |
| --- | --- |
| `@` | 浏览当前项目根目录 |
| `@AGENTS` 或 `@agts` | 按名称搜索，优先精确匹配和层级较浅的同名项 |
| `@src/` 或 `@src/demo` | 列出直接子项，或在 `src/` 下递归搜索 |
| ↑ / ↓ · Esc | 默认高亮第一项，按 ↓ 选择第二项，按 ↑ 向上选择，Esc 关闭菜单 |
| Tab 或点击目录 | 进入目录，支持目录名中包含 `@` |
| Enter 或 Shift 点击目录 | 插入目录相对路径，末尾保留斜杠 |
| 点击文件 | 插入文件相对路径 |

目录路径先按大小写精确匹配，找不到时再忽略大小写。每页最多显示 100 个结果，点击「下一页」或「上一页」，也可用方向键选中翻页项后按 Enter 或 Tab。插入时去掉 `@`。可见范围受 CloudCLI 文件树的过滤和深度限制。

## Docker Compose 部署

**无需特定镜像、宿主机目录或工作区挂载。** 自动安装要求容器内有 `sh` 和 Node.js，并且镜像的入口程序会执行传入的命令。示例默认使用 `cloudcli start` 启动服务，修改前请先确认自己镜像的启动方式。

### 1. 确定挂载路径

以下示例假设你在 Docker 宿主机上，进入现有 Compose 文件所在目录后克隆仓库。已有仓库时直接使用实际存放位置即可。

```sh
git clone https://github.com/jiang-tiantian/cloudcli-mention-enhancer.git
docker compose config --services
```

把下面的[示例配置](docker-compose.example.yml)合并到现有服务中，保留自己的镜像、入口程序、环境变量、端口和其他挂载。脚本以容器服务用户身份运行，请只挂载可信代码。

```yaml
services:
  cloudcli:
    volumes:
      - ./cloudcli-mention-enhancer:/opt/mention-enhancer:ro
    command: ["sh", "/opt/mention-enhancer/start.sh"]
```

| 示例值 | 如何替换 |
| --- | --- |
| `cloudcli` | 替换为 `docker compose config --services` 列出的实际服务名。后面的命令也要一起改。 |
| `./cloudcli-mention-enhancer` | 冒号左侧是宿主机上的完整仓库目录，里面应有 `start.sh` 等文件。示例中相对路径以该 Compose 文件所在目录为起点，也可使用宿主机绝对路径。 |
| `/opt/mention-enhancer` | 冒号右侧是容器内的挂载位置，可选一个未占用的目录。`command` 和所有 `exec` 命令须使用这个容器内路径。 |
| `:ro` | 以只读方式挂载增强脚本。另一个目录，也就是 CloudCLI 包目录，需要可写。 |

例如，挂载为 `/srv/tools/mentions:/plugins/mentions:ro` 时，启动命令中的脚本路径就要写成 `/plugins/mentions/start.sh`。如果仓库已经通过其他挂载出现在容器里，可以省略额外挂载，直接使用仓库在**容器内**的实际路径。

如果原服务使用其他启动命令，请将完整命令和参数逐项追加到 `start.sh` 后。例如原命令为 `["node", "/app/server.js"]`，可改为 `["sh", "/opt/mention-enhancer/start.sh", "node", "/app/server.js"]`。如果镜像入口程序忽略传入命令，或将它当成其他程序的参数，请保留原启动配置，使用下方的手动安装方式。

### 2. 确定 CloudCLI 安装目录

安装器默认在**容器内**查找 `$(npm root -g)/@cloudcli-ai/cloudcli`。如果 CloudCLI 是局部安装，或者 npm 全局目录不同，请将下面的环境变量合并到服务配置中。示例值需要换成实际包含 CloudCLI 自身 `package.json` 和 `dist/` 的包目录。

```yaml
environment:
  CLOUDCLI_ROOT: /app/node_modules/@cloudcli-ai/cloudcli
```

该变量只负责定位包目录。如果服务用户的 PATH 中没有 `cloudcli`，还需按上文指定实际启动命令。安装器依赖包内的 `dist/index.html`、`dist/sw.js`，以及 HTML 中符合 `/assets/index-*.js` 格式的入口。包结构不同可能需要适配补丁。

### 3. 启动与检查

在宿主机的 Compose 项目目录中执行，记得替换服务名和容器内路径。

```sh
docker compose up -d cloudcli
docker compose logs cloudcli
docker compose exec cloudcli node /opt/mention-enhancer/manage.mjs check
```

只要成功运行 `start.sh`，即使补丁安装失败，脚本也会继续执行服务启动命令。若 Docker 找不到脚本本身，服务就无法通过它启动，请先检查挂载和命令。相同构建重复启动不会重复修改。刷新网页后试用 `@`、Tab、Enter 和 Esc。浏览器刚更新 Service Worker 时可能需要再次刷新。

## 手动安装与恢复

如果容器已在运行且已挂载本仓库，可在宿主机执行以下命令安装并检查状态。

```sh
docker compose exec cloudcli sh /opt/mention-enhancer/install.sh
docker compose exec cloudcli node /opt/mention-enhancer/manage.mjs check
```

需要卸载时执行 `docker compose exec cloudcli sh /opt/mention-enhancer/uninstall.sh`。

如果没有使用 Docker，请在运行 CloudCLI 的机器上进入本仓库目录，执行 `sh install.sh` 安装、`node manage.mjs check` 检查状态、`sh uninstall.sh` 恢复原件。自定义包目录时，请在运行这些命令前先导出环境变量 `CLOUDCLI_ROOT`。

安装器会检查补丁位置和脚本语法，将原件备份到 CloudCLI 包根目录，再更新入口脚本、HTML 和 Service Worker。带摘要的入口地址与 import map 让延迟加载模块共用同一入口，Service Worker 优先从网络加载入口脚本。保留原件备份时，可升级或卸载已识别的旧版补丁。检测到安装后的额外修改时会停止覆盖。

替换或回读校验失败时，安装器会尝试恢复安装前的内容。断电、强制终止、磁盘故障及浏览器运行异常可能需要手动恢复。升级 CloudCLI 前请先卸载补丁。页面异常时请卸载并刷新。要永久停用自动安装，请恢复原启动命令、移除新增挂载并重建容器。容器可写层中的修改会在重建后丢失。

## 测试

运行 `node --test` 检查搜索、插入和启动回退。将 `TEST_CLOUDCLI_ROOT` 指向可信的未打补丁的 CloudCLI 1.37.15 包目录，可在临时副本上验证安装、卸载及回滚。旧版迁移测试需本地 Git 历史包含提交 `456c236`。测试文本框交互时，保留上述包目录设置，将 `NODE_PATH` 指向包含 jsdom 26、react 19、react-dom 19 的目录，运行 `TEST_MENTION_DOM=1 node --test`。

## 发布新版本

每次发布新增 `releases/vX.Y.Z.md`，沿用[现有说明格式](releases/v1.0.0.md)，记录验证截止日期、实际测试过的 CloudCLI 版本、构建、测试范围和恢复方法。同步更新两份兼容表及安装器中的已验证构建列表。推送对应版本标签后，GitHub Actions 会准备 Release 草稿，供维护者核对。

## 项目与许可

增强补丁采用 [AGPL-3.0-or-later](LICENSE)。CloudCLI UI 本身保留[上游许可及附加条款](https://github.com/siteboon/claudecodeui/blob/main/LICENSE)。
