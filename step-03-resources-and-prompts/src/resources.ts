import {
	type McpServer,
	ProtocolError,
	ProtocolErrorCode,
	ResourceNotFoundError,
	ResourceTemplate,
} from "@modelcontextprotocol/server";
import * as notes from "./notes.ts";

// The SDK sends the whole resource list as one page, so it stays short here.
// Older notes can still be read by their URI, or found with list_notes.
const LIST_LIMIT = 50;

// A resource has no isError result like a tool, so a failure is a protocol error.
// The message is safe to show, and the details stay in the logs.
async function withStorageErrors<T>(run: () => Promise<T>) {
	try {
		return await run();
	} catch (error) {
		console.error("Notes storage failed", error);
		throw new ProtocolError(
			ProtocolErrorCode.InternalError,
			"The notes storage did not complete the request. Try again in a minute.",
		);
	}
}

export function registerNoteResources(server: McpServer, kv: KVNamespace) {
	server.registerResource(
		"note",
		new ResourceTemplate("note://{id}", {
			// Answers resources/list, which is what an app shows in its attach menu.
			list: async () => {
				const page = await withStorageErrors(() => notes.listNotes(kv, LIST_LIMIT));
				return {
					resources: page.notes.map((n) => ({
						uri: `note://${n.id}`,
						name: `note-${n.id}`,
						title: `${n.customer} (${n.type}, ${n.createdAt.slice(0, 10)})`,
						description: n.preview,
					})),
				};
			},
		}),
		{
			title: "Customer note",
			description: "The full text of one of Stockroom's account notes, as the sales rep typed it.",
			mimeType: "text/plain",
		},
		// Answers resources/read.
		async (uri, { id }) => {
			const parsed = notes.noteId.safeParse(id);
			const found = parsed.success ? await withStorageErrors(() => notes.getNote(kv, parsed.data)) : null;
			if (!found) throw new ResourceNotFoundError(uri.href);
			return { contents: [{ uri: uri.href, mimeType: "text/plain", text: found.text }] };
		},
	);
}
