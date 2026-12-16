# ChatShell 1.0 - Requirements

## Memory and conversation architecture
R01 - Stable toolbar.
R02 - Command management panel.
R03 - Detect new chat and show a temporary notification.
R04 - Archive conversations locally.
R05 - Conversation branch browser at upper-left.
R06 - Allow toolbar movement by mouse.
R07 - Lock and unlock toolbar position.
R08 - Display conversation tree.
R09 - Select one or multiple previous conversations.
R10 - Continue a conversation or use selected conversations as context.
R11 - Docs/Projects project memory folder.
R12 - Docs/Chats conversation archive folder.
R13 - Project-Memory.md primary memory.
R14 - Memory-Registry.json conversation and project index.
R15 - Session-Log.txt event log.
R16 - Unique ID for every conversation.
R17 - Parent conversation relationship.
R18 - Project relationship for every conversation.
R19 - Parent context transfers to a new child chat by default.
R20 - Other conversations enter active context only by explicit user selection.

## Context safety rules
- Archive conversations without loading all history into every new chat.
- Parent context is the default context for a child conversation.
- Never send a prompt automatically.
- Never execute a command without user approval.
- Keep project memory, working map and requirements distinct.
- Preserve the previous working version for rollback.

## Implementation status
The combined context endpoint is being added.
Conversation archiving and branch-tree behavior remain implementation tasks.
