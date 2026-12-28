# CloudCLI Mention Enhancer

直接增强 CloudCLI 1.37.15 的聊天框。适用于本项目校验过的 npm 构建，安装需要 Node.js、npm 以及 CloudCLI 安装目录的写权限。无第三方依赖。

## 使用

输入 @ 浏览当前项目根目录，输入 @AGENTS 或 @agts 按名称搜索，精确匹配和较浅的同名项优先。上下键选择，Tab 或「进入」展开目录，Enter 或点击行插入路径，Esc 关闭。沿用原生行为，插入相对路径并去掉 @，目录末尾保留斜杠。引用目录不会自动上传目录内容。可见范围受 CloudCLI 文件树的过滤和深度限制。

## 部署

在容器内进入本项目，运行 ./install.sh，然后刷新网页。若浏览器刚更新 Service Worker，可能需要再次刷新。运行 node manage.mjs check 检查状态，运行 ./uninstall.sh 恢复原文件。默认通过 npm root -g 定位，可设置 CLOUDCLI_ROOT 指向 CloudCLI 包目录。

安装器先检查原文件摘要，将原件备份到 CloudCLI 包根目录，然后更新聊天入口脚本和 dist/sw.js。后者使入口脚本优先从网络加载，增加刷新时的网络用量。升级 CloudCLI 前先卸载。未知构建会拒绝安装。

容器重建会丢失容器内补丁。若项目仍挂载于 /workspace，可在容器启动后执行下列命令，服务名按实际情况替换。

    docker compose exec cloudcli sh /workspace/cloudcli-mention-enhancer/install.sh

## 验证

运行 node --test 检查搜索和插入逻辑。在聊天框中用 @、@AGENTS 和一个目录测试点击、Tab、Enter 和 Esc。安装器也会执行 node --check 校验修改后的脚本。
