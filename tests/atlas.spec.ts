import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { borders, country, mappedName, points } from "../src/borders";
import { categories, wars } from "../src/history";

test("participant coverage for every active month", () => {
	const sets = new Map<number, Set<string>>();
	for (const w of wars)
		for (let t = w.start; t <= w.end; t++) {
			const y = borders(t);
			if (!sets.has(y))
				sets.set(
					y,
					new Set(
						JSON.parse(readFileSync(`public/${y}.json`, "utf8")).map(
							([name]: string[]) => country(name),
						),
					),
				);
			for (const name of [...w.primary, ...w.allies]) {
				const n = mappedName(name, y);
				if (!sets.get(y)?.has(n) && !points[n])
					throw Error(`${w.title} ${n} ${y}`);
			}
		}
});
test("play a range, loop, pause and change borders", async ({ page }) => {
	await page.goto("/");
	await expect(page.locator('[data-name="Argentina"].hot')).toBeVisible();
	await page.screenshot({ path: "test-results/map.png" });
	await page.getByText("Settings").click();
	await page.fill("#start", "1991");
	await page.fill("#end", "1992");
	await page.check("#loop");
	await page.uncheck("#pulse");
	await page.click(".primary");
	await expect(page.locator("#source")).toContainText("1960");
	await page.click("#forward");
	await expect(page.locator("#source")).toContainText("1994");
	await page.selectOption("#speed", "5");
	await page.click("#play");
	await expect(page.locator("#year")).toHaveText("1991");
	await page.click("#play");
	await expect(page.locator("#play")).toHaveAttribute("aria-label", "Play");
});
test("short conflict ends while others continue on mobile", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	await expect(page.locator("#source")).toContainText("1960");
	await page.screenshot({ path: "test-results/mobile.png" });
	await page.click("#index");
	await page.getByRole("searchbox").fill("Falklands");
	await page.locator(".record").first().click();
	await page.click(".primary");
	await expect(page.locator("#month")).toHaveText("April");
	await page.focus("#timeline");
	for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
	await expect(page.locator('[data-name="Argentina"].hot')).toHaveCount(0);
	await expect(page.locator('[data-name="Iran"].hot')).toHaveCount(1);
});
test("categories and intensity filter the whole atlas", async ({ page }) => {
	await page.goto("/");
	await page.click("#filter");
	const boxes = page.locator("input[name=category]");
	await expect(boxes).toHaveCount(categories.length);
	for (const box of await boxes.all()) {
		await expect(box).toBeChecked();
		await box.uncheck();
	}
	await page.click(".primary");
	await expect(page.locator("#count")).toHaveText("0");
	await expect(page.locator(".hot")).toHaveCount(0);
	await expect(page.locator("#bars div").first()).toHaveCSS("height", "0px");
	await page.click("#index");
	await expect(page.locator(".record")).toHaveCount(0);
	await page.click("#close");
	await page.click("#filter");
	await page.getByLabel("Interstate").check();
	await page.click(".primary");
	await expect(page.locator("#active")).toContainText("Falklands War");
	await expect(page.locator("#active")).not.toContainText("Myanmar");
	await page.click("#filter");
	await page.getByLabel("Major wars only").check();
	await page.click(".primary");
	await expect(page.locator("#active")).not.toContainText("Falklands War");
	await expect(page.locator("#active")).toContainText("Iran");
});
test("local ACLED battles replace the series and group by country-month", async ({
	page,
}) => {
	await page.goto("/");
	await page.click("#filter");
	await page.click("summary");
	await page.setInputFiles("input[type=file]", {
		name: "test.csv",
		mimeType: "text/csv",
		buffer: Buffer.from(
			"event_type,event_date,country\nBattles,1982-05-02,France\nBattles,04 May 1982,France\nProtests,1982-05-07,Spain",
		),
	});
	await page.click(".primary");
	await expect(page.locator("#count")).toHaveText("1");
	await expect(page.locator("#active")).toContainText("France");
	await expect(page.locator('[data-name="France"].hot').first()).toBeVisible();
});
