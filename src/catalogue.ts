export const services = [
	{
		name: "Safety check",
		usd: 25,
		hours: 1,
		includes: "Brake, tyre and bolt inspection. Written condition report.",
	},
	{
		name: "Flat repair",
		usd: 35,
		hours: 2,
		includes: "One standard tube, fitting and tyre inspection.",
	},
	{
		name: "Brake tune",
		usd: 50,
		hours: 4,
		includes: "Cable tension, pad alignment and stopping test. Parts extra.",
	},
	{
		name: "Gear tune",
		usd: 65,
		hours: 6,
		includes: "Derailleur alignment, indexing and chain wear check.",
	},
	{
		name: "City service",
		usd: 95,
		hours: 24,
		includes: "Safety check, brake tune, gear tune and lubrication.",
	},
	{
		name: "Full rebuild",
		usd: 240,
		hours: 72,
		includes:
			"Strip, clean and reassemble. Includes city service. Parts extra.",
	},
];
export function filterServices({
	maxUsd = 1000,
	maxHours = 168,
}: {
	maxUsd?: number;
	maxHours?: number;
}) {
	return services.filter(
		(item) => item.usd <= maxUsd && item.hours <= maxHours,
	);
}
