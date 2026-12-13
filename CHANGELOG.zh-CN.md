# 更新日志

[English](CHANGELOG.md)

## 0.17.18

- Gemini 匹配当前对话标题，检查遗漏和未完成的回复，保留同一标签页可见的实时进度。Grok 核对当前对话的回复，并关联搜索来源和引用。
- PDF 正确显示平台名称并改进公式渲染。命令行检查 PDF 浏览器是否可用，按去重后的实际文件统计图片。
- 发布包和 Skill 安装只复制清单内的文件，并检查敏感信息。安装说明使用可移植路径。新增独立 Skill 压缩包及校验文件。
- ChatGPT 生成的视频链接不再计入图片，导出时保留已有的同名文件夹。
- 网页导出限定 HTTPS。Skill 将导入内容视为不可信资料，下载软件前需明确执行安装操作。

## 0.17.6

- 知识包新增思考路线 Markdown，按顺序整理已记录的进度说明、可见思考摘要和工具活动，并链接到原始事件及最终回答。
- 保留对话和轨迹的原文，包括混合语言。思考路线标签语言与来源提供的对话语言分别记录。
- 中英文 README 和安装指南同步说明各聊天平台的覆盖范围、浏览器准备和分发入口。

## 0.17.5（本地开发）

- 思考路线的标题和提示支持多种语言。导出按用户指定或保存的语言、当前界面语言、上次导出语言选择标签，并保留对话和轨迹的原文。

## 0.17.4（本地开发）

- 本地知识包新增思考路线 Markdown，按顺序整理已记录的进度说明、思考摘要和工具活动，可点击事件编号回到完整轨迹，并显示有过程记录的回答数。

## 0.17.3

- 便携 ZIP 内置预构建扩展和渲染依赖。安装可自动验证本地渲染服务，并记住用户选择的安装目录。
- Grok 的思考步骤和工具调用写入结构化轨迹，JSON 保留步骤顺序和平台记录的完整工具参数。
- 轨迹文件显示采集覆盖情况，并说明各网站的范围，包括 Gemini 暂未采集的独立思考面板。

## 0.17.2

- 新增可通过通用安装器和 Skill 目录分发的 `convo-vault` Agent Skill。
- GitHub 发布包新增本地 MCP 安装包，并向官方 MCP Registry 登记版本。

## 0.17.1

- ChatGPT 商品卡片的缩略图会随 ZIP 保存，并显示在 Markdown 和 PDF 中。下载失败会计入图片结果。
- 导出的来源链接会移除内部任务标记。
- `doctor --debug-pack` 生成可分享的诊断 ZIP，包含版本、运行环境和检查状态。加 `--from EXPORT.zip` 可附加导出统计。包内不含聊天正文、图片、文件名、链接或日志。
- Agensi Skill 补充商品图片修复的更新方法，以及可分享的诊断包用法。

## 0.17.0

可以只下载 ChatGPT 生成的附件，或只下载你上传的附件。同时修复了只含一张生成图片的 Gemini 回复被判为没有回复的问题。

- **`--files-kind generated|uploaded`**：`generated` 下载 ChatGPT 生成的文件（`sandbox:` 文件），`uploaded` 下载你上传的文件。单独使用时对所有对话生效；和 `--files-for` 一起用时只对点名的对话生效；只写 `--files` 仍然两边都下。没下载的那一边在清单里记为 `not-requested`，原因是“left out: only generated files were requested”，不算失败；导出的 payload 里的 `fileDownload.kind` 会记录这个选择。
- **Agent**：MCP 的 `export_conversation` 工具增加了 `files_kind` 参数，两份 skill 也写明：用户只要其中一边时用它（比如“只下载 GPT 生成的附件”）。
- **Gemini 只有图片的回复**：Gemini 把生成的图片放在按钮里（点击放大），而 Gemini 读取器会跳过所有按钮，所以只有图片的回复读出来是空的，完整性闸门以“1 个提问没有回复”拦下导出。现在按钮自己的文字仍然丢掉，但按钮里的图片会保留，并和 Gemini 的其他图片一样被绘制并存入。这是在 ego lite 里导出一个真实 Gemini 对话时发现的。
- 测试：下载过滤（只生成、只上传、两边）、被略过一边的清单、命令行参数（单独、配合 `--files`、不带、非法值），以及放大按钮里的图片（去掉修复会失败）。

## 0.16.4

只改文字：剩下那些把扩展说成唯一方式的地方，都补上了 ego lite。行为没有变化。

- **README（中英文）**：“工作原理”流程图和说明、命令行表格（`verify`、`reload`）及 `--browser ego` 示例、安全与隐私说明
- **INSTALL（中英文）**：ego lite 下 `verify` 的输出；`update` 会自己让扩展重新加载（旧文字还在让用户手动重新加载）
- **Skill**：本地 skill 去掉已删除的 Fast/Hybrid/Full 和 Start Scan 说法，并把耗时说明放回导出那一条；Agensi skill 的简介与上架页一致，并说明 ego lite 更新后无需任何操作
- **SECURITY、renderer README、AGENTS.md、MCP 工具说明、命令行提示**：谁能认领任务、ego lite 驱动也是客户端、没有浏览器认领任务时提示 `--browser ego`

## 0.16.3

仅文档。README（中英文）在靠前位置单独加了“推荐配合 ego lite 使用”一节：说明为什么不需要扩展、与 Chrome、Edge、Brave 的对比，以及 https://lite.ego.app/ 链接。快速开始第二步改为“准备浏览器”，先写 ego lite（只需登录），再写其他浏览器加载扩展的步骤。INSTALL（中英文）让 Agent 先检查是否装了 ego lite，装了就跳过加载扩展，没装就推荐给用户。

