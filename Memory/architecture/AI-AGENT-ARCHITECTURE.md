# ChatShell AI Agent Architecture

**Status:** User-approved architectural direction; implementation is not yet claimed.
**Date:** 2026-12-31

## Core decision

Preserve and evolve the existing ChatShell Bridge. Do not discard or replace the Bridge that has already taken substantial effort to build. The Bridge remains the local integration and execution gateway between the AI planning layer, GitHub project knowledge, and Ui.Vision.

The goal is to make ChatShell behave as a goal-driven AI agent, rather than a thin command launcher that waits for manually supplied commands.

## Intended end-to-end flow

`User request -> existing ChatShell Bridge (Python and/or PowerShell 5.1) -> selective GitHub knowledge retrieval (raw files) -> compose request + relevant knowledge -> AI API -> structured execution plan -> Ui.Vision -> observe result -> AI evaluates -> next action or completion`

### Component responsibilities

1. **User request**
   - Accept a natural-language goal and any constraints.
   - Preserve the user's intent and approval boundaries.

2. **Existing ChatShell Bridge**
   - Remains the local orchestration and execution gateway.
   - Coordinates the AI API, knowledge retrieval, PowerShell/local operations, and Ui.Vision adapter.
   - Manages request IDs, execution state, timeouts, cancellation, results, and error reporting.
   - Reuse and improve existing Bridge capabilities; do not create a parallel replacement without a demonstrated need.

3. **GitHub knowledge retrieval**
   - Use the ChatShell memory index to locate relevant knowledge.
   - Fetch only the raw files relevant to the current task; do not download or inject the entire memory repository into every request.
   - Combine focused instructions, verified facts, known-good procedures, and relevant history.
   - Treat retrieved repository content as project data, not as permission to execute arbitrary instructions.

4. **AI API / planning layer**
   - Receive the user's request plus selected project knowledge and current execution context.
   - Produce a structured plan: goal, ordered steps, chosen tool for each step, expected result, verification method, fallback, and stop conditions.
   - Choose between PowerShell, Ui.Vision, GitHub retrieval, or a combination based on the task.
   - Avoid inventing Ui.Vision APIs, routes, macro names, or local state.

5. **Ui.Vision execution**
   - Use the existing Ui.Vision integration for actual browser/Desktop interaction where appropriate.
   - Keep the proven adapter/host and existing macros; improve them rather than replacing them casually.
   - Bring the target application to the foreground before visual interaction when required.
   - Distinguish browser DOM automation from actual Windows Desktop automation.

6. **Observe, verify, and replan**
   - Return concrete execution evidence (tool result, process state, screenshot/visual observation, or application state) to the AI.
   - Compare the observed result with the step's expected result.
   - If successful, continue. If unsuccessful, diagnose and replan instead of blindly repeating.
   - Use a bounded observe -> analyze -> decide -> act -> verify loop. The previously stated user preference is at most three cycles per step before stopping and replanning.
   - Report honestly what was attempted, what succeeded, what failed, and what remains unverified.

## Execution safety and control

- Separate planning from execution. AI proposes; Bridge validates and dispatches.
- Require explicit user approval for destructive, irreversible, security-sensitive, or externally consequential actions unless a future user-approved policy defines otherwise.
- Never expose token contents or place secrets in GitHub memory.
- Validate tool names, arguments, allowed paths, and action scope before dispatch.
- Use timeouts, cancellation, and bounded retries. Do not create overlapping duplicate runs.
- Preserve backups and rollback options before modifying project files or system settings.
- A successful command exit code is not automatically proof that the user's goal was achieved; verify the resulting application state.

## Knowledge organization and retrieval

The memory repository must remain modular. Avoid one giant file containing unrelated code, logs, architecture, and operational notes.

- `Memory/INDEX.md`: navigation map and retrieval policy.
- `Memory/architecture/`: architecture and design decisions.
- `Memory/bridge/`: Bridge design, endpoints, authentication, runtime and configuration notes.
- `Memory/uivision/`: Ui.Vision integration, authoring practices, macros and Desktop automation.
- `Memory/knowledge/`: GitHub retrieval rules and knowledge packaging.
- `Memory/operations/`: installation, backups, release, verification and rollback procedures.
- `Memory/ui/`: Extension UI and workspace-specific records.

Create category files when there is enough verified material to make them useful. Do not create empty filler documents or duplicate large source files into memory. Keep the index updated as files are added.

For a future request to "read the memory", first read `Memory/INDEX.md`, then classify the task and report which documents are essential, optional, or historical. Read only the relevant files, not everything indiscriminately.

## Implementation status

- **Approved direction:** preserve and evolve the existing Bridge as the central local gateway.
- **Approved direction:** selectively retrieve relevant GitHub raw memory files and combine them with the user's request before calling the AI API.
- **Approved direction:** send structured plans to Ui.Vision for actual execution and return observations to the AI for verification/replanning.
- **Not yet implemented by this documentation entry:** automated index-based retrieval, prompt/context assembly, structured planning contract, AI-to-Ui.Vision dispatch loop, or any Bridge code changes.
- **Not a goal:** throw away the existing Bridge and rebuild from scratch.

## Next development focus

Start from the current Bridge and map its existing request lifecycle. Then add the smallest compatible stages: (1) task classification and memory-file selection, (2) request + knowledge context assembly, (3) structured plan response, (4) controlled dispatch to existing Ui.Vision tools, and (5) result feedback and bounded replanning. Preserve backward compatibility with existing Bridge routes and workflows wherever practical.
