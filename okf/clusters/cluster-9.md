---
type: "cluster"
title: "#9 Social Engineering"
description: "An attacker psychologically manipulates individuals into performing actions counter to their best interests."
resource: "tlctc:cluster:#9"
tags:
  - "taxonomy"
  - "cluster"
  - "bridge"
strategic_id: "#9"
operational_root_id: "TLCTC-09.00"
generic_vulnerability: "Humans can be influenced into unsafe actions or decisions."
topology: "bridge"
---
# #9 Social Engineering

**Definition:** An attacker psychologically manipulates individuals into performing actions counter to their best interests.

**Scope:** Psychological manipulation that causes a human to perform an action counter to security interests—disclosing information, granting access, executing content, modifying configuration, bypassing procedures, or handing over money, goods or a service. Exploited psychological factors include trust, fear, urgency, authority bias, curiosity, ignorance, and fatigue.

**Generic Vulnerability:** Humans can be influenced into unsafe actions or decisions.

**Attacker’s View:** “I abuse human trust and psychology.”

**Developer’s View:** “I must design interfaces and processes that promote secure behavior: clear indicators, safe defaults, and friction for high-risk actions.”

**Boundary Tests (normative):**

- Technical vulnerabilities (CVEs) are never #9.
- #9 is only the human manipulation step; subsequent technical steps map to their own clusters.
- Typical sequences: `#9.1 → #4`, `#9.1 → #7`, `#9.1 → #1`; `#9.2 + [DRE: If]`, then a BRE.
- If the action of the deceived or coerced person opens a system or data, or changes existing data → `#9.1`. If the person, reached through an electronic channel (§3.3), orders or hands over money, goods or a service → `#9.2`.
- If the attacker enters the payment order and the person only reads out a code or confirms a prompt → `#9.1` for the person's step. The attacker's own steps are classified separately (#4, #1); the payment is the BRE.
- If the evidence does not show which bridge was crossed, or the action opened neither → `#9`, counted separately, neither as cyber nor as fraud or extortion. Where a plain `#9` enables a step of another cluster, the bridge is shown and it counts as `#9.1`.

**Topology:** Bridge (Human → Cyber, or Human → Fraud / Extortion).

---

# Schema

- **Strategic ID:** #9
- **Operational root:** TLCTC-09.00
- **Generic vulnerability:** Humans can be influenced into unsafe actions or decisions.
- **Topology:** bridge

# Relationships

- Governing axioms: [Axiom III](/axioms/axiom-iii.md), [Axiom VI](/axioms/axiom-vi.md), [Axiom VII](/axioms/axiom-vii.md)
- Classification rules: see [/rules/index.md](/rules/index.md)
- Control objectives: [/controls/cluster-9.md](/controls/cluster-9.md)
- Mapped techniques: [ATT&CK](/mappings/attack/cluster-9.md) · [CWE](/mappings/cwe/cluster-9.md) · [Sigma](/mappings/sigma/cluster-9.md)
