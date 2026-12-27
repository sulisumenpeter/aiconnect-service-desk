import { defineConfig, type Connect } from "vite";
import { handler } from "./src/server.ts";
function mount(server: { middlewares: Connect.Server }) {
	server.middlewares.use("/api/mcp", handler);
}
export default defineConfig({
	server: { host: "127.0.0.1" },
	preview: { host: "127.0.0.1" },
	plugins: [
		{ name: "spoke", configureServer: mount, configurePreviewServer: mount },
	],
});