## 0.16.2

只改文字。更新日志、Agensi skill 文字和一处代码注释不再写测试所用对话的具体数字，只说结果与扩展相同。行为没有变化。

## 0.16.1

用一个带图片和上传文件的真实 ChatGPT 对话验证：在装了扩展的 Chrome 和没装扩展的 ego lite 里各导出一次，带 `--files` 和不带各一次。两个浏览器导出的包除了导出时间完全相同，每条消息的 id、角色、顺序和文字都与 ChatGPT 接口一致。

- **图片失败重试一次**：下载失败的 ChatGPT 图片，在其他图片下完后逐个再试一次。偶尔会有单张图片下载失败一次、留成了链接，而同一张图在其他每次都能下到
- **命令行报告图片数**：每次导出后打印嵌入了多少张图片、有多少张没下到，图片缺失不会悄无声息
- **Skill**：说明 ego lite 不需要扩展；没有浏览器认领任务时建议 `--browser ego`；解释新的图片提示行
- **Agensi skill 文字 0.4.0**（`skills/convo-vault-agensi`）：推荐配合 ego lite 一键导出、不用装扩展；检测到 `ego-browser` 时跳过加载扩展这一步

## 0.16.0

在 ego lite 里导出不再需要扩展。ego lite 是一个允许本地程序操作网页的 Chromium 浏览器，所以那一步手动加载扩展在它里面可以省掉。

- **`--browser ego`**：命令行在 ego lite 里打开聊天页面，把构建好的内容脚本注入页面，并在 Node 沙箱里运行扩展自己的 `background.js`。两者之间由一个替身 `chrome.runtime` 转发消息，所以抓取、完整性闸门、图片下载和渲染请求都是扩展里的同一份代码（`cli/lib/ego-lite.mjs`、`cli/lib/ego-lite-driver.mjs`）。单个导出、批量、项目、列表和 verify 都走这条路
- **浏览器顺序**：没选过浏览器时先试 ego lite，响应后会被记住。用 ego lite 时 `setup` 不再提示加载扩展
- **渲染服务**：任务现在除了扩展，也可以由本地程序认领。网页仍然不能认领，因为网页请求一定带 Origin
- **内容脚本**：只有 `chrome.runtime.onMessage` 存在时才注册弹窗的消息监听
- 已在删除扩展的 ego lite 里用真实对话验证（一个图片很多的长对话，和一个带思考过程与生成式界面的对话），逐字段对比了 0.15.2 扩展导出的结构

## 0.15.2

- 仅文档。Agensi 上的 skill 改名为 “Convo Vault Chat Exporter”，地址变为 `agensi.io/skills/convo-vault-chat-exporter`，README 里的链接已指向新地址。
- Agensi 的标签、用途、常见问题、作者简介，以及 GitHub 的仓库描述和话题，都改成同时写 ChatGPT、Grok、Gemini，不再只写 ChatGPT。

## 0.15.1

只改文字：Convo Vault 现在被描述为支持 ChatGPT、Grok、Gemini 的聊天导出工具，不再说是 ChatGPT 导出工具。行为没有变化。

- **README（中英文）**：简介、横幅文字和隐私部分改成“聊天”；新增“支持的聊天网站”表格，列出每个网站要给的链接、怎么读取、导出时拿什么核对；原来所有写“ChatGPT”的地方（登录步骤、“在哪里能用”表格、手动导出、怎么读取对话）都改成点名三个网站
- **INSTALL、SECURITY、renderer README**：安装步骤和给 Agent 的说明改成“聊天对话”，并列出三种链接的样子；安全范围覆盖三个网站，并说明它们自己的问题该报给谁（OpenAI、xAI、Google）
- **Skill 和 MCP**：本地 skill 的名称行、描述和触发词、`agents/openai.yaml` 以及 MCP 工具的说明都写 ChatGPT、Grok、Gemini。Agensi 上的 skill 文字是单独的提交，另外处理
- **包和扩展**：`package.json` 的描述和关键词（`chat-exporter`、`grok`、`gemini`、`ai-chat`），以及扩展在“扩展程序”页面上的描述
- **命令行提示**：帮助、“不是对话链接”的错误、`setup` 和 `verify` 里的登录提示、MCP 的提醒，把 ChatGPT 改成“聊天网站”
- **图片**：横幅（中英文）和社交预览图写“A chat exporter: ChatGPT, Grok and Gemini into a knowledge pack”；社交预览 PNG 已重新生成

## 0.15.0

Grok 和 Gemini 的图片会被导出，不再只是链接。起因是用浏览器开发者工具核对了各一张真实的图（Grok 生成的机器人照片，Gemini 生成的界面示意图）。

