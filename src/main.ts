import "./style.css";
import {
	borders,
	country,
	mappedName,
	now,
	points,
	present,
	snapshots,
} from "./borders";
import {
	active,
	filterLabel,
	filterPanel,
	row,
	searchPanel,
	showPeriod,
} from "./filters";
import type { Conflict } from "./history";

function get<T extends HTMLElement = HTMLElement>(id: string) {
	return document.getElementById(id) as T;
}
const timeline = get<HTMLInputElement>("timeline");
const world = document.querySelector<SVGSVGElement>("#world") as SVGSVGElement;
const land = get("land");
const dialog = document.querySelector("dialog") as HTMLDialogElement;
const content = get("content");
const maps = new Map<number, Promise<[string, string][]>>();
function load(year: number): Promise<[string, string][]> {
	const data =
		maps.get(year) ??
		fetch(`/${year}.json`).then((r) => {
			if (!r.ok) throw Error("Map unavailable");
			return r.json();
		});
	maps.set(year, data);
	return data;
}
let time = 1982 * 12 + 4,
	first = 1900 * 12,
	last = present,
	loop = false,
	pulse = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let playing = false,
	previous = 0,
	fraction = 0,
	mapYear = 0,
	signature = "";
const months =
	"January February March April May June July August September October November December".split(
		" ",
	);
