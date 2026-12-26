import { readFileSync, writeFileSync } from "node:fs";
import Papa from "papaparse";

function read(file, cow = false) {
	const text = new TextDecoder(cow ? "windows-1252" : "utf-8", {
		fatal: true,
	}).decode(readFileSync(`raw/${file}.csv`));
	const { data, errors } = Papa.parse(text, {
		header: true,
		skipEmptyLines: true,
	});
	if (errors.length) throw Error(JSON.stringify(errors[0]));
	return data;
}
const rows = [];
const categories = [
	"",
	"Extra-state",
	"Interstate",
	"Internal",
	"Internationalized internal",
	"Non-state",
];
const labels = {
	"United States of America": "United States",
	"Serbia (Yugoslavia)": "Serbia",
	"Russia (Soviet Union)": "Russia",
	"Vietnam (North Vietnam)": "Vietnam",
	"South Vietnam": "Vietnam",
	"Bosnia-Herzegovina": "Bosnia and Herzegovina",
	"DR Congo (Zaire)": "DR Congo",
	"Yemen Arab Republic": "Yemen",
	"South Yemen": "Yemen",
	Rumania: "Romania",
	USSR: "Soviet Union",
	"Trinidad and Tobago": "Trinidad",
	"North Macedonia": "Macedonia",
	Gambia: "Gambia, The",
	Tanzania: "Tanzania, United Republic of",
	Hyderabad: "India",
	"Soviet Russian Republic": "Soviet Union",
	"Western Ukraine": "Ukraine",
	Freikorps: "Germany",
	"An-Fu Faction": "China",
	Blackshirts: "Italy",
	"Golok Tibetans": "Tibet",
	Guominjun: "China",
	GMD: "China",
	Hui: "China",
	Sichuan: "China",
};
function names(...values) {
	return [
		...new Set(
			values
				.filter(Boolean)
				.flatMap((v) => v.split(","))
				.map((v) => v.trim().replace(/^Government of /, ""))
				.filter((v) => v && v !== "-8")
				.map((v) => labels[v] ?? v.replace(/ \([^)]+\)$/, "")),
		),
	].sort();
}
const colonial = {
	414: "Philippines",
	415: "Chad",
	416: "South Africa",
	417: "Ghana",
	419: "Somalia",
	420: "Angola",
	421: "Angola",
	422: "Nigeria",
	423: "Namibia",
	424: "Indonesia",
	425: "Tibet",
	426: "Tanzania",
	427: "Nigeria",
	429: "South Africa",
	430: "Angola",
	431: "Morocco",
	432: "Korea",
	433: "Chad",
	434: "Morocco",
	435: "Tibet",
	436: "Morocco",
	437: "Philippines",
	440: "Tibet",
	441: "Haiti",
	442: "Afghanistan",
	443: "British Raj",
	444: "Syria",
	445: "Iraq",
	446: "Mongolia",
	447: "Libya",
	449: "Morocco",
	450: "British Raj",
	451: "Syria",
	452: "Vietnam",
	453: "Myanmar",
	454: "Mandatory Palestine (GB)",
	455: "British Raj",
	456: "Indonesia",
};
const nonStateSites = {
	1570: ["India", "Pakistan"],
	1571: ["India"],
	1572: ["Palestine"],
	1573: ["South Korea"],
	1574: ["Rwanda"],
	1577: ["Oman"],
	1581: ["Angola"],
	1582: ["East Timor"],
};
const historical = new Map();
for (const [file, category] of [
	["Inter-StateWarData_v4.0", 2],
	["Extra-StateWarData_v4.0", 1],
	["INTRA-STATE_State_participants v5.1 CSV", 3],
	["Non-StateWarData_v4.0", 5],
]) {
	for (const r of read(file, true)) {
		const id = `C${r.WarNum}`;
		const parties =
			nonStateSites[r.WarNum] ??
			names(
				r.StateName,
				r.SideA,
				r.CcodeB > 0 ? r.SideB : null,
				colonial[r.WarNum],
				r.SideA1,
				r.SideB1,
			);
		for (let i = 1; i <= 4; i++) {
			const suffix = category === 5 ? "" : String(i);
			const date = (prefix) => {
				const year = Number(
					r[`${prefix}Year${suffix}`] ?? r[`${prefix}Yr${suffix}`],
				);
				const month = Number(
					r[`${prefix}Month${suffix}`] ?? r[`${prefix}Mo${suffix}`],
				);
				return (
					year * 12 + (month > 0 ? month : prefix === "Start" ? 1 : 12) - 1
				);
			};
			for (
				let t = Math.max(1900 * 12, date("Start"));
				t <= Math.min((category === 5 ? 1989 : 1946) * 12 - 1, date("End"));
				t++
			) {
				const key = `${id}-${t}`;
				const row = historical.get(key) ?? [
					id,
					r.WarName.trim(),
					categories[category === 3 && r.Intnl === "1" ? 4 : category],
					true,
					t,
					t,
					[],
					[],
				];
				row[6] = [...new Set([...row[6], ...parties])].sort();
				historical.set(key, row);
			}
			if (!suffix) break;
		}
	}
}
rows.push(...historical.values());
const titles = { 346: "Falklands War", 13243: "Russo-Ukrainian War" };
const month = (d) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1;
for (const file of ["UcdpPrioConflict_v26_1", "NonState_v26_1"]) {
	for (const r of read(file)) {
		const type = Number(r.type_of_conflict ?? 5);
		const id = (type === 5 ? "N" : "U") + r.conflict_id;
		const primary = names(
			r.location,
			type === 5 ? null : r.side_a,
			type === 2 ? r.side_b : null,
		);
		const allies = names(r.side_a_2nd, r.side_b_2nd).filter(
			(n) => !primary.includes(n),
		);
		const year = Number(r.year) * 12;
		const start =
			month(r.start_date) >= year
				? month(r.start_date)
				: Math.max(year, month(r.start_date2));
		const end = r.ep_end_date ? month(r.ep_end_date) : year + 11;
		const title =
			type === 5
				? `${r.side_a_name} – ${r.side_b_name}`
				: (titles[r.conflict_id] ??
					(type === 2
						? primary.join(" – ")
						: `${r.location} · ${r.territory_name || r.side_b.split(",")[0].trim()}`));
		if (!(start <= end && start >= year && end <= year + 11))
			throw Error(JSON.stringify(r));
		rows.push([
			id,
			title,
			categories[type],
			type === 5
				? Number(r.best_fatality_estimate) >= 1000
				: r.intensity_level === "2",
			start,
			end,
			primary,
			allies,
		]);
	}
}
const events = new Map();
for (const file of ["26_01_26_09", "26_0_10", "candidate"])
	for (const r of read(file)) events.set(r.id, r);
