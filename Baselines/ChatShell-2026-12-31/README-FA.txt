ChatShell 1.0 - Project Summary Memory Update

Contents
- Start-ChatShell.ps1
- extension/background.js
- extension/content.js
- Install-ChatShell-Update.ps1

Installation
1. Extract this ZIP into a folder.
2. Run Install-ChatShell-Update.ps1 through the existing ChatShell Run in Windows button, or from PowerShell:
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File "FULL_PATH_TO_EXTRACTED_FOLDER\Install-ChatShell-Update.ps1"
3. The installer first creates a timestamped backup of all three current files under:
   Desktop\ChatShell-1.0-Memory\Backups
4. Restart the ChatShell Bridge.
5. Open chrome://extensions (or edge://extensions) and press Reload on ChatShell.
6. Refresh the ChatGPT page.

Important behavior
- The memory panel keeps its existing fixed launcher and glass-style panel.
- The panel now contains: Extract Project, Add to Memory, Read Memory, Backup, Restore Backup, Clear Memory, Close.
- Extract Project only inserts a prepared request into the ChatGPT composer. It does not send it.
- Add to Memory only accepts a complete assistant package between:
  ⟦CHAT_SHELL_MEMORY_START⟧
  ⟦CHAT_SHELL_MEMORY_END⟧
  It shows the character count and asks for confirmation before saving.
- Read Memory inserts saved project summaries into an empty composer. It never sends automatically.
- Backup creates a timestamped JSONL backup.
- Restore lists backups, asks for a selection and confirmation, and makes a safety copy of the current memory first.
- Clear Memory requires two confirmations and deletes only PROJECT-SUMMARIES.jsonl. Backup files and technical logs are preserved.
- Automatic full-conversation archive saving has been disabled.
- Existing old CHAT-MEMORY-TRANSCRIPT.jsonl and Archive files are left untouched; the new memory buttons do not read them.

Rollback
The installer backup folder contains the previous versions of all three files. Restore those three files to their original locations if needed.
