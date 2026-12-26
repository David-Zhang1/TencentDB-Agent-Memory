# TencentDB-Agent-Memory-Codex-Desktop · Codex 订阅（本地自建网关）

本组件是本项目独立的 Windows 适配代码，源自已实测的第一方登录网关和 V2 信任包。参考 [官方连接网关](https://learn.chatgpt.com/docs/enterprise/connect-to-a-gateway)、[官方证书变量](https://learn.chatgpt.com/docs/config-file/environment-variables) 和 [远程连接](https://learn.chatgpt.com/docs/remote-connections)。不由 OpenAI 或腾讯维护。组织部署文档不保证所有个人计划、地区或功能可用。每次遵守真正的服务端授权。没有 OAuth 转存、Orbit 身份借用或通用订阅 API。

## 单独安装

- Windows 普通用户，Node 26+、可在 PATH 调用的 OpenSSL 3、PowerShell、Docker Desktop Linux 模式。通过 [官方桌面](https://chatgpt.com/download/) 登录用户自己的 ChatGPT 并确认 Codex 可用，已有正常登录可复用，无需重新登录。不要向脚本输入 OpenAI 登录信息。必须由本人在官方客户端完成必要的登录、工作区选择或批准。
- 双击 Install-Gateway.cmd 建立私有配置，Configure-Gateway.cmd 可编辑。可独立放置本目录，settings.json 中 installation 指向配套已安装的 desktop 文件夹（默认相对路径 ../desktop，允许绝对路径）。请仅指向受信任的本地安装，网关将加载该目录的 instance.mjs。Check-Gateway.cmd 做离线检查。启动前确保该安装服务正在运行，并已完成面板 Session 默认配置。
- Start-Gateway.cmd 负责监听和生成临时 TLS、配置，默认仅 https://127.0.0.1:18443/backend-api/codex 。用户输入匹配成员的 TDAM User Key（隐藏），看到 GATEWAY READY 后先退出 ChatGPT 与 CLI。输入 APPLY 只用本次，或 SAVE 同时用 Windows 当前用户 DPAPI 保护并保存 TDAM 密钥。已保存则只需 APPLY。确认即同意该窗口内全部符合条件的新聊天写入所选 TDAM 实例及使用相应官方额度。重开桌面，确认 TDAM Codex Desktop · ChatGPT，正常新建对话输入，无前缀。到期或关闭必须恢复。登录/服务端拒绝时停止，不替换账号或请求。
- 退出时关桌面和 CLI，Restore-Desktop.cmd 还原原始配置，原本没有 config.toml 也可以恢复为空。Stop-Gateway.cmd 只通知独立网关停止，不修改桌面配置，不能替代恢复。异常退出也要恢复。若 HOLD，保留现有备份与状态文件，不覆盖改过的 .env。安装期间不碰 Codex。APPLY 时临时替换全部配置，原文件按原样改名保管；原有项目配置、插件、MCP 和偏好不保证全部延续。存在其他切换标记或 .env 时拒绝覆盖。应用默认沙箱和 on-request 审批始终生效。
- settings.json 中 profile 是任意本地配置标签，和角色名无关。按安装标识与 profile 区分凭据。多人不要共用 Windows 用户。更换身份时先恢复，再更换标签和面板登录，并在新启动时输入相应 User Key。scope 默认 []，Proxy 根据面板当前用户的 Session 默认配置选用 Team、Agent 和 Task；可填三个实际 ID 作 headerAutoSelect 备用，账户默认优先。若选择无效或要求交互表单，请回面板设置，桌面入口不会代答。打开新对话使用新作用域。
- proxy 留空按进程 TDAM_DESKTOP_PROXY 或 Windows 当前回环系统代理自动发现；可填 direct 或 localhost:端口。openssl 可填可执行文件路径，或设 TDAM_DESKTOP_OPENSSL。JSON 路径推荐使用正斜杠。每次生成短期本机 CA，合并 Windows 已可信的公开根供本次 SSL_CERT_FILE 使用，不安装根，不关闭 TLS。证书有效期约一天，长时间使用需先恢复后重新启用。不要在启用期间切换原生登录身份。

## 边界与文件

work.mjs 处理登录网关目录、Responses HTTP/SSE 和已接入会话 compact，官方推理目标固定 https://chatgpt.com/backend-api/codex。provider.toml.example 采用 requires_openai_auth，独立本地网关口令只写临时环境。desktop/proxy.yaml.in 使用原版 upstream.url=http://bridge:9000/v1 和独立 upstream.apiKey，指向内部桥。桌面认证仅由主机网关送官方。网关经 stdin 将用户当前文字与独立 TDAM 身份交给 desktop/bridge.mjs，由它调用隔离 Proxy 的 /codex/default/responses，Proxy 校验权限并注入，再通过私网桥接回本次桌面请求。官方响应事件同时送回桌面和 Proxy。桥不拥有订阅凭据，也不对外提供推理。desktop/standard.yaml.in 面向 8096 的普通客户端独立配置，不能将该端口当作订阅服务。勿把本机 18443 填回 Proxy 上游形成循环。

仅支持启用后新建且能识别时间的 UUIDv7 会话，禁止续跑旧线程或自动迁移。恢复正常桌面后再继续旧任务。当前轮文字和初次响应流（可能含工具参数）归档，召回资料会进入官方输入。保留工具和 Plan 字段，工具后续及压缩仅走官方，不保证工具执行结果、所有附件、子 Agent、并发和最终多步答案归档。自动后台整理请求、未识别的请求、交互式 mem 命令和旧线程不开放。详见 work-policy.mjs、work-aux.mjs。使用后独立核验面板记录和远程连接。不得分享 Data 文件夹、生成的日志或证书。


本组件须同时保留产品根的 data-paths.mjs。网关状态在外部 <Data>\gateway，安装位置仍相对于网关源码文件夹解析。参见 [数据目录与兼容说明](../README-WINDOWS.md)。
