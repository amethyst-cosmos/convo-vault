import { promises as fs } from "node:fs";
import path from "node:path";
import { INCLUDE_FILES } from "./content-build.mjs";

// Only these project files may cross the boundary into a distribution.
const under = (dir, names) => names.map(name => dir + "/" + name);

export const SKILL_FILES = ["SKILL.md", "agents/openai.yaml", "scripts/run.mjs"];

export const EXTENSION_FILES = [
  "manifest.json", "background.js", "popup/popup.html", "popup/popup.css", "popup/popup.js",
  ...under("icons", ["icon-16.png", "icon-32.png", "icon-48.png", "icon-128.png"])
];
export const CONTENT_FILES = under("content", ["index.js", ...Object.values(INCLUDE_FILES)]);

export const RELEASE_FILES = [
  "README.md", "README.zh-CN.md", "CHANGELOG.md", "CHANGELOG.zh-CN.md", "INSTALL.md", "INSTALL.zh-CN.md",
  "LICENSE", "SECURITY.md", "CONTRIBUTING.md", "package.json",
  ...under("docs/images", [
    "agent-demo.svg", "agent-demo.zh-CN.svg", "banner.svg", "banner.zh-CN.svg",
    "pdf-sample.png", "social-preview.png", "social-preview.svg"
  ]),
  "cli/convo-vault.mjs", "cli/mcp-server.mjs", "cli/start-local-backend.mjs",
  ...under("cli/lib", [
    "backend.mjs", "browser.mjs", "config.mjs", "debug-pack.mjs", "ego-lite-driver.mjs", "ego-lite.mjs",
    "mcp.mjs", "skill.mjs", "zip-reader.mjs"
  ]),
  ...under("scripts", [
    "build-extension.mjs", "check.mjs", "package-release.mjs", "set-version.mjs",
    "lib/content-build.mjs", "lib/distribution.mjs", "lib/simple-zip.mjs"
  ]),
  ...under("skills/convo-vault-skill", SKILL_FILES),
  ...under("extension", [...EXTENSION_FILES, ...CONTENT_FILES]),
  ...under("renderer", ["README.md", "package.json", "pnpm-lock.yaml", "render.js", "server.js"]),
  ...under("renderer/static", ["artificial-intelligence.png", "gemini-avatar.svg", "grok-avatar.svg", "render.css", "user.png"]),
  ...under("renderer/lib", [
    "agent-trace-files", "assets", "bundle-content", "bundle", "charts", "config", "decision-path-translations",
    "decision-path", "dil-runtime", "document", "export-locale", "export-sessions", "http-utils", "images",
    "jobs", "markdown", "math", "mermaid", "messages", "pagination", "pdf-browser", "pdf", "provider",
    "text", "util", "zip"
  ].map(name => name + ".js"))
];

// Do not put the matched content in errors or CI logs. Dependency licenses
// legitimately contain third-party author emails, so scan those separately.
const home = /(?:\/Users\/|\/home\/|[A-Za-z]:[\\/]+Users[\\/]+)(?![$%])[^\\/<>\r\n"']{1,96}[\\/]/;
const email = /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i;
const credential = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:github_pat_|gh[pousr]_|sk-(?:proj-|ant-)?|xai-)[a-zA-Z0-9_-]{20,}|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/;

export function checkDistributionData(name, data, dependency = false) {
  const text = data.toString("utf8");
  if (home.test(text) || credential.test(text) || (!dependency && email.test(text))) {
    throw new Error("Possible private data in distribution file: " + name);
  }
}

export async function readDistributionFile(root, name) {
  let file = root;
  for (const segment of name.split("/")) {
    file = path.join(file, segment);
    if ((await fs.lstat(file)).isSymbolicLink()) throw new Error("Unexpected link in distribution: " + name);
  }
  const data = await fs.readFile(file);
  checkDistributionData(name, data);
  return data;
}

export function skipDependencyEntry(name) {
  return name.startsWith(".") || /^(?:node_modules|tmp|__pycache__|credentials\.json|auth\.json)$/i.test(name)
    || /\.(?:local\.(?:json|ya?ml)|key|pem|p12|log|sqlite3?|jsonl|env)$/i.test(name);
}
