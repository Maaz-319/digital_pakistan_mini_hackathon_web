# Geography reference data

HisaabHub stores Pakistan's administrative hierarchy (province → district →
tehsil) in PostgreSQL. The frontend never contains the full hierarchy; it asks
the API for each level.

## Bundled snapshot

`raw/open-admin-data-pk.json`

| Field | Value |
|---|---|
| Records | 7 provinces, 160 districts, 577 tehsils |
| Publisher | Open Admin Data — <https://openadmindata.org/pk/> |
| Dataset | <https://github.com/open-admin-data/pakistan-administrative-divisions> |
| Original source | OCHA COD-AB for Pakistan — <https://data.humdata.org/dataset/cod-ab-pak> |
| License | Data: CC BY 4.0 (original OCHA data: CC BY-IGO) |
| Retrieved | 2026-12-23 from `https://api.openadmindata.org/api/v1/countries/pk.json` |

Administrative units change over time; this snapshot reflects the dataset as
published. Re-import a newer file with:

```bash
npm run geo:import -- --file path/to/newer-dataset.json
```

The importer upserts by name within the parent unit and never deletes rows.

## Naming note

The snapshot spells the Sheikhupura tehsil **"Sharak Pur"** (OCHA
transliteration). It is the same tehsil commonly written **Sharaqpur**
(Sharaqpur Sharif). HisaabHub preserves the source spelling rather than editing
reference data.

## Why not hardcode the hierarchy?

Any location-specific opportunity is matched against these records. Keeping
the hierarchy in PostgreSQL means it can be updated from a source of record
without shipping a new frontend, and the app can be deployed for a subset or a
newer boundary release.
