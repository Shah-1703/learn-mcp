import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// Neither tool changes anything or reaches an outside system, and clients can
// use these hints to decide when to ask the user for permission.
const readOnly = {
	readOnlyHint: true,
	destructiveHint: false,
	openWorldHint: false,
};

// Runs once per request. Building a new server each time means two people
// calling at the same moment never share anything.
function createServer() {
	const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

	server.registerTool(
		"greet",
		{
			title: "Greet a person",
			description:
				"Return a friendly greeting for one person. Use this when the user asks to greet or say hello to someone by name.",
			inputSchema: z.object({
				name: z
					.string()
					.trim()
					.min(1)
					.max(100)
					.describe("The name of the person to greet, for example Ayesha"),
			}),
			outputSchema: z.object({ greeting: z.string() }),
			annotations: readOnly,
		},
		async ({ name }) => {
			const greeting = `Hello, ${name}! Welcome to Stockroom.`;
			return {
				content: [{ type: "text", text: greeting }],
				structuredContent: { greeting },
			};
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Return the current date and time in one timezone. Use this when the user asks what time or date it is now. Without a timezone it returns UTC.",
			inputSchema: z.object({
				timezone: z
					.string()
					.trim()
					.min(1)
					.max(64)
					.default("UTC")
					.describe("An IANA timezone name, for example Asia/Karachi. Defaults to UTC."),
			}),
			outputSchema: z.object({
				timezone: z.string(),
				localTime: z.string().describe("The time as a person would read it"),
				utc: z.string().describe("The same moment in UTC, in ISO 8601 format"),
			}),
			annotations: readOnly,
		},
		async ({ timezone }) => {
			const now = new Date();
			let localTime: string;
			try {
				localTime = new Intl.DateTimeFormat("en-GB", {
					dateStyle: "full",
					timeStyle: "long",
					timeZone: timezone,
				}).format(now);
			} catch {
				// Intl throws on an unknown timezone. Say how to fix it, so the model can retry.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `"${timezone}" is not a known timezone. Use an IANA name such as Asia/Karachi or Europe/London.`,
						},
					],
				};
			}
			return {
				content: [{ type: "text", text: `It is ${localTime} in ${timezone}.` }],
				structuredContent: { timezone, localTime, utc: now.toISOString() },
			};
		},
	);

	return server;
}

// Created once, when the Worker starts. It holds no request data, only the
// recipe (createServer) for building a server. It answers at /mcp by default.
const handler = createMcpHandler(createServer);

export default {
	fetch(request, env, ctx) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler;
