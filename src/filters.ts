import { present } from "./borders";
import {
	battles,
	type Conflict,
	categories,
	source,
	timelineFor,
	wars,
} from "./history";

let selected = new Set<string>(categories);
let major = false;
let local: Conflict[] = [];
let useLocal = false;
export let visible = wars;
let months = timelineFor(wars);
export function active(t: number) {
	return months.get(t) ?? [];
}
export function filterPanel(content: HTMLElement, apply: () => void) {
	content.innerHTML = `<form id="filters"><fieldset><legend>Conflict categories</legend>
${categories.map((c) => `<label>${c}<input type="checkbox" name="category" value="${c}" ${selected.has(c) ? "checked" : ""}></label>`).join("")}
</fieldset><label>Major wars only<input type="checkbox" name="major" ${major ? "checked" : ""}></label>
<p>All COW wars, plus UCDP conflicts with at least 1,000 deaths in the selected year. Provisional estimates for 2026.</p>
<details ${useLocal ? "open" : ""}><summary>Local ACLED data</summary>
<p>Choose an authorised ACLED CSV to view battle locations by country and month instead of the atlas series. Files stay in this tab.</p>
<input type="file" accept=".csv" aria-label="ACLED CSV">
<label>Use ACLED battles only<input type="checkbox" name="local" ${useLocal ? "checked" : ""}></label></details>
<p role="alert"></p><button class="primary">Apply filters</button></form>`;
	const form = content.querySelector("form") as HTMLFormElement;
	const file = form.querySelector("input[type=file]") as HTMLInputElement;
	const mode = form.elements.namedItem("local") as HTMLInputElement;
	file.onchange = () => {
		mode.checked = Boolean(file.files?.length);
	};
	form.onsubmit = async (e) => {
		e.preventDefault();
		const data = new FormData(form);
		const csv = file.files?.[0];
		if (mode.checked) {
			try {
				if (csv) local = battles(await csv.text(), present);
				if (!local.length) throw Error();
			} catch {
				const error = form.querySelector("[role=alert]") as HTMLElement;
				error.textContent =
					"Choose a CSV with Battles rows and event_date, event_type and country columns.";
				return;
			}
		}
		if (!form.isConnected) return;
		useLocal = mode.checked;
		selected = new Set(data.getAll("category").map(String));
		major = data.has("major");
		visible = useLocal
			? local
			: wars.filter((w) => selected.has(w.category) && (!major || w.major));
		months = timelineFor(visible);
		apply();
	};
}
export function filterLabel() {
	return useLocal
		? "ACLED"
		: selected.size === categories.length && !major
			? "Filters"
			: `Filters (${selected.size})${major ? " ★" : ""}`;
}
const formatter = new Intl.DateTimeFormat("en-GB", {
	month: "short",
	year: "numeric",
});
const date = (t: number) =>
	formatter.format(new Date(Math.floor(t / 12), t % 12));
export function row(w: Conflict, details: (w: Conflict) => void) {
	const b = document.createElement("button");
	const title = document.createElement("strong"),
		meta = document.createElement("small");
	title.textContent = w.title;
	meta.textContent = `${w.category} · ${date(w.start)}${w.start === w.end ? "" : ` – ${date(w.end)}`}`;
	b.append(title, meta);
	b.onclick = () => details(w);
	return b;
}
export function searchPanel(
	content: HTMLElement,
	details: (w: Conflict) => void,
) {
	content.innerHTML =
		'<input type="search" aria-label="Search conflicts" placeholder="Search by name or country"><p></p><div></div>';
	const field = content.querySelector("input") as HTMLInputElement;
	const info = content.querySelector("p") as HTMLElement;
	const results = content.querySelector("div") as HTMLElement;
	function search() {
		const query = field.value.trim().toLowerCase();
		const matches = visible.filter((w) =>
			[w.title, ...w.primary, ...w.allies]
				.join(" ")
				.toLowerCase()
				.includes(query),
		);
		info.textContent = `${matches.length} matching periods · ${new Set(matches.map((w) => w.id)).size} ${useLocal ? "country-months" : "conflicts"}`;
		results.replaceChildren(
			...matches.map((w) => {
				const b = row(w, details);
				b.className = "record";
				return b;
			}),
		);
	}
	field.oninput = search;
	search();
}
export function showPeriod(content: HTMLElement, w: Conflict) {
	content.innerHTML =
		"<p></p><h4>Countries and territories</h4><p></p><p></p><button id='jump' class='primary'>Jump to start</button><button id='all'>View conflict index</button>";
	const [period, names, origin] = content.querySelectorAll("p");
	period.textContent = `${date(w.start) + (w.start === w.end ? "" : ` – ${date(w.end)}`)} · ${w.category}`;
	names.textContent = [...w.primary, ...w.allies].join(", ");
	origin.textContent =
		source(w) + (useLocal ? "" : ` · ${w.id}${w.major ? " · Major war" : ""}`);
}
