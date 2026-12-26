# Step 01 notes: Hello World, a minimal remote MCP server on Cloudflare

Live server: https://learn-mcp-step-01.asif-builds.workers.dev/mcp
Route: FDE Hackathon
Hours: in class 3 · at home 3 · total 6

## What I built and how to run it

A remote MCP server on Cloudflare Workers with no sign-in and two read-only tools:

- `greet` takes a required `name` and returns a greeting.
- `get_time` takes an optional IANA `timezone` (UTC if left out) and returns the current time. An unknown timezone gets an error that says how to fix it.

Run these from `step-01-hello-world/`:

| Job | Command |
| --- | --- |
| Install the packages | `npm install` |
| Run it locally | `npm run dev`, then use `http://localhost:5173/mcp` |
| Inspect it | `npx @modelcontextprotocol/inspector@2.20.0`, choose Streamable HTTP and enter the local address |
| Check the types | `npm run typecheck` |
| Run the tests | `npm test` |
| Deploy it | `npx cf auth login` once, then `npm run deploy` |

## The no-state experiment

`createServer` builds a new MCP server for every request. Claude tested what happens when one server is shared by every request, then put the code back:

| Version | 20 calls at once |
| --- | --- |
| Shared server, instant `greet` | Passed, so the test alone does not catch this mistake |
| Shared server, `greet` slowed by 50 ms | Failed with "Internal server error" |
| New server per request, `greet` slowed by 50 ms | Passed |

## My decisions

- I chose `asif-builds` because it's my personal brand for building and selling MCP apps.
- I tested locally with the MCP Inspector and ran the concurrency test before deploying so I could make sure both tools worked properly and check that requests don't get mixed up before putting the `/mcp` URL live.

## Practice

Practice: 1 B, 2 D, 3 A, 4 C, 5 A, 6 C, 7 B, 8 D, 9 B, 10 C, 11 D, 12 C, 13 A, 14 A, 15 D

## Reflection

- What I learned: I learned how to build and deploy a minimal, stateless remote MCP server in TypeScript on Cloudflare Workers over Streamable HTTP (`/mcp`), register tools like `greet` and `get_time`, and connect the same server to both Claude and ChatGPT.
- What was hard, and how I got past it: The trickiest part was when my server URL stopped responding and the name went back to `asifshah-atco` after I saved it, so the address stopped working. I set `asif-builds` again, then waited for it to spread.
- What I will learn next on my own: Next, I want to move on to Step 02 to learn how to design better tools with clearer descriptions and schemas, and get more comfortable reading the stateless MCP request/response flow.
