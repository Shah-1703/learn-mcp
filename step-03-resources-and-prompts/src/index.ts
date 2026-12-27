import { env } from "cloudflare:workers";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { registerNotePrompts } from "./prompts.ts";
import { registerNoteResources } from "./resources.ts";
import { registerNoteTools } from "./tools.ts";

// Clients that support server instructions show this to the model beside the
// tools. It says what the notes are for, which no single tool can say alone.
const INSTRUCTIONS =
	"Stockroom's account notes: a shared record of what sales reps discussed with their customers, such as calls, visits, emails, promises and follow-ups. The tools save, list, read and delete these notes. Each note can also be attached to a chat as a resource, at note://{id}.";

// Runs once per request, so two people calling at the same moment never share a
// server. The notes live in Workers KV, because many copies of this Worker can
// run at once and none of them can read another copy's memory.
function createServer(): McpServer {
	const server = new McpServer(
		{ name: "learn-mcp-step-03", title: "Stockroom account notes", version: "1.2.1" },
		{ instructions: INSTRUCTIONS },
	);
	// This server only lives for one request, so it can't reach a client that is
	// listening on another one. The handler below holds those open streams.
	registerNoteTools(server, env.NOTES, () => handler.notify.resourcesChanged());
	registerNoteResources(server, env.NOTES);
	registerNotePrompts(server);
	return server;
}

// Created once, when the Worker starts. It holds no request data, only the
// recipe (createServer) and the open subscriptions/listen streams of this one
// copy of the Worker. It answers at /mcp by default.
const handler = createMcpHandler(createServer);

export default {
	fetch(request, env, ctx) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
