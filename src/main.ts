import { AiConnect, type ConnectionState } from "@tensorpass/aiconnect";
import { filterServices } from "./catalogue.ts";
import { ask, source } from "./ask.ts";
function byId<T extends HTMLElement = HTMLElement>(id: string) {
	return document.getElementById(id) as T;
}
const budget = byId<HTMLSelectElement>("budget"),
	time = byId<HTMLSelectElement>("time");
const filters = () => ({
	maxUsd: Number(budget.value),
	maxHours: Number(time.value),
});
const probe = byId<HTMLButtonElement>("probe"),
	result = byId("result");
function render() {
	result.textContent = "";
	const rows = filterServices(filters());
	byId("count").textContent = `${rows.length} SERVICES`;
	byId("rows").replaceChildren(
		...rows.map((s) => {
			const row = document.createElement("article");
			row.innerHTML = `<div><b>${s.name}</b><p>${s.includes}</p></div><div><b>$${s.usd}</b><p>${s.hours} hr</p></div>`;
			return row;
		}),
	);
}
budget.onchange = time.onchange = render;
render();
probe.onclick = async () => {
	probe.disabled = budget.disabled = time.disabled = true;
	result.textContent = "Reading catalogue…";
	try {
		const tools = source(),
			signal = AbortSignal.timeout(5000);
		await tools.listTools({ signal });
		const rows = JSON.parse(
			String(await tools.callTool("list_services", filters(), { signal })),
		);
		if (JSON.stringify(rows) !== JSON.stringify(filterServices(filters())))
			throw Error();
		result.textContent = `Verified ${rows.length} matches · ${rows.map((s: { name: string }) => s.name).join(", ")}`;
	} catch {
		result.textContent =
			"Tool unavailable or out of sync. Local filters still work.";
	} finally {
		probe.disabled = budget.disabled = time.disabled = false;
	}
};
const connect = byId<HTMLButtonElement>("connect"),
	send = byId<HTMLButtonElement>("send"),
	state = byId("state"),
	trace = byId("trace"),
	answer = byId("answer");
let pending: AbortController | undefined;
function update(s: ConnectionState) {
	const ready = s.status === "connected" && !s.account;
	if (!ready) pending?.abort();
	connect.hidden = s.status !== "disconnected" && s.status !== "error";
	send.disabled = !ready && !pending;
	state.textContent = ready
		? `Connected · ${s.providerName}`
		: s.status === "noWallet"
			? "No AI Wallet detected. Install the extension and reload, or explore locally."
			: s.status === "checking"
				? "Checking wallet…"
				: s.status === "connecting"
					? "Approve in AI Wallet…"
					: s.status === "connected"
						? "This demo requires the browser extension."
						: "Wallet disconnected. You can still browse locally.";
}
try {
	const client = new AiConnect({ freeAnswers: false });
	client.subscribe(update);
	update(client.state);
	connect.onclick = async () => {
		try {
			await client.connect();
		} catch {
			state.textContent = "Connection failed. Retry or browse locally.";
		}
	};
	const form = document.querySelector("form") as HTMLFormElement;
	send.onclick = (e) => {
		if (pending) {
			e.preventDefault();
			pending.abort();
		}
	};
	form.onsubmit = async (e) => {
		e.preventDefault();
		const s = client.state,
			q = byId<HTMLTextAreaElement>("prompt").value.trim();
		if (!q || pending || s.status !== "connected" || s.account) return;
		pending = new AbortController();
		const signal = AbortSignal.any([
			pending.signal,
			AbortSignal.timeout(45000),
		]);
		answer.textContent = "";
		trace.textContent = "Waiting for model…";
		send.textContent = "Cancel";
		try {
			answer.textContent = await ask(s.session, q, source(), signal, (t) => {
				trace.textContent = t;
			});
			trace.textContent += " · Check AI advice against listed prices.";
		} catch {
			trace.textContent = signal.aborted
				? "Stopped or timed out."
				: "No verified lookup and answer. Please retry or browse locally.";
		} finally {
			pending = undefined;
			send.textContent = "Ask with wallet ↗";
			update(client.state);
		}
	};
} catch {
	state.textContent = "Wallet unavailable. Browse locally.";
}
