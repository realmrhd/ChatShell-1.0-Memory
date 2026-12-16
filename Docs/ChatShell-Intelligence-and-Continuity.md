# ChatShell - Intelligence and Continuity

## Purpose
This document defines the persistent operational memory of ChatShell.
It complements:
1. Project requirements and goals.
2. Master Technical Map and source inventory.
3. Intelligence, decisions, questions and continuity.

## Core rules
- The test project is the only writable project.
- The original ChatShell project is read-only.
- Never ask the user for a path already recorded in the project maps.
- Search the project maps before asking where a file is.
- If a path is missing, search relevant project folders and record the result.
- Do not ask again for information already present in operational memory.
- Ask one precise question only when essential information is unavailable.
- Record questions, answers, decisions, errors and completed actions.
- Record unfinished work and the exact next step.
- Never claim an unimplemented feature is complete.
- Never send a message or execute a command without user approval.

## Three-document architecture
### 1. Requirements and goals
Defines desired behavior, priorities and acceptance criteria.

### 2. Master technical map
Defines project paths, source files, versions, APIs, dependencies and source fingerprints.
It must be regenerated after relevant source changes.

### 3. Intelligence and continuity
Defines decisions, user answers, questions, failures, progress and next actions.

## Persistent memory
Store operational records locally under:
Memory\Logs\
Memory\Decisions.jsonl
Memory\Questions.jsonl
Memory\Continuity.json

## Extension availability
- Use Manifest V3 event-driven architecture.
- Do not assume a Chrome service worker can remain permanently alive.
- Recover on page load, browser startup and extension events.
- Reconnect to the local Bridge after disconnection.
- Display connection state to the user.
- Never silently send messages.

## Bridge monitoring
- Check Bridge health when the extension initializes.
- Detect connection loss and attempt controlled reconnection.
- Record connection state transitions.
- Preserve existing command cancellation and single-command protections.

## Conversation archive
- Archive conversations locally.
- Assign stable unique conversation IDs.
- Preserve parent and project relationships.
- Record title and timestamps.
- Keep archive storage separate from active context selection.

## Context manager
- Provide a draggable floating glass control.
- Support position lock and unlock.
- List archived conversations.
- Allow multiple selections.
- Apply stores references, not full transcripts.
- Parent context is inherited by default.
- Removing a selection removes it from active context.
- Retrieve relevant excerpts only when explicitly requested.
- Never claim that a conversation ID alone exposes its contents to the AI.
- Never dump entire transcripts into the composer.

## Intelligence workflow
1. Read the current task.
2. Consult this document and the technical map.
3. Search existing decisions and answers.
4. Locate relevant files from the map.
5. Ask only for essential missing information.
6. Record the question and its answer.
7. Perform only approved actions.
8. Record results, errors and changed files.
9. Update the technical map.
10. Record the next unfinished step.

## Acceptance criteria
- A repeated path question is answered from the map.
- A repeated decision is recovered from the decision log.
- Questions and answers have timestamps and IDs.
- Bridge disconnection is detected and logged.
- Extension recovers after page reload.
- Conversation references can be selected and removed.
- Relevant archive excerpts are retrieved only on explicit request.
- No automatic message sending.
- Original project remains unchanged.

## Implementation status
This document records requirements, not proof of implementation.
Each feature must be marked implemented only after source inspection and runtime validation.