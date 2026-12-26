import Papa from "papaparse";
import data from "../data/conflicts.json" with { type: "json" };
import { month } from "./borders";
export const categories = [
	"Interstate",
	"Internal",
	"Internationalized internal",
	"Extra-state",
	"Non-state",
] as const;
export type Category = (typeof categories)[number] | "ACLED battles";
export interface Conflict {
	id: string;
	title: string;
	category: Category;
	major: boolean;
	start: number;
	end: number;
	primary: string[];
	allies: string[];
}
type Entry = [
	string,
	string,
	Category,
	boolean,
	number,
	number,
	string[],
	string[],
];
export const wars: Conflict[] = (data as Entry[]).map(
	([id, title, category, major, start, end, primary, allies]) => ({
		id,
		title,
		category,
		major,
		start,
		end,
		primary,
		allies,
	}),
);
export function source(w: Conflict) {
	if (w.category === "ACLED battles") return "ACLED · local CSV";
	if (w.id.startsWith("C")) return "Correlates of War";
	if (w.start >= 2026 * 12) return "UCDP Candidate · provisional";
	return w.id.startsWith("U") ? "UCDP/PRIO" : "UCDP Non-State";
}
export function timelineFor(records: Conflict[]) {
	const byMonth = new Map<number, Conflict[]>();
	for (const w of records)
		for (let i = w.start; i <= w.end; i++) {
			const bucket = byMonth.get(i) ?? [];
			bucket.push(w);
			byMonth.set(i, bucket);
		}
	return byMonth;
}
const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
function eventMonth(date: string) {
	const iso = /^(\d{4})-(\d\d)-\d\d/.exec(date);
	if (iso && +iso[2] >= 1 && +iso[2] <= 12)
		return month(+iso[1] * 100 + +iso[2]);
	const parts = date.toLowerCase().split(/[ -]/);
	const i = months.indexOf(parts[1]?.slice(0, 3));
	if (i < 0 || !/^\d{4}$/.test(parts[2])) throw Error("Invalid date");
	return Number(parts[2]) * 12 + i;
}
const acledNames: Record<string, string> = {
	"Democratic Republic of Congo": "DR Congo",
	"Democratic Republic of the Congo": "DR Congo",
	"United States of America": "United States",
	"Ivory Coast": "Ivory Coast",
	"Côte d'Ivoire": "Ivory Coast",
	Palestine: "Palestine",
	"South Korea": "South Korea",
	"North Macedonia": "Macedonia",
	Tanzania: "Tanzania, United Republic of",
	Gambia: "Gambia, The",
};
export function battles(csv: string, limit: number) {
	const { data, errors } = Papa.parse<Record<string, string>>(csv, {
		header: true,
		skipEmptyLines: "greedy",
		transformHeader: (s) => s.trim().toLowerCase(),
	});
	if (errors.length) throw Error("Invalid CSV");
	const result = new Map<string, Conflict>();
	for (const r of data) {
		if (r.event_type?.trim() !== "Battles") continue;
		const start = eventMonth(r.event_date.trim());
		if (start < 1900 * 12 || start > limit) continue;
		const name = r.country.trim();
		if (!name) throw Error("Missing country");
		const id = `${name}-${start}`;
		result.set(id, {
			id,
			title: `${name} · Battles`,
			category: "ACLED battles",
			major: false,
			start,
			end: start,
			primary: [acledNames[name] ?? name],
			allies: [],
		});
	}
	if (!result.size) throw Error("No battles");
	return [...result.values()].sort((a, b) => a.start - b.start);
}