const year = (t: number) => Math.floor(t / 12);
const date = (t: number) => `${months[t % 12]} ${year(t)}`;
function show(title: string) {
	pause();
	get("title").textContent = title;
	content.replaceChildren();
	dialog.showModal();
	content.scrollTop = 0;
}
get("close").onclick = () => dialog.close();
function details(w: Conflict) {
	show(w.title);
	showPeriod(content, w);
	get("jump").onclick = () => {
		if (w.start < first || w.start > last) {
			first = 1900 * 12;
			last = present;
			scale();
		}
		seek(w.start);
		dialog.close();
	};
	get("all").onclick = openIndex;
}
function openIndex() {
	show("Conflict index");
	searchPanel(content, details);
}
get("index").onclick = openIndex;
get("filter").onclick = () => {
	show("Conflict filters");
	filterPanel(content, () => {
		get("filter").textContent = filterLabel();
		scale();
		seek(time);
		dialog.close();
	});
};
get("source").onclick = () => {
	show("About the atlas");
	content.innerHTML = `<p>Approximate borders from <a href="https://github.com/aourednik/historical-basemaps">Historical Basemaps</a>, projected and rounded under <a href="/LICENSE.txt">GPL v3</a>.</p><p>Snapshot years are ${snapshots.join(", ")}. The 1960 map starts in November 1955 and the 1994 map in 1992 to represent Vietnam and Bosnia. Other maps start in January of their year.</p><p>Red shows involved countries or conflict locations. Dots mark approximate locations without a separate outline. The index splits periods when participants, categories or severity change.</p><p><a href="https://correlatesofwar.org/data-sets/cow-war/">Correlates of War</a> covers 1900–1945 and non-state wars through 1988. <a href="https://ucdp.uu.se/downloads/">UCDP</a> covers 1946–2025, including non-state conflicts since 1989. January–November 2026 uses provisional event months. Later months have no bundled data. Coverage is incomplete. <a href="/sources.txt">Sources and credits</a></p>`;
};
get("settings").onclick = () => {
	show("Playback settings");
	content.append(
		get<HTMLTemplateElement>("preferences").content.cloneNode(true),
	);
	const [start, end, repeat, flash, lines] = Array.from(
		content.querySelectorAll("input"),
	);
	for (const el of [start, end]) {
		el.min = "1900";
		el.max = String(now.getFullYear());
		el.oninput = () => end.setCustomValidity("");
	}
	start.valueAsNumber = year(first);
	end.valueAsNumber = year(last);
	repeat.checked = loop;
	flash.checked = pulse;
	lines.checked = !world.classList.contains("plain");
	get<HTMLFormElement>("form").onsubmit = (e) => {
		e.preventDefault();
		const a = start.valueAsNumber * 12,
			b = Math.min(present, end.valueAsNumber * 12 + 11);
		if (a > b) {
			end.setCustomValidity("End year must be at or after start year.");
			end.reportValidity();
			return;
		}
		loop = repeat.checked;
		pulse = flash.checked;
		world.classList.toggle("plain", !lines.checked);
		const changed = a !== first || b !== last;
		first = a;
		last = b;
		scale();
		seek(changed ? a : time);
		dialog.close();
	};
};
function scale() {
	timeline.min = String(first);
	timeline.max = String(last);
	const ticks = get("ticks"),
		bars = get("bars");
	ticks.replaceChildren();
	bars.replaceChildren();
	const span = year(last) - year(first);
	const step =
		[1, 2, 5, 10, 20, 25, 50, 100].find(
			(n) => span / n <= Math.max(2, ticks.clientWidth / 62),
		) ?? 100;
	const peaks = Array.from({ length: span + 1 }, (_, i) =>
		Math.max(
			...Array.from(
				{ length: 12 },
				(_, j) => active((year(first) + i) * 12 + j).length,
			),
		),
	);
	const max = Math.max(1, ...peaks);
	for (let y = year(first); y <= year(last); y++) {
		const bar = document.createElement("div");
		const peak = peaks[y - year(first)];
		bar.style.height = peak ? `${3 + (peak / max) * 37}px` : "0px";
		bars.append(bar);
		if (
			y === year(first) ||
			y === year(last) ||
			(y % step === 0 &&
				y - year(first) >= step * 0.65 &&
				year(last) - y >= step * 0.65)
		) {
			const t = document.createElement("span");
			t.textContent = String(y);
			t.style.left = `${(100 * (y - year(first))) / (span || 1)}%`;
			ticks.append(t);
		}
	}
}
async function draw() {
	const target = borders(time);
	if (target !== mapYear) {
		mapYear = target;
		land.replaceChildren();
		get("source").textContent = "Loading borders…";
		try {
			const shapes = await load(target);
			if (target !== mapYear) return;
			land.replaceChildren(
				...shapes.map(([name, d]) => {
					const path = document.createElementNS(world.namespaceURI, "path");
					path.setAttribute("d", d);
					path.setAttribute("data-name", country(name));
					return path;
				}),
			);
			get("source").textContent = `Borders · ${target}  ⓘ`;
		} catch {
			maps.delete(target);
			mapYear = 0;
			get("source").textContent = "Map unavailable";
			return;
		}
	}
	const records = active(time);
	const names = new Set(
		records
			.flatMap((w) => [...w.primary, ...w.allies])
			.map((n) => mappedName(n, target)),
	);
	const missing = new Set(names);
	for (const path of land.children) {
		const name = path.getAttribute("data-name") ?? "";
		path.classList.toggle("hot", names.has(name));
		missing.delete(name);
	}
	const dots = get("dots");
	dots.replaceChildren();
	for (const name of missing) {
		if (!Object.hasOwn(points, name)) continue;
		const [lon, lat] = points[name];
		const dot = document.createElementNS(world.namespaceURI, "circle");
		dot.setAttribute(
			"cx",
			String(1800 + lon * 10 * (1 - 0.24 * (lat / 90) ** 2)),
		);
		dot.setAttribute("cy", String(935 - lat * 11));
		dot.setAttribute("r", "11");
		dot.setAttribute("data-name", name);
		dot.setAttribute("class", "hot");
		dots.append(dot);
	}
}
function seek(t: number) {
	time = Math.min(last, Math.max(first, t));
	timeline.value = String(time);
	timeline.setAttribute("aria-valuetext", date(time));
	get("month").textContent = months[time % 12];
	get("year").textContent = String(year(time));
	get("progress").style.width =
		`${(100 * (time - first)) / (last - first || 1)}%`;
	const records = active(time);
	const key = records.map((w) => `${w.id}-${w.start}`).join();
	if (key !== signature || !get("count").textContent) {
		signature = key;
		get("count").textContent = String(records.length);
		get("active").replaceChildren(...records.map((w) => row(w, details)));
		if (!records.length)
			get("active").textContent =
				time >= 2026 * 12 + 11 && filterLabel() !== "ACLED"
					? "Bundled data ends in November 2026"
					: "No conflicts in this selection";
	}
	world.classList.toggle("pulse", pulse);
	void draw();
}
timeline.oninput = () => {
	pause();
	seek(timeline.valueAsNumber);
};
get("back").onclick = () => {
	pause();
	seek(time - 12);
};
get("forward").onclick = () => {
	pause();
	seek(time + 12);
};
const play = get("play");
function pause() {
	playing = false;
	cancelAnimationFrame(frame);
	play.setAttribute("aria-label", "Play");
	play.innerHTML =
		'<svg viewBox="0 0 24 24"><path d="M6 3 21 12 6 21Z"/></svg>';
}
let frame = 0;
function step(timestamp: number) {
	fraction +=
		Math.min(250, timestamp - previous) *
		Number(get<HTMLSelectElement>("speed").value) *
		0.003;
	previous = timestamp;
	while (fraction >= 1) {
		fraction--;
		if (time === last && !loop) {
			pause();
			return;
		}
		seek(time === last ? first : time + 1);
	}
	frame = requestAnimationFrame(step);
}
play.onclick = () => {
	if (playing) {
		pause();
		return;
	}
	if (time === last) seek(first);
	play.setAttribute("aria-label", "Pause");
	play.innerHTML =
		'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
	previous = performance.now();
	fraction = 0;
	playing = true;
	frame = requestAnimationFrame(step);
};
let zoom = 1,
	x = 0,
	y = 0,
	drag = false;
