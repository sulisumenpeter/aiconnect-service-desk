import {
	McpToolSource,
	runConversation,
	finalAnswer,
	type ProviderSession,
} from "@tensorpass/aiconnect";
export function source(url = "/api/mcp") {
	return new McpToolSource(url, "Spoke", { announce: false });
}
export async function ask(
	session: ProviderSession,
	question: string,
	tools: McpToolSource,
	signal: AbortSignal,
	report: (text: string) => void,
) {
	let read = false;
	const added = await runConversation({
		session,
		tools,
		signal,
		maxSteps: 4,
		maxToolCalls: 3,
		messages: [
			{
				role: "system",
				content:
					"You advise visitors to Spoke, a fictional bike workshop. Always call list_services. Use only its results. Give a short recommendation with exact USD prices and estimated hours. No bookings, availability promises or diagnosis. Say when no service fits.",
			},
			{ role: "user", content: question },
		],
		onToolResult(call, result) {
			if (call.name !== "list_services") return;
			try {
				const rows = JSON.parse(result);
				if (Array.isArray(rows)) {
					read = true;
					report(`Catalogue read · ${rows.length} matches`);
				}
			} catch {
				/* A failed tool can also return plain text. */
			}
		},
	});
	signal.throwIfAborted();
	const answer = finalAnswer(added)?.content.trim();
	if (!read || !answer) throw Error("No catalogue-backed response");
	return answer;
}
