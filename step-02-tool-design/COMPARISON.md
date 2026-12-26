# A bad tool and a good tool, side by side

The bad tool is in [examples/bad-notes-tool.ts](examples/bad-notes-tool.ts). It is never imported, so it is never deployed. The good tools are in [src/tools.ts](src/tools.ts).

Both can save and delete a note. The difference is what the model can see: it never reads the code, only the name, the description and the input schema.

| | Bad: `process` | Good: `create_note`, `delete_note` | Why the good one is called correctly more often |
| --- | --- | --- | --- |
| **Name** | `process` says nothing about notes | Says the action and the thing | Some clients search tool names for the user's words. "Save a note" matches `create_note`, not `process` |
| **Description** | None | Says what it does, when to use it, what it returns and which tool to use instead | The model does not have to guess |
| **Input** | `action` is any text and `data` is anything | Required fields, length limits, a list of allowed types and an exact ID format | A wrong call is refused before the code runs, with a message about the wrong field |
| **One job per tool** | Adding and deleting share one tool | Each action is its own tool | Each tool gets its own input rules and safety labels |
| **Safety labels** | None | `delete_note` is marked destructive, and the read tools are marked read only | The app can ask the user before a delete, without asking before every read |
| **Result** | `ok` | The saved note, with its ID, as structured data and as short text | The model can use the ID in its next call |
| **Errors** | `ERR_1`, and `ok` even when it deleted nothing | "No note has the ID … Use list_notes to find the right ID." | The model knows what went wrong and what to try next |

## One request, two results

A sales rep says: "Remove the note about Lahore Traders."

- **Bad:** the model has to guess that `process` is the right tool, then guess the action. If it sends `remove`, the tool fails with `ERR_1`. If it guesses `delete` with a wrong ID, the tool answers `ok` and the note is still there.
- **Good:** the model can call `list_notes` to find the ID, then `delete_note`. The app can ask the rep to confirm, because the tool is marked destructive.

This comparison explains the design. It does not measure how often each version is called correctly.
