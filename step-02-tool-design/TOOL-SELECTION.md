# Does the model pick the right tool?

## Round 1, version 1.0.0, 26 December 2026

**App:** Claude Desktop, one try. **Prompt 1:**

> I just called Ali at Karachi Foods. He wants a price list on Friday, delivery before 9 in the morning, and a discount if he orders more than 200 cartons. Please save that.

| Expected | What happened |
| --- | --- |
| `create_note` | Claude showed "Updated memory" and saved it in its own memory. The server had no notes afterwards |

**What we know:** the connector was on when it was checked after the prompt. We did not check it before the prompt, so it may have been off.

**Likely reason (not proven):** "Please save that" does not say where. The old description also said "remember", which is what Claude's own memory does, and nothing said that these notes are a shared sales record.

## What changed in version 1.1.0

Only the wording changed. The tool names, inputs and code are the same.

| | Before | After |
| --- | --- | --- |
| `create_note` | Create and save a new note about a customer. Use this when the user wants to note, log, record or remember a call, visit, email or follow-up. | Save a customer call, visit, email or follow-up to Stockroom's account notes, the record a sales team shares. Use this when a sales rep says what happened with a customer and wants it saved, logged, noted or recorded. |
| `list_notes` | List saved customer notes (calls, visits, emails and follow-ups), newest first. Use this to see recent notes, to find what was noted about a customer, or to find a note's ID. | List Stockroom's account notes: what sales reps wrote about customer calls, visits, emails and follow-ups, newest first. Use this to see which customers have recent notes, to find what was written about a customer, or to find a note's ID. |
| Server instructions | None | Stockroom's account notes: a shared record of what sales reps discussed with their customers, such as calls, visits, emails, promises and follow-ups. The tools save, list, read and delete these notes. |

The new wording says what the tools are for. It does not tell the model to avoid its memory or other tools.

## Round 2, version 1.1.0, 26 December 2026

**App:** Claude Desktop, one try, new chat, same prompt 1.

| Expected | What happened |
| --- | --- |
| `create_note` | A second miss. Claude showed "Updated memory" again. The server still had no notes |

**What the server logs show:** Claude fetched the tool list from version 1.1.0 at 18:50 UTC, before the screenshot arrived at 18:51 UTC. No `create_note` call from Claude reached the server in either round. So old wording is an unlikely reason for this miss.

**What we still don't know:** the screenshot does not show if the connector was on in that chat, and the logs can't tell us.

**Next test:** the same prompt with Claude's memory paused, to see if memory is what wins over the tool.

## Round 3, version 1.1.0, memory paused, 26 December 2026

**App:** Claude Desktop, one try, new chat, same prompt 1, Claude's memory paused.

| Expected | What happened |
| --- | --- |
| `create_note` | Correct. Claude called it with customer Karachi Foods and type `call`, and the note is on the server. See [claude.png](claude.png) |

**What this shows:** Claude's own memory was competing with the tool. With memory paused, Claude picked the tool.

**What this does not show:** whether the new wording helped. The old wording was never tried with memory paused, and each round is only one try.

**What it means for a real client:** a good description may not be enough when the app has its own feature for the same request. A sales rep can say where to save, for example "save that in Stockroom". We have not tested that sentence.

## All five prompts, version 1.1.0

One try each. In Claude, memory was paused for prompts 2 to 5. In ChatGPT, the connector was picked with `@` in prompt 1, so ChatGPT was told which connector to use, but not which tool. We did not record whether ChatGPT's memory was paused. The server logs confirm the tools that both apps called.

| Prompt | Expected | Claude | ChatGPT |
| --- | --- | --- | --- |
| 1. Save the Karachi Foods call | `create_note` | Memory on: missed. Memory paused: correct | Correct |
| 2. Save the Lahore Traders visit | `create_note` | Correct, saved as a `visit` | Correct, saved as a visit |
| 3. Customers I wrote about recently | `list_notes` | Correct, named both customers | Correct, named both customers |
| 4. Karachi Foods, word for word | `get_note` | Correct, gave the full saved text | Correct. It called `get_note` twice, once for each Karachi Foods note |
| 5. Remove Lahore Traders | `delete_note` | Correct. Claude showed the note, said deleting is permanent and asked first. After a yes, it deleted only that note | Correct. It called `get_note` to check the note, then `delete_note`. It did not ask in the chat, and no pop-up appeared |

**Different apps handle a delete differently.** The label on `delete_note` is the same for both, but only Claude asked before the delete. ChatGPT deleted the note without asking. `destructiveHint` is a hint, not a lock, so the server can't rely on the app to ask.

## Also found in testing: a new note can be missing from the list at first

On the live server, `list_notes` was called right after `create_note` and the new note was not there yet, because KV can take up to a minute to show a change. The old message, "There are no saved notes yet", would have misled the model. It now says that a note saved in the last minute may not show yet.
