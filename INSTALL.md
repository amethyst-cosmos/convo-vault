# For agents: install and use Convo Vault

When a user asks you to install this project, follow these steps. The goal: afterwards the user only has to say "export this chat conversation <link or screenshot>" (ChatGPT, Grok or Gemini).

A Chinese version is in [INSTALL.zh-CN.md](INSTALL.zh-CN.md).

## Install

### Portable release ZIP

Choose a local folder for the program. Download `convo-vault-<version>.zip` and its SHA-256 checksum from [GitHub Releases](https://github.com/amethyst-cosmos/convo-vault/releases), verify the ZIP, and extract it into that folder. The bundle includes the built extension and renderer dependencies and needs Node.js 20 or newer.

From the extracted folder, run `node cli/convo-vault.mjs setup --verify --no-open`. This records the path for the skill and verifies that the local renderer responds. Prepare the browser once as described below. Choose where to save exported conversations separately.

PDF rendering requires a local Chrome, Edge, Brave or Chromium installation. This also applies when you use ego lite to read the chat. If the browser is in a custom location, set `CGCE_RENDER_BROWSER_PATH` to its executable before starting the renderer. For data-only exports, add `--no-pdf`.

### Source checkout

1. **Pick a location.** Use `~/convo-vault` unless the user names another.
2. **Get the code.** This skips the files only developers need (tests, docs images, CI):

   ```bash
   git clone --depth 1 --filter=blob:none --sparse https://github.com/amethyst-cosmos/convo-vault.git <location> && git -C <location> sparse-checkout set --no-cone '/*' '!/tests/' '!/docs/' '!/.github/' '!/AGENTS.md' '!/CONTRIBUTING.md' '!/eslint.config.mjs'
   ```

   If that fails (an old git), use `git clone --depth 1 https://github.com/amethyst-cosmos/convo-vault.git <location>`. Without git, download the latest release zip and unzip it.
3. **Check Node 20 or newer.** Run `node -v`. If it is missing or too old, help the user install it (`brew install node` on macOS, `winget install OpenJS.NodeJS.LTS` on Windows, or their own mise or nvm).
4. **Run setup.**

   ```bash
   cd <location> && node cli/convo-vault.mjs setup
   ```

   It installs the renderer dependencies, builds the extension, installs the skill for Claude and Codex (whichever it finds) and opens the browser's extensions page. If the user's browser is not Chrome, add `--browser edge` (or `brave`).

   **ego lite (recommended).** If `ego-browser --version` prints a version, the user has [ego lite](https://lite.ego.app/). `setup` picks it and says so, and no extension is needed: skip step 5 and only ask the user to sign in to the chat site in ego lite. If the user has no ego lite yet, recommend it: with it there is no manual browser step at all.
5. **Chrome, Edge or Brave only: ask the user to load the extension. This is the only manual step, and it happens once.**
   1. Open the extensions page (`chrome://extensions`, `edge://extensions` or `brave://extensions`) and turn on **Developer mode**.
   2. Click **Load unpacked** and choose `<location>/dist/convo-vault-extension`.
   3. Sign in to the chat site (ChatGPT, Grok or Gemini) in that browser.

   Browsers do not let programs install unpublished extensions, so do not pretend you can do this for the user.
6. **Verify.** Run `node cli/convo-vault.mjs verify`. It opens a chat page and confirms the browser answers, printing `OK: Extension <version> answered in <browser>` (in ego lite: `OK: Convo Vault <version> answered in ego lite (no extension needed)`). If that version differs from this project's (`extension/manifest.json`), it suggests running `node cli/convo-vault.mjs reload`, or reloading the extension on the extensions page. If it fails, relay the message, let the user finish step 5, and try again.
7. **Optional, for Claude desktop's normal chat (not the Code tab).** Run `node cli/convo-vault.mjs mcp install`, then ask the user to fully quit and reopen Claude desktop. For other MCP clients, use the settings printed by `node cli/convo-vault.mjs mcp config`.
8. **Tell the user** to open a new session: a newly installed skill is only picked up by sessions started afterwards.

## Use

When the user gives a conversation link or a screenshot (the address bar shows `chatgpt.com/c/<id>`, `grok.com/c/<id>` or `gemini.google.com/app/<id>`), run:

```bash
node <location>/cli/convo-vault.mjs export "<link>"
```

The whole conversation is exported, and the result is in `~/Downloads/convo-vault/<title>/`. Do not ask the user to click the popup. The only question is whether to also download the files uploaded and generated in the conversation (default no, `--files`); the installed skill says how to ask. The installed `convo-vault-skill` has the detailed rules.

Open `*.decision-path.md` for the readable sequence of available notes, summaries and tool activity, and use the event links to verify details. Keep the wording and language of every captured message and trace record. Use `--locale` when the user requests a language for the file's navigation labels. Gemini currently provides visible messages and images, with page-based coverage.

## Keep everything in one folder

By default Convo Vault writes outside the project: its config to `~/.convo-vault`, the skill to `~/.claude/skills` and `~/.codex/skills`, and exports to `~/Downloads/convo-vault`. To keep it all in one folder (for example when you are sandboxed to your working folder):

- `CONVO_VAULT_HOME=<folder>` moves the config folder. Set it for every command, e.g. `CONVO_VAULT_HOME=$PWD/.state node cli/convo-vault.mjs setup`.
- `--out <folder>` saves an export there, e.g. `node cli/convo-vault.mjs export "<link>" --out ./exports`.
- `setup --no-skill` skips installing the skill, or use `skill install --dir <folder>` to put the skill in a folder of your choice.

An agent that is sandboxed to its working folder will need the user's approval to write `~/.claude`, `~/.codex` and `~/.convo-vault`. If writing the skill is refused, `setup` still finishes and only warns about it. Set `CONVO_VAULT_HOME` so the config stays in your folder too.

## Update and troubleshoot

- **Git checkout.** Run `node <location>/cli/convo-vault.mjs update`. It pulls the latest code, runs setup and reloads the browser extension when applicable. If the extension fails to answer, reload it once on the browser's Extensions page. ego lite uses the current build on the next export.
- **Portable ZIP.** Download and verify the new ZIP from [GitHub Releases](https://github.com/amethyst-cosmos/convo-vault/releases). Extract it to a new folder and run `node cli/convo-vault.mjs setup --verify --no-open` there. If an older renderer is still running, wait for active exports to finish, run `node cli/convo-vault.mjs backend stop` and retry setup. For Chrome, Edge or Brave, load the extension from the new folder and disable the old copy.
- Run `node <location>/cli/convo-vault.mjs doctor` to check the installation. For a [GitHub issue](https://github.com/amethyst-cosmos/convo-vault/issues/new/choose), run `node <location>/cli/convo-vault.mjs doctor --debug-pack` and share the `diagnostics.json` inside the ZIP. It contains version and check results. Review any error text before posting.
- The renderer starts automatically on export and exits when idle. Its log is `<location>/.convo-vault/backend.log`.

## Do not

- Do not read, ask for or paste the user's chat cookies, tokens or password. The exporter (the extension, or in ego lite the same code in the page) uses the session already in the browser.
- Do not upload conversation content to any online service. Everything stays on the machine.
- Do not export an incomplete capture with `--allow-incomplete` unless the user agrees.
