# TencentDB-Agent-Memory-Codex-Desktop

Windows 11 独立集成产品，非腾讯或 OpenAI 官方发行。完整包为 **full.zip**，只运行可选 **runtime.zip**。两者均不需要本机其它 TDAM 目录。安装请先读 [Windows 指南](README-WINDOWS.md) 和 [独立网关说明](gateway/README.md)。

## 正常使用

安装 Docker Desktop（Linux 容器）、Node.js 26+、OpenSSL 3，确认 PATH 可用。用官方桌面正常登录。先 Check.cmd，再 Setup.cmd，默认选 1，输入 INSTALL。安装器检查三个固定摘要的公共镜像，缺失会通过 docker pull 下载，需要网络、镜像仓库访问权限及可用的摘要。未附带离线镜像。拉取失败时停止并检查网络及镜像可用性，不会改用 latest。默认端口被占用时先安排维护窗口，勿删除卷。

端口空闲后按提示 START 和 INIT。用新实例面板创建或选择有权限的成员、团队、Agent 与任务，设置 Session 默认配置。Daily.cmd 启动网关，由本人确认切换，重开后新建对话。恢复先关桌面及 CLI，再 Restore-Desktop.cmd，需要时再 Stop.cmd。订阅授权由官方服务决定。记忆抽取模型独立配置和计费，默认关闭。

## 目录与构建

- 产品根目录 为 [上游源码快照](https://github.com/TencentCloud/TencentDB-Agent-Memory/tree/0854b0694f43bbcfc20496f7730b50a9f42c702a)，含原始功能、SDK、面板、文档、测试和 LICENSE。原有安装脚本仅供独立的原版部署参考，日常不要叠加执行。upstream.sha256 锁定快照字节。
- desktop 和 gateway 是直接执行的适配源码，launcher.mjs 是入口。应用数据统一写到仓库外同级的产品名加 -Data 目录，路径可由 TDAM_DESKTOP_DATA_DIR 指定。桌面原生配置留在 .codex，持久记忆在独立 Docker 卷。不要把安装后的目录整体分享。仅用下述白名单打包。请在干净副本中开发。
- PowerShell 7 在根目录执行 ./Build-Release.ps1。dist 下每次新建带版本和时间的目录，含完整产品目录、完整 ZIP、运行 ZIP 及校验文件。源码快照变更会阻止完整包发布，升级时先审阅并更新清单。产品路径可任意改名。用于 Git 时保留源文件原始换行。
- 离线回归可在空临时目录执行 node 指向本产品 gateway/test-work.mjs。仅创建测试用临时配置。
- 如需自行构建上游镜像，在 产品根目录 下执行 docker build -t local/tdam-core:source ./MemoryCore 和 docker build -t local/tdam-proxy:source ./MemoryProxy。Hub 在 Linux 环境安装 rsync 后从 deploy/panel-knowledge-combined 执行 bash build.sh，参见该子目录 README。构建要下载外部依赖，不需相邻仓库。自编镜像不会自动替换运行模板锁定的发行镜像，二者未验证完全一致。
- 原版功能源码完整保留。桌面适配覆盖范围与限制以 Windows 和网关指南为准，不能由源码齐全推断全部交互已验收。


## 本地分支与上游同步

上游提交 0854b0694f43bbcfc20496f7730b50a9f42c702a 是初始基线。README.md 与其余上游源码使用原路径。Windows 集成在 desktop、gateway、根目录启动器和本说明。使用 git diff HEAD --stat 查看工作副本差异，提交后用 git diff 0854b06..HEAD 查看分支差异。合并前先在干净开发副本保存改动，确认上游来源，合并后复核并更新 upstream.sha256。该清单锁定上游文件，根 .gitignore 保留上游原文并追加适配规则。打包时只复制清单和显式列出的集成文件，禁止将本机数据加入清单。dist、外部数据目录和 Docker 数据卷不进入版本库。ZIP 不含 Git 历史，在解压目录内可直接运行 Build-Release.ps1，无需 Git 和原仓库。
运行 node test-data-paths.mjs 可验证仓库外数据目录与路径保护。只在系统临时位置创建无秘密的路径测试标记。
