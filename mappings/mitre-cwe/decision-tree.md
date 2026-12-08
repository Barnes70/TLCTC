# CWE → TLCTC Classification Decision Tree

This document provides the step-by-step methodology for mapping any MITRE CWE weakness to the correct TLCTC cluster(s).

## Prerequisites

Before classifying a CWE, establish two things:

1. **Is this a concrete weakness?** Category nodes, views, and deprecated CWEs cannot be mapped → **Prohibited**. (CWE 5.0 turned categories into *groupings* that keep their ids; the rule is unchanged.) When MITRE deprecates a weakness, its record becomes `N/A` / Prohibited and the rationale names the successors, as for CWE-613 → CWE-1462 family in CWE 5.0.
2. **Is it specific enough?** Umbrella CWEs that span multiple root causes (e.g., CWE-20 "Improper Input Validation") → **Discouraged** or **N/A**.

## The Decision Tree

Walk through these questions **in order**. Stop at the first match.

```
Q0: Is this CWE a Category, View, or Deprecated entry?
    ├── YES → N/A (Prohibited)
    └── NO ↓

Q1: Is this CWE too abstract to determine a single generic vulnerability?
    (e.g., CWE-20 Improper Input Validation, CWE-693 Protection Mechanism Failure)
    ├── YES → N/A (Discouraged)
    └── NO ↓

Q2: Is this a CODE IMPLEMENTATION FLAW?
    (buffer overflow, injection, type confusion, use-after-free, etc.)
    │
    │   GUARD (R-SPECIFIC: channel / capacity) — before answering YES, ask:
    │   is the defective logic ITSELF a security control whose failure
    │   constitutes another cluster's generic vulnerability?
    │   If so, that cluster wins; Q2 is the residual test, not the first one.
    │     • communication-path control (channel encryption, algorithm
    │       negotiation)                         → #5   (R-SPECIFIC, channel; skip to Q4)
    │     • capacity/throttling control          → #6   (R-SPECIFIC, capacity; skip to Q5)
    │   The defect must be CONSTITUTIVE of the control, not incidental to it:
    │   memory corruption in a TLS parser is still Q2 → #2|#3, because the
    │   exploited generic vulnerability there is the code flaw, not the control.
    │   Peer authenticity (cert validation, chain of trust, hostname match,
    │   expiry/revocation) is NOT a path control but identity binding (v2.8):
    │   missing or weak by design → Q3 (#4); a designed check broken in code
    │   → YES here, then #4 for the presentation (#2 → #4 | #3 → #4; NOTE 3).
    │
    ├── YES → Does the flaw exist in server-side or client-side code?
    │         ├── Server → #2 Exploiting Server
    │         ├── Client → #3 Exploiting Client
    │         └── Could be either → #2 | #3 (context-dependent)
    │
    │         Follow-up: Can the flaw enable code execution?
    │         (v2.6 data-vs-code boundary: SQL, LDAP, XPath, GraphQL, template
    │          syntax and configuration languages are DATA unless they reach a
    │          general-purpose engine — SQLi reading a table stays #2)
    │         ├── YES → append → #7 (e.g., #2 → #7)
    │         └── NO → stop here
    └── NO ↓

Q3: Is this a POINT-OF-USE authentication / identity-binding weakness?
    (the authentication or session mechanism accepts a credential without
     verifying the presenter is its authentic holder — session fixation/
     expiration, single-factor auth, no lockout on auth attempts, predictable
     session/token IDs, acceptance of default/hard-coded/weak credentials,
     a certificate accepted without validating its holder — v2.8)
    ├── YES → #4 Identity Theft
    └── NO ↓

    NOTE 1 — Authentication bypass (rewritten 2026-12-08; replaces "ruling-1",
    which sent every authentication-logic bypass to #1). Per Axiom X / R-CRED,
    acquisition or forgery of a credential follows the enabling cluster and
    presenting it is always #4. First ask whether a credential is presented:
      • No credential presented; the check is missing or skipped (alternate
        path, unauthenticated critical function): the authorization split —
        never designed → #1 (Q9); designed, but the code fails → #2/#3 (Q2).
        CWE-288, CWE-306: #1 | #2 | #3. A defective comparison of a designed
        check: #2 | #3 (CWE-289).
      • A credential is presented and accepted, and the mechanism by design
        does not bind it to its holder (spoofable IP, Referer or reverse DNS,
        client-modifiable state, replayable data, the password hash as the
        credential, a weak mechanism) → #4 (this question).
        CWE-291, 293, 294, 302, 350, 836, 1390: #4.
      • A designed verification is broken in code and accepts a forged
        credential (skipped signature check, wrong comparison) → #2/#3 → #4:
        the defect is the implementation flaw, the presentation is #4
        (owner ruling 2026-11-20). CWE-303: #2 → #4 | #3 → #4.
      • The authenticating party computes the credential for the attacker
        (reflection) → #1 → #4 (CWE-301).
    The CWE id alone often cannot decide: CWE-290 and CWE-304 are
    #4 | #2 → #4 | #3 → #4, and the parent CWE-287 is #1 | #2 | #3 | #4.

    NOTE 2 — Credential STORAGE / PROTECTION / LIFECYCLE is NOT #4 (v2.3.1).
    Under the retightened v2.3.1 #4 definition (point-of-use identity-artifact
    binding), cleartext/recoverable credential storage, weak password hashing or
    encoding, and password-aging/lifecycle weaknesses are acquisition-side
    ENABLING CONDITIONS, not #4. Per R-CRED the cluster is set by the acquisition
    vector at incident time (#2/#5/#7/#8); map these to `enabling-condition`
    (see the Enabling-Condition CWEs section below). Only weaknesses in the
    authentication/session mechanism's own acceptance of a credential remain #4.

Q4: Is this a COMMUNICATION PATH weakness?
    (missing or weak encryption in transit, downgradeable algorithm negotiation,
     channel security; certificate validation is #4 since v2.8, see NOTE 3)
    ├── YES → #5 Man in the Middle
    └── NO ↓

    NOTE 3 — Certificate validation (rewritten 2026-12-08 for v2.8; owner
    ruling, core Appendix A C1). This question is reachable from the Q2 guard
    (R-SPECIFIC, channel) for channel encryption and algorithm negotiation
    only. Peer authenticity — certificate validation, chain of trust, hostname
    matching, expiry or revocation checking — decides whether the presenter is
    the authentic holder of the certificate it presents: that is identity
    binding, the #4 generic vulnerability. A check missing or weak by design →
    #4 (Q3); a designed check broken in code → #2/#3 by R-ROLE, and the
    presentation of the certificate it wrongly accepts a separate #4 (R-CRED).
    CWE-295/296/297/298/299/370 and the OpenSSL-specific CWE-593/599 are
    therefore #4 | #2 → #4 | #3 → #4 (until v2.7: #5). On a path that cannot
    be controlled the check is part of the compensating control for #5; when
    it fails, the interception that follows is a separate #5 step (R-MITM).
    CWE-940/757/300/311/319 stay #5. Incidental defects in the same code path
    stay #2|#3 — e.g. a memory-safety or parsing bug in a TLS implementation.

    NOTE 4 — "Authentication bypass" in a certificate CWE (CWE-593) means PEER
    authenticity: is the far end who it claims to be. Since v2.8 that is the
    same question as NOTE 1 — a credential (the certificate) is presented —
    so NOTE 1's readings apply: by design → #4, designed check broken in
    code → #2/#3 → #4. CWE-593 defeats a designed verification through the
    order of API calls; the CWE id alone does not decide which reading holds.

Q5: Is this a RESOURCE EXHAUSTION or CAPACITY weakness?
    (uncontrolled resource consumption, asymmetric resource usage, missing rate limiting)
    ├── YES → #6 Flooding Attack
    │         (Note: if a code bug causes crash, that's #2/#3, not #6)
    └── NO ↓

Q6: Does this weakness enable FOREIGN CODE EXECUTION directly?
    (code injection via designed execution capability, not via code flaw)
    ├── YES → #7 Malware
    │         If via legitimate tool/function → #1 → #7
    └── NO ↓

Q7: Is a PHYSICAL-LAYER PROPERTY OF THE SUBSTRATE the exploited
    generic vulnerability?
    (charge, voltage, electromagnetic emission, temperature,
     emission-borne timing, wear, material state)
    │
    │   GUARD (R-SPECIFIC, substrate) — this question is NOT "is this CWE about hardware?"
    │   Hardware is a location, not a cause. Apply the removal test:
    │   if the physical property behaved ideally, is there still a flaw?
    │     • "No, nothing remains"          → #8   (the property IS the vulnerability)
    │     • "Yes, a defective design remains" → #2|#3 per R-ROLE
    │                                          (the property is only the readout channel)
    │   Attacker proximity is NOT the test. Rowhammer is mountable from
    │   JavaScript and is still #8; Spectre needs no physical access either
    │   and is #2. Logic defects that merely ship in silicon are #2|#3.
    │
    ├── YES → #8 Physical Attack
    │         If foreign code executes to induce the physical effect, record
    │         the execution as its own step per R-EXEC (e.g. #7 → #8).
    └── NO ↓

Q8: Does this weakness let a SUBVERTED third-party artifact or supplier be
    accepted as authoritative? (v2.6 subversion test)
    (dependency confusion, unsigned or unverified updates, unverified package
     sources, compromised build or signing trust, implants)
    ├── YES → #10 Supply Chain Attack (placed at the Trust Acceptance Event)
    └── NO ↓
    NOTE — A flaw in a legitimately supplied component is NOT #10: nothing
    upstream was subverted, so it is classified where it is exploited — Q2
    (R-ROLE) or the specific cluster (R-SPECIFIC). Log4Shell is #2
    (CWE-1395, CWE-1104). Falsifier: remove the attacker's subversion of the
    third party, not the third party itself; if the attack still works, it
    was never #10.

Q9: Is this a LOGIC, CONFIGURATION, or SCOPE weakness?
    (privilege escalation via design, API misuse, authorization never designed, default credentials,
     prompt injection into an LLM or agent — v2.6: #1, and #1 → #7 when the agent
     executes attacker-controlled code, CWE-1427)
    ├── YES → #1 Abuse of Functions
    └── NO → Re-examine. One of the above must apply.

    NOTE — Authorization (CWE-862, CWE-863; re-audited 2026-12-08). Ask whether
    the design was meant to enforce the restriction. Never part of the design,
    the limit living only in the entitlement register → #1 (Q9). Designed, but
    the code fails to make the check (IDOR-style object check, a broken or
    missing check on one path) → implementation flaw, #2/#3 by R-ROLE (Q2).
    The CWE id alone cannot decide this: both entries are Class-level and list
    design and implementation modes of introduction, so they map to
    #1 | #2 | #3 (Allowed-with-Review). The same split applies to the
    missing-check family (CWE-283, 284, 285, 424, 425, 612, 638, 939;
    CWE-782 #1 | #2). A designed check evaluated wrongly (IDOR CWE-639, 566;
    CWE-551, 647, 178, 187) is #2 | #3. Permission, privilege-assignment,
    default and exposure entries stay #1 (designed scope or configuration).
```

