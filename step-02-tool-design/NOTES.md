# Step 02 notes: Designing Good Tools

Live server: https://learn-mcp-step-02.asif-builds.workers.dev/mcp
Route: FDE Hackathon
Hours: in class 3 · at home 3 · total 6

## What I built and how to run it

I built a stateless remote MCP server for Stockroom's customers' sales reps to manage account notes (such as recording follow-ups like "called Ali at Karachi Foods, wants a price list on Friday"). It provides four focused tools—`list_notes`, `get_note`, `create_note`, and `delete_note`—with clear descriptions, Zod input schemas, structured outputs, recoverable errors, and safety annotations (`readOnlyHint` and `destructiveHint`). The notes are saved in Cloudflare Workers KV (bound as `NOTES`), so every copy of the Worker can access the same data across requests.

Run these from `step-02-tool-design/`:

| Job | Command |
| --- | --- |
| Install the packages | `npm install` |
| Run it locally | `npm run dev`, then use `http://localhost:5173/mcp` |
| Check the types | `npm run typecheck` |
| Run the tests | `npm test` |
| Deploy it | `npx cf auth login` once, then `npm run deploy` |

The bad tool and good tool comparison is in [COMPARISON.md](COMPARISON.md). The tool selection results, with the wording before and after, are in [TOOL-SELECTION.md](TOOL-SELECTION.md).

## My decisions

- I kept the four note tools (`list_notes`, `get_note`, `create_note`, `delete_note`) separate instead of splitting every field or combining everything into one tool, so each tool has a clear job, its own annotations, and doesn't waste context with full note text when only summaries are needed.
- After Claude used its own memory twice, I paused memory and sent the same prompt again, to check whether memory was competing with my tool. It then called `create_note`.

## Practice

Practice: still to do

## Reflection

- What I learned: I learned that tool design is the real interface of an MCP server because the model only sees tool names, descriptions, and input schemas—never our code. I also learned how to use Zod schemas as guardrails, return both structured content and a short human-readable summary, return recoverable errors instead of throwing, add `readOnlyHint` and `destructiveHint` annotations, and store notes in Cloudflare Workers KV so state survives across stateless Worker copies.
- What was hard, and how I got past it: Getting Claude to use my tool instead of its built-in memory. Improving the tool description didn't fix it, but pausing memory did. I also saw that Claude asked in the chat before deleting, and ChatGPT didn't—it didn't show a pop-up either.
- What I will learn next on my own: Next, I'm moving on to Step 03 to learn about Resources and Prompts—the other two MCP primitives—and how they work alongside tools.
