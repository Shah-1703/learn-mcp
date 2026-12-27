import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	// config: true reads cloudflare.config.ts, so tests run with the Worker's real settings.
	plugins: [cloudflareTest({ config: true })],
});
