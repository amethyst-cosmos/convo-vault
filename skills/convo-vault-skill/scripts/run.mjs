#!/usr/bin/env node

// This launcher never downloads software. Installation is a separate user action.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const configDir = process.env.CONVO_VAULT_HOME || path.join(os.homedir(), ".convo-vault");

const isProject = (dir) => Boolean(dir) && existsSync(path.join(dir, "cli", "convo-vault.mjs"));

function recordedProject() {
  try {
    const repo = JSON.parse(readFileSync(path.join(configDir, "config.json"), "utf8")).repo;
    if (typeof repo !== "string") return "";
    return repo.startsWith("~/") ? path.join(os.homedir(), repo.slice(2)) : repo;
  } catch {
    return "";
  }
}

function findProject() {
  return [
    process.env.CONVO_VAULT_DIR,
    recordedProject(),
    path.join(os.homedir(), "convo-vault")
  ].find(isProject) || "";
}

const command = process.argv[2] || "help";
if (!["help", "--help", "-h", "list", "export", "doctor", "verify"].includes(command)) {
  console.error("This Skill handles web export and checks. Run approved maintenance separately from the installation folder.");
  process.exit(1);
}
const project = findProject();
if (!project) {
  console.error("No installation found. Verify and unpack the Convo Vault release ZIP, then run node cli/convo-vault.mjs setup --no-skill --no-open from its folder.");
  process.exit(1);
}
const result = spawnSync(process.execPath, [path.join(project, "cli", "convo-vault.mjs"), ...process.argv.slice(2)], { stdio: "inherit" });
process.exit(result.status ?? 1);
