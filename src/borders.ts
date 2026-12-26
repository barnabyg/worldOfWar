export const snapshots = [
	1900, 1914, 1920, 1930, 1938, 1945, 1960, 1994, 2000, 2010, 2012,
];
export const month = (date: number) =>
	Math.floor(date / 100) * 12 + (date % 100) - 1;
export const now = new Date();
export const present = now.getFullYear() * 12 + now.getMonth();
export function borders(time: number) {
	if (time >= month(195511) && time < 1960 * 12) return 1960;
	if (time >= 1992 * 12 && time < 1994 * 12) return 1994;
	return snapshots.findLast((year) => year * 12 <= time) ?? 1900;
}
export const aliases: Record<string, string> = {
	"Imperial Japan": "Japan",
	"Empire of Japan": "Japan",
	"Japan (USA)": "Japan",
	"United Kingdom of Great Britain and Ireland": "United Kingdom",
	"German Empire": "Germany",
	"Kingdom of Italy": "Italy",
	"Austro-Hungarian Empire": "Austria-Hungary",
	USSR: "Soviet Union",
	"Chinese warlords": "China",
	"Chinese Warlords": "China",
	"Korea (USA)": "South Korea",
	"Korea (USSR)": "North Korea",
	"Korea, Republic of": "South Korea",
	"Korea, Democratic People's Republic of": "North Korea",
	Zaire: "DR Congo",
	Burma: "Myanmar",
	Byelarus: "Belarus",
	"United States of America": "United States",
	"Manchu Empire": "China",
	"Netherlands Indies": "Indonesia",
	"Grand Duchy of Finland": "Finland",
	Abyssinia: "Ethiopia",
	Persia: "Iran",
	"Ottoman Sultanate": "Turkey",
	"Syria (France)": "Syria",
	"Mesopotamia (GB)": "Iraq",
	"Libya (IT)": "Libya",
	"Union of South Africa": "South Africa",
	Siam: "Thailand",
	"Ethiopia (Italy)": "Ethiopia",
	"Madagascar (France)": "Madagascar",
	"Mandatory Palestine (GB)": "Mandatory Palestine",
	"Austria Hungary": "Austria-Hungary",
};
export function country(name: string) {
	return name.startsWith("Germany (") ? "Germany" : (aliases[name] ?? name);
}
export function mappedName(name: string, y: number) {
	if (name === "Russia" || name === "Soviet Union")
		return y <= 1914 ? "Russian Empire" : y < 1994 ? "Soviet Union" : "Russia";
	if (name === "Turkey" && y <= 1914) return "Ottoman Empire";
	if (name === "Yugoslavia" && y <= 1914) return "Serbia";
	if (name === "Serbia" && y === 1960) return "Yugoslavia";
	if (name === "Ghana" && y === 1900) return "Asante";
	if (name === "Nigeria" && y === 1900) return "Sokoto Caliphate";
	if (name === "South Africa" && y === 1900) return "Transvaal";
	if (name === "Nejd" && y === 1914) return "Arabia (Nejd)";
	if (name === "Korea" && y === 1945) return "North Korea";
	return name;
}
// Only drawn when this snapshot lacks a separate polygon.
export const points: Record<string, [number, number]> = {
	"East Timor": [125.6, -8.8],
	Chad: [18, 13],
	Somalia: [46, 5],
	Namibia: [17, -22],
	Tibet: [91, 30],
	"Tanzania, United Republic of": [35, -6],
	Cuba: [-79, 22],
	Estonia: [25, 59],
	Latvia: [24, 57],
	Poland: [20, 52],
	Ukraine: [31, 49],
	Hungary: [19, 47],
	Czechoslovakia: [17, 49],
	Hejaz: [40, 22],
	Nejd: [46, 25],
	"Saudi Arabia": [46, 24],
	"Soviet Union": [65, 57],
	Vietnam: [106, 17],
	Myanmar: [96, 21],
	Cyprus: [33, 35],
	Bangladesh: [90, 24],
	Grenada: [-61.7, 12],
	Comoros: [43, -12],
	Bahrain: [50.55, 26],
	Georgia: [43, 42],
	Azerbaijan: [48, 40],
	Armenia: [45, 40],
	Singapore: [103.8, 1.35],
	"South Sudan": [31, 7],
	Palestine: [35.2, 31.9],
};
