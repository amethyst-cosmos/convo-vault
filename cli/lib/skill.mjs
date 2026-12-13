import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { readDistributionFile, SKILL_FILES } from "../../scripts/lib/distribution.mjs";
import { repoRoot } from "./backend.mjs";

const SKILL_NAME = "convo-vault-skill";
const SKILL_SOURCE = path.join(repoRoot, "skills", SKILL_NAME);

// Agents that read SKILL.md folders, with the folder they scan.
const AGENTS = {
  claude: { label: "Claude Code / Claude desktop", dir: path.join(os.homedir(), ".claude", "skills") },
  codex: { label: "Codex", dir: path.join(os.homedir(), ".codex", "skills") }
};

export function listAgentTargets() {
  return Object.entries(AGENTS).map(([id, agent]) => ({ id, ...agent }));
}

/**
 * Installs the skill folder (SKILL.md, scripts, agents) for the requested agents
 * ("auto" = those whose config folder already exists), or into `options.dir` when a
 * folder is given. Installed instructions never embed a personal directory name.
 */
export async function installSkill(target = "auto", options = {}) {
  const destinations = [];

  if (options.dir) {
    destinations.push({ id: "folder", label: "Folder", parent: path.resolve(options.dir) });
  } else {
    const ids = target === "all" ? Object.keys(AGENTS)
      : target === "auto" ? await detectAgents()
        : [target];

    for (const id of ids) {
      const agent = AGENTS[id];
      if (!agent) throw new Error(`Unknown agent "${id}". Use claude, codex, all, or auto.`);
      destinations.push({ id, label: agent.label, parent: agent.dir });
    }
  }

  const installed = [];

  for (const destination of destinations) {
    const skillDir = path.join(destination.parent, SKILL_NAME);
    const launcherDir = destination.id === "folder" ? "." : "$HOME/." + destination.id + "/skills/" + SKILL_NAME;
    await copySkillFolder(skillDir, launcherDir);
    installed.push({ id: destination.id, label: destination.label, path: path.join(skillDir, "SKILL.md") });
  }

  return installed;
}

async function copySkillFolder(destination, launcherDir) {
  for (const name of SKILL_FILES) {
    const data = await readDistributionFile(SKILL_SOURCE, name);
    const to = path.join(destination, name);
    await fs.mkdir(path.dirname(to), { recursive: true });
    if (name === "SKILL.md") {
      await fs.writeFile(to, data.toString("utf8").replaceAll("{{SKILL_DIR}}", launcherDir), "utf8");
    } else {
      await fs.writeFile(to, data);
    }
  }
}

async function detectAgents() {
  const found = [];
  for (const [id, agent] of Object.entries(AGENTS)) {
    const exists = await fs.stat(path.dirname(agent.dir)).then((stat) => stat.isDirectory(), () => false);
    if (exists) found.push(id);
  }
  return found;
}

export async function skillStatus() {
  const status = [];
  for (const [id, agent] of Object.entries(AGENTS)) {
    const file = path.join(agent.dir, SKILL_NAME, "SKILL.md");
    status.push({ id, label: agent.label, path: file, installed: await fs.stat(file).then(() => true, () => false) });
  }
  return status;
}