const provisional = new Map();
const totals = new Map();
for (const r of events.values()) {
	if (
		r.type_of_violence === "3" ||
		!r.conflict_name ||
		r.conflict_name.includes("XXX") ||
		r.conflict_new_id === "1"
	)
		continue;
	const id = (r.type_of_violence === "2" ? "N" : "U") + r.conflict_new_id;
	const t = month(r.date_start);
	if (t < 2026 * 12 || t >= 2026 * 12 + 11) continue;
	const key = `${id}-${t}`;
	const type =
		r.type_of_violence === "2"
			? 5
			: r.side_b.startsWith("Government of ")
				? 2
				: 3;
	const row = provisional.get(key) ?? [
		id,
		titles[r.conflict_new_id] ?? r.conflict_name,
		categories[type],
		false,
		t,
		t,
		[],
		[],
	];
	row[6] = [
		...new Set([
			...row[6],
			...names(
				type === 2 ? null : r.country,
				type === 5 ? null : r.side_a,
				type === 2 ? r.side_b : null,
			),
		]),
	].sort();
	provisional.set(key, row);
	totals.set(id, (totals.get(id) ?? 0) + Number(r.best));
}
for (const row of provisional.values()) {
	row[3] = totals.get(row[0]) >= 1000;
	rows.push(row);
}
const output = [];
for (const r of rows.sort((a, b) => a[0].localeCompare(b[0]) || a[4] - b[4])) {
	const last = output.at(-1);
	if (last && last[0] === r[0] && last[5] >= r[4])
		throw Error(JSON.stringify([last, r]));
	if (
		last &&
		last[5] + 1 === r[4] &&
		r[4] !== 2026 * 12 &&
		[0, 1, 2, 3, 6, 7].every(
			(i) => JSON.stringify(last[i]) === JSON.stringify(r[i]),
		)
	)
		last[5] = r[5];
	else output.push(r);
}
console.log(output.length, new Set(output.map((r) => r[0])).size);
writeFileSync(
	"data/conflicts.json",
	JSON.stringify(output.sort((a, b) => a[4] - b[4])),
);
