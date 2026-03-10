# Team Board

This file is the source of truth for the team board.

- Edit agent status, focus, tasks, and recent completions here.
- Models are synced from `~/.openclaw/openclaw.json` during board generation.
- Generate HTML with `bash scripts/update-board.sh`.

## Agent Notes

### ling
- Status: active
- Focus: task-center orchestration, mention discipline, routing coordination
- Notes: planning must not use `@`; only the execution step may mention exactly one agent

### search
- Status: active
- Focus: tutorial research, web search, fact checking
- Notes: replies in `任务中心` only when explicitly mentioned

### write
- Status: active
- Focus: tutorial drafting, polishing, structured writing
- Notes: starts only after search handoff or explicit writing-phase instruction

### codex
- Status: active
- Focus: code implementation, automation, script support
- Notes: dedicated coding work in `编码`; only joins `任务中心` when explicitly mentioned

### chat
- Status: active
- Focus: daily conversation, lightweight Q&A
- Notes: owns `聊天`; should not interfere with task-center coordination

## In Progress

- P1 | ling | Stabilize task-center collaboration and mention rules | doing
- P1 | ling | Build the first board pipeline from markdown to html | doing
- P2 | search | Keep collecting OpenClaw and Discord routing references | monitoring
- P2 | write | Prepare reusable tutorial structure for multi-agent docs | ready

## Todo

- P1 | ling | Add cron-based board refresh every 30 minutes
- P1 | ling | Add pinned Discord summary text for the board link
- P2 | codex | Add model switch helper that also updates board data
- P2 | ling | Add nightly patrol summary section to the board

## Recent Done

- 2026-03-10 | ling | Upgraded OpenClaw from 2026.3.2 to 2026.3.8
- 2026-03-10 | ling | Added codex and chat agents with dedicated channels
- 2026-03-10 | ling | Tightened task-center rules: planning text must not use `@`
- 2026-03-10 | ling | Restricted visible public collaboration to one real mention per message
