[English](README.md) · [简体中文](README.zh-CN.md)

# WhatTheIgnore

> 看清 Git 为什么忽略这个文件。

[![CI](https://github.com/KanadeK/what-the-ignore/actions/workflows/ci.yml/badge.svg)](https://github.com/KanadeK/what-the-ignore/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/KanadeK/what-the-ignore/actions/workflows/pages.yml/badge.svg)](https://github.com/KanadeK/what-the-ignore/actions/workflows/pages.yml)
[![MIT License](https://img.shields.io/github/license/KanadeK/what-the-ignore)](LICENSE)

**在线演示：** [kanadek.github.io/what-the-ignore](https://kanadek.github.io/what-the-ignore/)

WhatTheIgnore 是一个本地优先的 `.gitignore` 可视化调试器。它会展示路径匹配过的每条规则、最终决定来自哪个文件和哪一行，以及否定规则为何可能被父目录阻止；整个过程不上传你的项目。

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/screenshot-light.png">
  <img src="docs/assets/screenshot-dark.png" alt="WhatTheIgnore 三栏界面，当前选中被父目录阻止的否定规则" width="1440">
</picture>

## 为什么选择 WhatTheIgnore？

Git 忽略规则很紧凑，但多条规则组合后的行为并不总是直观。一个路径可能先后匹配多条规则，嵌套 `.gitignore` 会改变作用范围，而当父目录仍被忽略时，`!keep.ts` 无法单独恢复其中的文件。

WhatTheIgnore 把整个判断过程变成可检查的时间线，帮助回答：

- 这个路径匹配了哪个 `.gitignore` 的哪一行？
- 最终状态由哪条规则决定？
- 编辑规则后，哪些路径发生了变化？
- 当前文件树中哪些规则没有匹配，哪些后来被覆盖？
- 否定规则是否被已忽略的父目录阻止？
- `.env.local` 等敏感路径当前是否没有被忽略？

项目目标是提供以 Git 行为为依据的实用调试体验，而不是宣称在所有 Git 实现和环境中都能做到绝对一致。

## 功能

- **四种输入方式：** 直接操作内置示例、粘贴规则与相对路径、选择单个 `.gitignore`，或在支持的浏览器中选择本地项目文件夹。
- **仓库级解释：** 查看每个路径的决定规则、来源文件、行号、人类可读说明和完整匹配时间线。
- **嵌套规则：** 根目录与子目录中的 `.gitignore` 都相对于各自所在目录计算。
- **确定性诊断：** 区分 Active、Matched、Unmatched、Overridden、Blocked negation、Broad rule、Comment 和 Blank 状态。
- **可控建议：** 应用前先查看原因和影响路径；应用后显示影响数量并支持撤销。
- **安全路径处理：** 统一 Windows 与 Unix 分隔符、路径去重、拒绝越界路径，并将单次文件夹分析限制为 25,000 条路径。
- **流畅分析：** 大目录计算在 Web Worker 中执行，提供进度和可恢复的错误处理。
- **聚焦文件浏览：** 支持搜索、按忽略或警告状态筛选、展开文件树，以及按选中规则过滤文件。
- **可移植报告：** 复制或下载更新后的 `.gitignore`，导出 Markdown 或带版本的 JSON 报告。
- **无障碍界面：** 键盘导航、清晰焦点、语义化标签、带文字的状态、屏幕阅读器进度通知和减少动画支持。
- **双语与主题：** 提供 English、简体中文、深色与浅色主题，并保存界面偏好。

## 隐私

**你的文件不会离开当前浏览器。** WhatTheIgnore 没有后端、账号、分析统计、广告或追踪代码。

- 文件夹分析只读取相对路径和 `.gitignore` 内容，不读取其他项目文件内容。
- 应用加载后，核心分析完全在本地执行，不依赖网络。
- 导出报告不包含文件内容或本机绝对路径；是否包含所选根目录名称由用户主动决定。
- `localStorage` 只保存语言、主题和界面偏好，默认不保存规则或文件路径。

如果仓库元数据极为敏感，建议先审查源码并使用本地构建。

## 工作原理

1. 加载示例，或提供 `.gitignore` 文本与仓库相对路径集合。
2. 输入层统一路径分隔符、去除重复项、拒绝 `..` 越界路径，并在选择文件夹时发现嵌套 `.gitignore`。
3. 仓库级适配层按照来源顺序和目录作用域计算规则；大规模文件夹分析在 Web Worker 中运行。
4. 界面根据结构化结果生成最终状态、匹配时间线、诊断、修复建议和导出报告。

规则判断与诊断不使用 AI。

## 支持的 `.gitignore` 行为

v0.1.0 分析所选仓库内的 `.gitignore` 文件，覆盖调试中最常见的行为：

| 范围   | 行为                                                                           |
| ------ | ------------------------------------------------------------------------------ |
| 行解析 | 空行、注释、转义的 `\#` 与 `\!`、以 `!` 开头的否定规则，以及尾部空格和转义空格 |
| 模式   | `*`、`?`、字符范围、`**`、仅目录模式，以及包含或不包含斜杠的模式               |
| 作用域 | 根路径锚定、根与嵌套 `.gitignore`，嵌套规则相对于来源目录生效                  |
| 决策   | 按顺序处理多次匹配、最后一条有效匹配决定结果，并标记决定规则                   |
| 否定   | 重新包含规则，以及父目录被排除时无法直接恢复文件的 Git 限制                    |
| 路径   | Unix 与 Windows 分隔符、Unicode 名称、重复路径移除和父目录越界拒绝             |

兼容性测试会创建临时仓库，并用 `git check-ignore -v --no-index` 对比代表性案例。Git 仍是最终依据；涉及真实提交时，请在目标仓库中验证：

```bash
git check-ignore -v path/to/file
```

## 已知限制

- v0.1.0 只读取仓库内的 `.gitignore`，不会自动读取用户全局忽略文件或 `.git/info/exclude`。
- 浏览器不检查真实 Git index，因此无法知道路径是否已经被跟踪。`.gitignore` 不会自动停止跟踪已有文件；需要时请使用 `git rm --cached <path>`。
- 分析结果对应当前提供的路径快照，不会持续监听本地文件夹变化。
- 文件夹选择依赖浏览器的目录选择能力；不支持时仍可使用粘贴模式和单独选择 `.gitignore`。
- 为保持页面响应，单次分析最多处理 25,000 条路径。
- 符号链接目标、权限和文件内容等文件系统元数据有意排除在分析模型之外。
- 匹配过程是确定性且区分大小写的；兼容性基准使用 Ubuntu 上 `core.ignoreCase=false` 的 Git。大小写不敏感的仓库或文件系统设置可能得到不同结果。
- 格式异常的模式仍会保留以便诊断；如果维护中的解析依赖拒绝该模式，它会被视为不匹配。
- 其他 Git 配置与不同平台的文件系统行为也可能影响少数特殊情况。发布前请用 `git check-ignore -v <path>` 验证关键结果。

## 本地开发

前置条件：Node.js 24.18.0（Node 24 LTS）、npm 和 Git。

```bash
git clone https://github.com/KanadeK/what-the-ignore.git
cd what-the-ignore
npm ci
npm run dev
```

Vite 开发服务器使用根路径 `/`。安装端到端测试使用的浏览器：

```bash
npx playwright install chromium
```

## 测试

| 命令                    | 用途                                                  |
| ----------------------- | ----------------------------------------------------- |
| `npm run check`         | ESLint、格式检查、严格类型检查、Vitest 测试与生产构建 |
| `npm run verify`        | `npm run check` 的别名；Playwright E2E 仍需单独运行   |
| `npm run test`          | 单元与集成测试                                        |
| `npm run test:git`      | 对比本机 Git 可执行文件的兼容性测试                   |
| `npm run test:coverage` | Vitest 覆盖率报告                                     |
| `npm run test:e2e`      | Playwright 桌面端与移动端端到端测试                   |
| `npm run lint`          | ESLint                                                |
| `npm run format:check`  | Prettier 验证                                         |
| `npm run typecheck`     | TypeScript 项目检查                                   |
| `npm run build`         | 类型检查并生成生产构建                                |

Git 兼容性测试要求 `PATH` 中存在 `git`。Playwright 测试要求 Chromium；CI 会同时安装浏览器及其 Linux 系统依赖。

## 部署

生产构建使用项目 Pages 地址所需的 `/what-the-ignore/` base path：

```bash
npm run build
npm run preview
```

产物位于 `dist/`。[Pages 工作流](.github/workflows/pages.yml)会在推送到 `main` 或手动触发时构建并部署该目录。请在仓库设置中把 Pages 来源选择为 **GitHub Actions**。工作流使用 `github-pages` environment，并只授予部署所需的 `pages` 与 `id-token` 权限。

构建命令本身不会执行任何部署。

## 参与贡献

请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，了解环境设置、测试、隐私和 Pull Request 要求。参与项目需遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)，安全漏洞请按照 [SECURITY.md](SECURITY.md) 私下报告。

导出 JSON 的稳定契约记录在 [docs/report-schema.md](docs/report-schema.md)。

## 路线图

以下内容只是 v0.1.0 之后版本的候选方向，不是当前功能或实现承诺：

- 可选地比较其他 Git 排除来源
- 显式输入已跟踪文件，或提供安全的 Git index 辅助工作流
- 经过隐私审查、便于共享的更多报告视图
- 更多语言和更大的兼容性案例集

欢迎提出能够保持纯本地模型的功能建议。

## 许可证

WhatTheIgnore 使用 [MIT License](LICENSE) 开源。
