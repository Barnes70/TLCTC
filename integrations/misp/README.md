# TLCTC for MISP

Brings TLCTC v2.9 into MISP as pieces that work together:

| Piece | Path | Upstream status |
|---|---|---|
| Galaxy `tlctc` | `galaxy/galaxies/tlctc.json`, `galaxy/clusters/tlctc.json` (generated) | **merged** into [MISP/misp-galaxy](https://github.com/MISP/misp-galaxy) ([#1355](https://github.com/MISP/misp-galaxy/pull/1355), 2026-12-11) |
| Taxonomy `tlctc` | `taxonomies/tlctc/machinetag.json` (generated) | private install only; [misp-taxonomies#348](https://github.com/MISP/misp-taxonomies/pull/348) closed in favour of the galaxy |
| Object templates `tlctc-attack-path`, `tlctc-attack-step` | `objects/*/definition.json` | planned for [MISP/misp-objects](https://github.com/MISP/misp-objects) |
| Converter Layer 3 → MISP event | `cli/` (Python 3.10+, stdlib only) | this repository |

The galaxy is the index (its tags answer "which causes?"); the objects carry the
content — the ordered path with attack velocity, boundary crossings, Data Risk Events
and unresolved steps — so a MISP event graph shows the order of the attack path. The
converter turns a Layer 3 file from `attack-paths/` into an importable event that uses
both. The taxonomy is optional, for private installs and tools that read only taxonomies.

Cluster definitions and generic vulnerabilities in the taxonomy are copied
verbatim from the v2.9 dictionary (`json-schemas/layer-1/tlctc-framework.v2.9.json`;
the ten cluster texts are unchanged from v2.6, so taxonomy versions 3 (v2.7) and 4 (v2.8)
differ from version 2 only in their description line and every UUID is the same;
version 5 (v2.9) adds the predicate `bridge` and changes no existing tag);
`npm run validate-misp` fails on any drift. The object templates and the converter
carry Layer 3 records of v2.6 and later, including the replication groups of v2.8.

## Start here: TLCTC in MISP in 5 minutes

For analysts who are new to TLCTC or have not used MISP galaxies before. You need
nothing from this repository for these steps.

**1. Get the galaxy.** It ships with MISP's own galaxy library. Instances receive it with
the MISP update that brings in a `misp-galaxy` version containing it; a site admin then
loads it with **Galaxies → List Galaxies → Update Galaxies**. If your instance does not
list *TLCTC - Top Level Cyber Threat Clusters* yet, copy the two files from this directory
and load them the same way:

```bash
sudo -u www-data cp galaxy/galaxies/tlctc.json /var/www/MISP/app/files/misp-galaxy/galaxies/
sudo -u www-data cp galaxy/clusters/tlctc.json /var/www/MISP/app/files/misp-galaxy/clusters/
# MISP UI: Galaxies → List Galaxies → Update Galaxies
```

**2. Tag an event.** Open the event, add a galaxy cluster in the *Galaxies* box, choose
*TLCTC - Top Level Cyber Threat Clusters* and pick the cluster. MISP stores it as an
ordinary tag, e.g. `misp-galaxy:tlctc="Malware - #7"`, so searching, filtering and
sharing work as with any other tag.

**3. Pick the clusters.** For every step of the attack that *succeeded*, ask one
question: *which generic weakness did the attacker exploit here?* That weakness names
the cluster. Attach each cluster that occurs, once per event. The usual cases:

| What happened | Cluster(s) |
|---|---|
| A user was talked into clicking, opening or approving something | `Social Engineering - #9` |
| …and the attachment or download then ran | add `Malware - #7` |
| Someone logged in with a stolen or guessed password, token or session | `Identity Theft - #4`, plus the cluster that obtained it (e.g. #9 for a phishing page) |
| A bug in server software was exploited (VPN gateway, web app, mail server) | `Exploiting Server - #2` |
| A bug in client software was exploited (browser, PDF reader, office app) | `Exploiting Client - #3` |
| A legitimate feature was used against its purpose (admin tool, script host, a function left open by configuration) | `Abuse of Functions - #1` |
| Ransomware | `Malware - #7` for the execution; the encryption is the *effect*, not a cluster |
| Traffic was intercepted or redirected on the way | `Man in the Middle - #5` |
| A service was overwhelmed (DDoS, resource exhaustion) | `Flooding Attack - #6` |
| A trusted vendor, update or package was subverted before you accepted it | `Supply Chain Attack - #10` |
| Hardware or premises were tampered with, or signals captured | `Physical Attack - #8` |

Two rules prevent most mistakes:

- **Blocked attempts get no cluster.** A cluster says the step *worked*.
- **Allowed actions get no cluster.** An employee or partner doing something they were
  entitled to do is operational risk, not an attack, even if the result is harmful.

The ten definitions, with examples: <https://www.tlctc.net/tlctc-10-definitions.html>.

**4. When you want more.** The galaxy answers *which causes*. To record the *order* of
the steps, the time between them, boundary crossings and what happened to the data, use
the object templates and the converter described below. They use the same galaxy tags.

## Tags

The converter tags the event and each step's `cluster` attribute with the galaxy, e.g.
`misp-galaxy:tlctc="Malware - #7"`. The first step's cluster is the `entry-cluster`
attribute of the path object. The private taxonomy adds these tags (converter option
`--taxonomy-tags`):

```
tlctc:cluster="07-malware"                  one per distinct cluster observed (not exclusive)
tlctc:entry-cluster="09-social-engineering" the cluster of the first step (exclusive, at most one)
tlctc:bridge="9.1-cyber"                    where a #9 step leads (v2.9): 9.1-cyber or 9.2-fraud-extortion
```

Values are `01-abuse-of-functions` … `10-supply-chain-attack`. Colours follow
the TLCTC tool palette; the three bridge clusters (#8, #9, #10) share amber.

The bridge comes from the record: a step with `TLCTC-09.10` or `TLCTC-09.20` gets the
tag, a plain `#9` gets none. In the notation of the path object the step is written
`#9.1` or `#9.2`. The galaxy has one value for Social Engineering and stays as it is.

Tagging rules that follow from the framework:

- **Fraud and extortion.** An event whose only step is `#9.2` is a fraud or extortion
  case. Do not count it as a cyber incident. An event with `#9` as its only cluster and no
  bridge is counted separately; if other clusters follow from the `#9` step, it counts as `#9.1`.

- **Credentials.** A stolen-credential intrusion carries the acquiring cluster
  *and* `04-identity-theft`: acquisition maps to the enabling cluster,
  application is always #4 (Axiom X, R-CRED). They are separate steps.
- **Ransomware is not a tag.** The payload execution is `07-malware`; the
  encryption is recorded as Data Risk Event `Ac` (present but unusable) on the
  step objects, never as a cluster (Axiom III).
- **Unresolved steps** (`?`, `…`) carry no cluster tag and no DRE (R-UNRES-2,
  R-UNRES-5). They are step objects with `status=unresolved`.
- **Boundary operators are not taxonomy content.** `||[human][@External→@Org]||`
  lives on the step object (`boundary-context/-source/-target/-transit`), not in a tag.
- **No cluster for Abuse of Rights.** An intended in-grant action is operational
  risk (R-SCOPE): it produces no cluster tag; record the DRE only.

## Galaxy

Proposed 2026-12-10 after the maintainer asked on misp-taxonomies#348 for a galaxy instead of
the taxonomy; merged upstream as misp-galaxy#1355 on 2026-12-11. `npm run build-misp-galaxy` (`scripts/build-misp-galaxy.js`, `--check` in
`npm run validate`) writes both files from the v2.9 dictionary and the ATT&CK Enterprise v20
mapping:

- ten values `Abuse of Functions - #1` … `Supply Chain Attack - #10` (MISP's "name - id"
  convention; the canonical `#1 Abuse of Functions` is a synonym). Description = the
  definition; `meta` carries `external_id` (`#1`), `operational_root_id`, `generic_vulnerability`,
  `attackers_view`, `topology`, `synonyms`, `refs` (all verbatim from the dictionary).
- `related-to` links to MISP's `mitre-attack-pattern` galaxy: one per technique whose TLCTC
  mapping names the cluster anywhere (sole, alternative or sequence step; `#10.x` counts as
  `#10`; `N/A` gets none). 993 links. Technique UUIDs come from the pin
  `galaxy/pins/mitre-attack-pattern.json` (refresh with `--pin <misp-galaxy clone>`).
- No `kill_chain_order`: TLCTC clusters are not phases (Axiom IX), and internal/bridge is a
  topology, not a sequence.
- UUIDs: version 5 over `NAMESPACE_URL`, names under `https://www.tlctc.net/misp-galaxy/tlctc`;
  stable, distinct from the taxonomy's.
- Format: `jq --sort-keys`; `related` sorted by `dest-uuid`, list meta sorted, so a
  PyMISPGalaxies `Cluster.save()` reproduces the file byte for byte (its CI test).
- Bump `GALAXY_VERSION` on every change after the first merge, or MISP ignores the update.

## Objects

`tlctc-attack-path` (one per attack path and event, `required: notation`): `notation`,
`incident-id`, `tlctc-version`, `framework-ref`, `entry-cluster`,
`analyst-confidence`, `data-risk-event` (multiple), `reference` (link, multiple),
`notes`, `layer3-json` (attachment: the source Layer 3 file).

`tlctc-attack-step` (one per step, `required: step-id` and one of `cluster`, `unresolved-type`): `step-id`, `status`,
`cluster`, `unresolved-type`, `estimated-count`, `candidates`, `fec-executed`,
`fec-recorded-in-step`, `delta-t-to-next`,
`boundary-context`, `boundary-source`, `boundary-target`, `boundary-transit`,
`intra-system-boundary`, `data-risk-event`, `evidence`, `notes`.

References: the path object `includes` every step; each step is `followed-by`
its successor, and the reference comment carries `Δt=<delta_t_to_next>`. A parallel
group fans out: the predecessor references every member, every member references the
successor. The members share the group's Δt, so it is only in those references and in
`notation`, not in `delta-t-to-next`. The group's own id and notes are only in the
`layer3-json` attachment.
Each step's `cluster` attribute additionally carries its galaxy tag.

Values are strategic clusters (`#1` … `#10`): an operational id such as `TLCTC-07.02`
is reduced to `#7`, the original stays in the attachment.

## Install in a private MISP instance

Taxonomy:

```bash
sudo -u www-data mkdir -p /var/www/MISP/app/files/taxonomies/tlctc
sudo -u www-data cp taxonomies/tlctc/machinetag.json /var/www/MISP/app/files/taxonomies/tlctc/
# MISP UI: Event Actions → List Taxonomies → Update Taxonomies → enable "tlctc" → enable all tags
```

Object templates:

```bash
sudo -u www-data cp -r objects/tlctc-attack-path objects/tlctc-attack-step /var/www/MISP/app/files/misp-objects/objects/
# MISP UI: Event Actions → List Object Templates → Update Objects
```

The galaxy arrives with MISP's regular `misp-galaxy` updates (see *Start here* above).
The object templates arrive the same way once their upstream pull request is merged
(see `upstream-pr.md`); the taxonomy stays a private install.

Tested on 2026-12-30 with the official MISP containers (MISP 3.0.2): the SolarWinds example, a
record with parallel steps and three with a repeated subpath import with all objects, attributes, links, galaxy tags and the attachment.
The event graph labels each step with the object name only; open the object for its cluster.

Updating an event: MISP refuses a second import of the same event as a new one. Send the changed file
as an edit (`/events/edit/<uuid>`) with a newer `--timestamp`. Changed values are updated, but
attributes you removed from the record stay in MISP until you delete them there.

## Converter

```bash
cd integrations/misp
python -m cli convert ../../attack-paths/colonial-pipeline-2021.json -o colonial.misp.json
python -m cli convert ../../attack-paths/*.json --out-dir out/
python -m cli validate colonial.misp.json
```

Options: `--distribution 0-3` (default 0, your organisation only), `--threat-level 1-4`
(default 4), `--analysis 0-2` (default 2), `--orgc NAME` (omitted by default;
the importing instance assigns its own), `--no-attachment`, `--timestamp` (ISO 8601 or
epoch seconds, default now), `--taxonomy-tags` (also emit the `tlctc:` tags).

Import the result with **Event Actions → Import from… → MISP JSON**, or via
PyMISP: `misp.add_event(json.load(open("colonial.misp.json")))`.

Every uuid is version 5 over the incident id, so a regenerated file addresses the same
event instead of creating a duplicate: use one `incident_id` per attack path (the
converter warns when two inputs share one). MISP ignores an update whose timestamp is
not newer, so the timestamp is the conversion time; the event date is the
record's `created_at` (the conversion date when it has none). A Layer 3 file that is
structurally unusable, or breaks a rule its export depends on, exits with code 2 and a message naming the file and item;
full schema validation stays with `npm run validate-attack-paths`.

## Worked example: SolarWinds SUNBURST

`examples/solarwinds-2020.misp.json` is the converter output for
`json-schemas/layer-3/examples/solarwinds-2020.json`.

Event tags:

```
misp-galaxy:tlctc="Supply Chain Attack - #10"   misp-galaxy:tlctc="Malware - #7"
misp-galaxy:tlctc="Identity Theft - #4"         misp-galaxy:tlctc="Abuse of Functions - #1"
```

Path object `notation`:

```
#10 ||[update][@Vendor→@Org]|| →[Δt=instant] #7 + [DRE: C] →[Δt=~weeks] #7 →[Δt=?] … →[Δt=?] #1 + [DRE: C] →[Δt=?] #4 →[Δt=?] #1 + [DRE: C]
```

Objects and references:

```
tlctc-attack-path ──includes──▶ s1-supply-chain        cluster=#10  boundary update @Vendor→@Org
                  ──includes──▶ s2-sunburst-execution  cluster=#7   fec-executed=1  data-risk-event=C
                  ──includes──▶ s3-second-stage        cluster=#7   fec-executed=1
                  ──includes──▶ s4-privilege-gap       status=unresolved  unresolved-type=gap
                  ──includes──▶ s5-signing-key-access  cluster=#1   data-risk-event=C
                  ──includes──▶ s6-credential-forgery  cluster=#4
                  ──includes──▶ s7-cloud-abuse         cluster=#1   data-risk-event=C
s1 ──followed-by (Δt=instant)──▶ s2 ──followed-by (Δt=~weeks)──▶ s3 ──followed-by (Δt=?)──▶ s4 … s7
```

## Repeated subpaths

A replication group such as `(#2 → #7)×*[Δt=~minutes]` (WannaCry spreading from host to host) is
recorded once: one object per step, not per victim. Each step of the group carries
`replication-group` (which steps belong together) and `replication-multiplier` (`×12` exact, `×~500`
estimate, `×?` count unknown, `×*` self-propagation, with the time per generation where known); the
first step also carries `replication-notes`. The `followed-by` links show the order inside the group
and to the step after it. There is no link back to the first step: the multiplier says that the
subpath repeats.

## Deliberately not included

- No **OpenCTI**, **Attack Flow** or **VERIS** work (separate integrations).
- No **back-conversion** MISP → Layer 3; the `layer3-json` attachment keeps the source.
- No velocity-class or DRE **taxonomy predicates**, and no sub-clusters except the two
  bridges of `#9`: velocity and DRE
  live on the objects where they belong to a step.

For STIX 2.1 output of the same attack paths see `tools/stix-exporter/`.

## Tests

```bash
cd integrations/misp && python -m unittest discover tests      # converts every attack path in the repo
npm run validate-misp                                          # taxonomy, templates, example (from repo root)
```

## Licence

The taxonomy and object template JSON files are contributed upstream under
CC0 1.0 (MISP's convention); the rest of this directory is CC BY 4.0 like the
repository.
