import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

const PROTOCOL_VERSION = "2026-07-28";

interface ToolResult {
	isError?: boolean;
	content: { type: string; text: string }[];
	structuredContent?: Record<string, string>;
}

// Sends one MCP request to the Worker, the way a client does. There is no
// handshake: every request carries the protocol version and client details.
async function callMcp<T>(id: number, method: string, params: { name?: string; arguments?: object } = {}) {
	const headers: Record<string, string> = {
		// Real clients always send Host. The handler checks it to block requests aimed at the wrong site.
		Host: "localhost",
		"Content-Type": "application/json",
		Accept: "application/json, text/event-stream",
		"MCP-Protocol-Version": PROTOCOL_VERSION,
		"Mcp-Method": method,
	};
	if (params.name) headers["Mcp-Name"] = params.name;

	const response = await exports.default.fetch("http://localhost/mcp", {
		method: "POST",
		headers,
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method,
			params: {
				...params,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
					"io.modelcontextprotocol/clientInfo": { name: "test", version: "1.0.0" },
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
	const body = await response.text();
	expect(response.status, body).toBe(200);
	return JSON.parse(body) as { id: number; result: T };
}

const callTool = (id: number, name: string, args: object) =>
	callMcp<ToolResult>(id, "tools/call", { name, arguments: args });

describe("tools", () => {
	it("lists greet and get_time", async () => {
		const { result } = await callMcp<{ tools: { name: string }[] }>(1, "tools/list");
		expect(result.tools.map((tool) => tool.name).sort()).toEqual(["get_time", "greet"]);
	});

	it("greets a person by name", async () => {
		const { result } = await callTool(1, "greet", { name: "Ayesha" });
		expect(result.structuredContent?.greeting).toContain("Ayesha");
	});

	it("refuses an empty name", async () => {
		const { result } = await callTool(1, "greet", { name: "" });
		expect(result.isError).toBe(true);
	});

	it("uses UTC when no timezone is given", async () => {
		const { result } = await callTool(1, "get_time", {});
		expect(result.structuredContent?.timezone).toBe("UTC");
	});

	it("explains how to fix an unknown timezone", async () => {
		const { result } = await callTool(1, "get_time", { timezone: "Mars/Olympus" });
		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toContain("Asia/Karachi");
	});
});

describe("no state between requests", () => {
	// greet answers instantly, so these calls rarely overlap. That means this test
	// can still pass if createServer is wrongly shared. See NOTES.md for the experiment.
	it("gives each of 20 concurrent calls its own name", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `Person-${i}-end`);
		const replies = await Promise.all(names.map((name, i) => callTool(i, "greet", { name })));

		replies.forEach((reply, i) => {
			expect(reply.id).toBe(i);
			expect(reply.result.structuredContent?.greeting).toContain(names[i]);
		});
	});
});
