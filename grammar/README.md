# TLCTC Grammar

Machine-ingestable formal grammar for TLCTC attack path notation.

## Files

| File | Contents |
| --- | --- |
| `tlctc-attack-path.abnf` | ABNF (RFC 5234) grammar for the **core** attack-path notation, covering v2.9 (v2.0 core, v2.1 transit/intra-system/unresolved extensions, v2.8 replication groups `×N`/`×~N`/`×?`/`×*`, v2.9 sub-cluster short forms `#X.Y` and the free-text BRE tag `+ [BRE: label]`, which came from TLCTC+ v0.1) |
| `tlctc-plus-attack-path.abnf` | ABNF (after RFC 5234; deviations listed in the file header) grammar for **TLCTC+ v0.12 records** (base TLCTC v2.9) — adds the short forms `#9.1` (bridge into cyber) and `#9.2` (bridge into fraud or extortion), the `+ [SRE]` step marker of the first IT System Compromise, `+ [DRE: ...]` (already in core), `+ [BRE: BRE-XXX.YY ...]` (structured codes only, including `BRE-3P.*`), `+ [Impact: ...]`, `+ [Report: ...]` (including `REPORT-CRA.*`), `[Attempt: ...]` for KCI attempt records, and the cause-side `[Pattern: PATTERN-XXX.YY]` step annotation. Enforces R-BOUNDARY (both strategic `#8/#9/#10` and operational `TLCTC-08/09/10.xx` require boundary) and R-PATTERN-POSITION (Pattern is bracket-only) at the grammar level. |

The canonical *prose* specifications live in:

- `documentation/tlctc-v2.0-whitepaper.md` §11.7 — core attack-path grammar
- `documentation/tlctc-plus-specification.md` §8 and §10 — TLCTC+ v0.12 notation and minimal grammar

This directory is the machine-readable mirror.

### Which grammar to use

- For plain TLCTC v2.9 attack paths or v0.1-style records with free-text BRE labels → `tlctc-attack-path.abnf`.
- For TLCTC+ records from v0.10 to v0.12 (`compromise_record`, `pure_9_record`, or `attempt_record`) with structured PATTERN/BRE/IMPACT/REPORT codes → `tlctc-plus-attack-path.abnf`. The two incident types are split on path composition: a `compromise_record` has at least one cluster step other than #9, a `pure_9_record` has only #9 steps, usually one. Each #9 step says which bridge it crossed: `#9.1` into cyber or `#9.2` into fraud or extortion. An `attempt_record` (renamed from `near_miss_record` in v0.10 to align with the TLCTC v2.8 KCI/KRI distinction) holds one attempted step in `[Attempt: ...]` when a preventive control stopped the attack before any step succeeded; it is KCI evidence and admits only Pattern and Report annotations. Under the core (since v2.5.1, unchanged in v2.8) every cluster step records its own SRE; `+ [SRE]` is a step annotation marking the first direct one.

## What It Covers

The grammar accepts any syntactically well-formed attack path string, including:

- Strategic cluster refs (`#1`–`#10`) and operational refs (`TLCTC-01.01`)
- Sequential edges with velocity annotations (`→[Δt=5m]`)
- Parallel groups `(#X + #Y)`, including group-level DRE tags (`(#1 + #7) + [DRE: Ac]`)
- Inter-organizational boundaries `||[context][@A→@B]||` with transit chains (`@A⇒@Carrier→@B`)
- Intra-system boundaries `|[sandbox][@renderer→@os]|`
- Unresolved-step operators `?` and `…`
- Step annotations (`[conf=low]`, `[inferred]`, `[evidence=...]`)
- Data risk events (`+ [DRE: C, I, Ii, If, A, Av, Ac]`) — a refinement tree: `Ii`/`If` refine `I`, `Av`/`Ac` refine `A` (core §7.6)
- Business risk events (`+ [BRE: <label>]`) — TLCTC+ additive consequence-side annotation; see [`documentation/tlctc-plus-ncsc-proposal.md`](../documentation/tlctc-plus-ncsc-proposal.md)

## What It Does Not Cover

The grammar checks **syntax only**. Semantic rules from the whitepaper (e.g., R-EXEC, R-CRED, R-SUPPLY, R-UNRES-5, single-cluster rule, topology constraints) are not enforceable with ABNF alone — they require a validator built on top of the parser.

A string that parses against this grammar may still be **non-conformant**. Implementations SHOULD layer a linter/validator over the parser.

## Integration Showcase

### 1. Syntax validation with `apg-js` (Node.js)

```bash
npm install apg-js
npx apg-api grammar/tlctc-attack-path.abnf -o parser.js
```

```js
import { Parser } from './parser.js';
const p = new Parser();
const ok = p.parse('#4 → (#1 + #7) + [DRE: Ac]');
console.log(ok ? 'valid' : 'syntax error');
```

### 2. Pre-commit hook for attack-path JSON contributions

Extract each `sequence[].notation`-equivalent rendering from the Layer 3 JSON and feed it to the parser before accepting a PR:

```bash
# .github/workflows/grammar-check.yml (sketch)
- run: npx tlctc-abnf-check attack-paths/*.json --grammar grammar/tlctc-attack-path.abnf
```

### 3. SIEM / ingest pipeline

Pin a schema version per event and reject events whose `tlctc_path` field does not parse. Useful for catching operator typos (`||` vs `|`, `⇒` vs `→`) at ingest rather than at analysis time.

### 4. Editor support

The ABNF can be compiled to a tree-sitter / TextMate grammar for syntax highlighting and folding of attack path strings in CTI reports and incident tickets.

### 5. Round-trip testing

Parse → AST → render → re-parse. Any Layer 3 instance that round-trips to an identical string is serialization-stable. This is the cheapest guard against rendering drift in tools.

## Versioning

The grammar version tracks the whitepaper. When the whitepaper updates §11.7, this file updates in the same commit. The header comment records the framework version this grammar targets.

## Limitations & Known Gaps

- **Unicode literals:** The grammar uses `→`, `⇒`, `…`, `Δ` directly. RFC-5234-strict parsers require hex UTF-8 substitution; most modern ABNF tools (apg, abnfgen) accept literal UTF-8.
- **No ASCII alias for `⇒`:** V2.1 transit arrow has no ASCII form today; all transit-bearing paths must be UTF-8.
- **Whitespace:** `SP*` permits zero or more spaces between most tokens; this is intentional for authoring flexibility but means pretty-printing is an implementation concern.

## License

CC BY 4.0 — aligned with the rest of the TLCTC project.
