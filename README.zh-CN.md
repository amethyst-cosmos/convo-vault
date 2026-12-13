<p align="center">
  <img src="docs/images/banner.zh-CN.svg" alt="Convo Vault，聊天导出工具：把 ChatGPT、Grok、Gemini 的对话变成真正属于你的本地知识包" width="100%">
</p>

<p align="center">
  <img alt="version" src="https://img.shields.io/badge/version-0.17.18-6d4aff?style=flat-square">
  <img alt="Chrome MV3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285f4?style=flat-square">
  <img alt="Node" src="https://img.shields.io/badge/Node-%E2%89%A5%2020-3c873a?style=flat-square">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue?style=flat-square"></a>
  <img alt="agents" src="https://img.shields.io/badge/Agent-Claude%20%7C%20Codex%20%7C%20MCP-d97706?style=flat-square">
</p>

<p align="center">
  <a href="README.md">English</a> · 简体中文
</p>

<p align="center">
  <a href="#推荐配合-ego-lite-使用">推荐：ego lite</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#它能做什么">它能做什么</a> ·
  <a href="#导出的内容">导出的内容</a> ·
  <a href="#命令行">命令行</a> ·
  <a href="#安全与隐私">安全与隐私</a> ·
  <a href="CHANGELOG.zh-CN.md">更新日志</a>
</p>

当前版本：`0.17.18`

**Convo Vault 是一个聊天导出工具，可以把 ChatGPT、Grok、Gemini 的对话导出成你自己的文件夹。** 一段重要的 AI 长对话里，常常混着代码、表格、图片、文件和一大段思考过程。手动复制太痛苦，丢给在线转换工具又不放心。

Convo Vault 在本机导出你已登录的对话，提供 Markdown、PDF、JSONL、图片和结构化记录。把对话链接或包含地址栏的截图交给 Agent 即可。法语、西班牙语、英文和混合语言都保留原文。

打开 `*.decision-path.md` 可以看出一轮答复怎样展开。它按顺序整理平台留下的进度说明、思考摘要和工具结果，并链接到原始事件。每个网站和每条答复的覆盖范围可能不同。

## 推荐配合 ego lite 使用

