#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const os = require("os");

const workspaceDir = path.resolve(__dirname, "..");
const boardMdPath = path.join(workspaceDir, "BOARD.md");
const boardHtmlPath = path.join(workspaceDir, "BOARD.html");
const configPath = path.join(os.homedir(), ".openclaw", "openclaw.json");
const agentsRoot = path.join(os.homedir(), ".openclaw", "agents");

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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
      const parts = line
        .slice(2)
        .split("|")
        .map((part) => part.trim());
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
      const parts = line
        .slice(2)
        .split("|")
        .map((part) => part.trim());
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

function getAgentRecentActivity(agentId) {
  const sessionsDir = path.join(agentsRoot, agentId, "sessions");
  if (!fs.existsSync(sessionsDir)) return "no session history";

  const sessionFiles = fs
    .readdirSync(sessionsDir)
    .map((name) => path.join(sessionsDir, name))
    .filter((filePath) => fs.statSync(filePath).isFile());

  if (sessionFiles.length === 0) return "no session history";

  let latestMtime = 0;
  for (const filePath of sessionFiles) {
    const mtimeMs = fs.statSync(filePath).mtimeMs;
    if (mtimeMs > latestMtime) latestMtime = mtimeMs;
  }

  return new Date(latestMtime).toLocaleString("zh-CN", { hour12: false });
}

function getPrimaryChannel(agentId) {
  const map = {
    ling: "任务中心",
    search: "搜索",
    write: "写作",
    codex: "编码",
    chat: "聊天",
  };
  return map[agentId] || "-";
}

function badgeClassForStatus(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized.includes("block")) return "blocked";
  if (normalized.includes("doing") || normalized.includes("active") || normalized.includes("working")) return "active";
  if (normalized.includes("ready") || normalized.includes("monitor")) return "waiting";
  return "idle";
}

