import type { IncomingMessage, ServerResponse } from "node:http";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { filterServices } from "./catalogue.ts";

export async function handler(req: IncomingMessage, res: ServerResponse) {
	const { host, origin } = req.headers;
	if (
		!host ||
		!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
		(origin !== undefined && origin !== `http://${host}`)
	)
		return res.writeHead(403).end();
	if (req.method !== "POST") return res.writeHead(405, { Allow: "POST" }).end();
	if (Number(req.headers["content-length"] ?? Infinity) > 16384)
		return res.writeHead(413).end();
	const server = new McpServer({ name: "spoke", version: "1.0.0" });
	try {
		server.registerTool(
			"list_services",
			{
				description:
					"Bike services with inclusive maximum price in USD and estimated turnaround in hours. Omit filters for all services.",
				annotations: {
					readOnlyHint: true,
					openWorldHint: false,
					destructiveHint: false,
					idempotentHint: true,
				},
				inputSchema: z.strictObject({
					maxUsd: z.number().min(0).max(1000).optional(),
					maxHours: z.number().min(0).max(168).optional(),
				}),
			},
			async (args) => ({
				content: [{ type: "text", text: JSON.stringify(filterServices(args)) }],
			}),
		);
		const transport = new NodeStreamableHTTPServerTransport({
			sessionIdGenerator: undefined,
			enableJsonResponse: true,
		});
		await server.connect(transport);
		await transport.handleRequest(req, res);
	} catch {
		if (!res.headersSent) res.writeHead(500);
		res.end();
	} finally {
		await server.close();
	}
}
