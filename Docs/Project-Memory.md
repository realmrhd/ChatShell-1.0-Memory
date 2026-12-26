# ChatShell - Project Memory

## Project purpose
ChatShell is a Windows desktop assistant project. It connects ChatGPT in the browser to a local PowerShell bridge and local tools.

## User preferences
- Persian language is preferred.
- The user is a beginner in programming.
- Provide complete, ready-to-copy files rather than small patches.
- Prefer free and local-first solutions.
- Explain actions simply and avoid repeated tests.
- Do not automatically send inserted text to ChatGPT; the user must press Send.

## Current architecture
- Project folder: C:\Users\SM\Desktop\ChatShell
- Local bridge: http://127.0.0.1:8765
- Bridge token file: chatshell.token
- Persistent command log: Docs\Session-Log.txt
- Persistent project memory: Docs\Project-Memory.md
- Browser extension files: extension\content.js, extension\background.js, extension\manifest.json

## Current bridge features
- Windows PowerShell 5.1
- HTTP listener bound to 127.0.0.1:8765
- Token-protected API
- One active command at a time
- Windows Job Object process-tree management
- Stop/cancel support
- 60-second command timeout
- Live stdout and stderr capture
- Progress marker support through COPY_PROGRESS
- In-memory history of the latest 30 commands
- Persistent Session-Log.txt
- UTF-8 output handling

## Current extension features
- Three code-block buttons:
  1. Run in Windows
  2. Copy ChatShell execution output
  3. Insert ChatShell execution output into the chat composer
- Live command manager panel
- Stop and Retry controls
- PID, elapsed time, progress and output display
- Independent code-block scrolling
- Fixed-width toolbar layout with wrapping
- Persian Unicode labels

## Project memory behavior
- On a new ChatGPT conversation, the extension requests GET /memory.
- The memory is inserted into the message composer.
- The extension must never send the message automatically.
- Existing conversations must not receive automatic memory insertion.
- User-entered text must never be overwritten.
- The Session-Log.txt and Project-Memory.md files remain separate.

## Important safety notes
- Never store passwords, API keys, access tokens or other secrets in this file.
- Do not put chatshell.token contents in project memory.
- Keep a backup before replacing project files.

## Current next steps
- Replace the three coordinated files: Start-ChatShell.ps1, extension\background.js, extension\content.js.
- Restart the local bridge.
- Reload the browser extension.
- Test GET /health.
- Open a new ChatGPT conversation and verify memory insertion.
- Confirm that the inserted memory is not sent automatically.
- Verify code buttons, output copy/send, Stop and Retry.

## Update notes
Add important architecture changes, completed work and next steps below.