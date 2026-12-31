# MITRE CWE → TLCTC Mapping

This directory contains the mapping of **MITRE Common Weakness Enumeration (CWE)** entries to **TLCTC threat clusters**, connecting weakness taxonomy to cause-oriented threat classification.

> **Provenance:** AI-generated, human-reviewed. The 2026-05-05 v2.1 audit closed the Unreviewed bucket, applied R-EXEC consistently to execution-enabling CWEs, reclassified enabling-condition CWEs to the cluster they enable (per policy ruling), and narrowed the Allowed-with-Review queue to genuine context-dependence cases. See `tlctc-cwe.json` `metadata.audit_history` for the change log. These assignments are not yet independently validated; the **SARIF classifier** and any CVE/KEV overlays derive from this base, so errors propagate downstream. A stratified human-expert validation (Cohen's κ) of a ~100-CWE sample is the planned highest-leverage check.

## Purpose

CWE and TLCTC answer fundamentally different questions:

| Framework | Question | Focus |
|-----------|----------|-------|
| **MITRE CWE** | "What is the technical flaw?" | Weakness type (coding error, design flaw, configuration issue) |
| **TLCTC** | "What generic vulnerability does this enable?" | Root cause cluster for risk management |

This mapping connects the two: every CWE weakness is classified by the **generic vulnerability** it enables, expressed in TLCTC cluster notation. This allows organizations to translate vulnerability scan findings and code audit results into strategic risk exposure.

### The Hierarchy

```
CWE (Weakness Type) → CVE (Specific Instance) → Generic Vulnerability → TLCTC Cluster (#1–#10)
```

A CWE describes a *class* of flaws. Each specific CVE is an instance of a CWE. TLCTC classifies by the generic vulnerability that the flaw enables an attacker to exploit.

## Why Not a Simple 1:1 Table?

Four factors prevent universal one-to-one CWE→TLCTC mapping:

1. **Role-dependent mapping (R-ROLE):** The same weakness maps to different clusters depending on where it exists. CWE-787 (Out-of-bounds Write) is **#2** in server-side code, **#3** in client-side code. This accounts for 230 context-dependent entries.

2. **Overly broad CWEs:** Umbrella entries like CWE-20 (Improper Input Validation) span multiple clusters — they are root causes of #1, #2, #3, and #6 depending on context. These are marked `Discouraged`.

3. **Category/View entries:** CWE includes organizational nodes (categories, views) that are not concrete weaknesses. These are marked `Prohibited`.

4. **Design vs implementation:** Some Class-level CWEs name a symptom that arises in either phase. CWE-862 (Missing Authorization) and CWE-863 (Incorrect Authorization) list both an architecture-and-design and an implementation mode of introduction. TLCTC splits exactly there: a restriction that was never part of the design, living only in the entitlement register, is `#1`; a designed check that the code fails to make is `#2`/`#3` by R-ROLE. Both are therefore `#1 | #2 | #3`, `Allowed-with-Review` (re-audited 2026-12-08; CVE-2026-139934, CWE-863, is `#2`). The same day's sweep applied the split to the rest of the authorization family: missing-check entries (CWE-283, 424, 425, 612, 638, 939, and the parents CWE-284 and 285) are `#1 | #2 | #3`, CWE-782 (driver IOCTL, server role) is `#1 | #2`, and entries where a designed check exists but is evaluated wrongly (CWE-639 and 566 IDOR, CWE-551, 647, 178, 187) are `#2 | #3`. Permission, privilege-assignment, default and exposure entries stay `#1`. The CWE number names the symptom, a wrong access decision; where the restriction was supposed to live decides the cluster. The authentication family was re-audited the same day (the old "ruling-1", every authentication-logic bypass = `#1`, is retired): with no credential presented the same split applies (CWE-288, 306: `#1 | #2 | #3`; CWE-289: `#2 | #3`); a credential that the mechanism by design does not bind to its holder is `#4` (CWE-291, 293, 294, 302, 350, 836, 1390); a designed verification broken in code is `#2/#3 → #4` (CWE-303); CWE-290 and 304 carry both readings, CWE-301 is `#1 → #4`, and the parent CWE-287 is `#1 | #2 | #3 | #4`. See decision tree NOTE 1.

## Files

| File | Description |
|------|-------------|
| [`tlctc-cwe.json`](tlctc-cwe.json) | 1,013 CWE mappings (CWE 5.1) with rationale, verdict, and CVE references |
| [`decision-tree.md`](decision-tree.md) | Classification methodology for CWE→TLCTC mapping |
| [`examples/cwe-to-control-walkthrough.md`](examples/cwe-to-control-walkthrough.md) | Worked example: vulnerability findings to risk controls |

## JSON Schema

Each entry in `tlctc-cwe.json` follows this structure:

```json
{
  "cweId": "CWE-79",
  "cweName": "Improper Neutralization of Input During Web Page Generation",
  "cweCommonNames": ["Cross-site Scripting", "XSS", "CSS"],
  "cweStatus": "Stable",
  "tlctcMapping": "#2 → #7 | #3",
  "tlctcMappingName": "Exploiting Server → Malware | Exploiting Client",
  "mappingRationale": "Reflected/Stored XSS exploits a server-side coding flaw (#2) to deliver a script that the browser executes (#7). DOM-based XSS exploits a client-side coding flaw (#3).",
  "mappingVerdict": "Allowed",
  "contextDependent": true,
  "cveReferences": ["CVE-2021-25926", "CVE-2021-25963"]
}
```

### Field Reference

| Field | Type | Description |
|-------|------|-------------|
| `cweId` | string | CWE identifier (e.g., `CWE-79`) |
| `cweName` | string | Weakness name, verbatim from CWE 5.1 |
| `cweCommonNames` | string[] | Optional. Names people actually search for: the alternate terms CWE 5.0 marks Common-Name, Acronym or Abbreviation, plus the common name a title carried before 5.0 (CWE 5.0 removed `('SQL Injection')`-style suffixes from the titles) |
| `cweStatus` | string | CWE maturity status (`Stable`, `Draft`, `Incomplete`, `Deprecated`), verbatim from CWE 5.1; `Category / View` for grouping and view nodes |
| `tlctcMapping` | string | TLCTC cluster mapping using path notation |
| `tlctcMappingName` | string | Human-readable cluster name(s) |
| `mappingRationale` | string | Argument explaining why this mapping applies |
| `mappingVerdict` | string | Confidence level (see Verdict System below) |
| `contextDependent` | boolean | `true` if mapping varies by implementation context |
| `cveReferences` | string[] | Known CVEs associated with this CWE |

## Notation

The `tlctcMapping` field uses the same notation as the ATT&CK mapping:

| Symbol | Meaning | Example |
|--------|---------|---------|
| `→` | Sequential step (A enables B) | `#2 → #7` = Server exploit enables code execution |
| `\|` | Alternative (depends on context) | `#2 \| #3` = Server-side or client-side depending on role |
| `N/A` | Not directly mappable | Abstract CWE, category node, or deprecated entry |

## Verdict System

Each mapping carries a confidence verdict:

| Verdict | Count | Meaning |
|---------|-------|---------|
| **Allowed** | 715 | High confidence — CWE is specific enough for unambiguous classification |
| **Allowed-with-Review** | 67 | Cluster genuinely depends on a use-context that varies between CVE instances — review at instance level (includes the 22 `enabling-condition` credential-protection CWEs) |
| **Discouraged** | 174 | CWE is too abstract or generic for reliable mapping (umbrella CWE) OR is a code-quality / maintainability / consequence-only observation with no defensible threat cluster |
| **Prohibited** | 57 | CWE is a category/view/list/deprecated entry, not a concrete weakness |

## Statistics

Counts as of the 2026-12-08 authorization and authentication re-audits, and the 2026-12-27 update to **CWE 5.1** (`metadata.cwe_version` 5.1, `metadata.tlctc_version` 2.9), which added one weakness, CWE-1478. The file covers all 985 weaknesses of CWE 5.1 (957 not deprecated) plus 28 other ids: grouping and view nodes that real data cites, and the placeholder CWE-0. The coverage fix of 2026-11-11 had added four weaknesses that were missing (CWE-190, CWE-200, CWE-317, CWE-1426) and eight category ids that CISA KEV records cite. 792 entries carry a cluster mapping, 22 are enabling conditions, 199 are `N/A`.

- **1,013** total CWE entries
- **34** unique mapping values
- **298** context-dependent mappings
- **715** high-confidence (`Allowed`) mappings

### Cluster Distribution

| Mapping | Count | Description |
|---------|-------|-------------|
| `#2 \| #3` | 277 | Server or client code flaw (role-dependent), including designed access checks evaluated wrongly (IDOR CWE-639, 566; CWE-551, 647, 178, 187, 289) and flaws in legitimately supplied third-party components (CWE-1395, CWE-1104) |
| `N/A` | 199 | Not directly mappable (Discouraged or Prohibited) |
| `#2` | 182 | Server-side implementation flaw |
| `#1` | 131 | Abuse of designed functions (includes prompt injection, CWE-1427) |
| `#5` | 20 | Man in the Middle / communication path: channel encryption, algorithm negotiation (R-SPECIFIC, channel) |
| `#6` | 27 | Flooding / resource exhaustion (R-SPECIFIC, capacity) |
| `#4` | 33 | Identity theft — point-of-use credential binding (includes the CWE 5.0 session family, CWE-1462 to 1467, and mechanisms that by design accept spoofable, replayable or client-modifiable credentials: CWE-291, 293, 294, 302, 350, 836, 1390) |
| `enabling-condition` | 22 | Acquisition-side credential storage/protection/lifecycle weakness — operative cluster set by the acquisition vector per R-CRED (v2.3.1), not #4 |
| `#8` | 16 | Physical attack — a physical-layer property is the exploited generic vulnerability (R-SPECIFIC, substrate) |
| `#2 → #7 \| #3 → #7` | 14 | Script, code, deserialization injection with execution (role-dependent), including the XSS family (CWE-79, 80, 82–87) |
| `#4 \| #5` | 10 | Predictable random values (token vs key context) |
| `#9` | 8 | Social engineering / UI deception |
| `#2 \| #8` | 7 | Hardware weakness: implemented-logic defect vs physical-layer property |
| `#10` | 6 | Subverted third-party artifact or supplier accepted as authoritative |
| `#2 → #7` | 6 | Server-side code/command injection with execution |
| `#3` | 6 | Client-side implementation flaw |
| `#1 → #7` | 5 | Designed function abused to load foreign code (DLL search-path hijacking, upload+exec) |
| `#7` | 4 | Direct malware presence |
| `#10 → #7` | 3 | Subverted or untrusted code accepted, then executed |
| `#5 \| #4` | 2 | Crypto algorithm weakness (channel vs credential context) |
| `#2 \| #3 \| #2 → #7 \| #3 → #7` | 2 | Data-only vs reaching code evaluation: template injection (CWE-1336), unvalidated generative AI output (CWE-1426) |
| `#1 \| #2 \| #3` | 12 | Authorization, access control and missing authentication: restriction never designed (`#1`) vs designed check missing or broken in server or client code (CWE-862, 863, 283, 284, 285, 424, 425, 612, 638, 939, 288, 306) |
| `#4 \| #2 → #4 \| #3 → #4` | 10 | Certificate validation (CWE-295, 296, 297, 298, 299, 370, 593, 599; v2.8, until v2.7 `#5`), spoofed identity data or a missing authentication step: accepted by design (`#4`) vs designed verification broken in code, then the forged credential used (CWE-290, 304) |
| `#1 \| #2 \| #3 \| #4` | 1 | Improper Authentication (parent CWE-287): all readings above; classify at the child |
| `#1 → #4` | 1 | Reflection: the authenticating party computes the response, the attacker presents it (CWE-301) |
| `#2 → #4 \| #3 → #4` | 1 | Authentication algorithm implemented incorrectly, then the wrongly accepted credential used (CWE-303) |
| `#1 \| #2` | 1 | Driver IOCTL without access control: designed for any caller vs designed check missing in a server-role driver (CWE-782) |
| `#1 → #7 \| #10 → #7` | 1 | Command shell reachable externally: leftover shell vs planted by a subverted supplier (CWE-553) |
| `#1 \| #10` | 1 | Hidden functionality: vendor-shipped vs maliciously inserted (CWE-912) |
| `#1 \| #4` | 1 | Predictable values (parent of #4 \| #5 group) |
| `#1 \| #8` | 1 | Software-exposed hardware interface (software vs physical access context) |
| `#10 \| #2 \| #3` | 1 | Insufficiently trustworthy component: subverted vs merely flawed (CWE-1357) |
| `#10 \| #5` | 1 | Trust artifact compromise vs channel compromise |
| `#4 \| #6` | 1 | Missing rate-limiting (auth-endpoint vs resource-endpoint) |

## Key Mapping Rules

1. **R-ROLE**: Server-side flaw = `#2`; client-side flaw = `#3`. The same CWE maps to different clusters depending on where the vulnerable code runs.
2. **R-EXEC**: If the weakness enables foreign code execution, record a `→ #7` step.
3. **R-CRED**: Weaknesses that expose credentials map to their enabling cluster; credential *use* is always `#4`.
4. **Cause, not consequence**: Map the exploitable weakness, not the impact. CWE-200 (Information Exposure) maps by *how* information is exposed, not *that* it is exposed.
5. **R-SPECIFIC** (v2.6): A specific generic vulnerability beats the residual code-flaw test — defective channel controls are `#5`, capacity exhaustion is `#6`, exploited physical-layer properties are `#8`. It replaces the retired R-CHANNEL, R-FLOOD and R-SUBSTRATE.
6. **#10 subversion test** (v2.6): `#10` requires that the third-party artifact or its supplier was subverted before acceptance. A flaw in a legitimately supplied component is classified where it is exploited (`#2`/`#3`) — Log4Shell is `#2`.
7. **Data vs code** (v2.6): SQL, LDAP, XPath, GraphQL, template syntax and configuration languages are data unless they reach a general-purpose engine; only then does R-EXEC add `→ #7`. Prompt injection is `#1`.

See [`decision-tree.md`](decision-tree.md) for the full classification methodology.

## Interactive Explorer

Browse the mapping interactively at [tlctc.net/tlctc-mitre-cwe-mapping.html](https://www.tlctc.net/tlctc-mitre-cwe-mapping.html).

## License

CC BY 4.0 — See [LICENSE](../../LICENSE).
