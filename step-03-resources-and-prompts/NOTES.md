# Step 03 notes: Resources and Prompts

Live server: https://learn-mcp-step-03.asif-builds.workers.dev/mcp
Route: FDE Hackathon
Hours: in class 1 · at home 5 · total 6

## What I built and how to run it

I updated my notes server from Step 02 so that each note is also published as an MCP resource using a `note://{id}` resource template that returns the note's text. I added list-changed notifications for when notes are created or deleted, along with one prompt called `summarize_notes` that takes an optional `tag` argument. I kept all of the existing notes tools in place as well, so the same notes can be accessed through tools, resources, or the prompt.

Run these from `step-03-resources-and-prompts/`:

| Job | Command |
| --- | --- |
| Install the packages | `npm install` |
| Run it locally | `npm run dev`, then use `http://localhost:5173/mcp` |
| Check the types | `npm run typecheck` |
| Run the tests | `npm test` |
| Deploy it | `npx cf auth login` once, then `npm run deploy` |

The notes are in this step's own Workers KV storage, `learn-mcp-step-03-notes`. There is no sign-in until Step 04, so the server holds made-up notes only.

## My decisions

- I decided to have the `tag` argument in `summarize_notes` represent the note type so users can filter their summaries cleanly.
- When ChatGPT only showed the connector without surfacing resources or prompts in the UI, I decided to test and verify them directly in the MCP Inspector, while keeping the tools available so everything still works across clients.

## Tool, resource or prompt?

The question to ask is who should decide to use it: the model (tool), the app or user (resource), or the user (prompt).

| Feature | What it is | Why |
| --- | --- | --- |
| `list_notes` | Tool | The model needs it to find notes while it answers, and it takes a limit and a cursor. |
| `get_note` | Tool | The model reads a full note when a preview is not enough. |
| `create_note` | Tool | It changes data, and a resource can only be read. |
| `delete_note` | Tool | It changes data, and its `destructiveHint` helps the client decide when to ask first. |
| `note://{id}` | Resource | A rep can attach one note to a chat on purpose, without waiting for the model to look for it. |
| `summarize_notes` | Prompt | A manager starts the same request each week, so they pick it instead of typing it. |

**Should anything move?** Not now. `get_note` and `note://{id}` return the same note, and both should stay: the tool is for the model, the resource is for the person, and some clients only show tools. `summarize_notes` is the one to move later, to a skill in Step 10.

One limit: the resource list shows the newest 50 notes, because the SDK sends that list as a single page. An older note can still be read at its address.

## Change notifications

A client that wants to know about changes opens a `subscriptions/listen` request, and the server keeps that response open as a stream. After a note is saved or deleted, `handler.notify.resourcesChanged()` writes a short message to the open streams. The message only says that the list changed, so the client then asks for `resources/list` again.

It only reaches clients with an open stream on the same handler, because the handler keeps its streams in the memory of one running copy of the Worker. Another copy has its own handler and can't see them. That is fine here: a missed message loses no data, because the notes are in KV and the next `resources/list` reads them from there. KV itself can take up to a minute to show a change in its list.

To watch it, run `npm run dev`, then use two more terminals in this folder. The first one stays open and waits:

```powershell
curl.exe -N http://localhost:5173/mcp -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -H "MCP-Protocol-Version: 2026-07-28" -H "Mcp-Method: subscriptions/listen" -d "@watch/listen.json"
```

The second one creates a note, and `notifications/resources/list_changed` appears in the first:

```powershell
curl.exe http://localhost:5173/mcp -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -H "MCP-Protocol-Version: 2026-07-28" -H "Mcp-Method: tools/call" -H "Mcp-Name: create_note" -d "@watch/create-note.json"
```

## Why MCP prompts are rarely used, and how a skill differs

A prompt only runs if a person finds it in a menu and picks it, and clients show that menu differently or not at all. Most people just type what they want, and the model can't pick a prompt by itself.

| | MCP prompt | Skill served over MCP (Step 10) |
| --- | --- | --- |
| Who picks it | The user, from a menu | Usually the model, when the task matches the skill's description |
| When it loads | When the user picks it, as a message in the chat | The short description first, and the full instructions only when needed |
| Across clients | Needs a prompt menu in each client | Needs no menu, because the instructions are read as `skill://` resources. Client support is still rolling out |

## How Claude and ChatGPT show them

- Claude, prompt: `summarize_notes` is offered, with a box for `tag`. Adding it attaches the prompt's text to the message as a file, `summarize_notes_text`. After sending, Claude read the file, called `list_notes` and summarized the Karachi Foods note. This worked with the tag `call`, and with the box empty after the fix below.
- Claude, resource: the Karachi Foods note can be attached to a message, and it appears as a one-line file named `note-<its ID>`. In `claude.png` the note and the prompt are attached to the same message, and Claude recognized the note in the list as the one attached.
- ChatGPT (web, 27 December 2026): it showed neither. The `@` and `+` menus list the `learn-mcp-step-03` connector, but no note to attach and no prompt to pick (`chatgpt-menu.png`).
- ChatGPT, tools: these work. Asked to summarize the last 7 days of customer notes, it used the connector and summarized the Karachi Foods note (`chatgpt.png`).
- MCP Inspector 2.21.0, used because ChatGPT showed neither: under **Resources**, the Karachi Foods note opens at its `note://` address and shows its text (`inspector-resource.png`). Under **Prompts**, `summarize_notes` with an empty tag returns the message for all notes (`inspector-prompt.png`).

## A bug found by testing in Claude: the empty Tag box

`tag` was optional, and the tests passed, but in Claude an empty Tag box gave "Failed to attach prompt". Only a single word such as `call` worked.

**Cause:** "optional" covered a tag that is left out, but not a blank one. A direct call with `tag: ""` was refused, and the same call with no tag worked. So Claude most likely sends the empty box as `""` (its request itself was not captured).

| What is in the Tag box | Before | After |
| --- | --- | --- |
| Nothing, or only spaces | Refused | All notes |
| `call` | Call notes | Call notes |
| `Call`, or a space after the word | Refused | Call notes |
| `call, visit, email or other` | Refused | Still refused, because it is not one type |

| | Hint shown for the box |
| --- | --- |
| Before | Only include one type of note: call, visit, email or other. Leave out for all notes. |
| After | Leave empty for all notes, or type one word: call, visit, email or other |

The new tests cover a blank tag too. After the fix, the empty box also worked in Claude: the prompt attached, and the summary covered all notes instead of only calls.

## Practice

Practice: still to do

## Reflection

- What I learned: I learned the difference between the three MCP primitives and who controls each one: the model chooses tools, the app or user chooses resources to attach, and the user picks prompts from a menu. I also learned how resource templates (`note://{id}`) and list-changed notifications work, and why prompts are rarely used today compared to skills served over MCP.
- What was hard, and how I got past it: The hardest part was catching the empty Tag box bug when testing `summarize_notes` in Claude. Finding it during live testing in Claude, fixing the bug, and re-testing it got everything working properly—and using the MCP Inspector helped me verify the server's resources and prompts when ChatGPT didn't display them.
- What I will learn next on my own: Next, I'm moving on to Step 04 to learn how to add sign-in and authorization to the MCP server.
