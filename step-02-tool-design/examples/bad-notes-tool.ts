// BAD ON PURPOSE. This file is never imported, so it is never deployed.
// COMPARISON.md explains each mistake next to the good version in src/tools.ts.
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

export function registerBadNotesTool(server: McpServer, kv: KVNamespace) {
	server.registerTool(
		"process", // Vague name: process what?
		{
			// No title, no description and no annotations.
			inputSchema: z.object({
				action: z.string(), // Free text, so "remove", "del" and "delete" are all accepted here.
				data: z.any(), // `any` on purpose: the model gets no idea what to send.
			}),
		},
		async ({ action, data }) => {
			if (action === "add") {
				await kv.put(data.id, data.text);
				return { content: [{ type: "text", text: "ok" }] };
			}
			if (action === "delete") {
				await kv.delete(data.id); // Says "ok" even when the note never existed.
				return { content: [{ type: "text", text: "ok" }] };
			}
			throw new Error("ERR_1"); // The model can't tell what went wrong or what to try.
		},
	);
}
