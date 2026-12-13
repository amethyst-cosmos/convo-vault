#!/usr/bin/env node

// Builds a portable release with the CLI, prebuilt extension and renderer.

import { existsSync, promises as fs } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  checkDistributionData, EXTENSION_FILES, readDistributionFile, RELEASE_FILES, skipDependencyEntry
} from "./lib/distribution.mjs";
import { createZipFromDirectory } from "./lib/simple-zip.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outFlag = process.argv.indexOf("--out-dir");
const outRoot = path.resolve(repoRoot, outFlag > -1 ? process.argv[outFlag + 1] : "dist");
const version = JSON.parse(await fs.readFile(path.join(repoRoot, "package.json"), "utf8")).version;
const packageName = `convo-vault-${version}`;

const zipPath = path.join(outRoot, `${packageName}.zip`);
const skillZipPath = path.join(outRoot, `convo-vault-skill-${version}.zip`);

// The setup command loads this prebuilt copy into the browser.
const build = spawnSync(process.execPath, [path.join(repoRoot, "scripts", "build-extension.mjs"), "--out-dir", outRoot], { stdio: "ignore" });
if (build.status !== 0) throw new Error("Building the extension failed.");

const stagingRoot = await fs.mkdtemp(path.join(outRoot, ".package-staging-"));
const stagingDir = path.join(stagingRoot, packageName);
try {
  await stageFiles(repoRoot, stagingDir, RELEASE_FILES);
  await stageFiles(path.join(outRoot, "convo-vault-extension"), path.join(stagingDir, "dist", "convo-vault-extension"),
    [...EXTENSION_FILES, "content.js"]);
  await copyRuntimeDependencies(path.join(repoRoot, "renderer"), path.join(stagingDir, "renderer"));
  await createZipFromDirectory(stagingRoot, zipPath);
  await createZipFromDirectory(path.join(stagingDir, "skills"), skillZipPath);
  for (const file of [zipPath, skillZipPath]) {
    const digest = createHash("sha256").update(await fs.readFile(file)).digest("hex");
    await fs.writeFile(file + ".sha256", digest + "  " + path.basename(file) + "\n");
  }
  if (process.argv.includes("--mcpb")) await createMcpBundle();
} finally {
  await fs.rm(stagingRoot, { recursive: true, force: true });
}

console.log("Skill package:", skillZipPath);
const { size } = await fs.stat(zipPath);
console.log(`Release package: ${zipPath} (${(size / 1024 / 1024).toFixed(1)} MB)`);
console.log("Unzip it, then run: node cli/convo-vault.mjs setup --verify --no-open");

async function copyRuntimeDependencies(source, destination, ancestors = []) {
  // Copy the locked dependencies installed by the build, resolving pnpm's
  // symlinks into normal folders that also work after unzipping on Windows.
  const manifest = path.join(source, "package.json");
  const { dependencies = {} } = JSON.parse(await fs.readFile(manifest, "utf8"));
  const requireFromPackage = createRequire(manifest);
  for (const name of Object.keys(dependencies)) {
    const installed = requireFromPackage.resolve.paths(name)?.map((dir) => path.join(dir, name, "package.json")).find(existsSync);
    if (!installed) throw new Error(`Renderer dependency ${name} is missing. Run pnpm install --frozen-lockfile in renderer first.`);

    const packageDir = path.dirname(await fs.realpath(installed));
    if (ancestors.includes(packageDir)) continue; // Node can find this dependency in a parent.
    const target = path.join(destination, "node_modules", name);
    await copyDependency(packageDir, target);
    await copyRuntimeDependencies(packageDir, target, [...ancestors, packageDir]);
  }
}

async function createMcpBundle() {
  const manifest = {
    manifest_version: "0.3",
    name: "convo-vault",
    display_name: "Convo Vault",
    version,
    description: "Export ChatGPT, Grok and Gemini chats locally with original-language text and a view of available reasoning records.",
    author: { name: "amethyst-cosmos", url: "https://github.com/amethyst-cosmos" },
    repository: { type: "git", url: "https://github.com/amethyst-cosmos/convo-vault" },
    homepage: "https://github.com/amethyst-cosmos/convo-vault",
    icon: "extension/icons/icon-128.png",
    license: "MIT",
    server: {
      type: "node",
      entry_point: "cli/mcp-server.mjs",
      mcp_config: { command: "node", args: ["${__dirname}/cli/mcp-server.mjs"] }
    },
    compatibility: { platforms: ["darwin", "win32", "linux"], runtimes: { node: ">=20" } }
  };
  await fs.writeFile(path.join(stagingDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  const bundlePath = path.join(outRoot, `${packageName}.mcpb`);
  await createZipFromDirectory(stagingDir, bundlePath);
  console.log(`MCP bundle: ${bundlePath}`);
}

async function stageFiles(root, dir, names) {
  for (const name of names) {
    const data = await readDistributionFile(root, name);
    const target = path.join(dir, name);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, data, { mode: (await fs.stat(path.join(root, name))).mode & 0o777 });
  }
}

async function copyDependency(source, destination) {
  await fs.mkdir(destination, { recursive: true });
  for (const item of await fs.readdir(source, { withFileTypes: true })) {
    if (skipDependencyEntry(item.name)) continue;
    const from = path.join(source, item.name);
    const to = path.join(destination, item.name);
    if (item.isDirectory()) {
      await copyDependency(from, to);
    } else if (item.isFile()) {
      const data = await fs.readFile(from);
      checkDistributionData(item.name, data, true);
      await fs.writeFile(to, data, { mode: (await fs.stat(from)).mode & 0o777 });
    } else {
      throw new Error("Unexpected link or special file in a dependency");
    }
  }
}