- **Grok**：生成的图片是一张卡片（`cardAttachmentsJson`，类型 `render_generated_image`），回答正文里用 `<grok:render card_id=…>` 标签指向它；图片路径是 `assets.grok.com` 上的 `image_chunk.imageUrl`。这个标签在 Markdown 里原位变成图片（同一张图只出现一次，即使卡片同时在 `generatedImageUrls` 里）；正文没指向的卡片会加在回答后面。你上传的图片（图片类型的 `fileAttachmentsMetadata`、`imageAttachments`）显示在你的提问里；其他文件仍按名称列出
- **为什么由页面下载 Grok 的图片**：`assets.grok.com` 对来自 grok.com 的请求回 200，对没有这个来源页的请求回 403，而扩展后台的请求没有这个来源页，所以由内容脚本（带页面的会话）下载，再像 ChatGPT 的图片一样把字节交出去。被拒绝的结果可能被浏览器缓存后重复返回，所以第二次会绕过缓存；第二次仍被拒绝就记为这张图的失败，后台不会再重试
- **Gemini**：页面上的图片是页面自己生成的 `blob:` 地址。脚本不能 `fetch` 它（页面的内容安全策略拒绝），但能画出它：趁页面开着把图画到画布上，保存成 PNG（超过约 2.6 MB 则改用 JPEG）。Markdown 指向一个虚构的地址（`https://gemini.google.com/__convo_vault_image/<n>`），图片的字节用这个地址交给导出包。图片的 alt 文字是生成它的整段提示词，所以只保留前 80 个字符。页面不让脚本读取的图片（跨域图片会污染画布）仍然是链接，并有一条警告说明有几张。你自己提问里的图片处理方式相同
- 测试：Grok 图片卡片（位置、只出现一次、多出来的卡片、上传的图）、Gemini 图片（保留、退回链接并警告、在提问里、每次抓取前清空）、页面下载器（会话与绕过缓存、被拒绝、返回的不是图片、Gemini 画出的图、ChatGPT 不受影响），以及后台用页面交来的字节登记虚构地址、不发任何请求
- 在浏览器里手工核对过：Grok 的图片带页面来源页时下载成功（200，265 KB JPEG，1168×784，能解码），不带来源页被拒绝（403）；Gemini 的图片能画到画布上（1024×559，PNG 872 KB），而 `fetch(blob:)` 被拦。还没有通过扩展本身跑过；第一次带图片的真实导出才是真正的检验
- 仍然不导出：其他附件（Grok 列出名称；Gemini 在页面显示时列出）、Gemini 的思考面板

## 0.14.0

可以导出 Gemini（gemini.google.com）的对话，生成和 ChatGPT、Grok 一样的导出包。

- **读取页面**：Gemini 没有扩展能调用的对话接口，所以每一轮（`.conversation-container`：一个 `<user-query>` 加一个 `<model-response>`）都从页面里读。Gemini 只有在页面往上滚时才会加载更早的内容，所以只有 Gemini 会把页面滚到顶，直到轮数不再增加（连续几轮稳定，最多 80 轮）。触到滚动上限、页面在加载时丢掉了轮次，都会报告
- **HTML 还原成 Markdown**：回答的 HTML 还原成 Markdown：标题、强调、链接、嵌套列表、引用、表格、带语言的代码块（含里面的反引号）、行内代码、公式（`data-math` 变成 `$…$` / `$$…$$`）、分隔线；图片变成链接（不下载）；按钮、图标和隐藏的读屏文字会去掉。页面上画成什么样就导出成什么样，包括 Gemini 自己在中文引号附近的奇怪加粗。提问按行和编号列表重建（跳过隐藏的读屏副本），附件名称在页面显示时会列出（没有在真实带附件的对话上看过它们的类名，只能尽力而为）
- **较弱的核对，并如实说明**：没有任何东西能告诉你 Gemini 的对话有多少条消息，所以核对只能看页面上显示的内容：没有任何一轮、有提问没回答、回答还在生成、加载时丢了轮次，导出会被拦下。每次导出都带一条警告，说明消息数只是页面显示的内容，折叠的思考面板和来源标签没有导出
- **标题、id 和名称**：标题是 Gemini 设好之后的标签页标题（占位的“Google Gemini”会被忽略）；id 取自 `/app/<id>`、`/u/1/app/<id>`（第二个账号）或 `/gem/<gem>/<id>`。渲染器写“Gemini conversation”，每条回答和大纲里写“Gemini”，有自己的头像，默认值和 agent-trace 说明也跟着变
- **命令行**：`export` 接受 `gemini.google.com/app/<id>` 链接（保留路径里的账号部分）。基于页面的网站没法让同一个标签页在对话之间切换，所以每个 Gemini 链接各开一个标签页，依次导出并给出汇总；ChatGPT、Grok、Gemini 的链接混在一起时按网站分组。其他网站会被拒绝，并说明支持这三个。MCP 工具的说明也同步了
- **扩展**：内容脚本和主机权限覆盖 `https://gemini.google.com/*`（本来就在 `<all_urls>` 范围内，所以 Chrome 不会再要新的权限）；后台和弹窗也认 Gemini 标签页
- **Gemini 不支持**：附件和图片不下载、没有思考记录、没有时间戳（Gemini 页面上没有）、`list`、`--project`、`--files`
- 拿一个真实的 Gemini 对话（3 轮）手工核对过：页面结构、由多行粘贴文本加编号列表重建出来的提问，以及回答里的列表、链接、引用和加粗。测试用的是一个小型 HTML 解析器和模拟页面；第一次通过扩展真实导出才是真正的检验，Gemini 会不会让地址里的 `#convo-vault-job=…` 留得够久以便被读取，是主要要确认的一点

## 0.13.0

可以导出 Grok（grok.com）的对话，生成和 ChatGPT 一样的导出包。