function transform() {
	x = Math.max(
		(-world.clientWidth * (zoom - 1)) / 2,
		Math.min((world.clientWidth * (zoom - 1)) / 2, x),
	);
	y = Math.max(
		(-world.clientHeight * (zoom - 1)) / 2,
		Math.min((world.clientHeight * (zoom - 1)) / 2, y),
	);
	world.style.transform = `translate(${x}px,${y}px) scale(${zoom})`;
}
get("plus").onclick = () => {
	zoom = Math.min(8, zoom * 1.5);
	transform();
};
get("minus").onclick = () => {
	zoom = Math.max(1, zoom / 1.5);
	transform();
};
get("reset").onclick = () => {
	zoom = 1;
	transform();
};
world.onpointerdown = (e) => {
	drag = true;
	world.setPointerCapture(e.pointerId);
};
world.onlostpointercapture = () => {
	drag = false;
};
const tip = get("tooltip");
world.onpointermove = (e) => {
	if (drag) {
		x += e.movementX;
		y += e.movementY;
		transform();
	}
	const name = (e.target as Element).getAttribute("data-name");
	tip.hidden = drag || !name;
	tip.textContent = name;
	tip.style.left = `${Math.min(innerWidth - tip.offsetWidth - 10, e.clientX + 12)}px`;
	tip.style.top = `${e.clientY + 12}px`;
};
world.onpointerleave = () => {
	tip.hidden = true;
};
for (let lon = -180; lon <= 180; lon += 30) {
	const points = Array.from({ length: 151 }, (_, i) => [
		1800 + lon * 10 * (1 - 0.24 * ((i - 65) / 90) ** 2),
		935 - (i - 65) * 11,
	]);
	get("grid").insertAdjacentHTML(
		"beforeend",
		`<polyline points="${points.join(" ")}"/>`,
	);
}
for (let lat = -60; lat <= 80; lat += 20)
	get("grid").insertAdjacentHTML(
		"beforeend",
		`<path d="M0 ${935 - lat * 11}h3600"/>`,
	);
window.onresize = () => {
	scale();
	transform();
};
pause();
scale();
seek(time);
