# World of War

A flat, interactive conflict atlas for 1900 through the current month. It opens paused in May 1982 so you can see several wars with different end dates.

## Run locally

On Windows, install Node.js 24 with npm, then double-click `run.bat`. It installs missing dependencies on first use and opens the atlas in your browser. Keep the terminal window open while using the app. Close it to stop the server.

From PowerShell 7 in `C:/docs/git/worldOfWar`, run

```powershell
.\run.bat
```

The default address is http://localhost:5173. Press Play. In July 1982 Argentina should return to blue while Iran and Iraq stay red. The UK stays highlighted for Northern Ireland. Return to May 1982, open Filters and leave only Interstate checked. Apply to see the Falklands and Iran–Iraq wars. Enable Major wars only to hide the Falklands War. In Settings choose 1991–1992 and enable looping. The border label should alternate between 1960 and 1994. Zoom in and drag to inspect small countries. Use the conflict index to jump to a specific war. Jumping outside the selected range restores the full timeline.

## What the map means

The bundled series has 1,632 distinct source IDs across 3,310 periods. A single historical war can have several IDs. Open Filters to choose interstate, internal, internationalized internal, extra-state (including colonial wars) and non-state conflicts. All start checked. Clearing them all shows an empty selection. The conflict index searches matching periods by title and country.

- [Correlates of War](https://correlatesofwar.org/data-sets/cow-war/) covers 1900–1945 and non-state wars through 1988. COW participants are grouped by war and month. Some colonial and non-state locations are assigned by hand. Unknown months use the beginning or end of the year.
- [UCDP](https://ucdp.uu.se/downloads/) supplies state-based conflicts from 1946 and non-state conflicts from 1989 through 2025. Annual records use reported onset and end months where possible. Secondary participants are included for the recorded period. Changes in participants, title, intensity or category split periods in the index.
- January–November 2026 uses provisional UCDP events grouped by conflict and event start month. Unknown conflict IDs and one-sided violence are excluded. State opponents are treated as interstate, other state-based events as internal because the provisional feed lacks the full annual classification. Months with no recorded events are blank. There is no live feed.
- Major wars includes all COW wars, UCDP intensity level 2, or at least 1,000 estimated fatalities per year for non-state and provisional records. These measures differ across sources. Displayed totals are not comparable across every year.
- Red marks participation or a conflict location. Dots approximate places absent from a snapshot. Attribution and publications are in [sources.txt](public/sources.txt).

### Optional ACLED view

Under Filters, open Local ACLED data and select an authorised CSV with `event_type`, `country` and `event_date` (ISO or day, English month and year). Click Apply filters. Only Battles rows are used. Counts represent distinct countries per month. This separate view replaces the bundled series and ignores category and intensity filters until you clear Use ACLED battles only. Search the index and jump to an imported month. The CSV stays in browser memory. Country names outside the map aliases may appear only in the list.

### Regenerate the bundled data

With dependencies installed, use PowerShell 7 from the project root. These downloads are only needed to rebuild the data.

```powershell
New-Item -ItemType Directory -Force raw
foreach ($file in 'Non-StateWarData_v4.0.csv','Intra-State-Wars-v5.1.zip','Inter-StateWarData_v4.0.csv','Extra-StateWarData_v4.0.csv') {
  Invoke-WebRequest "https://correlatesofwar.org/wp-content/uploads/$file" -OutFile "raw/$file" -TimeoutSec 120
}
Expand-Archive raw/Intra-State-Wars-v5.1.zip raw -Force
foreach ($path in 'ucdpprio/ucdp-prio-acd','nsos/ucdp-nonstate') {
  Invoke-WebRequest "https://ucdp.uu.se/downloads/$path-261-csv.zip" -OutFile raw/annual.zip -TimeoutSec 120
  Expand-Archive raw/annual.zip raw -Force
}
foreach ($release in '26_01_26_09','26_0_10','26_0_11') {
  $name = if ($release -eq '26_0_11') { 'candidate' } else { $release }
  Invoke-WebRequest "https://ucdp.uu.se/downloads/candidateged/GEDEvent_v$release.csv" -OutFile "raw/$name.csv" -TimeoutSec 180
}
node prepare-conflicts.mjs
```

The 11 historical snapshots are approximations. The map changes in January of each snapshot year except for two early switches to show participants missing from the preceding map. November 1955 uses 1960 for Vietnam and January 1992 uses 1994 for Bosnia. The 2012 map remains in use through today. Source labels and disputed boundaries can be inaccurate. The atlas omits Antarctica.

### Map source and licence

Map files in `public` are derived from [Historical Basemaps by André Ourednik and contributors](https://github.com/aourednik/historical-basemaps/tree/2bc211ee968eef5706857a171e68c199ae47c80f/geojson) under [GPL v3](public/LICENSE.txt). The conversion in `prepare-maps.mjs` projects and rounds polygon coordinates, keeps names and drops other attributes. The app renders these local paths as SVG. To reproduce the map files from the project root with PowerShell 7, run

```powershell
New-Item -ItemType Directory -Force raw
foreach ($year in 1900,1914,1920,1930,1938,1945,1960,1994,2000,2010,2012) {
  Invoke-WebRequest "https://raw.githubusercontent.com/aourednik/historical-basemaps/2bc211ee968eef5706857a171e68c199ae47c80f/geojson/world_$year.geojson" -OutFile "raw/$year.json" -TimeoutSec 120
}
node prepare-maps.mjs
```

## Verification

After installing dependencies, install Chromium once with `npx.cmd playwright install chromium`. Run `npm.cmd run verify` for Biome formatting and lint, strict TypeScript and static analysis, Playwright, dependency and secret checks, and a production build under `node_modules/.verification`. CI runs the same command. The app is private and has no publishable npm package.