## The Role Disambiguation: #2 vs. #3

The largest context-dependent group (230 entries) maps to `#2 | #3`. These are code implementation flaws where the TLCTC cluster depends on the **role** of the vulnerable component:

```
Is the vulnerable code acting as a SERVER (receiving and processing requests)?
├── YES → #2 Exploiting Server
│         Examples: SQL injection in web app, buffer overflow in HTTP daemon
└── NO ↓

Is the vulnerable code acting as a CLIENT (requesting and rendering content)?
├── YES → #3 Exploiting Client
│         Examples: Browser rendering bug, PDF reader vulnerability
└── NO ↓

Could the same CWE appear in either role?
└── YES → #2 | #3 (context-dependent; classify at CVE/instance level)
```

### Common #2 | #3 Weakness Types

| CWE Pattern | Examples | Why Context-Dependent |
|-------------|----------|----------------------|
| Memory safety | CWE-787 Out-of-bounds Write, CWE-125 Out-of-bounds Read | Same flaw type in any compiled code |
| Injection | CWE-74 Injection, CWE-77 Command Injection | Server-side web app vs. client-side script engine |
| Type confusion | CWE-843 Type Confusion | Browser engine (client) vs. server runtime |
| Integer issues | CWE-190 Integer Overflow | Affects any compiled component |