- **从 Grok 自己的接口抓取**：在 grok.com 上，扩展用浏览器的会话读取 `conversations_v2`（标题）、`response-node`（消息树）和 `load-responses`（消息内容），和读取 ChatGPT 接口的方式一样。不读取令牌，也不滚动页面。Grok 的行内引用变成编号脚注（同一个网页只算一条），搜索和打开网页的步骤成为带耗时的思考记录，它自己的组件标签会被去掉。用户附件按名称列出，生成的图片以链接列出
- **按 Grok 的消息树做完整性核对**：消息树里有回答没取回、Grok 还在写某条回答、路径上有未完成的回答，导出都会被拦下。重新生成或编辑产生的分支，导出最新的那条路径，并作为警告说明（“跳过了 N 个备选回答”），不算缺失
- **渲染器的名称跟着网站走**：载荷新增 `provider` 字段。Grok 的导出在封面写“Grok conversation”，每条回答和 PDF 大纲里写“Grok”，并有自己的头像；“Grok Conversation”这类默认值和 agent-trace 说明也跟着变。没有 `provider` 的载荷仍然是 ChatGPT，和以前完全一样
- **命令行**：`export` 接受 grok.com 链接（去掉 `?rid=` 锚点）。多个 Grok 链接在同一个 grok.com 标签页里导出；ChatGPT 和 Grok 链接混在一起时每个网站一个标签页。其他网站会被拒绝，并说明支持哪些。MCP 工具的说明也同步了。单独的对话 id 仍然按 ChatGPT 处理
- **扩展**：内容脚本和主机权限覆盖 `https://grok.com/*`（扩展本来就有 `<all_urls>`，所以 Chrome 不会再要新的权限）。弹窗里的手动导出也认 Grok 标签页
- **Grok 暂不支持**：下载附件和生成的图片、`list`、`--project`、`--files`（会被忽略）。测试用的是模拟的 Grok 返回；接口是拿一个真实对话手工核对过的，所以第一次通过扩展真实导出才是真正的检验

Agensi 上的 skill 文字没有改，仍然只讲 ChatGPT。

## 0.12.1

发版工具和更轻的下载。对已经在用的人没有任何变化。

- **`npm run version:set -- X.Y.Z` 一次写好所有版本号**：包括 `package.json`、`renderer/package.json`、`package-lock.json`、`extension/manifest.json`、`EXPORTER_VERSION`、弹窗，以及两份 README 的徽章和“当前版本”，并在两份 CHANGELOG 里加一个空条目。发版不用再手动改十几个文件。`tests/version.test.mjs` 不再写死版本号，而且 CHANGELOG 条目里还留着占位符时会失败，所以没写的条目发不出去。`README.zh-CN.md` 里逐版本的列表和 CHANGELOG 重复，已删除，改为链接到它
- **只有开发者才要的文件不再被下载**：测试、文档图片、CI 文件、`AGENTS.md`、`CONTRIBUTING.md` 和 lint 配置仍在仓库里，但安装命令会跳过它们（稀疏克隆，git 太旧时退回普通克隆），GitHub 的“Source code”压缩包也不含它们（`export-ignore`）。发布包本来就不含这些。这只影响全新安装；已有的目录照常使用，`update` 仍然能拉取
- **清理**：`package-lock.json` 里的版本号还是 0.11.0；skill 启动脚本不再去个人文件夹里找项目；`AGENTS.md` 和 `.gitignore` 删掉了只在一台机器上存在的文件的引用

## 0.12.0

## 0.12.0

批量导出不再每个对话弹一个窗口；也不用再逐个给链接，可以直接说“Research 项目里的全部对话”。

- **多个对话只开一个标签页**：`export <链接> <链接> ...` 给每个对话建一个任务，但只打开一个 ChatGPT 标签页。每个任务自己写明要哪个对话，所以标签页不会跳转，依次导出，最后关掉。每个对话的结果分别打印，某个失败不影响其余的，有失败时退出码为 1。标签页停止处理（被手动关掉、掉登录）时，剩下的任务大约 50 秒后就判失败，不再每个等 15 分钟。macOS 上标签页在后台打开，不把浏览器带到前台（`open -g`）；Windows 和 Linux 上浏览器仍可能弹到前面，但一批只弹一次
- **`list`**：`list [--project 名称|ID|链接] [--limit N] [--json]` 打印账号最近的对话或某个项目的对话（id、日期、标题）。ChatGPT 的列表接口没有公开文档，所以按形状识别（带 UUID 的 id 加标题的对象），页面上的链接作为后备；用了后备时会在输出里说明
- **`export --project 名称`**：先列出项目，再把项目里的每个对话（加上额外给的链接）在一个标签页里导出
- **`--files-for "A,B"`**：只给标题含 A 或 B（或 id 等于它们）的对话下载上传和生成的文件；`--files` 仍表示全部
- **对话标题改用 ChatGPT 接口返回的标题**：在后台标签页里发起的导出，标签页标题可能还是占位的“新聊天”。现在优先用接口标题，忽略占位名，批量导出也不会把当前标签页的标题借给别的对话
- **两个 skill 都知道了**：Agent 会先 `list` 项目而不是向你要链接，多个链接传给同一个命令，只有部分对话要附件时用 `--files-for`
- 内部：任务支持 `conversationId` 和 `list` 请求，渲染服务新增 `/jobs/:id/result` 给返回数据的任务用，内容脚本可以从 `#convo-vault-job=a,b,c` 认领多个任务

写这个版本时没有用真实 ChatGPT 账号验证的：列表接口（`/backend-api/gizmos/snorlax/sidebar`、`/backend-api/gizmos/<项目>/conversations`、`/backend-api/conversations`）以及对话接口是否带 `title`。测试用的是模拟的返回。

