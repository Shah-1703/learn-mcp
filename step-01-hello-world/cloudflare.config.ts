import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-01",
		compatibilityDate: "2026-12-25",
		entrypoint,
		// Keep request logs, so a failed tool call can be looked up after a deploy.
		observability: { enabled: true, logs: { enabled: true } },
	},
});
