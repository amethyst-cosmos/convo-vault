# 给 Agent：安装并使用 Convo Vault

[English](INSTALL.md)

用户让你“安装这个项目”时，按下面的步骤做。目标：装好后，用户只需对你说“导出这个聊天对话 <链接或截图>”（ChatGPT、Grok 或 Gemini 都行）。

## 安装

### 使用便携发布包

先选一个存放程序的本地文件夹。从 [GitHub Releases](https://github.com/amethyst-cosmos/convo-vault/releases) 下载指定版本的 `convo-vault-<版本>.zip` 和 SHA-256 校验文件，核对后解压到该文件夹。包内有预构建的扩展及渲染依赖，电脑需要 Node.js 20 或更新版本。

在解压后的目录运行 `node cli/convo-vault.mjs setup --verify --no-open`。它会自动检查本地渲染服务是否响应，并记录安装位置，方便 Skill 之后直接调用。浏览器按下方步骤首次准备一次，每次导出的文件可以另选保存目录。

生成 PDF 需要本机安装 Chrome、Edge、Brave 或 Chromium，即使用 Ego Lite 读取对话也是如此。浏览器安装在自定义位置时，可在启动渲染服务前将 `CGCE_RENDER_BROWSER_PATH` 设为浏览器的可执行文件路径。仅导出数据时加 `--no-pdf`。

### 从源码安装

1. **确定位置**：用户没指定就装到 `~/convo-vault`。
2. **取代码**：下面这条会跳过只有开发者才需要的文件（测试、文档图片、CI）：

   ```bash
   git clone --depth 1 --filter=blob:none --sparse https://github.com/amethyst-cosmos/convo-vault.git <位置> && git -C <位置> sparse-checkout set --no-cone '/*' '!/tests/' '!/docs/' '!/.github/' '!/AGENTS.md' '!/CONTRIBUTING.md' '!/eslint.config.mjs'
   ```

   如果失败（git 太旧），改用 `git clone --depth 1 https://github.com/amethyst-cosmos/convo-vault.git <位置>`。没有 git 就下载最新 Release 的 zip 解压。
3. **检查 Node 20+**：`node -v`。没有或版本过低，先帮用户装（macOS `brew install node`，Windows `winget install OpenJS.NodeJS.LTS`，或用户已有的 mise/nvm）。
4. **运行安装**：

   ```bash
   cd <位置> && node cli/convo-vault.mjs setup
   ```

   它会装渲染依赖、构建扩展，把 skill 装进 Claude 和 Codex（找到哪个装哪个），并打开浏览器的扩展页面。用户常用的浏览器不是 Chrome 时加 `--browser edge`（或 brave）。

   **ego lite（推荐）。** 如果 `ego-browser --version` 能打印出版本号，说明用户装了 [ego lite](https://lite.ego.app/)。`setup` 会选用它并提示，不需要扩展：跳过第 5 步，只请用户在 ego lite 里登录聊天网站。用户还没有 ego lite 时可以推荐给他们：用它就完全没有需要手动的浏览器步骤。
5. **仅 Chrome、Edge、Brave：让用户在浏览器里加载扩展（只此一步需要人手，一次性）**：
   1. 打开扩展页面（`chrome://extensions`、`edge://extensions` 或 `brave://extensions`），开启右上角“开发者模式”；
   2. 点“加载已解压的扩展程序”，选择 `<位置>/dist/convo-vault-extension`；
   3. 在这个浏览器里登录聊天网站（ChatGPT、Grok 或 Gemini）。

   浏览器不允许程序自动安装未上架的扩展，所以这一步不要假装能替用户完成。
6. **验证**：`node cli/convo-vault.mjs verify`。它打开一个聊天页面并确认浏览器有响应，通过会输出 `OK: Extension <版本> answered in <浏览器>`（ego lite 输出 `OK: Convo Vault <版本> answered in ego lite (no extension needed)`）；如果这个版本和本项目（`extension/manifest.json`）的不同，它会建议运行 `node cli/convo-vault.mjs reload` 或在扩展页面点重新加载。失败就把输出里的提示转告用户，让用户完成第 5 步后重试。
7. **可选，给 Claude 桌面版的普通聊天用**（不是 Code 标签）：`node cli/convo-vault.mjs mcp install`，然后让用户完全退出并重开 Claude 桌面版。其他支持 MCP 的客户端用 `node cli/convo-vault.mjs mcp config` 打印的配置。
8. **告诉用户**：新装的 skill 要在新开的会话里才会生效，请重开一个会话。

## 使用

用户给出对话链接或截图（地址栏里有 `chatgpt.com/c/<id>`、`grok.com/c/<id>` 或 `gemini.google.com/app/<id>`），运行：

```bash
node <位置>/cli/convo-vault.mjs export "<链接>"
```

默认保存到 `~/Downloads/convo-vault/<标题>/`。Agent 可直接发起导出，ChatGPT 附件按用户需求用 `--files` 下载。详细规则见已安装的 `convo-vault-skill`。

在 `*.decision-path.md` 里按顺序看平台留下的进度说明、摘要和工具活动，点击事件编号可核对原记录。保留对话和轨迹的原文。用户指定导航标签语言时使用 `--locale`。Gemini 目前导出可见问答和图片，完整性按页面内容核对。

## 把一切放在同一个文件夹

默认情况下 Convo Vault 会写到项目之外：配置在 `~/.convo-vault`，skill 在 `~/.claude/skills` 和 `~/.codex/skills`，导出在 `~/Downloads/convo-vault`。想全部放在一个文件夹里（例如你被限制在工作目录内）：

- `CONVO_VAULT_HOME=<文件夹>` 移动配置文件夹，每条命令都要带上，例如 `CONVO_VAULT_HOME=$PWD/.state node cli/convo-vault.mjs setup`。
- `--out <文件夹>` 指定导出位置，例如 `node cli/convo-vault.mjs export "<链接>" --out ./exports`。
- `setup --no-skill` 跳过安装 skill；或用 `skill install --dir <文件夹>` 把 skill 装到你选的文件夹。

被限制在工作目录内的 Agent，写 `~/.claude`、`~/.codex` 和 `~/.convo-vault` 需要用户批准。skill 写不进去时 `setup` 仍会完成，只对 skill 给出警告。设置 `CONVO_VAULT_HOME` 可让配置也留在你的文件夹里。

## 更新与排错

- **Git 克隆安装。** 运行 `node <位置>/cli/convo-vault.mjs update`，拉取代码、重新安装并在适用时重新加载浏览器扩展。扩展没有响应时，可在扩展页面手动重新加载。Ego Lite 下次导出会直接使用当前构建。
- **便携 ZIP 安装。** 从 [GitHub Releases](https://github.com/amethyst-cosmos/convo-vault/releases) 下载并校验新 ZIP，解压到新目录，在该目录运行 `node cli/convo-vault.mjs setup --verify --no-open`。如果旧版渲染服务还在运行，等现有导出结束后运行 `node cli/convo-vault.mjs backend stop`，再重试安装。用 Chrome、Edge 或 Brave 时，从新目录加载扩展并停用旧副本。
- 用 `node <位置>/cli/convo-vault.mjs doctor` 自检。提交 [GitHub issue](https://github.com/amethyst-cosmos/convo-vault/issues/new/choose) 时，用 `node <位置>/cli/convo-vault.mjs doctor --debug-pack` 生成诊断包，可分享 ZIP 中的 `diagnostics.json`，里面有版本和检查结果。贴出报错前先检查是否包含隐私信息。
- 渲染服务由导出命令自动启动，日志在 `<位置>/.convo-vault/backend.log`。

## 不要做

- 不要读取、索要或粘贴用户的聊天网站 Cookie、令牌或密码；导出程序（扩展，或在 ego lite 里页面中运行的同一份代码）使用浏览器里已登录的会话。
- 不要把对话内容上传到任何在线服务；一切都在本机。
- 用户没同意前，不要用 `--allow-incomplete` 导出不完整的抓取。
