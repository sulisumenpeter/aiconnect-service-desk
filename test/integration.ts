import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import type { ProviderSession } from "@tensorpass/aiconnect";
import { handler } from "../src/server.ts";
import { ask, source } from "../src/ask.ts";
const server = createServer(handler).listen(0, "127.0.0.1");
await once(server, "listening");
after(() => server.close());
const address = server.address();
if (!address || typeof address === "string") throw Error();
const url = `http://127.0.0.1:${address.port}/api/mcp`;
const tools = source(url);
test("real SDK discovers only a read-only tool", async () => {
	const list = await tools.listTools();
	assert.deepEqual(
		list.map((t) => t.name),
		["list_services"],
	);
	assert.equal(list[0].annotations?.readOnlyHint, true);
});
test("inclusive bounds and empty results", async () => {
	const rows = JSON.parse(
		String(await tools.callTool("list_services", { maxUsd: 35, maxHours: 2 })),
	);
	assert.deepEqual(
		rows.map((s: { name: string }) => s.name),
		["Safety check", "Flat repair"],
	);
	assert.equal(await tools.callTool("list_services", { maxHours: 0 }), "[]");
});
test("reject foreign origins and oversized requests", async () => {
	assert.equal(
		(
			await fetch(url, {
				method: "POST",
				headers: { origin: "https://example.org" },
			})
		).status,
		403,
	);
	assert.equal(
		(await fetch(url, { method: "POST", body: "a".repeat(16385) })).status,
		413,
	);
});
test("server rejects malformed tool inputs", async () => {
	for (const args of [{ maxUsd: -1 }, { maxHours: "2" }, { book: true }]) {
		const r = await fetch(url, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json, text/event-stream",
			},
			body: JSON.stringify({
				jsonrpc: "2.0",
				id: 1,
				method: "tools/call",
				params: { name: "list_services", arguments: args },
			}),
		});
		const data = await r.json();
		assert.ok(data.error || data.result.isError);
	}
});
const fixture: ProviderSession = {
	model: "test",
	providerId: "fixture",
	async chat({ messages }) {
		const last = messages.at(-1);
		if (last?.role === "tool") {
			assert.match(String(last.content), /Flat repair/);
			return {
				model: "test",
				finishReason: "stop",
				message: { role: "assistant", content: "Flat repair costs $35." },
			};
		}
		return {
			model: "test",
			finishReason: "toolCalls",
			message: {
				role: "assistant",
				content: "",
				toolCalls: [
					{ id: "one", name: "list_services", arguments: { maxUsd: 35 } },
				],
			},
		};
	},
};
test("AI Connect runs the HTTP tool and feeds the result back", async () => {
	const trace: string[] = [];
	assert.equal(
		await ask(fixture, "Flat?", tools, AbortSignal.timeout(5000), (s) =>
			trace.push(s),
		),
		"Flat repair costs $35.",
	);
	assert.deepEqual(trace, ["Catalogue read · 2 matches"]);
});
test("provider failure, missing lookup and cancellation fail closed", async () => {
	for (const session of [
		{
			...fixture,
			async chat() {
				throw Error("offline");
			},
		},
		{
			...fixture,
			async chat() {
				return {
					model: "test",
					finishReason: "stop" as const,
					message: { role: "assistant" as const, content: "Invented" },
				};
			},
		},
	]) {
		await assert.rejects(
			ask(session, "?", tools, AbortSignal.timeout(5000), () => {}),
		);
	}
	await assert.rejects(ask(fixture, "?", tools, AbortSignal.abort(), () => {}));
});
