import { z } from "zod";

// One Zod schema per shape gives the TypeScript type, the runtime check and the
// JSON Schema the model sees, so the three can never disagree.

export const noteType = z.enum(["call", "visit", "email", "other"]);

// Newest notes sort first, because the ID starts with a number that shrinks as time passes.
const ID_PATTERN = /^\d{13}-[0-9a-f]{8}$/;

export const noteId = z
	.string()
	.regex(ID_PATTERN, "Not a valid note ID. Copy the ID exactly as list_notes or create_note returned it.")
	.describe("The note's ID, copied from list_notes or create_note, for example 8233291622000-1a2b3c4d");

export const newNote = z.object({
	customer: z
		.string()
		.trim()
		.min(1)
		.max(80)
		.describe("The customer company the note is about, for example Karachi Foods"),
	type: noteType
		.default("other")
		.describe("How the contact happened: call, visit or email. Use other when the user doesn't say."),
	text: z
		.string()
		.trim()
		.min(1)
		.max(2000)
		.describe("What happened or what to remember, including any person, promise or date the user mentions"),
});

export const note = z.object({
	id: z.string(),
	customer: z.string(),
	type: noteType,
	text: z.string(),
	createdAt: z.string().describe("When the note was saved, in UTC, ISO 8601 format"),
});

export const noteSummary = note.omit({ text: true }).extend({
	preview: z.string().describe("The start of the note's text, shortened"),
});

export type NewNote = z.output<typeof newNote>;
export type Note = z.output<typeof note>;
export type NoteSummary = z.output<typeof noteSummary>;

const PREFIX = "note:";
const PREVIEW_LENGTH = 100;

function createId(now: number) {
	const newestFirst = String(9_999_999_999_999 - now).padStart(13, "0");
	return `${newestFirst}-${crypto.randomUUID().slice(0, 8)}`;
}

// Line breaks and control characters would make a one-line summary hard to read.
const oneLine = (value: string) => value.replace(/[\s\p{Cc}]+/gu, " ").trim();

function shorten(text: string) {
	const characters = [...oneLine(text)];
	return characters.length > PREVIEW_LENGTH ? `${characters.slice(0, PREVIEW_LENGTH).join("")}…` : characters.join("");
}

export async function createNote(kv: KVNamespace, input: NewNote): Promise<Note> {
	const now = new Date();
	const saved: Note = {
		id: createId(now.getTime()),
		customer: oneLine(input.customer),
		type: input.type,
		text: input.text,
		createdAt: now.toISOString(),
	};
	// The summary goes in the key's metadata, which KV returns when it lists keys.
	// So one list call is enough, with no extra read for each note.
	const { text, ...rest } = saved;
	const metadata: NoteSummary = { ...rest, preview: shorten(text) };
	await kv.put(PREFIX + saved.id, JSON.stringify(saved), { metadata });
	return saved;
}

export function getNote(kv: KVNamespace, id: string) {
	return kv.get<Note>(PREFIX + id, "json");
}

export async function listNotes(kv: KVNamespace, limit: number, cursor?: string) {
	const page = await kv.list<NoteSummary>({ prefix: PREFIX, limit, cursor });
	return {
		notes: page.keys.flatMap((key) => (key.metadata ? [key.metadata] : [])),
		nextCursor: page.list_complete ? undefined : page.cursor,
	};
}

// Returns the note it deleted, or null if there was none, because KV itself
// reports success even when the key never existed.
export async function deleteNote(kv: KVNamespace, id: string) {
	const existing = await getNote(kv, id);
	if (existing) await kv.delete(PREFIX + id);
	return existing;
}
