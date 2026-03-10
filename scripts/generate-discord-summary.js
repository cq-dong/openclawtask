#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const os = require("os");

const workspaceDir = path.resolve(__dirname, "..");
const boardMdPath = path.join(workspaceDir, "BOARD.md");
const outputPath = path.join(workspaceDir, "DISCORD_PINNED.md");
const configPath = path.join(os.homedir(), ".openclaw", "openclaw.json");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function parseBoardMarkdown(markdown) {
  const lines = markdown.split(/\r?\n/);
  const data = {
    agentNotes: {},
    inProgress: [],
    todo: [],
    recentDone: [],
  };

  let section = "";
  let currentAgentId = "";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line === "## Agent Notes") {
      section = "agentNotes";
      currentAgentId = "";
      continue;
    }
    if (line === "## In Progress") {
      section = "inProgress";
      currentAgentId = "";
      continue;
    }
    if (line === "## Todo") {
      section = "todo";
      currentAgentId = "";
      continue;
    }
    if (line === "## Recent Done") {
      section = "recentDone";
      currentAgentId = "";
      continue;
    }

    if (section === "agentNotes" && line.startsWith("### ")) {
      currentAgentId = line.slice(4).trim();
      data.agentNotes[currentAgentId] = {};
      continue;
    }

    if (section === "agentNotes" && currentAgentId && line.startsWith("- ")) {
      const body = line.slice(2);
      const separatorIndex = body.indexOf(":");
      if (separatorIndex !== -1) {
        const key = body.slice(0, separatorIndex).trim().toLowerCase();
        const value = body.slice(separatorIndex + 1).trim();
        data.agentNotes[currentAgentId][key] = value;
      }
      continue;
    }

    if ((section === "inProgress" || section === "todo") && line.startsWith("- ")) {
      const parts = line.slice(2).split("|").map((part) => part.trim());
      if (parts.length >= 4) {
        data[section].push({
          priority: parts[0],
          owner: parts[1],
          task: parts[2],
          status: parts[3],
        });
      }
      continue;
    }

    if (section === "recentDone" && line.startsWith("- ")) {
      const parts = line.slice(2).split("|").map((part) => part.trim());
      if (parts.length >= 3) {
        data.recentDone.push({
          date: parts[0],
          owner: parts[1],
          task: parts.slice(2).join(" | "),
        });
      }
    }
  }

  return data;
}

const boardData = parseBoardMarkdown(fs.readFileSync(boardMdPath, "utf8"));
const config = readJson(configPath);

const agents = config.agents.list.map((agent) => {
  const note = boardData.agentNotes[agent.id] || {};
  return {
    id: agent.id,
    name: agent.name,
    model: agent.model || config.agents.defaults.model.primary,
    status: note.status || "idle",
    focus: note.focus || "-",
  };
});

const lines = [
  "# OpenClaw Team Board",
  "",
  "置顶说明：全局看板入口和当前团队摘要。",
  "",
  `- Agent 数量：${agents.length}`,
  `- 进行中任务：${boardData.inProgress.length}`,
  `- 待办任务：${boardData.todo.length}`,
  `- 最近完成：${boardData.recentDone.length}`,
  "",
  "## 当前模型",
  ...agents.map((agent) => `- ${agent.id}: ${agent.model}`),
  "",
  "## 当前状态",
  ...agents.map((agent) => `- ${agent.id}: ${agent.status} | ${agent.focus}`),
  "",
  "## 看板入口",
  "- GitHub Pages 启用后，将 `docs/index.html` 作为在线入口",
  "- 本地文件：`workspace-main/BOARD.html`",
  "",
  "## 更新方式",
  "- 手动刷新：`bash /root/.openclaw/workspace-main/scripts/update-board.sh`",
  "- 自动刷新：每 30 分钟运行一次系统 cron",
];

fs.writeFileSync(outputPath, `${lines.join("\n")}\n`, "utf8");
process.stdout.write(`Generated ${outputPath}\n`);
