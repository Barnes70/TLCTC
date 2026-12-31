#!/usr/bin/env node
/*
 * build-misp-galaxy.js — Generate the `tlctc` MISP galaxy (galaxies/tlctc.json +
 * clusters/tlctc.json) from the canonical TLCTC framework dictionary (v2.9) and the
 * TLCTC → ATT&CK Enterprise v20 mapping.
 *
 * Usage:  node scripts/build-misp-galaxy.js                      (write the files)
 *         node scripts/build-misp-galaxy.js --check              (exit 1 if a committed file differs)
 *         node scripts/build-misp-galaxy.js --pin <misp-galaxy>  (refresh the ATT&CK UUID pin
 *                                                                 from a MISP/misp-galaxy clone)
 * Output: integrations/misp/galaxy/galaxies/tlctc.json
 *         integrations/misp/galaxy/clusters/tlctc.json
 *
 * Format matches `jq --sort-keys .` (2-space indent, sorted keys, raw UTF-8, trailing
 * newline), so MISP's jq_all_the_things.sh produces no diff.
 *
 * Each cluster value carries `related-to` links to the `mitre-attack-pattern` galaxy:
 * one per ATT&CK technique whose TLCTC mapping names that cluster anywhere — as the
 * sole classification, as one alternative, or as a step of a sequence. Technique
 * UUIDs are MISP's own (= the STIX attack-pattern ids), read from a pinned extract
 * (integrations/misp/galaxy/pins/mitre-attack-pattern.json) so the build is offline
 * and reproducible. Techniques mapped "N/A" (out of scope: no cause) get no link.
 *
 * UUIDs of the galaxy, the cluster file and the ten values are version 5 over
 * uuid.NAMESPACE_URL with fixed names under https://www.tlctc.net/misp-galaxy/tlctc —
 * stable forever; distinct from the taxonomy's tag UUIDs.
 *
 * Deps: Node builtins only. require()-able: see module.exports.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const DICT = path.join(ROOT, 'json-schemas/layer-1/tlctc-framework.v2.9.json');
const MAPPING = path.join(ROOT, 'mappings/mitre-attack-enterprise/tlctc-enterprise-attack.json');
const OUT_DIR = path.join(ROOT, 'integrations/misp/galaxy');
const OUT_GALAXY = path.join(OUT_DIR, 'galaxies/tlctc.json');
const OUT_CLUSTER = path.join(OUT_DIR, 'clusters/tlctc.json');
const PIN = path.join(OUT_DIR, 'pins/mitre-attack-pattern.json');

const NAMESPACE_URL = '6ba7b811-9dad-11d1-80b4-00c04fd430c8';
const UUID_BASE = 'https://www.tlctc.net/misp-galaxy/tlctc';
// Bump on EVERY change after the first merge (incl. an ATT&CK pin refresh): MISP ignores a cluster update
// whose version did not increase.
const GALAXY_VERSION = 1;
const CORE_DOI = 'https://doi.org/10.5281/zenodo.20633176'; // TLCTC core paper, concept DOI (always the latest version; as in the taxonomy)
const DEFINITIONS_URL = 'https://www.tlctc.net/tlctc-10-definitions.html';
const MAPPING_URL = 'https://www.tlctc.net/tlctc-mitre-enterprise.html';
const REPO_URL = 'https://github.com/Barnes70/TLCTC';

const NAME = 'TLCTC - Top Level Cyber Threat Clusters';
const DESCRIPTION =
  'TLCTC (Top Level Cyber Threat Clusters) is a cause-oriented cyber threat framework: exactly ten ' +
  'non-overlapping clusters, each defined by the generic vulnerability an attacker exploits rather than ' +
  'by the outcome of the attack. Attach every cluster whose generic vulnerability was exploited at a ' +
  'successful step of the attack path. Attempted or blocked steps carry no cluster, nor do system failures, ' +
  'errors in use, or actions within rights an accountable grantor conferred (abuse of rights): those are ' +
  // "v2.8" stays: the text is merged upstream (misp-galaxy#1355), and v2.9 changes no cluster text.
  'operational risk. Clusters follow TLCTC v2.8.';
const CLUSTER_DESCRIPTION =
  DESCRIPTION +
  ' Each cluster is related to the MITRE ATT&CK Enterprise v20 techniques whose TLCTC mapping names it, ' +
  'as the sole classification, as one alternative, or as a step of a sequence. A link says the cluster ' +
  'appears in that mapping, not that every use of the technique exploits it: classify each step of the ' +
  'observed path (for example, acquiring a credential and using it are separate steps, and only the use ' +
  'is #4 Identity Theft). The full mapping with its rationale is at ' + MAPPING_URL + '.';

function uuid5(namespaceUuid, name) {
  const ns = Buffer.from(namespaceUuid.replace(/-/g, ''), 'hex');
  const h = crypto.createHash('sha1').update(Buffer.concat([ns, Buffer.from(name, 'utf8')])).digest();
  h[6] = (h[6] & 0x0f) | 0x50; // version 5
  h[8] = (h[8] & 0x3f) | 0x80; // RFC 4122 variant
  const x = h.subarray(0, 16).toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

// jq --sort-keys equivalent: sort object keys recursively, keep array order.
function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = sortKeys(v[k]);
    return o;
  }
  return v;
}
function serialize(obj) {
  return JSON.stringify(sortKeys(obj), null, 2) + '\n';
}

function orderedClusterIds(dict) {
  const ids = Object.keys(dict.clusters || {});
  if (ids.length !== 10) throw new Error(`dictionary has ${ids.length} clusters, expected exactly 10`);
  return ids.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}

// Cluster numbers named anywhere in a mapping notation. "#10.2" (a #10 sub-cluster) counts as #10.
function clustersInMapping(notation) {
  const out = new Set();
  for (const m of String(notation).matchAll(/#(\d+)(?:\.\d+)?/g)) {
    const n = Number(m[1]);
    if (n < 1 || n > 10) throw new Error(`mapping "${notation}": cluster #${n} out of range`);
    out.add(`#${n}`);
  }
  return out;
}

// T1001 < T1001.001 < T1002 (numeric on both parts).
function techniqueOrder(a, b) {
  const [ma, sa = '0'] = a.slice(1).split('.');
  const [mb, sb = '0'] = b.slice(1).split('.');
  return Number(ma) - Number(mb) || Number(sa) - Number(sb);
}

function buildGalaxy(dict, mapping, pin) {
  if (dict.metadata.tlctc_version !== '2.9') throw new Error(`dictionary is v${dict.metadata.tlctc_version}, expected 2.9`);
  if (mapping.metadata.attack_version !== pin.attack_version) {
    throw new Error(`mapping is ATT&CK ${mapping.metadata.attack_version}, pin is ${pin.attack_version}`);
  }

  // cluster id -> sorted technique ids
  const byCluster = {};
  for (const id of orderedClusterIds(dict)) byCluster[id] = new Set();
  const seen = new Set();
  for (const m of mapping.mappings) {
    if (seen.has(m.techniqueId)) throw new Error(`${m.techniqueId}: listed twice in the mapping`);
    seen.add(m.techniqueId);
    if (m.tlctcMapping === 'N/A') continue;
    const cs = clustersInMapping(m.tlctcMapping);
    if (cs.size === 0) throw new Error(`${m.techniqueId}: mapping "${m.tlctcMapping}" names no cluster`);
    if (!pin.techniques[m.techniqueId]) throw new Error(`${m.techniqueId}: no MISP uuid in the pin`);
    for (const c of cs) byCluster[c].add(m.techniqueId);
  }

  const values = orderedClusterIds(dict).map((id) => {
    const c = dict.clusters[id];
    const n = Number(id.slice(1));
    if (c.strategic_id !== id) throw new Error(`cluster ${id}: strategic_id is ${c.strategic_id}`);
    for (const f of ['name', 'definition', 'generic_vulnerability', 'attackers_view', 'topology', 'operational_root_id']) {
      if (!c[f]) throw new Error(`cluster ${id}: missing ${f}`);
    }
    const techniques = [...byCluster[id]].sort(techniqueOrder);
    const value = {
      // MISP convention "<name> - <id>" (cf. "Phishing - T1566"); the canonical "#1 Abuse of Functions" is a synonym.
      value: `${c.name} - ${id}`,
      // Verbatim dictionary strings — never paraphrased.
      description: c.definition,
      uuid: uuid5(NAMESPACE_URL, `${UUID_BASE}/${String(n).padStart(2, '0')}`),
      meta: {
        external_id: id,
        operational_root_id: c.operational_root_id,
        synonyms: [`${id} ${c.name}`, `TLCTC ${id}`, c.operational_root_id].sort(), // PyMISPGalaxies saves list meta sorted
        generic_vulnerability: c.generic_vulnerability,
        attackers_view: c.attackers_view,
        topology: c.topology,
        refs: [DEFINITIONS_URL, CORE_DOI].sort(), // PyMISPGalaxies saves refs sorted
      },
    };
    if (techniques.length) {
      // PyMISPGalaxies saves related sorted by dest-uuid; its test_save_clusters demands identical bytes.
      value.related = techniques
        .map((t) => ({ 'dest-uuid': pin.techniques[t], type: 'related-to' }))
        .sort((a, b) => (a['dest-uuid'] < b['dest-uuid'] ? -1 : a['dest-uuid'] > b['dest-uuid'] ? 1 : 0));
    }
    return value;
  });

  const galaxy = {
    name: NAME,
    namespace: 'tlctc',
    type: 'tlctc',
    description: DESCRIPTION,
    category: 'technique',
    sub_category: 'attack-pattern',
    icon: 'cubes', // in Font Awesome 4.7 and 5
    uuid: uuid5(NAMESPACE_URL, `${UUID_BASE}/galaxy`),
    version: GALAXY_VERSION,
  };
  const cluster = {
    name: NAME,
    type: 'tlctc',
    description: CLUSTER_DESCRIPTION,
    category: 'threat-cluster',
    source: REPO_URL,
    authors: ['Bernhard Kreinz', 'TLCTC Project'], // sorted, as PyMISPGalaxies saves them
    uuid: uuid5(NAMESPACE_URL, `${UUID_BASE}/cluster`),
    version: GALAXY_VERSION,
    values,
  };
  return { galaxy, cluster };
}

function pinFromClone(clone, mapping) {
  const src = path.join(clone, 'clusters/mitre-attack-pattern.json');
  const ap = JSON.parse(fs.readFileSync(src, 'utf8'));
  const idx = {};
  for (const v of ap.values) {
    const eid = v.meta && v.meta.external_id;
    if (!eid || v.revoked === true) continue;
    if (idx[eid]) throw new Error(`${eid}: duplicate external_id in ${src}`);
    idx[eid] = v.uuid;
  }
  const needed = mapping.mappings.filter((m) => m.tlctcMapping !== 'N/A').map((m) => m.techniqueId).sort(techniqueOrder);
  const techniques = {};
  for (const t of needed) {
    if (!idx[t]) throw new Error(`${t}: not in ${src}`);
    techniques[t] = idx[t];
  }
  const { execFileSync } = require('child_process');
  const commit = execFileSync('git', ['-C', clone, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  return {
    source: 'https://github.com/MISP/misp-galaxy/blob/' + commit + '/clusters/mitre-attack-pattern.json',
    galaxy_version: ap.version,
    attack_version: mapping.metadata.attack_version,
    techniques,
  };
}

function main(argv) {
  const dict = JSON.parse(fs.readFileSync(DICT, 'utf8'));
  const mapping = JSON.parse(fs.readFileSync(MAPPING, 'utf8'));
  const pinArg = argv.indexOf('--pin');
  if (pinArg !== -1) {
    const pin = pinFromClone(argv[pinArg + 1], mapping);
    fs.writeFileSync(PIN, JSON.stringify(pin, null, 2) + '\n');
    console.log(`pinned ${Object.keys(pin.techniques).length} technique uuids → ${path.relative(ROOT, PIN)}`);
  }
  const pin = JSON.parse(fs.readFileSync(PIN, 'utf8'));
  const { galaxy, cluster } = buildGalaxy(dict, mapping, pin);
  const outputs = [[OUT_GALAXY, serialize(galaxy)], [OUT_CLUSTER, serialize(cluster)]];
  if (argv.includes('--check')) {
    let ok = true;
    for (const [file, text] of outputs) {
      const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
      if (cur !== text) { console.error(`✗ ${path.relative(ROOT, file)} is stale — run node scripts/build-misp-galaxy.js`); ok = false; }
    }
    if (!ok) process.exit(1);
    console.log('✓ MISP galaxy up to date');
    return;
  }
  for (const [file, text] of outputs) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  const links = cluster.values.reduce((s, v) => s + (v.related ? v.related.length : 0), 0);
  console.log(`✓ wrote ${path.relative(ROOT, OUT_GALAXY)} and ${path.relative(ROOT, OUT_CLUSTER)} (10 clusters, ${links} ATT&CK links)`);
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { buildGalaxy, clustersInMapping, techniqueOrder, uuid5, serialize };
