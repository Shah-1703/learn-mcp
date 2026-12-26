import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Note, NoteSummary } from "../src/notes.ts";

const PROTOCOL_VERSION = "2026-07-28";

interface ToolResult<T = unknown> {
	isError?: boolean;
	content: { type: string; text: string }[];
	structuredContent?: T;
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

let nextId = 1;
const callTool = async <T>(name: string, args: object) =>
	(await callMcp<ToolResult<T>>(nextId++, "tools/call", { name, arguments: args })).result;

interface Page {
	notes: NoteSummary[];
	nextCursor?: string;
}

const UNKNOWN_ID = "8201000000000-0000abcd";

async function create(customer: string, text = "Wants a price list on Friday", type = "call") {
	const result = await callTool<Note>("create_note", { customer, type, text });
	expect(result.isError, result.content[0]?.text).toBeFalsy();
	return result.structuredContent!;
}

const list = async (args: object = {}) => (await callTool<Page>("list_notes", args)).structuredContent!;

// Every test starts with an empty notebook. This is local test storage, never the deployed one.
beforeEach(async () => {
	const { keys } = await env.NOTES.list();
	await Promise.all(keys.map((key) => env.NOTES.delete(key.name)));
});

describe("tool definitions", () => {
	it("offers the four notes tools with the right safety hints", async () => {
		const { result } = await callMcp<{
			tools: {
				name: string;
				title?: string;
				description?: string;
				annotations: { readOnlyHint: boolean; destructiveHint: boolean };
			}[];
		}>(1, "tools/list");
		const hints = Object.fromEntries(
			result.tools.map((t) => [t.name, [t.annotations.readOnlyHint, t.annotations.destructiveHint]]),
		);
		expect(hints).toEqual({
			list_notes: [true, false],
			get_note: [true, false],
			create_note: [false, false],
			delete_note: [false, true],
		});
		for (const tool of result.tools) {
			expect(tool.title, tool.name).toBeTruthy();
			expect(tool.description, tool.name).toBeTruthy();
		}
	});
});

describe("server instructions", () => {
	it("tells the model what the notes are for", async () => {
		const { result } = await callMcp<{ instructions?: string }>(1, "server/discover");
		expect(result.instructions).toContain("account notes");
	});
});

describe("notes", () => {
	it("saves a note and reads it back in full", async () => {
		const saved = await create("Karachi Foods", "Called Ali.\nWants a price list on Friday.");
		const result = await callTool<Note>("get_note", { id: saved.id });
		expect(result.structuredContent).toEqual(saved);
		expect(result.structuredContent?.text).toContain("\nWants a price list");
	});

	it("uses the type other when none is given", async () => {
		const result = await callTool<Note>("create_note", { customer: "Lahore Traders", text: "Prefers WhatsApp" });
		expect(result.structuredContent?.type).toBe("other");
	});

	it("lists short previews, not full text", async () => {
		await create("Karachi Foods", "x".repeat(2000));
		const { notes } = await list();
		expect(notes).toHaveLength(1);
		expect(notes[0]).not.toHaveProperty("text");
		expect(notes[0]!.preview.length).toBeLessThan(110);
	});

	it("lists the newest first and pages without missing or repeating a note", async () => {
		for (const name of ["First", "Second", "Third"]) {
			await create(name);
			await new Promise((resolve) => setTimeout(resolve, 5));
		}
		const page1 = await list({ limit: 2 });
		expect(page1.notes.map((n) => n.customer)).toEqual(["Third", "Second"]);
		const page2 = await list({ limit: 2, cursor: page1.nextCursor });
		expect(page2.notes.map((n) => n.customer)).toEqual(["First"]);
		expect(page2.nextCursor).toBeUndefined();
	});

	it("keeps the summary inside KV's 1,024-byte metadata limit for long, non-English text", async () => {
		await create("\u06a9".repeat(80), "\u{1F600}".repeat(1000));
		expect((await list()).notes).toHaveLength(1);
	});

	it("deletes only the note that was asked for", async () => {
		const keep = await create("Keep Co");
		const remove = await create("Remove Co");
		const result = await callTool<{ deletedId: string }>("delete_note", { id: remove.id });
		expect(result.structuredContent?.deletedId).toBe(remove.id);
		expect((await list()).notes.map((n) => n.id)).toEqual([keep.id]);
	});

	it("keeps 20 notes saved at the same moment apart", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `Customer ${i}`);
		const saved = await Promise.all(names.map((name) => create(name)));
		expect(saved.map((n) => n.customer)).toEqual(names);
		expect(new Set(saved.map((n) => n.id)).size).toBe(20);
	});
});

describe("errors the model can act on", () => {
	it.each(["get_note", "delete_note"])("%s points to list_notes when the note is not there", async (tool) => {
		const result = await callTool(tool, { id: UNKNOWN_ID });
		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toContain("Use list_notes");
	});

	it.each([
		["get_note", { id: "Karachi Foods" }, "Copy the ID exactly"],
		["create_note", { text: "No customer" }, "customer"],
		["create_note", { customer: "Karachi Foods", text: "   " }, "text"],
		["create_note", { customer: "Karachi Foods", text: "x".repeat(2001) }, "2000"],
		["create_note", { customer: "Karachi Foods", text: "Hi", type: "phone" }, "call"],
		["list_notes", { limit: 500 }, "50"],
	])("%s refuses bad input %#", async (tool, args, hint) => {
		const result = await callTool(tool, args);
		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toContain(hint);
	});

	it("explains a storage failure without leaking the details", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		const get = vi.spyOn(env.NOTES, "get").mockRejectedValue(new Error("secret detail"));
		const result = await callTool("get_note", { id: UNKNOWN_ID });
		get.mockRestore();
		log.mockRestore();
		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toContain("Try get_note again");
		expect(result.content[0]?.text).not.toContain("secret detail");
	});
});