> [!TIP]
> **想要最顺手的体验，就用 [ego lite](https://lite.ego.app/) 来跑 Convo Vault。** 不用装扩展，不用开开发者模式，什么都不用点。在 ego lite 里登录一次聊天网站，之后对 Agent 说一句“把这个对话导出来”就够了。

ego lite 是一个允许本地程序操作网页的 Chromium 浏览器。Convo Vault 借助这一点，直接在你已登录的聊天页面里运行导出程序，于是其他浏览器必须手动完成的那一步（加载未上架的扩展）就省掉了。两种方式导出的文件完全相同。

| | ego lite（推荐） | Chrome、Edge、Brave |
| --- | --- | --- |
| 浏览器扩展 | 不需要 | 手动加载一次（开发者模式、加载已解压的扩展程序） |
| 第一次使用 | Agent 安装 Convo Vault，你登录聊天网站 | Agent 安装 Convo Vault，你加载扩展并登录 |
| 更新之后 | 立即运行新版本 | 扩展自动重新加载 |
| 导出结果 | 同样的文件夹 | 同样的文件夹 |

导出网页时，命令行和 Skill 会优先使用已安装的 ego lite；也可以用 `--browser ego` 明确指定。Chrome、Edge、Brave 装好扩展后照常可用。

## 支持的聊天网站

| 聊天网站 | 给它这样的链接 | 怎么读取 | 导出时拿什么核对 |
| --- | --- | --- | --- |
| **ChatGPT** | `chatgpt.com/c/<id>` | 它的对话接口 | 它自己的消息清单，按消息 id |
| **Grok** | `grok.com/c/<id>` | 它的对话接口 | 它的回复树 |
| **Gemini** | `gemini.google.com/app/<id>` | 页面本身，先滚到最上面 | 只能看页面上显示的内容（较弱，会用警告说明） |

各网站使用同一套知识包格式。ChatGPT 和 Grok 可提供已记录的思考摘要和工具活动。Gemini 导出可见问答和图片，按页面内容核对。ChatGPT 支持列出项目对话，以及按需下载附件。

<p align="center">
  <img src="docs/images/agent-demo.zh-CN.svg" alt="对 Agent 说一句话，就得到完整的导出文件夹" width="860">
</p>

## 它能做什么

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>对 Agent 说话</h3>
      在 Claude 或 Codex 里贴链接或发截图，它自己打开页面、导出、整理好文件夹。不用点面板，不用选 Fast 或 Full。
    </td>
    <td width="33%" valign="top">
      <h3>内容不丢</h3>
      以聊天网站自己的消息清单为准逐条核对（ChatGPT、Grok；Gemini 只能核对页面上显示的内容，并会说明），缺一条就拒绝导出并说明原因。图片、引用、平台提供的思考记录和生成式界面按各网站的可用能力保存。
    </td>
    <td width="33%" valign="top">
      <h3>全部在本机</h3>
      渲染服务只监听 <code>127.0.0.1</code>，导出任务只能由扩展或本地程序认领（网页不行），不用任何在线转换服务。你的 Cookie、令牌和密码不会交给 Agent。
    </td>
  </tr>
</table>

## 快速开始

### 一、让 Agent 替你装

在 Claude Code、Claude 桌面版的 Code 标签或 Codex 里发这一句：

```text
请帮我安装 https://github.com/amethyst-cosmos/convo-vault ，按仓库里的 INSTALL.md 操作（有中文版 INSTALL.zh-CN.md），装到 ~/convo-vault。
```

Agent 会克隆项目、安装依赖、构建扩展、安装 skill，并运行检查。

### 二、准备浏览器

**ego lite（推荐）：只需登录。** 在 [ego lite](https://lite.ego.app/) 里登录你的聊天网站（ChatGPT、Grok 或 Gemini）。浏览器里什么都不用装，Convo Vault 会自己选用 ego lite（也可以加 `--browser ego`）。

**Chrome、Edge 或 Brave：加载一次扩展。** 这些浏览器不允许程序自动安装未上架的扩展，所以这一步要手动：

1. 打开扩展页面（`chrome://extensions`、`edge://extensions` 或 `brave://extensions`），开启右上角“开发者模式”
2. 点“加载已解压的扩展程序”，选择 `~/convo-vault/dist/convo-vault-extension`
3. 在这个浏览器里登录你的聊天网站（ChatGPT、Grok 或 Gemini）

**生成 PDF** 需要本机安装 Chrome、Edge、Brave 或 Chromium，即使用 Ego Lite 读取对话也是如此。CLI 加 `--no-pdf` 可仅导出 Markdown 和结构化数据。运行 `node cli/convo-vault.mjs doctor` 可检查浏览器是否被识别。

### 三、开始用

重开一个会话，然后说：

> 把这个对话导出来：https://chatgpt.com/c/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

Grok（`https://grok.com/c/…`）和 Gemini（`https://gemini.google.com/app/…`）的链接用法完全一样。

或者发一张对话截图，说“帮我把这段对话完整下载下来”。Agent 会从截图的地址栏读出链接。导出的文件夹在 `~/Downloads/convo-vault/`。

<details>
<summary><b>不想让 Agent 装？手动安装</b></summary>

<br>

从 [Releases](https://github.com/amethyst-cosmos/convo-vault/releases) 下载 `convo-vault-<版本>.zip` 解压，或者克隆仓库，然后：

```bash
node cli/convo-vault.mjs setup     # 装依赖、构建扩展、安装 skill，并打开扩展页面
node cli/convo-vault.mjs verify    # 加载扩展后运行，确认浏览器里的扩展有响应
```

需要 Node 20 或更新版本。

</details>

### 哪些环境能用

| 环境 | 支持 | 方式 |
| --- | :---: | --- |
| Claude Code、Claude 桌面版的 Code 标签、Codex | ✅ | skill，`setup` 自动安装 |
| Claude 桌面版的普通聊天 | ✅ | `node cli/convo-vault.mjs mcp install`，在聊天里发链接或截图 |
| Cursor 等支持本地 MCP 的客户端 | ✅ | 把 `node cli/convo-vault.mjs mcp config` 输出的配置复制到客户端 |
| claude.ai、ChatGPT、Grok、Gemini 的网页（含 Agent 模式） | ❌ | 它们跑在云端沙盒里，碰不到你电脑上的浏览器和本地服务 |

## 它是怎么做到不用点的

```mermaid
flowchart LR
    A["你 / Agent"] -->|"export 链接"| B["命令行"]
    B -->|"创建任务"| C["本地渲染服务<br/>127.0.0.1"]
    B -->|"打开对话页"| D["ego lite 或浏览器里的扩展<br/>用你已登录的聊天网站"]
    D -->|"认领任务，抓取，完整性检查"| D
    D -->|"提交对话和图片"| C
    C -->|"渲染 Markdown / PDF / 数据"| C
    C -->|"zip"| B
    B -->|"解压成文件夹"| A
```

- 命令行在本地渲染服务里创建一个任务，再打开 `chatgpt.com/c/<id>#convo-vault-job=<任务 id>`
- 扩展（在 ego lite 里是命令行在页面中运行的同一份代码）认领任务，用页面里已登录的会话抓取对话，通过完整性检查后交给渲染服务，完成后自动关掉标签页
- 抓取不完整时任务会失败并说明缺了什么，不会静默导出残缺内容

skill 是自成一体的文件夹 `skills/convo-vault-skill`，可以复制到任何地方，或运行 `node cli/convo-vault.mjs skill install --dir <文件夹>`。启动脚本会查找已安装的程序。若找不到，请先按[安装说明](INSTALL.zh-CN.md)验证并安装程序。

### 分发入口

- [GitHub Releases](https://github.com/amethyst-cosmos/convo-vault/releases/latest) 提供带版本号的便携安装包、独立 Skill ZIP、SHA-256 校验文件和桌面 MCP 安装包。
- [skills.sh](https://www.skills.sh/amethyst-cosmos/convo-vault/convo-vault) 收录本仓库的 Agent Skill，可用 `npx skills add amethyst-cosmos/convo-vault --skill convo-vault` 安装。
- [ClawHub](https://clawhub.ai/violet-amethyst/skills/convo-vault) 提供 OpenClaw 的安装入口，目录里的 Skill 版本独立于 Convo Vault 程序版本。
- [Agensi](https://www.agensi.io/skills/convo-vault-chat-exporter) 提供纯文字版 Agent Skill，指导 Agent 使用校验过的便携 ZIP 安装。
- [官方 MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.amethyst-cosmos%2Fconvo-vault) 收录 `io.github.amethyst-cosmos/convo-vault`，指向 GitHub 上带版本号的本地 MCP 安装包。

在 Ego Lite 中登录聊天网站即可免扩展导出。Chrome、Edge、Brave 首次使用需手动加载一次扩展。

### Grok

Grok 的对话用法一样：把 `https://grok.com/c/<id>` 链接给 Agent，或运行 `node cli/convo-vault.mjs export https://grok.com/c/<id>`。扩展用浏览器里已登录的会话读取 Grok 自己的对话接口（不要令牌、不滚动页面），导出前核对每条消息是否都取回。PDF 和数据文件的样式和 ChatGPT 的导出一致，只是名称标成 Grok；Grok 提供的思考步骤、搜索和工具调用按顺序写入轨迹，JSON 保留平台记录的完整工具参数，回答里的引用保留为脚注。

图片（Grok 生成的和你上传的）会下载进导出包；其他附件只列出名称。Grok 暂不支持：下载附件、`list` 和 `--project`。有重新生成的回答时导出最新的分支，并说明跳过了几个备选回答。多个 Grok 链接在同一个 grok.com 标签页里依次导出，ChatGPT 和 Grok 的链接混在一起时每个网站一个标签页。

### Gemini

Gemini 的对话也可以：把 `https://gemini.google.com/app/<id>` 链接给 Agent。Gemini 没有扩展能调用的对话接口，所以读的是页面本身：扩展把对话滚到最上面，直到不再出现更早的内容，再把每条回答的 HTML 还原成 Markdown（列表、表格、带语言的代码、公式、链接），导出同样的导出包，名称标成 Gemini。多个 Gemini 链接各开一个标签页，依次导出。

如实说明的限制：Gemini 不告诉你一个对话有多少条消息，所以核对只能看页面上显示的内容（每个提问都有回答、没有还在生成的回答、加载时没有丢轮次），导出时会用警告说明。图片（包括 Gemini 生成的）会从页面里读出来嵌进导出包；如果页面不让脚本读取某张图，它会以链接出现，导出时会说明有几张。折叠的思考面板、来源标签和附件不会导出（页面上有附件名时会列出名称）。这是三个网站里最脆弱的一个：Gemini 改版就可能失效。

## 导出的内容

每次导出得到一个文件夹，同时保留 `.zip`。

| 文件 | 内容 |
| --- | --- |
| `*.md` | 可读的 Markdown 档案，引用是可点击的脚注 |
| `*.pdf` | 本地渲染的 PDF，排版接近聊天页面；生成式界面、公式、Mermaid、图表都静态绘制 |
| `*.summary.md` | 摘要索引 |
| `*.messages.jsonl` | 逐条消息，适合检索和 RAG |
| `*.qa-pairs.json` | 问答配对 |
| `*.topics.json`、`*.entities.json` | 话题索引；链接、文件名、日期等实体线索 |
| `*.agent-trace.json` | 按顺序保存平台提供的思考摘要、工具活动与来源，并报告每条对话的轨迹覆盖情况 |
| `*.agent-trace.md` | 同一份记录的可读版，长输出截断并指向 JSON |
| `*.decision-path.md` | 按回答分段查看思路怎样展开，点击进度说明、思考摘要和工具事件编号回到完整轨迹 |
| `*.assets.manifest.json` | 图片和附件的来源、存储方式与降级原因；已下载文件的大小和 SHA-256 |
| `assets/files/` | 仅 `--files` 或 `--files-kind` 时有：对话里上传和生成的 Word、PDF、zip 等文件 |
| `*.payload.json`、`*.conversation.json`、`*.data.json` | 完整导出数据和对话元数据，可用于重新渲染 |

**导出标签语言。** 思考路线的标题和提示支持英文、简体中文、繁体中文、日文、韩文、西班牙文、法文、德文、葡萄牙文、阿拉伯文和印地文。单次可用 `--locale fr-CA` 指定标签，Agent 和 CLI 的长期偏好可用 `setup --locale fr-CA` 保存。自动模式优先使用聊天界面或浏览器的语言，再用上次成功的 CLI 导出标签语言作为后备。缺少对应译文的标签使用英文。包内分别记录标签语言和已知的对话语言，对话正文和轨迹保留各自的原文。

## 命令行

运行 `npx skills add amethyst-cosmos/convo-vault --skill convo-vault` 可以安装通用 Agent Skill。支持桌面安装包的 MCP 客户端可以使用 [GitHub Releases](https://github.com/amethyst-cosmos/convo-vault/releases) 上的 `.mcpb`。网页导出需要在 Ego Lite 里登录聊天网站，或使用已加载 Convo Vault 扩展并登录的浏览器。

```bash
node cli/convo-vault.mjs export https://chatgpt.com/c/<id>         # 链接（ChatGPT、Grok、Gemini）或 ChatGPT 的对话 id 都行
node cli/convo-vault.mjs export <链接> --out ./archive             # 指定保存位置
node cli/convo-vault.mjs export <链接> --browser ego              # ego lite：不需要扩展
node cli/convo-vault.mjs export <链接> --browser "Microsoft Edge"
node cli/convo-vault.mjs export <链接1> <链接2> <链接3>             # 一次导出多个，只开一个浏览器标签页
node cli/convo-vault.mjs list --project "Research"                  # 查看项目里有哪些对话（id、日期、标题）
node cli/convo-vault.mjs export --project "Research"                # 导出项目里的所有对话
node cli/convo-vault.mjs export <链接> --files-kind generated    # 只下载 ChatGPT 生成的附件（或 uploaded：只下载你上传的）
node cli/convo-vault.mjs export --project "Research" --files-for "发票,报告"   # 只有标题含“发票”或“报告”的带附件
```

| 命令 | 作用 |
| --- | --- |
| `setup` | 安装依赖、构建扩展、安装 skill |
| `list` | 列出对话（最近的，或 `--project 名称` 里的）；`--json` 输出数据 |
| `verify` | 确认浏览器有响应（ego lite 或扩展） |
| `doctor` | 自检：依赖、扩展构建、浏览器、skill |
| `doctor --debug-pack [--from EXPORT.zip]` | 保存可分享的诊断 ZIP，可选附加导出统计 |
| `update` | 拉取最新版本、重新安装并重新加载扩展（git 克隆） |
| `reload` | 重建后让扩展自己重新加载（ego lite 不需要） |
| `skill install` | 重新安装 Claude 和 Codex 的 skill |
| `mcp install` / `mcp config` | 给 Claude 桌面版聊天安装 MCP；打印其他客户端的配置 |
| `backend start` / `stop` / `status` | 本地渲染服务；导出时自动启动，空闲两分钟后自动退出，不用手动关 |

其他选项：`--files` 同时下载对话里上传和生成的文件（默认不下，Agent 会先问你一次），`--files-kind generated|uploaded` 只下载其中一边（单独使用时对所有对话生效；你对 Agent 说“只下载 GPT 生成的附件”它就会用这个），`--no-pdf` 只导出数据，跳过 PDF（更快，不需要无头 Chrome），`--no-extract` 只要 zip，`--keep-tab` 导出后不关标签页，`--allow-incomplete` 允许导出不完整的抓取（默认拒绝）。第一次导出会先试 ego lite（如果装了），再依次尝试已安装的 Chrome、Edge、Brave，并记住响应了的那个。

## 不用 Agent 时

扩展默认只是一个连接器：导出由 Agent 或命令行发起，弹窗里没有要点的东西。想自己手动导出的话，点浏览器工具栏的 Convo Vault 图标，打开 **Manual controls**（手动控制）。这个选择会被记住，不管开不开，Agent 都照样能发起导出。

打开手动控制后，打开对话（ChatGPT、Grok 或 Gemini），按 **Export this conversation**。它会导出整段对话，没有选择消息这一步。需要先启动本地渲染服务：`node cli/convo-vault.mjs backend start`，或在弹窗里点 **Copy Start**。

## 它怎么读取对话

ChatGPT 和 Grok：Convo Vault 读的是网站自己的对话接口，也就是页面画出来的那份数据。它不会滚动或点击页面，所以很长的对话几秒就读完，标签页放在后台也行。读完后会对照网站的消息清单（ChatGPT 按消息 id，Grok 按回复树），缺任何一条都会拦截并说明。Gemini 没有这样的接口，所以读的是页面本身，并且要先滚动（见上面的 Gemini 一节）。

ChatGPT 和 Grok 的轨迹按顺序保存平台提供的思考摘要与工具活动。Grok 保存的搜索和打开网页操作会关联到对应的结果。上传和生成的 ChatGPT 文件列在清单里，需要时可通过 `--files` 下载。

在 Gemini 正生成回复的标签页启动导出，可以把「正在搜索网络」等可见状态保存成带时间的进度记录。导出会等待回复完成。同一回答仍保留在原标签页时，再次导出可以复用已记录的进度。刷新页面会清除这些记录。启动前已消失的状态和独立思考面板里的内容无法通过这种方式恢复。

Grok 会核对当前对话页上的消息 ID 和接口返回的回复树。若接口尚未同步，请等回复完成后重试。轨迹会标出 Grok 提供的引用和正文中能匹配本轮返回来源的链接。

使用 Ego Lite 时，把 `CONVO_VAULT_EGO_SPACE` 设为当前 Agent 管理的 Space 编号，再加 `--browser ego` 导出单个对话链接。CLI 会复用匹配的标签页，让该页继续生成回复。`list`、`verify` 和项目导出各自打开任务标签页。

## 安全与隐私

分发软件时，请使用当前版本的发布包。安装后的 Skill 说明使用主目录变量或相对路径。本机配置、日志和个人归档应单独保管。分享导出结果前，请检查原始对话链接、正文、命令和附件。重命名 ZIP 不会隐藏这些内容。

- Convo Vault 只读取当前打开的聊天页面（chatgpt.com、grok.com 或 gemini.google.com），通过扩展，或在 ego lite 里直接读取；不使用任何远程转换服务
- PDF、Markdown 和 zip 都在本机生成；运行时数据放在 `.convo-vault/`，不会进 Git
- 渲染服务只监听 `127.0.0.1`，请求要带令牌；没有令牌时，带浏览器 Origin 的请求会被拒绝
- 自动导出任务用 192 位随机 id 标识，只能被扩展或本地程序（ego lite 驱动）认领一次，网页不能认领，令牌在认领时直接交给认领方，不经过网页
- 创建任务和读取结果只接受不带浏览器 Origin 的本机请求，并校验 Host，网页和 DNS 重绑定调用不了
- Agent 不需要也拿不到你的聊天登录状态，扩展用的是浏览器里已登录的会话

## 多语言与输出类型

对话内容按 Unicode 原文保留：中文、英文、西语、意大利语、日语、韩语、阿拉伯语、希伯来语和混排都能导出，不翻译。

PDF 是给人看的阅读档案，JSON 和资源清单是给机器和恢复用的证据档案。公式、Mermaid、简单图表、代码、表格、图片和 ChatGPT 的生成式界面尽量静态渲染；视频、音频、交互卡片用清晰的卡片降级，并在 JSON 里记录 `kind`、`renderStatus`、`degraded` 和原因，内容不会静默丢失。

## 开发

```bash
npm test                  # 全部测试
npm run check             # 语法与 JSON 校验，并确认内容脚本能构建
npm run build:extension   # 生成 dist/convo-vault-extension 和 zip
npm run package           # 生成 dist/convo-vault-<版本>.zip 发布包
```

- 扩展源码在 `extension/`，内容脚本由 `npm run build:extension` 从 `extension/content/index.js` 和各模块生成，输出到 `dist/convo-vault-extension`
- 发布：运行 `npm run version:set -- X.Y.Z`，它会把版本号写进所有用到它的文件（并在两份 CHANGELOG 里加一个空条目）；补写两份 CHANGELOG，合并后推送 `vX.Y.Z` 标签，GitHub Actions 会检查、测试、打包并创建 Release

## 更新日志

完整历史见 [CHANGELOG.zh-CN.md](CHANGELOG.zh-CN.md)，英文版见 [CHANGELOG.md](CHANGELOG.md)。
