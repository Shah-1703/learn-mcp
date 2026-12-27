import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-03",
		compatibilityDate: "2026-12-26",
		entrypoint,
		env: {
			// The learn-mcp-step-03-notes namespace. This ID is not a secret.
			NOTES: bindings.kv({ id: "5b8c905142694dada0409cd0602d498e" }),
		},
		// Keep request logs, so a failed tool call can be looked up after a deploy.
		observability: { enabled: true, logs: { enabled: true } },
	},
});