## 0.11.10

更新之后不该让任何人去扩展页面点刷新。

- **`export` 会自己重新加载过期的扩展**：项目更新后（`update`、`git pull`、skill），浏览器里跑的还是旧扩展，直到它被重新加载。现在导出前，命令行会先问扩展它是哪个版本；和项目版本不同时，必要时先重新构建 `dist/`，让扩展自己重新加载，确认新版本后再导出。每个项目版本只检查一次，而且只对以前应答过的浏览器检查（记住的那个或 `--browser`），所以第一次导出和之后每次导出都不多花时间。只有已安装的扩展太旧、不认识重新加载任务（0.11.1 之前）时，才需要手动刷新一次
- **Agensi 的 skill 现在会说明怎么更新**：新增“Updating later”一步，运行 `update --no-skill`，自动拉取、重新构建并重新加载扩展，不需要点任何东西

## 0.11.9

拿一份真实导出（一个 70 条消息、带上传 PDF 的对话）和 ChatGPT 页面对照，发现两处泄漏。消息、顺序、首尾和思考记录都对得上，下面两处不对：

- **文档页面预览图不再混进回答**：ChatGPT 读取上传的 PDF 时，读取工具会给模型每页一张图（`sediment://<id>#file_<id>#p_<n>.<哈希>.jpg`）。过滤只认旧的工具名（`file_search`、`myfiles_browser`），现在的 ChatGPT 叫它 `api_tool`，于是 50 张页面预览图以失效图片链接的形式漏进两条回答，还把图片数和“降级对象”数撑大。现在直接按图片指针本身识别，抓取和完整性清单两处都改了，不再依赖工具名。真正生成或上传的图片不受影响
- **`<FileCite ... />` 标签不再以原文漏出**：现在的 ChatGPT 用行内标签引用上传的文档，不再是旧的 `fileciteturn0file0`。有引用记录时变成和以前一样的脚注，没有时直接去掉

## 0.11.8

弹窗不再默认推手动导出，由用户自己决定。

