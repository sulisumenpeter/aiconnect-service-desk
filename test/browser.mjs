import { chromium } from "playwright-core";
import { createServer, preview } from "vite";
import assert from "node:assert/strict";
const options = { port: 4621, strictPort: true };
const server = process.argv.includes("--dev")
	? await (await createServer({ server: options })).listen()
	: await preview({ preview: options });
try {
	const browser = await chromium.launch({
		executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
	});
	try {
		const page = await browser.newPage({
			viewport: { width: 1260, height: 960 },
		});
		const errors = [];
		page.on("pageerror", (e) => errors.push(e.message));
		await page.route("**/*", (route) =>
			route.request().url().startsWith("http://127.0.0.1:4621/")
				? route.continue()
				: route.abort(),
		);
		await page.goto("http://127.0.0.1:4621/");
		page.setDefaultTimeout(6000);
		await page.getByText(/No AI Wallet/).waitFor();
		assert.ok(await page.locator("#send").isDisabled());
		await page.click("#probe");
		await page.getByText(/Verified 6/).waitFor();
		await page.screenshot({ path: "docs/workshop.png", fullPage: true });
		await page.setViewportSize({ width: 375, height: 812 });
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
		);
		await page.selectOption("#budget", "35");
		assert.equal(await page.locator("article").count(), 2);
		await page.click("#probe");
		await page.getByText(/Verified 2/).waitFor();
		await page.route("**/api/mcp", (route) => route.abort());
		await page.click("#probe");
		await page.getByText(/Tool unavailable/).waitFor();
		await page.selectOption("#budget", "65");
		assert.equal(await page.locator("article").count(), 4);
		assert.deepEqual(errors, []);
		console.log(
			"Chromium passed: no wallet, desktop, mobile, MCP parity, endpoint failure and recovery via local filters",
		);
	} finally {
		await browser.close();
	}
} finally {
	await server.close();
}
