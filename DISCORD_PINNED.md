# OpenClaw Team Board

置顶说明：全局看板入口和当前团队摘要。

- Agent 数量：5
- 进行中任务：4
- 待办任务：0
- 最近完成：4

## 当前模型
- ling: qwen/qwen3-max-2026-01-23
- search: qwen/glm-5
- write: qwen/MiniMax-M2.5
- codex: qwen/qwen3-coder-plus
- chat: qwen/qwen3.5-plus

## 当前状态
- ling: active | task-center orchestration, mention discipline, routing coordination
- search: active | tutorial research, web search, fact checking
- write: active | tutorial drafting, polishing, structured writing
- codex: active | code implementation, automation, script support
- chat: active | daily conversation, lightweight Q&A

## 看板入口
- GitHub Pages 启用后，将 `docs/index.html` 作为在线入口
- 本地文件：`workspace-main/BOARD.html`

## 更新方式
- 手动刷新：`bash /root/.openclaw/workspace-main/scripts/update-board.sh`
- 自动刷新：每 30 分钟运行一次系统 cron