- **弹窗新增“手动控制”开关，默认关闭**：关闭时弹窗只是个连接器，说明导出由 Agent 发起，没有要点的东西；打开后和以前一样（Export this conversation、后端文件夹、Check、Copy Start、Stop）。选择保存在 `convoVaultSettings.manualControls`，渲染服务发给扩展的本地令牌两种情况下都保留。Agent、命令行和 MCP 发起的导出不受开关影响。以前用弹窗按钮的用户需要打开一次开关
- **上架 Agensi**：skill 的纯文字版已免费上架 [Agensi](https://www.agensi.io/skills/convo-vault-chatgpt-exporter)，源文件是 `skills/convo-vault-agensi`；安装本项目前会先征求用户同意。

## 0.11.7

可选的文件下载。导出的重点是对话和模型的思考，所以文件默认不下，用户要了才下：

- **`--files` 下载对话里的文件**：用户上传的文件，和 ChatGPT 生成的文件（`sandbox:/mnt/data/...` 链接），用浏览器里已登录的 ChatGPT 会话下载到 `assets/files/<哈希>-<文件名>`。每个文件在 `*.assets.manifest.json` 里记录大小、SHA-256、类型和来源。MCP 参数：`files: true`
- **默认关闭，skill 会问一次**：skill 现在会先问“要不要把上传和生成的文件也下载？默认不下”。只有明确说要才加 `--files`；没回答、回答含糊或答非所问都按不下载处理。不加 `--files` 时，manifest 仍把每个文件列为 `not-requested`，不会悄悄丢掉。图片不变，始终保存
- **单个文件失败不会让导出失败**：下不下来的文件（ChatGPT 已清掉沙箱、对话已删除、超过 64 MB、一次导出的文件总量超过 120 MB、网络错误）会各自记录原因（`download.state: "failed"`、`download.reason`），其余照常。manifest 的 `fileDownload` 给出 `requested`、`total`、`stored`、`failed`
- **结构化的文件引用**：每条消息现在带 `fileRefs`（类型、文件 id 或沙箱路径、名称、类型、大小），即使不下载文件也会记录

在一个真实的 564 条消息对话上测试时确认：上传文件走 `/backend-api/files/download/<id>`，生成的文件走 `/backend-api/conversation/<id>/interpreter/download`，对话或沙箱不在之后两者都不能下载。

## 0.11.6

一个不熟悉项目、被限制在工作目录内的 Agent 从 GitHub 链接安装时遇到三处不顺：

- **`setup` 不再因为 skill 装不上而中断**：写 `~/.claude/skills`、`~/.codex/skills` 可能被拒绝（沙箱里的 Agent、只读的家目录）。现在 setup 打印警告后继续，配置照常写入，也会显示“加载扩展”的步骤。`setup --no-skill` 可以主动跳过 skill
- **`verify` 会显示应答的扩展是哪个版本**：扩展在 ping 的回复里带上版本号，`verify` 输出 `Extension X answered in <浏览器>`；X 与本项目版本不同时提示用 `reload`。旧版扩展不带版本号，会如实说明
- **INSTALL.md 说明如何把一切放在同一个文件夹**：`CONVO_VAULT_HOME`（配置）、`--out`（导出）和 `setup --no-skill`

## 0.11.5

- **skill 改名为 `convo-vault-skill`**：和项目同名时，Agent 分不清“convo-vault”指项目还是 skill。文件夹是 `skills/convo-vault-skill`，`skill install` 会清掉旧的 `convo-vault` 文件夹（仅当它是这个 skill 的）

## 0.11.4

- **自成一体的 skill**：`skills/convo-vault` 现在包含 `SKILL.md`、`scripts/run.mjs` 和 `agents/openai.yaml`。启动脚本会自己找到 Convo Vault 项目（环境变量 `CONVO_VAULT_DIR`、`setup` 记下的路径或常用位置），第一次用时自动从 GitHub 克隆，所以放在哪里都能用。`skill install --dir <文件夹>` 可以把它装到任意文件夹

## 0.11.3

- **修复：Markdown 里的布局标签**：ChatGPT 生成式界面的源码里有些属性不带引号（`align=start`、`gap=1`），解析器遇到就放弃，导致 `<row>`、`<box>`、`<checkbox>` 漏进 Markdown。现在能读不带引号的值，复选框变成 `- [ ]` / `- [x]`，ChatGPT 自带 fallback 文本也做同样清理；PDF 一直是对的。第一次真实导出发现，第二次确认

## 0.11.2

只靠 API 就能得到完整的思考记录：

- **不再读页面**：打开并读取页面思考面板的代码，以及页面扫描诊断，都已删除。在 4 个真实对话上（共 28 条消息，单个回答最多 42 个来源），带和不带页面面板导出，思考、工具调用、来源和回答都完全相同，所以 API 记录就是完整来源。内容脚本缩小到原来的三分之一左右
- **完整性检查只用 ChatGPT 的消息清单**：拿不到清单时导出会停下并说明原因，不再退回页面计数
- 不再下载调试日志，保真警告只保留在内存里

## 0.11.1

更简单的抓取，扩展能自己重新加载：

- **只用 Fast 抓取**：删除 Full、Hybrid 模式、页面滚动扫描和消息选择面板。对话直接读 ChatGPT 接口，不滚动、不点击，导出整段对话；弹窗只有一个 **Export this conversation** 按钮；CLI 和 MCP 去掉 `--mode`。约 4,600 行死代码被清理
- **扩展自重载**：`convo-vault reload`（以及 `update`）能让重建后的扩展自己重新加载
- **Lint**：`npm run lint`（CI 里也跑）检查“用到但已不存在的名字”，这是共享作用域的内容脚本在重构时容易犯的错
- **构建修复**：构建改为原地更新 `dist/convo-vault-extension`，不再先删文件夹；文件夹被删会让 Chrome 把扩展禁用
- **修复**：清理死代码时漏掉仍被引用的两个辅助函数，已补回（第一次真实导出时发现）

## 0.11.0

由 Agent 来跑导出。从这个版本起不用再点面板：对 Claude 或 Codex 说“把这个对话导出来”，或者发一张截图，剩下的它来做。

- **Agent skill、命令行和 MCP 服务**：Claude 和 Codex 的 `convo-vault` skill，`convo-vault export <链接|id>`，以及给聊天类应用用的 MCP 服务（`export_conversation`、`export_status`、`check_setup`）。命令行另有 `setup`、`verify`、`doctor`、`update`、`skill install`、`mcp install`、`backend`
- **自动导出任务**：命令行在本地渲染服务里创建任务，并用带任务 id 的网址打开对话；扩展认领任务后自动抓取、过完整性闸门、渲染、交回 zip 并关闭标签页。任务只能由本机程序创建、只能由扩展认领；抓取不完整时任务失败并说明原因
- **一句话安装**：`INSTALL.md` 是写给 Agent 的安装步骤，把仓库链接发给 Agent 说“帮我安装”即可
- **渲染服务自动退出**：最后一次使用两分钟后自己退出（处理请求时不会退出）；扩展弹窗的 Copy Start 启动的服务保持常驻
- **只导出数据**：`--no-pdf`（MCP 参数 `pdf: false`）跳过 PDF，不依赖无头 Chrome
- **修复**：`--no-extract` 和 `setup --no-open` 之前不生效
- **代码整理**：`extension/`（浏览器加载的全部源码）、`renderer/`（本地服务，原 `tools/advanced-pdf`）、`cli/`（命令行和 MCP 服务）、`scripts/`（仓库工具）。4,600 行的 `render.js`、1,300 行的 `server.js` 和 2,400 行的内容脚本 `index.js` 都按职责拆成模块，样式表移到 `renderer/static/render.css`；生成的内容脚本和所有测试样本渲染出的 HTML 与拆分前逐字节相同。`content.js` 不再提交。删除了无人引用的 `templates/`、`schemas/`、`configs/` 和 PowerShell 脚本
- **项目规范**：英文成为 README、CHANGELOG、INSTALL 的默认语言（中文版为 `*.zh-CN.md`）；新增 MIT 许可证、`SECURITY.md`、`CONTRIBUTING.md`、Issue 和 PR 模板、更完整的 `package.json` 元数据、PDF 效果样张，以及 `npm run package` 生成的发布包

## 0.10.1

文档与 CI：

- **README 重写**：新增横幅和“对 Agent 说话”的演示图，安装步骤改为三步，补上各环境能否使用的对照表，面板截图收进折叠区
- **CI**：修复 Windows 上 CLI 端到端测试失败；测试改用 `CONVO_VAULT_HOME` 指定配置目录，不再改写用户主目录环境变量
- **仓库整理**：删除已合并的旧分支，合并后自动删除分支

## 0.10.0

让 Agent 直接导出，不用再点面板：

- **Agent Skill**：新增 `convo-vault` skill，可装进 Claude 和 Codex。对 Agent 说“把这个对话导出来”并给出链接，或直接发对话截图，它会自己读出链接、调用命令行、打开页面、导出并把文件夹位置告诉你；不再需要选 Fast / Hybrid / Full、点 Start Scan 或 Export
- **命令行 `convo-vault`**：`export <链接|对话 id>` 一条命令完成导出，默认 Fast，结果解压到 `~/Downloads/convo-vault/`。另有 `setup`（装依赖、构建扩展、安装 skill）、`doctor`（自检）、`skill install`、`backend start|stop|status`
- **自动导出任务**：命令行在本地渲染服务里创建任务，用 `#convo-vault-job=<id>` 打开对话页；扩展认领任务后自动扫描、过完整性闸门、渲染并交回 zip，然后关闭标签页。任务只能由本机程序创建、只能由扩展认领，网页脚本调不了。完整性闸门照常生效：抓取不完整时任务失败并说明原因，不会静默导出残缺内容
- **一键发布包**：`npm run package` 生成 `dist/convo-vault-<版本>.zip`（扩展、命令行、渲染服务、skill 一起），推送 `v*` 标签时 GitHub Actions 自动发布到 Releases
- **一句话安装**：新增 `INSTALL.md`（写给 Agent 的安装步骤）。把仓库链接发给 Claude Code 或 Codex，说“帮我安装”，它会克隆、装依赖、构建扩展、装 skill 并验证；`verify` 用一个 ping 任务确认浏览器里的扩展有响应，`update` 拉取新版本并重新安装
- **MCP 服务**：新增 `scripts/mcp-server.mjs`（无依赖，stdio），提供 `export_conversation`、`export_status`、`check_setup`；`mcp install` 写入 Claude 桌面版配置，`mcp config` 打印 Claude Code、Codex 等客户端的配置。Claude 桌面版的普通聊天因此也能用链接或截图导出
- **文档**：README 重写；历史更新说明移到本文件

## 0.9.5

完整记录思考过程：

- **按时间顺序记录每一步**：Fast 导出时，把每个回答从提问到作答之间 ChatGPT 保存的所有步骤按原顺序记下来：思考摘要、模型写给你的说明、工具调用（网页搜索、GitHub 等应用、代码执行）及其返回内容、思考总结。每步带时间戳和相对秒数，并发调用的结果按调用顺序配对
- **完整内容只放在 `*.agent-trace.json`**：工具返回的原文（打开的网页、应用数据、代码输出）不再截断成 300–500 字；`*.agent-trace.md` 是可读版，长输出截断并指明 JSON 位置。`data.json` 和 `messages.jsonl` 里只留统计数，不再重复三份
- **来源索引**：每个回答和整段对话都列出思考时看过的全部网页，标明出现在哪几轮、回答是否引用
- **PDF 里的思考过程改为时间顺序**，和 ChatGPT 的思考面板一致；每次搜索列出全部新来源（同一回答里已列过的不重复），应用调用显示调用了什么和参数
- **ChatGPT 本身不保存的内容如实标注**：网页搜索的检索词和 `functions.*` 调用的参数在 ChatGPT 的数据里是空的，记录里标为 `inputHidden`，不会编造

## 0.9.4

PDF 分页与思考过程：

- **分页按 Chrome 实际排版计算**：以前按高度估算分页，遇到不能拆开的卡片、引用块会越估越偏，出现回答标题单独留在页底、半页空白等问题。现在先把对话按一页高的分栏排一遍，读出每个元素真实落在哪一页，再决定在哪里另起一页；超过 40% 页高的“不拆分”块允许跨页。实测《整理聊天记录》从 180 页减到 157 页，低于六成满的页面从 31 页降到 2 页
- **思考过程不再混入工具原始输出**：联网工具打开网页后返回的原始内容（例如整段 GitHub API JSON）和模型的分析说明走同一个通道，以前被误当成“分析计划”写进思考过程。现在只保留模型自己的说明，与 ChatGPT 页面显示一致
- **生成式界面里的文件链接**显示 ChatGPT 给的链接文字（如“下载人工验收评分表 v0.4”），不再显示文件名

## 0.9.3

生成式界面按网页样式绘制：

- **生成式界面在本地画出来**：ChatGPT 的生成式回答（卡片、流程图、工作台界面、P0–P4 阶段列表、评分条、文件下载卡片、写作块）以前只能导出文字版。现在导出包保存 ChatGPT 自己的界面程序，本地渲染器在离线的 PDF 页面里执行它，画出接近网页的静态界面；按钮和选择不可交互，图片搜索结果显示为带标题的占位框。某个界面画不出来时，自动改用原来的文字版
- **Markdown 不变**：`.md` 和数据文件仍是文字版，界面程序只保存在 payload JSON 里，供以后重新渲染
- **代码整理**：内容脚本 `src/content/index.js` 从 7200 行拆成按职责划分的模块（选择面板、消息识别、思考过程、DOM 转 Markdown、导出），生成的 `content.js` 与拆分前逐字节相同

## 0.9.2

生成式界面里的列表与评分图：

- **循环内容不再丢失**：ChatGPT 自带的 `fallbackMarkdown` 会整段省略 `{#each}` 循环生成的内容（例如阶段列表、评分条）。当循环数据是写在回答里的字面量时，导出改为从组件源码展开，每行合并为一行（如“意图理解 · 25%”）；只解析字面量，不执行任何代码。数据来自外部变量时保留 fallback，并在 debug log 计数
- **图片搜索占位**统一显示为 `*[Image search: …]*`

## 0.9.1

图片打包、PDF 阅读版式与超长对话：

- **Fast 成为默认推荐模式**：面板默认选中 `Fast (Recommended)`，未指定模式的导出也走 Fast
- **图片打包**：ChatGPT 上传的截图改由页面用当前登录状态下载后打包进 zip，失败时在面板上说明原因；读取上传文档时生成的逐页图片（只给模型看，ChatGPT 页面不显示）不再混入回答
- **PDF 阅读版式**：接近 ChatGPT 页面的单栏排版，提问为右侧气泡、截图完整不裁切，回答通栏显示；头像与编号、时间放在每条消息的小字行；目录只列提问；脚注可点击并合并相同来源；中文标点旁的粗体正常显示
- **超长对话加载**：Fast 先一次取回完整对话树（约 2700 个节点的对话约 10 秒），分页接口作为后备；单次请求超时放宽到 45 秒，翻页时面板显示页数和已载入消息数
- **重复来源**：回答多次引用同一份上传文档时，脚注只列一次

## 0.9.0

适配 ChatGPT 2026 年 10 月的页面与回复格式：

- **完整性检查以接口为准**：三种模式都从 ChatGPT conversation API 的原始节点生成"应有消息清单"，按 ChatGPT 消息 id 逐条核对导出结果；不再依赖页面上已经消失的 `conversation-turn-N` 编号，也不再拿导出结果和它自己比较
- **同角色相邻有原因**：用户连续两条消息之间没有回复时，报告会说明是"回复在产生内容前被停止"（`client_stopped`）还是"ChatGPT 没有存储任何回复"
- **新页面结构（消息单元）**：Full 和 Hybrid 识别 `data-chatgpt-search-unit-key` 消息单元，从单元读取角色和消息 id；虚拟滚动下按消息 id 保持顺序；Hybrid 按消息 id 合并 Fast 与 Full 的同一条消息
- **生成式界面回复（DIL）**：带卡片、流程框、按钮、单选组的新式回复，导出 ChatGPT 自带的 `fallbackMarkdown`，不再把 `<box>`、`<row>`、`{@body ...}` 等组件源码写进 Markdown
- **内联标记**：`cite` 引用解析成带链接的脚注（同时支持新的 `search_result_groups` 和旧的 `grouped_webpages`），`entity` 输出实体名，`url` 输出 Markdown 链接，写作块（`:::writing`）输出为可复制的 ```` ```writing ```` 代码块
- **Debug log 页面信息**：页面地址和标题在开始抓取时记录，导出期间切换对话不再写错

## 0.8.5

深度强化思考链（Thinking Trace）与文献引用可点击性：

- **高保真深度思考捕获**：支持长达数分钟的复杂多步思考链（Multi-Step Chain-of-Thought）全量提取，耗时与推理标题规范化折叠
- **点击直达的文献引用**：搜索引用与云端文档切片全面转换为标准 Markdown 格式，引用角标点击直达目标源
- **架构解耦与纯净知识包**：彻底解除对下游特定笔记软件（如 Obsidian）的强制绑定，回归通用 Agent 知识资产原语

## 0.8.3

强化图像素材完整性与离线账本：

- **图像素材完整归档**：多模态对话中的关键图片本地 SHA-256 缓存归档，远端引用与占位卡片标准化
- **Assets Manifest 账本**：详细记录全部 100+ 媒体资产的来源、存储策略、降级原因与引用位置

## 0.8.2

迁移 ChatGPT 复数分页接口（Plural API Pagination）：

- **Fast API 分页自动穿越**：全面适配 `/backend-api/conversations/{id}` 最新长对话分页流，自动向前分页至对话起点
- **会话 Token 凭证自愈**：当 `/api/auth/session` 受限时，自动无缝提取网页端 Bootstrap Session，无需用户重新登录

## 0.8.1

推出 Agent 认知与工具调用执行链路 Sidecars（`*.agent-trace.json` & `*.agent-trace.md`）：

- **执行追踪隔离归档**：将 ChatGPT 内部的文档切片（`[L1]...`）、Python 沙盒代码与 Web 搜索操作单独提取为 Agent 报告，避免污染干净的 Markdown/PDF 答复正文
- **思考活动时间线**：计划 (`💬`)、工具 (`🔌`)、搜索 (`🔍`)、执行 (`⚙️`)、推理 (`🧠`) 结构化分类呈现

## 0.7.26

重磅推出 Fast 2.0 轮次聚合引擎（Turn-Chain Synthesizer）与全维度元数据提取：

- **Turn-Chain 轮次链路聚合**：彻底解决多步工具调用（DALL-E 绘图、代码沙盒、Drive 插件）导致的 11 条助手回复漏抓与图片丢失问题；保证每个用户提问严格对称对应一个高保真助手大卡片（100% 轮次召回）
- **DALL-E 与多模态图像资产全量保留**：自动提取 DALL-E 绘图节点生成的全部高清图片指针与沙盒工件，消灭 Same-Role Adjacency 断层
- **思考链与精准耗时（Thinking Process & Duration）**：自动提取思考摘要、推理标题与真实思考秒数（如 `Worked for 11s`、`Worked for 9m 38s`），格式化为折叠思考块
- **文献引用与标准角标（Sources & Citations Footnotes）**：自动解析 Google Docs / 网页调研引用，将内部标记替换为标准 Markdown 文献脚注 `[^1]: [标题](URL)`
- **长期记忆与历史对话（Memory & Context）**：自动提取记忆引用与前置历史对话关联卡片
