import { readFileSync, writeFileSync } from "node:fs";

for (const year of [
	1900, 1914, 1920, 1930, 1938, 1945, 1960, 1994, 2000, 2010, 2012,
]) {
	const { features } = JSON.parse(readFileSync(`raw/${year}.json`, "utf8"));
	const paths = features
		.map(({ geometry, properties }) => {
			const polygons =
				geometry.type === "Polygon"
					? [geometry.coordinates]
					: geometry.coordinates;
			const d = polygons
				.flat()
				.filter((r) => r[0][1] > -62)
				.map(
					(ring) =>
						"M" +
						ring
							.map(([lon, lat]) => {
								const x = 1800 + lon * 10 * (1 - 0.24 * (lat / 90) ** 2);
								return `${Math.round(x)} ${Math.round(935 - lat * 11)}`;
							})
							.join("L") +
						"Z",
				)
				.join("");
			return [properties.NAME || "Unlabelled territory", d];
		})
		.filter(([, d]) => d);
	writeFileSync(`public/${year}.json`, JSON.stringify(paths));
}
