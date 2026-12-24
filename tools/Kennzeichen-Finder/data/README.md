# Kennzeichen data

This folder contains the local dataset used by the Kennzeichen-Finder app.

## File: `plates.de.json`

The JSON file is an array of entries with the following schema:

```json
{
  "code": "BN",
  "name": "Bonn",
  "state": "Nordrhein-Westfalen",
  "lat": 50.7374,
  "lon": 7.0982
}
```

### Fields

- `code` (string, required): License plate prefix.
- `name` (string, required): City/region name.
- `state` (string, required): Bundesland.
- `lat` / `lon` (number, optional): Coordinates used for the map. If a coordinate is
  missing, set **both** to `null`. Towns sit on the town itself, districts on their main
  town, state governments on the state capital. Nationwide plates (`Bundesweit`) sit in
  the middle of Germany.

## Updating the dataset

1. Edit `plates.de.json` and add or update entries.
2. Keep `code` values unique.
3. If you add coordinates, make sure they are valid for Germany.
4. Run the validation script:

```sh
node ../scripts/validate-plates.js
```

The script checks for unique codes, required fields, and valid coordinate ranges.

Codes, districts and states were checked in December 2026 against the KBA list (via https://github.com/openpotato/kfz-kennzeichen)
and FZV Anlage 2. Codes that are still on the road but not given out any more end in "no longer issued".

Positions: GeoNames (CC BY 4.0) and OpenStreetMap contributors (ODbL).

## File: `map.de.json`

Outlines of the states and the big rivers as ready-made paths, from Natural Earth (public domain).
A place sits at x = (lon - 5.6) * cos(51.2°) * 100 and y = (55.2 - lat) * 100.
