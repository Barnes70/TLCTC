# NIST CSF 2.0 Core → TLCTC

The 106 subcategories of the NIST Cybersecurity Framework 2.0 Core, each placed on the TLCTC threat axis: which of the ten cluster rows of the CSF × TLCTC control matrix (application paper §8.1) the outcome addresses.

**Source:** *The NIST Cybersecurity Framework (CSF) 2.0*, NIST CSWP 29, 26 February 2024, Appendix A — [doi.org/10.6028/NIST.CSWP.29](https://doi.org/10.6028/NIST.CSWP.29). Function, category and subcategory text is verbatim (a U.S. Government work).

**Status:** AI-assisted starter guidance; placement rules decided by the TLCTC author on 2026-12-26. Not a NIST product, and not an official crosswalk.

## Outcomes, not controls

CSF subcategories are outcomes. The CSF "does not prescribe how outcomes should be achieved". Each one sits in its own function column; the mapping only decides the row.

## One outcome, several clusters

The same CSF outcome often matters for more than one cause, but it does not mean the same thing for each. "Incidents are contained" (RS.MI-01) is session revocation for `#4`, traffic filtering for `#6` and a quarantined mailbox lure for `#9`. An outcome that sits in several rows therefore carries one objective for each of them (`per_row`); the build rejects a multi-row outcome without one. This follows application paper §8.2: only the GOV-umbrella cells are cross-cutting, every other cell is cluster-specific.

Where a text for each cluster would only repeat the cluster name, the outcome stays shared and says why.

## The `clusters` field

| Value | Meaning | In the matrix |
|---|---|---|
| `["#4"]`, `["#2", "#3"]`, … | The outcome acts on these clusters; with more than one, `per_row` gives the objective in each row | One control per row: **Local**, or **Umbrella** with `scope: "umbrella"` (enterprise-wide reach, application §9) |
| `"all"` | The activity is the same for every cause | One **shared Umbrella** control, linked into all ten rows of its function column |
| `"all"` + `enabler` | The outcome feeds detection (`detection`: log sources, correlation, alert routing, threat intelligence) or is response and recovery capability (`response`), but acts on no cluster step | No cell; listed in the starter's enabling register |
| `"none"` | Outside the threat axis: no attacker cause (GV.RM-07 positive risks, PR.IR-02 environmental threats) | No cell |
| `null` + `dre` | Data-risk layer: the outcome acts after the System Risk Event, at the Data Risk Event (`dre`: `C`, `Ii`, `If`, `Av`, `Ac` or `"all"`) | Not in the cluster matrix: the separate [DRE Control Matrix](../../tools/dre-matrix.html) |

Every entry carries a `kind` (`tech` / `org`) and a `rationale`. "NIST Ex1" and similar refer to NIST's *CSF 2.0 Implementation Examples* (26 February 2024).

Current split:

| Function | On named rows | Shared by all rows | Enabler | Data layer | Outside the axis |
|---|---|---|---|---|---|
| GOVERN | 14 | 16 | 0 | 0 | 1 |
| IDENTIFY | 11 | 8 | 1 | 1 | 0 |
| PROTECT | 17 | 0 | 1 | 3 | 1 |
| DETECT | 7 | 1 | 3 | 0 | 0 |
| RESPOND | 4 | 2 | 7 | 0 | 0 |
| RECOVER | 2 | 1 | 4 | 1 | 0 |
| **Total** | **55** | **28** | **16** | **5** | **2** |

The 55 outcomes on named rows make 236 placements; 35 of them sit in several rows or carry a row-specific objective, and all 60 cells hold at least one. The CSF text itself stays silent on the cause: the per-row objectives are TLCTC wording, not NIST's.

## Two layers

The cluster matrix is the system-risk layer: it holds outcomes that act on a cluster step, up to the System Risk Event. Five outcomes act one layer later, at the Data Risk Event, and go to the separate DRE matrix instead (owner ruling, 2026-10-01; the same rule as the [CIS Controls mapping](../cis-controls-v8.1/)): PR.DS-01 data-at-rest and PR.DS-10 data-in-use protection (every DRE row: the CSF names confidentiality, integrity and availability), PR.DS-11 backups and RC.RP-03 backup verification (`Ii`, `Av`, `Ac`), and ID.AM-07 data inventories (enabler for every row). PR.DS-02 (data in transit) stays on `#5`: it denies the man-in-the-middle step itself. RC.RP-05 restores systems, not data, and stays in the cluster matrix. As with the CIS Controls, no CSF outcome detects or responds at the data layer, and misattribution (`If`) is covered only by the two broad data-protection outcomes.

## Files

| File | Role |
|---|---|
| [`csf2-tlctc-mapping.json`](csf2-tlctc-mapping.json) | Single source. Edit this (hand-formatted, one subcategory per line). |
| [`../../tools/control-matrix-starter-nist-csf2.json`](../../tools/control-matrix-starter-nist-csf2.json) | Generated Control Matrix starter |
| [`../../tools/data/csf2-tlctc.js`](../../tools/data/csf2-tlctc.js) | Generated `window.TLCTC_CSF2` for the tlctc.net CSF page |
| [`../../tools/dre-matrix-starter-nist-csf2.json`](../../tools/dre-matrix-starter-nist-csf2.json) | Generated DRE Matrix starter (the five data-layer outcomes) |

`node scripts/build-csf2.js` (chained into `npm run validate`) validates the source (6 functions, 22 categories, 106 subcategories, ids, categories, cluster ids, kinds, one objective per row for every multi-row outcome) and regenerates all three outputs.
