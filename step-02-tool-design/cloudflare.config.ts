import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-02",
		compatibilityDate: "2026-12-26",
		entrypoint,
		env: {
			// The learn-mcp-step-02-notes namespace. This ID is not a secret.
			NOTES: bindings.kv({ id: "c6c4368a6bff4984a146bff31112d7bd" }),
		},
		// Keep request logs, so a failed tool call can be looked up after a deploy.
		observability: { enabled: true, logs: { enabled: true } },
	},
});
