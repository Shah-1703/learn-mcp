import { env } from "cloudflare:workers";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { registerNoteTools } from "./tools.ts";

// Clients that support server instructions show this to the model beside the
// tools. It says what the notes are for, which no single tool can say alone.
const INSTRUCTIONS =
	"Stockroom's account notes: a shared record of what sales reps discussed with their customers, such as calls, visits, emails, promises and follow-ups. The tools save, list, read and delete these notes.";

// Runs once per request, so two people calling at the same moment never share a
// server. The notes live in Workers KV, because many copies of this Worker can
// run at once and none of them can read another copy's memory.
function createServer() {
	const server = new McpServer(
		{ name: "learn-mcp-step-02", title: "Stockroom account notes", version: "1.1.0" },
		{ instructions: INSTRUCTIONS },
	);
	registerNoteTools(server, env.NOTES);
	return server;
}

// Created once, when the Worker starts. It holds no request data, only the
// recipe (createServer) for building a server. It answers at /mcp by default.
const handler = createMcpHandler(createServer);

export default {
	fetch(request, env, ctx) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