function renderListRows(items, emptyText) {
  if (!items.length) {
    return `<tr><td colspan="4" class="empty">${escapeHtml(emptyText)}</td></tr>`;
  }

  return items
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(item.priority || item.date || "-")}</td>
          <td>${escapeHtml(item.owner || "-")}</td>
          <td>${escapeHtml(item.task || "-")}</td>
          <td>${escapeHtml(item.status || "-")}</td>
        </tr>`
    )
    .join("");
}

function main() {
  const boardMarkdown = fs.readFileSync(boardMdPath, "utf8");
  const boardData = parseBoardMarkdown(boardMarkdown);
  const config = readJson(configPath);
  const agents = config.agents.list.map((agent) => {
    const note = boardData.agentNotes[agent.id] || {};
    return {
      id: agent.id,
      name: agent.name,
      model: agent.model || config.agents.defaults.model.primary,
      status: note.status || "idle",
      focus: note.focus || "-",
      notes: note.notes || "-",
      primaryChannel: getPrimaryChannel(agent.id),
      recentActivity: getAgentRecentActivity(agent.id),
    };
  });

  const activeCount = agents.filter((agent) => badgeClassForStatus(agent.status) === "active").length;
  const blockedCount = agents.filter((agent) => badgeClassForStatus(agent.status) === "blocked").length;
  const generatedAt = new Date().toLocaleString("zh-CN", { hour12: false });

  const agentCards = agents
    .map(
      (agent) => `
        <article class="agent-card">
          <div class="agent-head">
            <div>
              <h3>${escapeHtml(agent.name)}</h3>
              <p class="agent-id">${escapeHtml(agent.id)}</p>
            </div>
            <span class="badge ${badgeClassForStatus(agent.status)}">${escapeHtml(agent.status)}</span>
          </div>
          <dl>
            <div><dt>Model</dt><dd>${escapeHtml(agent.model)}</dd></div>
            <div><dt>Primary Channel</dt><dd>${escapeHtml(agent.primaryChannel)}</dd></div>
            <div><dt>Focus</dt><dd>${escapeHtml(agent.focus)}</dd></div>
            <div><dt>Recent Activity</dt><dd>${escapeHtml(agent.recentActivity)}</dd></div>
            <div><dt>Notes</dt><dd>${escapeHtml(agent.notes)}</dd></div>
          </dl>
        </article>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>OpenClaw Team Board</title>
    <style>
      :root {
        --bg: #0f172a;
        --panel: #111827;
        --panel-2: #1f2937;
        --line: #334155;
        --text: #e5e7eb;
        --muted: #94a3b8;
        --accent: #22c55e;
        --warn: #f59e0b;
        --danger: #ef4444;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: "SFMono-Regular", "Menlo", "Monaco", monospace;
        color: var(--text);
        background:
          radial-gradient(circle at top, rgba(34, 197, 94, 0.18), transparent 30%),
          linear-gradient(180deg, #020617 0%, var(--bg) 100%);
      }
      .wrap {
        max-width: 1280px;
        margin: 0 auto;
        padding: 32px 20px 48px;
      }
      header {
        display: flex;
        justify-content: space-between;
        gap: 20px;
        align-items: flex-end;
        margin-bottom: 24px;
      }
      h1 {
        margin: 0;
        font-size: 32px;
        line-height: 1.1;
      }
      .sub {
        color: var(--muted);
        margin-top: 8px;
      }
      .summary {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 14px;
        margin-bottom: 24px;
      }
      .summary-card, .panel, .agent-card {
        background: rgba(17, 24, 39, 0.88);
        border: 1px solid rgba(148, 163, 184, 0.16);
        border-radius: 18px;
        box-shadow: 0 20px 60px rgba(2, 6, 23, 0.35);
        backdrop-filter: blur(8px);
      }
      .summary-card {
        padding: 18px;
      }
      .summary-card .label {
        color: var(--muted);
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      .summary-card .value {
        font-size: 30px;
        margin-top: 10px;
        font-weight: 700;
      }
      .agents-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 16px;
        margin-bottom: 24px;
      }
      .agent-card {
        padding: 18px;
      }
      .agent-head {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        align-items: flex-start;
        margin-bottom: 14px;
      }
      .agent-head h3 {
        margin: 0;
        font-size: 20px;
      }
      .agent-id {
        margin: 6px 0 0;
        color: var(--muted);
        font-size: 13px;
      }
      .badge {
        padding: 6px 10px;
        border-radius: 999px;
        font-size: 12px;
        white-space: nowrap;
      }
      .badge.active { background: rgba(34, 197, 94, 0.18); color: #86efac; }
      .badge.waiting { background: rgba(245, 158, 11, 0.18); color: #fcd34d; }
      .badge.blocked { background: rgba(239, 68, 68, 0.18); color: #fda4af; }
      .badge.idle { background: rgba(148, 163, 184, 0.18); color: #cbd5e1; }
      dl {
        margin: 0;
        display: grid;
        gap: 10px;
      }
      dt {
        color: var(--muted);
        font-size: 12px;
        margin-bottom: 4px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      dd {
        margin: 0;
        font-size: 14px;
        line-height: 1.45;
      }
      .tables {
        display: grid;
        grid-template-columns: 1fr;
        gap: 16px;
      }
      .panel {
        overflow: hidden;
      }
      .panel h2 {
        margin: 0;
        padding: 18px 18px 0;
        font-size: 20px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 12px;
      }
      th, td {
        padding: 14px 18px;
        text-align: left;
        border-top: 1px solid rgba(148, 163, 184, 0.12);
        vertical-align: top;
      }
      th {
        color: var(--muted);
        font-weight: 500;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      .empty {
        color: var(--muted);
      }
      footer {
        margin-top: 20px;
        color: var(--muted);
        font-size: 13px;
      }
      @media (max-width: 720px) {
        header { flex-direction: column; align-items: flex-start; }
        h1 { font-size: 26px; }
        th, td { padding: 12px 14px; }
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <header>
        <div>
          <h1>OpenClaw Team Board</h1>
          <div class="sub">全局看板，聚合多智能体模型、状态、任务和近期完成。</div>
        </div>
        <div class="sub">Generated at ${escapeHtml(generatedAt)}</div>
      </header>

      <section class="summary">
        <div class="summary-card"><div class="label">Agents</div><div class="value">${agents.length}</div></div>
        <div class="summary-card"><div class="label">Active</div><div class="value">${activeCount}</div></div>
        <div class="summary-card"><div class="label">Blocked</div><div class="value">${blockedCount}</div></div>
        <div class="summary-card"><div class="label">In Progress</div><div class="value">${boardData.inProgress.length}</div></div>
      </section>

      <section class="agents-grid">
        ${agentCards}
      </section>

      <section class="tables">
        <div class="panel">
          <h2>In Progress</h2>
          <table>
            <thead>
              <tr><th>Priority</th><th>Owner</th><th>Task</th><th>Status</th></tr>
            </thead>
            <tbody>${renderListRows(boardData.inProgress, "No in-progress tasks.")}</tbody>
          </table>
        </div>

        <div class="panel">
          <h2>Todo</h2>
          <table>
            <thead>
              <tr><th>Priority</th><th>Owner</th><th>Task</th><th>Status</th></tr>
            </thead>
            <tbody>${renderListRows(boardData.todo, "No pending tasks.")}</tbody>
          </table>
        </div>

        <div class="panel">
          <h2>Recent Done</h2>
          <table>
            <thead>
              <tr><th>Date</th><th>Owner</th><th>Task</th><th>Status</th></tr>
            </thead>
            <tbody>${renderListRows(boardData.recentDone.map((item) => ({ ...item, status: "done" })), "No recent completions.")}</tbody>
          </table>
        </div>
      </section>

      <footer>
        Source: BOARD.md for task data, openclaw.json for current agent models, session mtimes for recent activity.
      </footer>
    </div>
  </body>
</html>`;

  fs.writeFileSync(boardHtmlPath, html, "utf8");
  process.stdout.write(`Generated ${boardHtmlPath}\n`);
}

main();
