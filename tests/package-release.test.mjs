import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readZip } from "../cli/lib/zip-reader.mjs";
import { checkDistributionData, RELEASE_FILES, skipDependencyEntry } from "../scripts/lib/distribution.mjs";

const repoRoot = path.resolve(import.meta.dirname, "..");

test("release package holds the prebuilt extension, CLI, renderer runtime and skill", async () => {
  const outDir = await mkdtemp(path.join(os.tmpdir(), "convo-vault-package-"));
  const { version } = JSON.parse(await readFile(path.join(repoRoot, "package.json"), "utf8"));

  try {
    const result = spawnSync(process.execPath, [path.join(repoRoot, "scripts", "package-release.mjs"), "--out-dir", outDir, "--mcpb"], {
      cwd: repoRoot,
      encoding: "utf8"
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);

    const zipPath = path.join(outDir, `convo-vault-${version}.zip`);
    const names = readZip(zipPath).entries.map((entry) => entry.name);
    const root = `convo-vault-${version}`;
    const sha256 = createHash("sha256").update(await readFile(zipPath)).digest("hex");
    assert.equal(await readFile(`${zipPath}.sha256`, "utf8"), `${sha256}  ${root}.zip\n`);

    for (const expected of [
      "README.md",
      "dist/convo-vault-extension/manifest.json",
      "dist/convo-vault-extension/content.js",
      "cli/convo-vault.mjs",
      "skills/convo-vault-skill/SKILL.md",
      "skills/convo-vault-skill/scripts/run.mjs",
      "renderer/server.js",
      "renderer/package.json",
      "renderer/node_modules/markdown-it/package.json",
      "renderer/node_modules/playwright-core/package.json",
      "renderer/node_modules/highlight.js/package.json"
    ]) {
      assert.ok(names.includes(`${root}/${expected}`), `missing ${expected}`);
    }

    const skill = readZip(path.join(outDir, "convo-vault-skill-" + version + ".zip")).entries.map(entry => entry.name);
    assert.deepEqual(skill.filter(file => file.endsWith("/SKILL.md")), ["convo-vault-skill/SKILL.md"]);
    assert.deepEqual([...skill].sort(), [
      "convo-vault-skill/SKILL.md", "convo-vault-skill/agents/openai.yaml", "convo-vault-skill/scripts/run.mjs"
    ]);
    assert.deepEqual(names.filter(file => file.startsWith(root + "/skills/")), skill.map(file => root + "/skills/" + file));
    assert.ok(!names.some((name) => name.startsWith(`${root}/tests/`)), "project tests must not ship");
    assert.ok(!names.some((name) => name.includes("/node_modules/.bin/")), "platform-specific shims must not ship");
    const mcpb = readZip(path.join(outDir, root + ".mcpb")).entries.map(entry => entry.name);
    assert.deepEqual(mcpb.sort(), [...names.map(name => name.slice(root.length + 1)), "manifest.json"].sort());
    for (const name of mcpb) {
      assert.doesNotMatch(name, /(?:^|\/)\.|\.local\.(?:json|ya?ml)$|icon-source\.jpg$|(?:^|\/)(?:output|vault-private|experiments)\//);
    }
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
});

test("private files are excluded and content checks never echo a private value", () => {
  for (const name of ["renderer/.env", "cli/data.local.yaml", "skills/convo-vault-skill/test.local.json",
    "renderer/.npmrc", "renderer/node_modules/.pnpm-workspace-state-v1.json", "cli/notes.md"]) {
    assert.ok(!RELEASE_FILES.includes(name));
  }
  for (const name of [".env", ".env.local", "private.local.json", ".modules.yaml", "id.pem", "AUTH.JSON"]) {
    assert.equal(skipDependencyEntry(name), true);
  }
  for (const text of ["contact@example.test", "/Users/sample/secret", "/home/sample/private", "C:\\Users\\sample\\private",
    "ghp_" + "x".repeat(30)]) {
    assert.throws(() => checkDistributionData("example.md", Buffer.from(text)), error =>
      error.message.includes("example.md") && !error.message.includes(text));
  }
  assert.doesNotThrow(() => checkDistributionData("SKILL.md", Buffer.from('node "$HOME/.codex/skills/example"')));
  assert.doesNotThrow(() => checkDistributionData("installer.ps1", Buffer.from("/home/$Username/node/bin"), true));
});