## The Execution Chain: When to Append → #7

Per R-EXEC, if a weakness enables foreign code execution, the mapping must include a `→ #7` step:

| Weakness Type | Mapping | Rationale |
|---------------|---------|-----------|
| Buffer overflow (server) with RCE | `#2 → #7` | Code flaw enables unintended execution |
| XSS (reflected/stored) | `#2 → #7` | Server flaw delivers script to client for execution |
| XSS (DOM-based) | `#3 → #7` | Client-side flaw; the script executes in the browser's JavaScript engine (v2.6) |
| Template injection | `#2`/`#3`, `→ #7` only if code evaluation is reached | Template syntax is data unless it reaches a code-evaluation call (v2.6 data-vs-code boundary) |
| Deserialization (server) | `#2 → #7` | Server-side flaw enables arbitrary code execution |
| Code injection via API | `#1 → #7` | Designed function abused to execute foreign code |

## The Abstract CWE Problem

CWE includes many high-level entries that are too abstract to map to a single cluster:

| Verdict | Guidance | Examples |
|---------|----------|----------|
| **Discouraged** | Maps to multiple clusters depending on context, OR maintainability/code-quality defect with no direct threat cluster | CWE-20 (Input Validation), CWE-693 (Protection Mechanism Failure), CWE-1120 (Excessive Code Complexity) |
| **Prohibited** | Not a concrete weakness — organizational node (category, view, list, deprecated) | CWE-310 (Cryptographic Issues — Category), CWE-1000 (Research Concepts — View), CWE-1432 (MIHW List) |

