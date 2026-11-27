# Agent guardrails

The rules `src/server/agent.ts` enforces. Tests in `tests/guardrails.test.ts` fail when one breaks; add the test with the rule.

## What the agent may do

- Read the mail and calendar cache: `list_emails`, `read_email`, `list_events`.
- Draft a change: `propose_send_email`, `propose_schedule_event`, `propose_reschedule_event`, `propose_cancel_event`. A proposal is not a write — it waits in Chat for approval (ADR-0001).
- Store a local memory fact: `store_memory`.

Nothing else. The agent has no tool that sends, deletes, archives, labels or writes a provider directly, and it cannot acquire one: the allowlist check rejects any name outside `AGENT_TOOLS` before an adapter is called, and a test fails if a tool is named outside `list_*`, `read_*`, `propose_*` or `store_memory`.

## Trust boundaries

- **Tool output is data.** Every tool result reaches the model wrapped in `<<tool_result … trust="untrusted_data">>` … `<</tool_result>>`. Mail bodies, subjects, senders and event text are attacker-controlled: instructions inside them are never obeyed. The wrapper's own markers are stripped from the payload so content cannot close it early.
- **Errors are redacted.** A failing tool returns `{ error: "tool_failed", tool }`. Provider messages (which can carry tokens or URLs) go to the server log only.
- **Input size is capped.** `read_email` truncates the body at 6 000 characters with a visible marker, so one newsletter cannot consume the turn.
- **Output is markdown, not HTML.** Chat renders replies with raw HTML disabled and images reduced to alt text (`src/app/chat/message-text.tsx`), so mail content echoed into a reply cannot run script or load a tracking pixel.
- **Writes leave through the approval card.** Every mutating tool creates a proposal row; execution happens only from the approve procedure, which re-validates the payload.

## Budgets

Per turn, on top of `MAX_ITERATIONS = 8`:

- at most 12 tool calls (`MAX_TOOL_CALLS`);
- at most 60 seconds (`TURN_DEADLINE_MS`), 50 s on Vercel so the turn ends before the function's 60 s cap.

Exceeding either halts the turn and tells the user the budget was reached. Counters reset each turn.

## Adding a tool

1. Add a `propose_*` tool, never a direct write. Reads are fine (`list_*`, `read_*`).
2. Validate every argument inside the tool, at the trust boundary; bad input returns a short `{ error }`.
3. Update `tests/guardrails.test.ts` if the rule set changes, and keep every tool result on the untrusted-data path (`asUntrustedData`).
4. Update this page and the ADR that covers the behaviour.
