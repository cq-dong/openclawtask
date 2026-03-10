# GitHub Pages Setup

This workspace now contains a minimal GitHub Pages publish structure for the team board.

## Files

- `BOARD.md`: editable source of task/status data
- `BOARD.html`: locally generated board output
- `docs/index.html`: GitHub Pages entrypoint copied from `BOARD.html`
- `DISCORD_PINNED.md`: short summary text suitable for a pinned Discord message
- `scripts/update-board.sh`: refreshes board artifacts locally
- `scripts/publish-board.sh`: commits and pushes board artifacts after a refresh

## One-time setup

1. Add a remote:
   `git -C /root/.openclaw/workspace-main remote add origin <your-github-repo-url>`
2. Push the branch:
   `git -C /root/.openclaw/workspace-main push -u origin master`
3. In GitHub Pages settings:
   - Source: `Deploy from a branch`
   - Branch: `master`
   - Folder: `/docs`

## Daily usage

- Refresh locally:
  `bash /root/.openclaw/workspace-main/scripts/update-board.sh`
- Publish to GitHub:
  `bash /root/.openclaw/workspace-main/scripts/publish-board.sh`

## Discord

Pin the contents of `DISCORD_PINNED.md` in your collaboration channel, and replace the board URL line after Pages is enabled.