For these entries, classify at the **child CWE** or **CVE level** instead.

## Enabling-Condition CWEs

Some CWEs describe a *state of exposure* rather than a threat action — for example, cleartext password storage, missing encryption in transit, weak crypto algorithm, predictable PRNG. By policy (ruling-2), these map to **the cluster they enable**, not to N/A — **except credential storage/protection/lifecycle weaknesses**, which under TLCTC v2.3.1 map to `enabling-condition` (the retightened #4 covers only point-of-use credential application, so it no longer absorbs storage/protection flaws; the operative cluster is set by the acquisition vector per R-CRED):

| Enabling condition | Cluster | Reason |
|--------------------|---------|--------|
| Cleartext / recoverable storage of credentials/tokens | `enabling-condition` | Acquisition-side; per R-CRED the cluster is the acquisition vector (#2/#5/#7/#8), not #4 (v2.3.1) |
| Weak password hash (no salt, fast hash, broken algorithm) | `enabling-condition` | Offline crack is acquisition-side; cluster set by acquisition vector (v2.3.1), not #4 |
| Password aging / lifecycle policy weakness | `enabling-condition` | Enlarges the reuse window but is not point-of-use authentication (v2.3.1) |
| Cleartext transmission / weak channel encryption | `#5` | The weakness is the communication path itself (#5's generic vulnerability) |
| Weak encryption algorithm (broken cipher, weak IV, expired key) | `#5` | Channel/data recoverable to interceptor |
| Predictable PRNG used for security values | `#4 \| #5` | Token accepted at use → #4; key/IV use → #5 |
| Missing rate-limiting on auth endpoint | `#4 \| #6` | Auth mechanism accepts unlimited attempts → #4; resource → flooding |
| Maintainability defect (firmware-not-updateable, dead code) | `N/A` (Discouraged) | Does not map to any single cluster |

The `R-CRED` distinction still applies: the *acquisition* step takes its cluster from the access vector (e.g., `#7` malware reading the storage, `#5` MitM intercepting transit). For channel/crypto exposures the CWE is classified by the cluster it enables. For **credential storage/protection/lifecycle** exposures (v2.3.1), the CWE is instead marked `enabling-condition`: because the acquisition vector varies (#2/#5/#7/#8) and #4 covers only the later point-of-use application, no single cluster is asserted.

## Quality Checklist

Before finalizing a CWE mapping, verify:

- [ ] **Concrete weakness** — Not a category, view, list, or deprecated entry (else Prohibited)
- [ ] **Specific enough** — Can determine a single generic vulnerability (or explicit alternatives)
- [ ] **Q2 guard applied** — Before classifying as a code flaw, confirm the defective logic is not itself a communication-path control (`#5`, R-SPECIFIC, channel: channel encryption, algorithm negotiation; certificate validation is identity binding, `#4`, since v2.8) or a capacity/throttling control (`#6`, R-SPECIFIC, capacity). Q2 is the residual test
- [ ] **Q7 guard applied** — `#8` requires that a physical-layer *property* be the exploited generic vulnerability (R-SPECIFIC, substrate). "The flaw is in hardware" is not sufficient, and attacker proximity is not the test
- [ ] **Role considered** — If code flaw, is it server or client? If unclear, mark `#2 | #3`
- [ ] **R-EXEC respected** — If the weakness enables foreign code execution, `→ #7` is included (e.g., code injection, deserialization, template injection, RFI, dynamic class loading from untrusted source)
- [ ] **R-CRED respected** — Authentication-logic bypass = `#1`; credential application (point-of-use) = `#4`; credential acquisition — including cleartext/weakly-hashed credential storage — takes the cluster of the access vector, not `#4` (v2.3.1)
- [ ] **Enabling-condition policy** — Channel/crypto exposure maps to the cluster it enables (#5); credential storage/protection/lifecycle exposure maps to `enabling-condition` (acquisition vector determines cluster per R-CRED, not #4)
- [ ] **Cause, not consequence** — Mapping the exploitable flaw, not the resulting impact (Axiom III)
- [ ] **Verdict assigned** — Confidence level reflects mapping certainty
