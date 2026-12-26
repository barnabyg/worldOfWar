import { defineConfig } from "@playwright/test";

delete process.env.NO_COLOR;
export default defineConfig({
	maxFailures: process.env.CI ? 1 : 0,
	fullyParallel: true,
	timeout: 60000,
	use: { baseURL: "http://127.0.0.1:5193" },
	webServer: {
		command: "npm run dev -- --host 127.0.0.1 --port 5193 --strictPort",
		url: "http://127.0.0.1:5193",
		timeout: 120000,
	},
});
