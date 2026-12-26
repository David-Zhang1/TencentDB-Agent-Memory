# TencentDB-Agent-Memory-Codex-Desktop 1.0.0-rc.2

Windows 社区适配版，由本地集成项目独立制作，非腾讯或 OpenAI 官方发行。开发工作区逻辑名 TencentDB-Agent-Memory-Codex-Desktop-Dev。安装目录可自行命名。

这是独立适配包。基于 [腾讯开源版固定提交](https://github.com/TencentCloud/TencentDB-Agent-Memory/tree/0854b0694f43bbcfc20496f7730b50a9f42c702a)，仅含运行文件与独立适配。容器镜像另按 compose.yaml.in 三个摘要固定，未证明对应完全相同源码。未附带 Docker 镜像、模型、账号或记忆。

## 个人数据目录（1.0.0-rc.2 起）

默认使用产品目录旁的同名目录加 -Data，如 TencentDB-Agent-Memory-Codex-Desktop-Data。下文的 <Data> 指该目录。Check.cmd 显示实际路径。首次 INSTALL 前如需自选，请在 Windows 用户环境变量中设置 TDAM_DESKTOP_DATA_DIR，指定本机独占、尚不存在的绝对路径，重新打开终端并保持每次启动相同。不要用共享盘、同步目录、链接或任何 Git 工作树。解压包请放在仓库以外。不要在安装后切换变量或改名，否则会找不到原实例或创建另一套数据。

- <Data>\desktop 存放实例标记、内部密钥、管理员密钥、模型设置及渲染的 Compose 和服务配置。管理员密钥和模型设置可能是明文，依赖当前用户及 SYSTEM 的 Windows ACL。仅在本人本机查看，勿上传。
- <Data>\gateway 存放 settings.json、可选 DPAPI 成员凭据、作用域、临时证书和脱敏诊断。身份及会话内容由本安装的独立 Docker 数据卷持久化。网关不会将 ChatGPT 登录复制到 Data。桌面临时配置、.env 和恢复记录仍由切换器在当前用户的 .codex 目录管理，退出后运行 Restore-Desktop.cmd。
- 旧版 desktop\private 或 gateway\private 存在时禁止新安装和日常启动，避免混用。先用对应旧版本恢复桌面并停止原实例，保留原路径及卷，另行制定迁移。禁止手动移除标记、复制凭据或直接覆盖。当前改动不迁移已装实例。旧 ZIP 仍使用旧布局，不能用于新安装。
- 上述约束限本产品 Setup / Daily 和配套入口。直接运行上游脚本有独立的数据规则。

## 推荐入口

先按下方第 1 步安装依赖，另备 OpenSSL 3 并放进 PATH，打开官方 ChatGPT 桌面并由本人登录一次，已登录可直接使用。双击根目录 Check.cmd，若端口有冲突按文末先规划维护窗口。双击 Setup.cmd，回车选择 1「Codex 订阅（本地自建网关）」或输入 2 仅标准 TDAM。输入 INSTALL 完成安装，不希望现在启动就回车退出。端口已释放后可输入 START，再按提示设置首位管理员用户名并输入 INIT。稍后启动也可双击 Daily.cmd 继续。首次完成后到下方第 5、6、7 步登录面板管理授权，照 gateway/README.md 操作。请勿同时重复运行下面的分步安装。

日常双击 Daily.cmd，自动检查并在需要时启动本安装，再打开独立网关。首次输入 TDAM User Key。正常退出桌面及 CLI 后在控制台输入 SAVE 或 APPLY，开始菜单重开，新建对话正常输入。保存后不必每次输入密钥。退出用根目录 Restore-Desktop.cmd，桌面恢复后可选 Stop.cmd。恢复时不要搬动或清理运行目录。仅用标准 TDAM 时用 desktop/Start.cmd 和 desktop/Stop.cmd。

## 从空白电脑开始（分步入口）

1. 在 Windows 11 本地普通用户目录解压到短路径，如 D:\Apps\TDAM。保持目录可写，避免共享盘和自动同步目录。目录可改名，安装后移动前先恢复客户端并停止服务。安装 [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) 并按提示启用 Linux 容器和 WSL2，打开引擎。安装 [Node.js 26 或更高](https://nodejs.org/en/download) 并加入 PATH。使用 Windows PowerShell 和 Docker Compose v2 或更新版本。标准 TDAM 不需要客户端登录。
2. 双击 desktop\Check.cmd。它只查依赖、镜像、Compose 结构和端口。未安装 Node 时先安装再开新窗口。缺镜像在下一步下载。出现 Busy 不会自动停止任何东西。双击 desktop\Install.cmd，输入 INSTALL。只拉缺少的固定摘要，新建随机项目标识和服务间认证材料，限制数据目录访问。重复运行保留设置。安装本身不启动模型、不创建用户。不要同时运行上游 start-all.sh，它是另外一套部署。
3. 可选 desktop\Configure-Models.cmd，按下节修改本地 JSON 并保存。只想先用订阅和原始会话记录可跳过。
4. 释放端口后双击 desktop\Start.cmd。仅本机发布 Core 8420、[面板 8125](http://127.0.0.1:8125)、[Knowledge 8424](http://127.0.0.1:8424/docs)、标准 Proxy 8096。启动时等容器就绪。开启独立模型后需本人输入 START 授权，后台已有工作可能随服务启动。遇到冲突先查 Docker Desktop 和 Windows 监听程序，不删卷、不强制重建。
5. **空库只做一次**。双击 desktop\Initialize.cmd，自选管理员登录名（英文字母、数字、下划线），输入 INIT。它只调用匹配安装的官方 init-admin。看到 READY 后在本人电脑用记事本打开 <Data>\desktop\.admin-key，在面板选择 User Key 登录。不要将密钥发给他人、截图或输入模型。已有用户时拒绝重建。若出现 .pending，保留现场，先查清初始化结果，勿删卷重来。
6. 在面板按原版管理。系统可能自动建立默认团队与 Agent。可直接使用现有资产，或由管理员从团队菜单“新建团队”，进入“成员管理 → 添加成员 → 新建用户并加入团队”，保管一次性显示的成员 User Key，切换至该成员。管理员也可按其权限管理资产。通过 Agents 管理、任务看板自行建选 Agent 和任务，无需预挂载。推荐日常使用独立成员。不同用户应分别登录，不能共享管理员或服务密钥。
7. **桌面附加步骤**。按 [网关说明](gateway/README.md) 安装网关。先以准备使用的 TDAM 账号打开“Agents 管理 → Session 默认配置 → 设置默认/修改”，选择可访问的 Team、Agent、Task（含面板允许的默认任务）并保存。由官方 Proxy 按用户解析。变更后请新开对话。原有会话不能自动换绑。标准客户端也可按 [原版说明](https://github.com/TencentCloud/TencentDB-Agent-Memory/blob/0854b0694f43bbcfc20496f7730b50a9f42c702a/agents/README.md) 使用配置了独立上游的 8096。
8. 正常日用只需启动已停止的服务及所需网关。需要退出时先完成工作，关桌面和 CLI，运行 gateway\Restore-Desktop.cmd，再从开始菜单打开。网关随恢复退出，也可运行 Stop-Gateway.cmd。最后可运行 desktop\Stop.cmd，保留数据。不要执行 down -v。

## 模型与费用

desktop\models.example.json 是公开的空模板。真正使用的是 <Data>\desktop\models.json。三组设置相互独立，启用时填写 enabled 为 true、url 为 OpenAI 兼容服务基础地址（含必要路径如 /v1）、model 为实际模型名、key 为本人授权的该服务密钥。仅允许 HTTPS 或本机 Docker Desktop 的 http://host.docker.internal:端口/v1。无认证的本地服务可填写其文档允许的非秘密占位值。先确认服务确实使用本地模型且无需公网暴露。首次全部关闭，未配置的服务不自动借用其他额度。变更后仅停止并重启本安装。

- memory 供 Core 做语义抽取、整理、Skill 等内部任务，promptMode 可选 code 或 chat。默认无 embedding，按上游 SQLite、BM25 和原版调度参数。未开启模型仍可写 L0 并检索已有资产；未生成 L1 时不能承诺语义召回。
- hub 供 Wiki、Knowledge 等后台生成使用。proxy 面向标准客户端独立模型请求，使用原版上游 URL 和 Key，实际模型还取决于客户端和面板路由。未配置时 8096 无可用模型上游。面板中的模型分组可能影响标准路由，勿把桌面专用链路改为公共上游。
- 上述托管服务可分别计费，消耗对应 API 余额；本地模型占用本机算力。TDAM 本机 HTTP 调用没有额外按次收费。桌面主推理遵守官方 ChatGPT 服务资格和用量，记忆注入增加上下文。拒绝即停，无付费回退。Docker 和网络环境另行遵守相应服务条款。
- 私有配置和渲染的服务文件可能包含明文 API 密钥，Docker 管理员可访问容器参数和数据。整包仅供可信单用户主机，本地多用户需各自隔离 Windows 账户。不要提交 Data、运行日志或任何个人数据。

## 并存、回退和验收

先在 Docker Desktop 记下原来运行的应用及容器状态。在维护窗口仅停止占用四个默认端口的旧容器，保留容器与全部数据卷。不能停旧服务时只安装和检查，不启动。桌面网关另需 18443，其他旧网关先用其本身的恢复脚本退出。恢复旧服务时先恢复桌面、停止本包，再在 Docker Desktop 按原次序启动原先运行的 Core、Hub、Proxy。目录副本不是数据卷备份。若此前曾在同一浏览器使用相同地址，使用独立浏览器配置文件登录新面板，避免混用登录状态。
首次日用检查：新聊天输入一条无敏感信息的真实任务，检查回答、目标任务参与、面板 L0 归属和远程连接。仅在启用了提取并看到有来源的 L1 后再用新对话按主题询问。HTTP 200、注入块和流结束都不等同于入库。无须导入旧数据。
本包安装前完成静态语法、镜像和模板检查、合成协议及空白/已有文件回滚检查。未在已有环境上替换生产服务，首次真实安装与新用户全链路有待现场验收。上游部署细节见 [INSTALL_CN.md](https://github.com/TencentCloud/TencentDB-Agent-Memory/blob/0854b0694f43bbcfc20496f7730b50a9f42c702a/INSTALL_CN.md)，本包 Windows 入口优先按本文执行。
