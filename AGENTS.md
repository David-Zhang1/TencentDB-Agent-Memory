# Codex Desktop 贡献与协作

本文件补充 [贡献指南](CONTRIBUTING_CN.md) 和 [Contributing](CONTRIBUTING.md)。保留上游目录、许可证及各子目录更具体的指导。若本地设有项目附加约定，可通过 `git rev-parse --git-common-dir` 定位公共 Git 目录，开始工作前一并查阅其下的 `info/AGENTS.local.md`（如存在）。本地约定不得削弱共享规范。解压发行包或没有该文件时直接遵守本指南。

## 分支和提交

- 先检查当前分支、目标仓库、基线和工作区状态。上游通常以 `feat/server_team` 为目标，遵循维护者最新要求。从目标分支创建独立的功能或修复分支，例如 `feat/codex_desktop`、`fix/desktop_data`。
- 并行任务使用独立 worktree 和分支，明确各自负责的文件。工作树共享 Git 配置和引用，避免重置他人的变更。开发、测试和日用部署分开，测试使用独立外部数据目录和实例，不复用生产卷。
- 一次提交解决一个问题。遵循上游 Conventional Commits 格式 `type(scope): subject`，例如 `fix(deploy): keep desktop runtime data outside the repository`。正文说明原因、影响、验证和恢复方法。
- 上游要求每个提交附 DCO `Signed-off-by`。贡献者核实贡献权利并同意 DCO 后自行执行 `git commit -s`。不得冒签。DCO 与密码学签名是两项独立检查。按目标仓库规则选择签名方式，确认验证结果后再声称签名有效。
- 向自己的 fork 提交变更，通过 PR 与上游协作。默认不强推，不直接写上游或默认分支。公开前复核全部新增提交的作者信息、DCO、历史和文件差异。

## 数据和安全

- 真实身份、配置、凭据、日志、证书私钥、记忆和运行数据保存在仓库外的数据目录、系统安全存储或独立 Docker 卷。源码仅包含空模板及合成样本。禁止提交真实输入、历史、个人路径、账号资料或秘密。
- 不读取或导出原生登录凭据。遵守官方授权、额度、TLS 验证、工具审批和 TDAM 权限。不得绕过服务拒绝。运行或迁移前明确数据范围、费用及回滚方案。
- 仅用 `git add -- <明确路径>` 暂存已审阅文件。运行 `node scripts/check-staged.mjs` 和 `git diff --cached --check`，再在本机逐项审阅暂存差异。不在聊天或 CI 日志中输出秘密。发现风险先停止发布并按适用流程处置。
- 用 `node scripts/check-staged.mjs --self-test` 做合成检查。可选本地守卫见 `scripts/Install-Guards.ps1`，安装前阅读脚本并检查现有 hooks。pre-commit 检查暂存路径及常见秘密模式，commit-msg 检查标题及 DCO 文本。它们不能覆盖历史、所有敏感内容或签名真实性。忽略规则和协作说明也不能替代权限控制。

## 测试与发布

- 变更应附对应回归。Windows 数据目录测试用 `node test-data-paths.mjs`。网关离线测试在仓库外临时工作目录执行，脚本位置为 `gateway/test-work.mjs`。上游模块按贡献指南测试。区分静态检查、模拟与实际使用，并记录未验证事项。
- 在干净开发副本中运行 `Build-Release.ps1`。审阅 `upstream.sha256` 和发布清单，校验包哈希与目录，排除 Git 元数据、个人规则及运行数据。部署到工作树外，保留旧包和回滚入口，禁止自动导入旧记忆。
